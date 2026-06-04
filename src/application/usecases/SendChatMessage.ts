import { Message } from '../../domain/Message';
import { MessageRepository } from '../ports/MessageRepository';
import { LlmClient, LlmReply } from '../ports/LlmClient';
import { SystemPromptProvider } from '../ports/SystemPromptProvider';
import { Clock } from '../ports/Clock';
import { IdGenerator } from '../ports/IdGenerator';

export interface SendChatMessageInput {
  message: string;
}

export interface SendChatMessageOutput {
  reply: string;
  model: string;
  usage?: LlmReply['usage'];
}

export class SendChatMessage {
  constructor(
    private readonly messageRepo: MessageRepository,
    private readonly llmClient: LlmClient,
    private readonly systemPromptProvider: SystemPromptProvider,
    private readonly clock: Clock,
    private readonly idGenerator: IdGenerator,
    private readonly contextWindowSize: number = 10,
  ) {}

  async execute(input: SendChatMessageInput): Promise<SendChatMessageOutput> {
    const systemPrompt = await this.systemPromptProvider.load();

    const userMessage: Message = {
      id: this.idGenerator.generate(),
      role: 'user',
      content: input.message,
      createdAt: this.clock.now(),
    };
    await this.messageRepo.save(userMessage);

    const rawHistory = await this.messageRepo.findLastN(this.contextWindowSize);
    console.log('rawHistory', rawHistory);
    // Gemini requires conversation history to start with a user message
    const firstUserIdx = rawHistory.findIndex((m) => m.role === 'user');
    const history = firstUserIdx > 0 ? rawHistory.slice(firstUserIdx) : rawHistory;

    const llmReply = await this.llmClient.chat(systemPrompt, history);
    console.log('llmReply', llmReply);
    const assistantMessage: Message = {
      id: this.idGenerator.generate(),
      role: 'assistant',
      content: llmReply.text,
      createdAt: this.clock.now(),
    };
    await this.messageRepo.save(assistantMessage);

    return {
      reply: llmReply.text,
      model: llmReply.model,
      usage: llmReply.usage,
    };
  }
}
