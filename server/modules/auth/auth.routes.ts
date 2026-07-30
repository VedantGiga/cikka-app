import { Router } from 'express';
import {
  sendOtpHandler,
  verifyOtpHandler,
  verifyPanHandler,
  completeKycHandler,
} from './auth.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';

const router = Router();

// Public auth endpoints
router.post('/send-otp', sendOtpHandler);
router.post('/verify-otp', verifyOtpHandler);

// Protected auth/KYC endpoints
router.post('/verify-pan', authenticateJWT, verifyPanHandler);
router.post('/complete-kyc', authenticateJWT, completeKycHandler);

export default router;
