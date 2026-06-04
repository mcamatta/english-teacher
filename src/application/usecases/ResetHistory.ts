import { MessageRepository } from '../ports/MessageRepository';

export class ResetHistory {
  constructor(private readonly messageRepo: MessageRepository) {}

  async execute(): Promise<void> {
    await this.messageRepo.deleteAll();
  }
}
