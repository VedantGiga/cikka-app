import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { PaymentsService } from './payments.service';
import { sendSuccess, sendError } from '../../utils/response';

export const initiatePaymentHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const { amount, cardId, paymentMethod } = req.body;
    const transaction = PaymentsService.initiatePayment(userId, amount, cardId, paymentMethod);

    return sendSuccess(res, 'Payment initiated successfully.', { transaction }, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to initiate payment.');
  }
};

export const verifyPaymentHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const { transactionId, status } = req.body;
    if (!transactionId) return sendError(res, 'Transaction ID is required.');

    const result = PaymentsService.verifyPayment(userId, transactionId, status);
    return sendSuccess(res, 'Payment verified successfully.', result);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to verify payment.');
  }
};

export const getHistoryHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const history = PaymentsService.getPaymentHistory(userId);
    return sendSuccess(res, 'Payment history retrieved successfully.', { history });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch payment history.');
  }
};

export const webhookHandler = (req: Request, res: Response) => {
  try {
    PaymentsService.handleWebhook(req.body);
    return sendSuccess(res, 'Webhook processed successfully.');
  } catch (error: any) {
    return sendError(res, error.message || 'Webhook processing failed.');
  }
};
