import path from 'path';
import { loadEnv } from './config/env';
import { openDatabase } from './adapters/persistence/sqlite/db';
import { runMigrations } from './adapters/persistence/sqlite/migrations';
import { SqliteMessageRepository } from './adapters/persistence/sqlite/SqliteMessageRepository';
import { GoogleGenAiClient } from './adapters/llm/GoogleGenAiClient';
import { FileSystemPromptProvider } from './adapters/prompt/FileSystemPromptProvider';
import { DefaultClock } from './adapters/common/DefaultClock';
import { UuidIdGenerator } from './adapters/common/UuidIdGenerator';
import { SendChatMessage } from './application/usecases/SendChatMessage';
import { GetHistory } from './application/usecases/GetHistory';
import { ResetHistory } from './application/usecases/ResetHistory';
import { createApp } from './adapters/http/app';

async function main(): Promise<void> {
  const env = loadEnv();

  if (!env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is required. Copy .env.example to .env and fill in your key.');
    process.exit(1);
  }

  const db = await openDatabase(env.DB_PATH);
  await runMigrations(db);

  const messageRepo = new SqliteMessageRepository(db);

  const llmClient = new GoogleGenAiClient({
    apiKey: env.GEMINI_API_KEY,
    model: env.GENAI_MODEL,
    temperature: env.GENAI_TEMPERATURE,
    maxOutputTokens: env.GENAI_MAX_OUTPUT_TOKENS,
  });

  const promptProvider = new FileSystemPromptProvider(
    path.resolve(env.SYSTEM_PROMPT_PATH),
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

  const app = createApp({ sendChatMessage, getHistory, resetHistory });

  app.listen(env.PORT, () => {
    console.log(`English Teacher API listening on http://localhost:${env.PORT}`);
    console.log(`Model: ${env.GENAI_MODEL} | DB: ${env.DB_PATH}`);
  });
}

main().catch((err: unknown) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
