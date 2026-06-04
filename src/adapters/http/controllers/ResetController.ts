import { Request, Response } from 'express';
import { ResetHistory } from '../../../application/usecases/ResetHistory';

export class ResetController {
  constructor(private readonly resetHistory: ResetHistory) {}

  async handle(_req: Request, res: Response): Promise<void> {
    await this.resetHistory.execute();
    res.json({ ok: true });
  }
}
