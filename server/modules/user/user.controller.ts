import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { UserService } from './user.service';
import { sendSuccess, sendError } from '../../utils/response';

export const getProfileHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const user = UserService.getProfile(userId);
    return sendSuccess(res, 'User profile retrieved successfully.', { user });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch user profile.');
  }
};

export const updateProfileHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const { name, email } = req.body;
    const user = UserService.updateProfile(userId, name, email);
    return sendSuccess(res, 'Profile updated successfully.', { user });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to update profile.');
  }
};

export const getWalletHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const wallet = UserService.getWallet(userId);
    return sendSuccess(res, 'Wallet details retrieved.', wallet);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch wallet details.');
  }
};

export const getNotificationsHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return sendError(res, 'Unauthorized.', null, 401);

    const notifications = UserService.getNotifications(userId);
    return sendSuccess(res, 'User notifications retrieved.', { notifications });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to fetch notifications.');
  }
};
