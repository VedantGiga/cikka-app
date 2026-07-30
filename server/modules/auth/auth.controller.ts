import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { AuthService } from './auth.service';
import { sendSuccess, sendError } from '../../utils/response';

export const sendOtpHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const { phone } = req.body;
    if (!phone || phone.length < 10) {
      return sendError(res, 'Valid 10-digit phone number is required.');
    }

    const result = AuthService.sendOTP(phone);
    return sendSuccess(res, 'OTP sent successfully.', {
      phone: result.phone,
      otp: result.otp, // Returned in dev mode for easy testing
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to send OTP.');
  }
};

export const verifyOtpHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return sendError(res, 'Phone number and OTP code are required.');
    }

    const result = AuthService.verifyOTP(phone, otp);
    return sendSuccess(res, 'OTP verified successfully.', result);
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to verify OTP.');
  }
};

export const verifyPanHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { panNumber } = req.body;

    if (!userId) {
      return sendError(res, 'Unauthorized request.', null, 401);
    }
    if (!panNumber) {
      return sendError(res, 'PAN Number is required.');
    }

    const user = AuthService.verifyPAN(userId, panNumber);
    return sendSuccess(res, 'PAN details verified successfully.', { user });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to verify PAN.');
  }
};

export const completeKycHandler = (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    const { name, email } = req.body;

    if (!userId) {
      return sendError(res, 'Unauthorized request.', null, 401);
    }
    if (!name || !email) {
      return sendError(res, 'Full name and email are required.');
    }

    const user = AuthService.completeKYC(userId, name, email);
    return sendSuccess(res, 'Profile KYC onboarding completed.', { user });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to complete onboarding.');
  }
};
