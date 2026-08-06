import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { CardsService } from './cards.service';
import { sendSuccess, sendError } from '../../utils/response';

export const getCardsHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const data = CardsService.getUserCards(userId);
    return sendSuccess(res, 'Credit cards retrieved successfully.', data);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch cards.');
  }
};

export const getCardByIdHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const cardId = req.params.cardId as string;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const card = CardsService.getCardById(userId, cardId);
    return sendSuccess(res, 'Card details retrieved successfully.', { card });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch card details.', null, 404);
  }
};

export const addCardHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const { bank, last4, due, expiry, cardHolderName } = req.body;
    const newCard = CardsService.addCard(userId, bank, last4, due, expiry, cardHolderName);

    return sendSuccess(res, 'Card added successfully.', { card: newCard }, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to add card.');
  }
};

export const deleteCardHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const cardId = req.params.cardId as string;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    CardsService.deleteCard(userId, cardId);
    return sendSuccess(res, 'Card removed successfully.');
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to delete card.');
  }
};
