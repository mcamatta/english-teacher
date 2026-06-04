import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  LLM_PROVIDER: z.enum(['gemini', 'openrouter']).default('gemini'),
  LLM_API_KEY: z.string().min(1),
  LLM_MODEL: z.string().default('gemini-2.5-flash'),
  LLM_TEMPERATURE: z.coerce.number().default(0.2),
  LLM_MAX_OUTPUT_TOKENS: z.coerce.number().default(800),
  DB_PATH: z.string().default('./data/app.db'),
  SYSTEM_PROMPT_PATH: z.string().default('./system-prompt.md'),
  RUN_LLM_INTEGRATION: z.string().default('0'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('Invalid environment variables:', result.error.issues);
    process.exit(1);
  }
  return result.data;
}
