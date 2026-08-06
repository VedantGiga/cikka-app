import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { MallService } from './mall.service';
import { sendSuccess, sendError } from '../../utils/response';

export const getProductsHandler = (req: Request, res: Response) => {
  try {
    const category = req.query.category as string | undefined;
    const search = req.query.search as string | undefined;
    const products = MallService.getProducts(category, search);
    return sendSuccess(res, 'Mall products retrieved.', { products });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch mall products.');
  }
};

export const getProductByIdHandler = (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const product = MallService.getProductById(id);
    return sendSuccess(res, 'Product details retrieved.', { product });
  } catch (error: any) {
    return sendError(res, error.message || 'Product not found.', null, 404);
  }
};

export const getCartHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const cart = MallService.getCart(userId);
    return sendSuccess(res, 'Cart items retrieved.', cart);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch cart.');
  }
};

export const addToCartHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const { productId, quantity } = req.body;
    if (!productId) return sendError(res, 'Product ID is required.');

    const cart = MallService.addToCart(userId, productId, quantity ?? 1);
    return sendSuccess(res, 'Cart updated successfully.', cart);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to update cart.');
  }
};

export const checkoutHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const { shippingAddress, paymentMethod } = req.body;
    const order = MallService.checkout(userId, shippingAddress, paymentMethod);

    return sendSuccess(res, 'Order placed successfully!', { order }, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Checkout failed.');
  }
};

export const getOrdersHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const orders = MallService.getOrders(userId);
    return sendSuccess(res, 'Mall orders retrieved.', { orders });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch orders.');
  }
};
