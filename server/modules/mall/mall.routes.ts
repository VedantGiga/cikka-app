import { Router } from 'express';
import {
  getProductsHandler,
  getProductByIdHandler,
  getCartHandler,
  addToCartHandler,
  checkoutHandler,
  getOrdersHandler,
} from './mall.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';

const router = Router();

// Public catalog routes
router.get('/products', getProductsHandler);
router.get('/products/:id', getProductByIdHandler);

// Protected routes (cart, checkout, orders)
router.use(authenticateJWT);
router.get('/cart', getCartHandler);
router.post('/cart', addToCartHandler);
router.post('/checkout', checkoutHandler);
router.get('/orders', getOrdersHandler);

export default router;
