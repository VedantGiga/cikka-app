import { Router } from 'express';
import {
  getCardsHandler,
  getCardByIdHandler,
  addCardHandler,
  deleteCardHandler,
} from './cards.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';

const router = Router();

// Protect all card endpoints with JWT Auth
router.use(authenticateJWT);

router.get('/', getCardsHandler);
router.post('/', addCardHandler);
router.get('/:cardId', getCardByIdHandler);
router.delete('/:cardId', deleteCardHandler);

export default router;
