import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { AUTH_ERRORS } from "../constants/errors";
import { ONBOARDING_STATUS } from "../constants/status";
import { otpService } from "../external";
import { generateOtp, hashPassword, isOtpValid } from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";
import { signToken } from "../utils/jwt";
import { normalizePhone } from "../utils/phone";

// ==========================================
// SIGNUP FLOW (5 Steps)
// ==========================================

export const signupSendPhoneOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: phoneRaw } = req.body;
  if (!phoneRaw) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_REQUIRED });
    return;
  }

  const { phone, countryCode, phoneNumber } = normalizePhone(phoneRaw);

  const existingSeller = await prisma.seller.findUnique({ where: { phone } });
  if (existingSeller && existingSeller.onboardingStatus !== ONBOARDING_STATUS.INCOMPLETE && existingSeller.phoneVerified) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_ALREADY_EXISTS });
    return;
  }

  const otp = generateOtp(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

  await prisma.seller.upsert({
    where: { phone },
    update: {
      countryCode,
      phoneNumber,
      phoneOtpCode: otp,
      phoneOtpExpiresAt: expiresAt,
    },
    create: {
      phone,
      countryCode,
      phoneNumber,
      phoneOtpCode: otp,
      phoneOtpExpiresAt: expiresAt,
      onboardingStatus: ONBOARDING_STATUS.INCOMPLETE,
    },
  });

  await otpService.sendSms(phone, otp);
  res.json({ message: "OTP sent" });
});

export const signupVerifyPhoneOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: phoneRaw, otp } = req.body;
  if (!phoneRaw || !otp) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_AND_OTP_REQUIRED });
    return;
  }

  const { phone } = normalizePhone(phoneRaw);

  const seller = await prisma.seller.findUnique({ where: { phone } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  if (!isOtpValid(seller.phoneOtpCode, otp, seller.phoneOtpExpiresAt)) {
    res.status(400).json({ error: AUTH_ERRORS.INVALID_OTP });
    return;
  }

  const updatedSeller = await prisma.seller.update({
    where: { phone },
    data: {
      phoneVerified: true,
      phoneOtpCode: null,
      phoneOtpExpiresAt: null,
    },
  });

  const signupToken = signToken(updatedSeller.id, "1h");
  res.json({ message: "Phone verified", signupToken });
});

export const signupSendEmailOtp = asyncHandler(async (req: Request, res: Response) => {
  const sellerId = req.seller!.id;
  const { email } = req.body;

  if (!email) {
    res.status(400).json({ error: AUTH_ERRORS.EMAIL_REQUIRED });
    return;
  }

  const existing = await prisma.seller.findUnique({ where: { email } });
  if (existing && existing.id !== sellerId) {
    res.status(400).json({ error: AUTH_ERRORS.EMAIL_ALREADY_EXISTS });
    return;
  }

  const seller = await prisma.seller.findUnique({ where: { id: sellerId } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  const otp = generateOtp(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.seller.update({
    where: { id: sellerId },
    data: {
      email,
      emailOtpCode: otp,
      emailOtpExpiresAt: expiresAt,
    },
  });

  await otpService.sendEmail(email, otp);
  res.json({ message: "OTP sent to email" });
});

export const signupVerifyEmailOtp = asyncHandler(async (req: Request, res: Response) => {
  const sellerId = req.seller!.id;
  const { email, otp } = req.body;

  const seller = await prisma.seller.findUnique({ where: { id: sellerId } });
  if (!seller || seller.email !== email) {
    res.status(400).json({ error: AUTH_ERRORS.EMAIL_ALREADY_EXISTS });
    return;
  }

  if (!isOtpValid(seller.emailOtpCode, otp, seller.emailOtpExpiresAt)) {
    res.status(400).json({ error: AUTH_ERRORS.INVALID_OTP });
    return;
  }

  await prisma.seller.update({
    where: { id: sellerId },
    data: {
      emailVerified: true,
      emailOtpCode: null,
      emailOtpExpiresAt: null,
    },
  });

  res.json({ message: "Email verified" });
});

export const signupSetPassword = asyncHandler(async (req: Request, res: Response) => {
  const sellerId = req.seller!.id;
  const { password } = req.body;

  if (!password) {
    res.status(400).json({ error: AUTH_ERRORS.PASSWORD_REQUIRED });
    return;
  }

  const seller = await prisma.seller.findUnique({ where: { id: sellerId } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  const hash = await hashPassword(password);
  const updatedSeller = await prisma.seller.update({
    where: { id: sellerId },
    data: {
      passwordHash: hash,
    },
  });

  const token = signToken(updatedSeller.id);
  res.json({
    token,
    seller: {
      id: updatedSeller.id,
      phone: updatedSeller.phone,
      countryCode: updatedSeller.countryCode,
      phoneNumber: updatedSeller.phoneNumber,
      email: updatedSeller.email,
      onboardingStatus: updatedSeller.onboardingStatus,
    },
  });
});

// ==========================================
// SIGNIN FLOW (Phone OTP)
// ==========================================

export const signinSendOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: phoneRaw } = req.body;
  if (!phoneRaw) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_REQUIRED });
    return;
  }

  const { phone, countryCode, phoneNumber } = normalizePhone(phoneRaw);

  const otp = generateOtp(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.seller.upsert({
    where: { phone },
    update: {
      countryCode,
      phoneNumber,
      phoneOtpCode: otp,
      phoneOtpExpiresAt: expiresAt,
    },
    create: {
      phone,
      countryCode,
      phoneNumber,
      phoneOtpCode: otp,
      phoneOtpExpiresAt: expiresAt,
      onboardingStatus: ONBOARDING_STATUS.INCOMPLETE,
    },
  });

  await otpService.sendSms(phone, otp);
  res.json({ message: "OTP sent" });
});

