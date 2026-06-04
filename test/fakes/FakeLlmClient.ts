import { Message } from '../../src/domain/Message';
import { LlmClient, LlmReply } from '../../src/application/ports/LlmClient';

export class FakeLlmClient implements LlmClient {
  public lastCallHistory: Message[] = [];
  public lastCallSystemPrompt = '';
  public callCount = 0;

  private readonly fixedReply: string;

  constructor(reply = 'Fake LLM reply') {
    this.fixedReply = reply;
  }

  async chat(systemPrompt: string, history: Message[]): Promise<LlmReply> {
    this.lastCallSystemPrompt = systemPrompt;
    this.lastCallHistory = [...history];
    this.callCount++;

    return {
      text: this.fixedReply,
      model: 'fake-model',
      usage: {
        promptTokens: 10,
        completionTokens: 5,
        totalTokens: 15,
      },
    };
  }
}
