import { GoogleGenAI } from '@google/genai';
import { Message } from '../../domain/Message';
import { LlmClient, LlmReply } from '../../application/ports/LlmClient';

export interface GoogleGenAiConfig {
  apiKey: string;
  model: string;
  temperature: number;
  maxOutputTokens: number;
}

export class GoogleGenAiClient implements LlmClient {
  private readonly ai: GoogleGenAI;

  constructor(private readonly config: GoogleGenAiConfig) {
    this.ai = new GoogleGenAI({ apiKey: config.apiKey });
  }

  async chat(systemPrompt: string, messages: Message[]): Promise<LlmReply> {
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const response = await this.ai.models.generateContent({
      model: this.config.model,
      contents,
      config: {
        systemInstruction: systemPrompt,
        temperature: this.config.temperature,
        maxOutputTokens: this.config.maxOutputTokens,
      },
    });

    return {
      text: response.text ?? '',
      model: this.config.model,
      usage: response.usageMetadata
        ? {
            promptTokens: response.usageMetadata.promptTokenCount ?? 0,
            completionTokens: response.usageMetadata.candidatesTokenCount ?? 0,
            totalTokens: response.usageMetadata.totalTokenCount ?? 0,
          }
        : undefined,
    };
  }
}
