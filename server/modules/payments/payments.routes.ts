import { Router } from 'express';
import {
  initiatePaymentHandler,
  verifyPaymentHandler,
  getHistoryHandler,
  webhookHandler,
} from './payments.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';

const router = Router();

// Public webhook route
router.post('/webhook', webhookHandler);

// Protected routes
router.use(authenticateJWT);
router.post('/initiate', initiatePaymentHandler);
router.post('/verify', verifyPaymentHandler);
router.get('/history', getHistoryHandler);

export default router;
