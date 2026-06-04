import { Request, Response } from 'express';
import { z } from 'zod';
import { SendChatMessage } from '../../../application/usecases/SendChatMessage';

const chatInputSchema = z.object({
  message: z.string().min(1, 'message must not be empty'),
});

export class ChatController {
  constructor(private readonly sendChatMessage: SendChatMessage) {}

  async handle(req: Request, res: Response): Promise<void> {
    const parsed = chatInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        issues: parsed.error.issues.map((i) => i.message),
      });
      return;
    }

    const result = await this.sendChatMessage.execute({ message: parsed.data.message });
    res.json(result);
  }
}