export const signinVerifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: phoneRaw, otp } = req.body;
  if (!phoneRaw || !otp) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_AND_OTP_REQUIRED });
    return;
  }

  const { phone } = normalizePhone(phoneRaw);

  const seller = await prisma.seller.findUnique({ where: { phone } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  if (!isOtpValid(seller.phoneOtpCode, otp, seller.phoneOtpExpiresAt)) {
    res.status(401).json({ error: AUTH_ERRORS.INVALID_OTP });
    return;
  }

  const updatedSeller = await prisma.seller.update({
    where: { phone },
    data: {
      phoneOtpCode: null,
      phoneOtpExpiresAt: null,
    },
  });

  const token = signToken(updatedSeller.id);
  res.json({
    token,
    seller: {
      id: updatedSeller.id,
      phone: updatedSeller.phone,
      countryCode: updatedSeller.countryCode,
      phoneNumber: updatedSeller.phoneNumber,
      email: updatedSeller.email,
      businessName: updatedSeller.businessName,
      kycVerified: updatedSeller.kycVerified,
      onboardingStatus: updatedSeller.onboardingStatus,
    },
  });
});

export const resendSellerOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: phoneRaw, retryType = "text", purpose = "signin" } = req.body;
  if (!phoneRaw) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_REQUIRED });
    return;
  }

  const { phone, countryCode, phoneNumber } = normalizePhone(phoneRaw);

  const seller = await prisma.seller.findUnique({ where: { phone } });
  if (!seller && purpose !== "signup") {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  const otp = generateOtp(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  const updateData =
    purpose === "reset"
      ? { resetOtpCode: otp, resetOtpExpiresAt: expiresAt }
      : { phoneOtpCode: otp, phoneOtpExpiresAt: expiresAt };

  await prisma.seller.upsert({
    where: { phone },
    update: {
      countryCode,
      phoneNumber,
      ...updateData,
    },
    create: {
      phone,
      countryCode,
      phoneNumber,
      ...updateData,
      onboardingStatus: ONBOARDING_STATUS.INCOMPLETE,
    },
  });

  const resendResult = await otpService.resendSms(phone, retryType as "text" | "voice");
  res.json({ message: resendResult.message || "OTP resent successfully" });
});

// ==========================================
// FORGOT PASSWORD FLOW
// ==========================================

export const forgotPasswordSendOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: phoneRaw } = req.body;
  if (!phoneRaw) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_REQUIRED });
    return;
  }

  const { phone, countryCode, phoneNumber } = normalizePhone(phoneRaw);

  const seller = await prisma.seller.findUnique({ where: { phone } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  const otp = generateOtp(6);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.seller.update({
    where: { phone },
    data: {
      countryCode,
      phoneNumber,
      resetOtpCode: otp,
      resetOtpExpiresAt: expiresAt,
    },
  });

  await otpService.sendSms(phone, otp);
  res.json({ message: "OTP sent" });
});

export const forgotPasswordVerifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { phone: phoneRaw, otp } = req.body;
  if (!phoneRaw || !otp) {
    res.status(400).json({ error: AUTH_ERRORS.PHONE_AND_OTP_REQUIRED });
    return;
  }

  const { phone } = normalizePhone(phoneRaw);

  const seller = await prisma.seller.findUnique({ where: { phone } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  if (!isOtpValid(seller.resetOtpCode, otp, seller.resetOtpExpiresAt)) {
    res.status(400).json({ error: AUTH_ERRORS.INVALID_OTP });
    return;
  }

  const updatedSeller = await prisma.seller.update({
    where: { phone },
    data: {
      resetOtpCode: null,
      resetOtpExpiresAt: null,
    },
  });

  const resetToken = signToken(updatedSeller.id, "15m");
  res.json({ message: "OTP verified", resetToken });
});

export const forgotPasswordReset = asyncHandler(async (req: Request, res: Response) => {
  const sellerId = req.seller!.id;
  const { password } = req.body;

  if (!password) {
    res.status(400).json({ error: AUTH_ERRORS.PASSWORD_REQUIRED });
    return;
  }

  const seller = await prisma.seller.findUnique({ where: { id: sellerId } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  const hash = await hashPassword(password);
  await prisma.seller.update({
    where: { id: sellerId },
    data: {
      passwordHash: hash,
    },
  });

  res.json({ message: "Password reset successfully" });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const seller = await prisma.seller.findUnique({ where: { id: req.seller!.id } });
  if (!seller) {
    res.status(404).json({ error: AUTH_ERRORS.SELLER_NOT_FOUND });
    return;
  }

  res.json({
    id: seller.id,
    phone: seller.phone,
    countryCode: seller.countryCode,
    phoneNumber: seller.phoneNumber,
    email: seller.email,
    businessName: seller.businessName,
    kycVerified: seller.kycVerified,
    onboardingStatus: seller.onboardingStatus,
  });
});
