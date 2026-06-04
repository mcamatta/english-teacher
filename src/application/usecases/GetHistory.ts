import { Message } from '../../domain/Message';
import { MessageRepository } from '../ports/MessageRepository';

export interface GetHistoryOutput {
  messages: Message[];
}

export class GetHistory {
  constructor(private readonly messageRepo: MessageRepository) {}

  async execute(): Promise<GetHistoryOutput> {
    const messages = await this.messageRepo.findAll();
    return { messages };
  }
}
