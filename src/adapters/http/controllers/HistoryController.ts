import { Request, Response } from 'express';
import { GetHistory } from '../../../application/usecases/GetHistory';

export class HistoryController {
  constructor(private readonly getHistory: GetHistory) {}

  async handle(_req: Request, res: Response): Promise<void> {
    const result = await this.getHistory.execute();
    res.json({
      messages: result.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  }
}
