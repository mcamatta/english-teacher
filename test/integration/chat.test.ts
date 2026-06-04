import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import type { Database } from 'sqlite';
import { openDatabase } from '../../src/adapters/persistence/sqlite/db';
import { runMigrations } from '../../src/adapters/persistence/sqlite/migrations';
import { SqliteMessageRepository } from '../../src/adapters/persistence/sqlite/SqliteMessageRepository';
import { DefaultClock } from '../../src/adapters/common/DefaultClock';
import { UuidIdGenerator } from '../../src/adapters/common/UuidIdGenerator';
import { SendChatMessage } from '../../src/application/usecases/SendChatMessage';
import { GetHistory } from '../../src/application/usecases/GetHistory';
import { ResetHistory } from '../../src/application/usecases/ResetHistory';
import { createApp } from '../../src/adapters/http/app';
import { FakeLlmClient } from '../fakes/FakeLlmClient';
import { FakeSystemPromptProvider } from '../fakes/FakeSystemPromptProvider';

async function buildTestApp(fakeLlm: FakeLlmClient, db: Database) {
  const messageRepo = new SqliteMessageRepository(db);
  const promptProvider = new FakeSystemPromptProvider();
  const clock = new DefaultClock();
  const idGenerator = new UuidIdGenerator();

  const sendChatMessage = new SendChatMessage(messageRepo, fakeLlm, promptProvider, clock, idGenerator);
  const getHistory = new GetHistory(messageRepo);
  const resetHistory = new ResetHistory(messageRepo);

  return createApp({ sendChatMessage, getHistory, resetHistory });
}

describe('Chat API – integration (fake LLM)', () => {
  let app: Express;
  let db: Database;
  let fakeLlm: FakeLlmClient;

  beforeEach(async () => {
    db = await openDatabase(':memory:');
    await runMigrations(db);
    fakeLlm = new FakeLlmClient('Correção: Hello! Explicação: Use a capital letter.');
    app = await buildTestApp(fakeLlm, db);
  });

  afterEach(async () => {
    await db.close();
  });

  describe('POST /chat', () => {
    it('returns 200 with reply, model, and usage', async () => {
      const res = await request(app).post('/chat').send({ message: 'hello teacher' });

      expect(res.status).toBe(200);
      expect(res.body.reply).toBe('Correção: Hello! Explicação: Use a capital letter.');
      expect(res.body.model).toBe('fake-model');
      expect(res.body.usage).toMatchObject({
        promptTokens: 10,
        completionTokens: 5,
        totalTokens: 15,
      });
    });

    it('persists user and assistant messages to the DB', async () => {
      await request(app).post('/chat').send({ message: 'hello teacher' });

      const historyRes = await request(app).get('/history');
      expect(historyRes.body.messages).toHaveLength(2);
      expect(historyRes.body.messages[0].role).toBe('user');
      expect(historyRes.body.messages[0].content).toBe('hello teacher');
      expect(historyRes.body.messages[1].role).toBe('assistant');
      expect(historyRes.body.messages[1].content).toBe(
        'Correção: Hello! Explicação: Use a capital letter.',
      );
    });

    it('returns 400 when message is missing', async () => {
      const res = await request(app).post('/chat').send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });

    it('returns 400 when message is an empty string', async () => {
      const res = await request(app).post('/chat').send({ message: '' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /history', () => {
    it('returns an empty list when no messages exist', async () => {
      const res = await request(app).get('/history');

      expect(res.status).toBe(200);
      expect(res.body.messages).toEqual([]);
    });

    it('returns messages in chronological order', async () => {
      await request(app).post('/chat').send({ message: 'first' });
      await request(app).post('/chat').send({ message: 'second' });

      const res = await request(app).get('/history');

      expect(res.status).toBe(200);
      expect(res.body.messages).toHaveLength(4);
      expect(res.body.messages[0].content).toBe('first');
      expect(res.body.messages[2].content).toBe('second');
    });

    it('returns ISO-formatted createdAt timestamps', async () => {
      await request(app).post('/chat').send({ message: 'hi' });

      const res = await request(app).get('/history');
      const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

      expect(res.body.messages[0].createdAt).toMatch(isoPattern);
    });
  });

  describe('POST /reset', () => {
    it('clears all messages', async () => {
      await request(app).post('/chat').send({ message: 'hello' });
      await request(app).post('/chat').send({ message: 'world' });

      const resetRes = await request(app).post('/reset');
      expect(resetRes.status).toBe(200);
      expect(resetRes.body.ok).toBe(true);

      const historyRes = await request(app).get('/history');
      expect(historyRes.body.messages).toHaveLength(0);
    });
  });

  describe('Context window', () => {
    it('sends only the last 10 messages to the LLM when history exceeds the window', async () => {
      // Send 6 messages, producing 12 messages total (6 user + 6 assistant)
      for (let i = 1; i <= 6; i++) {
        await request(app).post('/chat').send({ message: `message ${i}` });
      }

      // On the 6th call, the LLM should receive at most 10 messages
      expect(fakeLlm.lastCallHistory.length).toBeLessThanOrEqual(10);
    });

    it('trims the context window so it always starts with a user message', async () => {
      for (let i = 1; i <= 6; i++) {
        await request(app).post('/chat').send({ message: `message ${i}` });
      }

      expect(fakeLlm.lastCallHistory[0].role).toBe('user');
    });
  });
});
