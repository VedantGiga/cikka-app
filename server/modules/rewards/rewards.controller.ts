import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { RewardsService } from './rewards.service';
import { sendSuccess, sendError } from '../../utils/response';

export const getProductsHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const category = req.query.category as string | undefined;
    const products = RewardsService.getRewardProducts(category);
    return sendSuccess(res, 'Reward products catalog retrieved.', { products });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch reward products.');
  }
};

export const getBalanceHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const balance = RewardsService.getCoinBalance(userId);
    return sendSuccess(res, 'Coin balance retrieved successfully.', balance);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch coin balance.');
  }
};

export const redeemHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const { rewardId } = req.body;
    if (!rewardId) return sendError(res, 'Reward ID is required.');

    const result = RewardsService.redeemReward(userId, rewardId);
    return sendSuccess(res, 'Reward voucher redeemed successfully!', result, 201);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to redeem reward voucher.');
  }
};

export const getMyCouponsHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const coupons = RewardsService.getMyCoupons(userId);
    return sendSuccess(res, 'Claimed vouchers retrieved.', { coupons });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch claimed vouchers.');
  }
};
