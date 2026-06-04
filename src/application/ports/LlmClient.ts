import { Message } from '../../domain/Message';

export interface LlmReply {
  text: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface LlmClient {
  chat(systemPrompt: string, history: Message[]): Promise<LlmReply>;
}
