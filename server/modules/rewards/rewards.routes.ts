import { Router } from 'express';
import {
  getProductsHandler,
  getBalanceHandler,
  redeemHandler,
  getMyCouponsHandler,
} from './rewards.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';

const router = Router();

// Public catalog endpoint
router.get('/products', getProductsHandler);

// Protected endpoints
router.use(authenticateJWT);
router.get('/balance', getBalanceHandler);
router.post('/redeem', redeemHandler);
router.get('/my-coupons', getMyCouponsHandler);

export default router;
