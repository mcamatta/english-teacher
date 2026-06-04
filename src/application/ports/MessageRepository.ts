import { Message } from '../../domain/Message';

export interface MessageRepository {
  save(message: Message): Promise<void>;
  findAll(): Promise<Message[]>;
  findLastN(n: number): Promise<Message[]>;
  deleteAll(): Promise<void>;
}
