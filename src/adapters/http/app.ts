import express, { NextFunction, Request, Response } from 'express';
import { createRouter } from './routes';
import { SendChatMessage } from '../../application/usecases/SendChatMessage';
import { GetHistory } from '../../application/usecases/GetHistory';
import { ResetHistory } from '../../application/usecases/ResetHistory';

export interface AppDependencies {
  sendChatMessage: SendChatMessage;
  getHistory: GetHistory;
  resetHistory: ResetHistory;
}

export function createApp(deps: AppDependencies) {
  const app = express();

  app.use(express.json());
  app.use(createRouter(deps));

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err.stack ?? err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
