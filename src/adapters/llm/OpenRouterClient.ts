import { Message } from '../../domain/Message';
import { LlmClient, LlmReply } from '../../application/ports/LlmClient';

export interface OpenRouterConfig {
  apiKey: string;
  model: string;
  temperature: number;
  maxOutputTokens: number;
}

interface OpenRouterChatResponse {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

type OpenRouterMessageContent = string | Array<{ type?: string; text?: string }> | undefined;

export class OpenRouterClient implements LlmClient {
  constructor(private readonly config: OpenRouterConfig) {}

  async chat(systemPrompt: string, history: Message[]): Promise<LlmReply> {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: this.config.temperature,
        max_tokens: this.config.maxOutputTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        ],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `OpenRouter request failed (${response.status} ${response.statusText}): ${errorBody}`,
      );
    }

    const payload = (await response.json()) as OpenRouterChatResponse;
    const message = payload.choices?.[0]?.message?.content;

    return {
      text: this.extractText(message),
      model: payload.model ?? this.config.model,
      usage: payload.usage
        ? {
            promptTokens: payload.usage.prompt_tokens ?? 0,
            completionTokens: payload.usage.completion_tokens ?? 0,
            totalTokens: payload.usage.total_tokens ?? 0,
          }
        : undefined,
    };
  }

  private extractText(content: OpenRouterMessageContent): string {
    if (typeof content === 'string') {
      return content;
    }

    if (Array.isArray(content)) {
      return content
        .map((part) => {
          if (typeof part.text === 'string') {
            return part.text;
          }
          return '';
        })
        .join('')
        .trim();
    }

    return '';
  }
}
