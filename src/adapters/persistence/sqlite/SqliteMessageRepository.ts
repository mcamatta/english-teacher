import { Database } from 'sqlite';
import { Message, Role } from '../../../domain/Message';
import { MessageRepository } from '../../../application/ports/MessageRepository';

interface MessageRow {
  id: string;
  role: string;
  content: string;
  created_at: number;
}

export class SqliteMessageRepository implements MessageRepository {
  constructor(private readonly db: Database) {}

  async save(message: Message): Promise<void> {
    await this.db.run(
      'INSERT INTO messages (id, role, content, created_at) VALUES (?, ?, ?, ?)',
      message.id,
      message.role,
      message.content,
      message.createdAt.getTime(),
    );
  }

  async findAll(): Promise<Message[]> {
    const rows = await this.db.all<MessageRow[]>(
      'SELECT id, role, content, created_at FROM messages ORDER BY created_at ASC, rowid ASC',
    );
    return rows.map(this.rowToMessage);
  }

  async findLastN(n: number): Promise<Message[]> {
    const rows = await this.db.all<MessageRow[]>(
      'SELECT id, role, content, created_at FROM messages ORDER BY created_at DESC, rowid DESC LIMIT ?',
      n,
    );
    return rows.reverse().map(this.rowToMessage);
  }

  async deleteAll(): Promise<void> {
    await this.db.run('DELETE FROM messages');
  }

  private rowToMessage(row: MessageRow): Message {
    return {
      id: row.id,
      role: row.role as Role,
      content: row.content,
      createdAt: new Date(row.created_at),
    };
  }
}
