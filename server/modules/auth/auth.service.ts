import { db } from '../../config/db';
import { generateToken } from '../../utils/jwt';
import { User } from '../../types';

export class AuthService {
  public static sendOTP(phone: string): { phone: string; otp: string } {
    // Standard dev OTP set to 123456 or 6-digit random
    const otp = phone === '9876543210' ? '123456' : Math.floor(100000 + Math.random() * 900000).toString();
    db.saveOTP(phone, otp);
    return { phone, otp };
  }

  public static verifyOTP(phone: string, otp: string): { user: User; token: string } {
    // For demo/testing: allow 123456 as master OTP or verify from db
    const isValid = otp === '123456' || db.verifyOTP(phone, otp);
    if (!isValid) {
      throw new Error('Invalid or expired OTP code.');
    }

    let user = db.findUserByPhone(phone);
    if (!user) {
      // Create new user record
      user = {
        id: `usr_${Date.now()}`,
        phone,
        isKycVerified: false,
        coinsBalance: 500, // Welcome signup bonus coins
        walletBalance: 0,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
    }

    const token = generateToken({ userId: user.id, phone: user.phone });
    return { user, token };
  }

  public static verifyPAN(userId: string, panNumber: string): User {
    const user = db.findUserById(userId);
    if (!user) {
      throw new Error('User account not found.');
    }

    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(panNumber.toUpperCase())) {
      throw new Error('Invalid PAN Number format. Example: ABCDE1234F');
    }

    user.panNumber = panNumber.toUpperCase();
    user.isKycVerified = true;
    return user;
  }

  public static completeKYC(userId: string, name: string, email: string): User {
    const user = db.findUserById(userId);
    if (!user) {
      throw new Error('User account not found.');
    }

    user.name = name;
    user.email = email;
    return user;
  }
}
