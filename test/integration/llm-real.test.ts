import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import path from 'path';
import type { Express } from 'express';
import type { Database } from 'sqlite';
import { openDatabase } from '../../src/adapters/persistence/sqlite/db';
import { runMigrations } from '../../src/adapters/persistence/sqlite/migrations';
import { SqliteMessageRepository } from '../../src/adapters/persistence/sqlite/SqliteMessageRepository';
import { GoogleGenAiClient } from '../../src/adapters/llm/GoogleGenAiClient';
import { OpenRouterClient } from '../../src/adapters/llm/OpenRouterClient';
import { FileSystemPromptProvider } from '../../src/adapters/prompt/FileSystemPromptProvider';
import { DefaultClock } from '../../src/adapters/common/DefaultClock';
import { UuidIdGenerator } from '../../src/adapters/common/UuidIdGenerator';
import { SendChatMessage } from '../../src/application/usecases/SendChatMessage';
import { GetHistory } from '../../src/application/usecases/GetHistory';
import { ResetHistory } from '../../src/application/usecases/ResetHistory';
import { createApp } from '../../src/adapters/http/app';

const shouldRun =
  process.env.RUN_LLM_INTEGRATION === '1' && Boolean(process.env.LLM_API_KEY);

describe.runIf(shouldRun)('Real LLM Integration (smoke)', () => {
  let app: Express;
  let db: Database;

  beforeEach(async () => {
    db = await openDatabase(':memory:');
    await runMigrations(db);

    const messageRepo = new SqliteMessageRepository(db);

    const provider = process.env.LLM_PROVIDER ?? 'gemini';
    const config = {
      apiKey: process.env.LLM_API_KEY as string,
      model: process.env.LLM_MODEL ?? 'gemini-2.5-flash',
      temperature: Number(process.env.LLM_TEMPERATURE ?? 0.2),
      maxOutputTokens: Number(process.env.LLM_MAX_OUTPUT_TOKENS ?? 800),
    };

    const llmClient =
      provider === 'openrouter' ? new OpenRouterClient(config) : new GoogleGenAiClient(config);

    const promptProvider = new FileSystemPromptProvider(
      path.resolve(process.cwd(), process.env.SYSTEM_PROMPT_PATH ?? 'system-prompt.md'),
    );

    const clock = new DefaultClock();
    const idGenerator = new UuidIdGenerator();

    const sendChatMessage = new SendChatMessage(
      messageRepo,
      llmClient,
      promptProvider,
      clock,
      idGenerator,
    );
    const getHistory = new GetHistory(messageRepo);
    const resetHistory = new ResetHistory(messageRepo);

    app = createApp({ sendChatMessage, getHistory, resetHistory });
  });

  afterEach(async () => {
    await db.close();
  });

  it(
    'calls real provider and returns a non-empty reply with usage metadata',
    async () => {
      const res = await request(app)
        .post('/chat')
        .send({ message: 'Olá! Pode se apresentar?' });

      expect(res.status).toBe(200);
      expect(typeof res.body.reply).toBe('string');
      expect(res.body.reply.length).toBeGreaterThan(0);
      expect(typeof res.body.model).toBe('string');
      expect(res.body.model.length).toBeGreaterThan(0);
      expect(res.body.usage).toBeDefined();
      expect(res.body.usage.totalTokens).toBeGreaterThan(0);
    },
    30_000,
  );
});
