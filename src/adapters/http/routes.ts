import { Router } from 'express';
import { AppDependencies } from './app';
import { ChatController } from './controllers/ChatController';
import { HistoryController } from './controllers/HistoryController';
import { ResetController } from './controllers/ResetController';

export function createRouter(deps: AppDependencies): Router {
  const router = Router();

  const chatController = new ChatController(deps.sendChatMessage);
  const historyController = new HistoryController(deps.getHistory);
  const resetController = new ResetController(deps.resetHistory);

  router.post('/chat', (req, res, next) => chatController.handle(req, res).catch(next));
  router.get('/history', (req, res, next) => historyController.handle(req, res).catch(next));
  router.post('/reset', (req, res, next) => resetController.handle(req, res).catch(next));

  return router;
}
