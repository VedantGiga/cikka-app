import { Request, Response } from "express";
import { razorpayService } from "../services/razorpay.service";
import { asyncHandler } from "../utils/asyncHandler";

export const createRazorpayOrder = asyncHandler(async (req: Request, res: Response) => {
  const { amount, currency, receipt, notes } = req.body;

  if (amount === undefined || amount === null || typeof amount !== "number") {
    res.status(400).json({
      success: false,
      error: "Amount is required and must be a number in paise (min 100 paise = ₹1)",
    });
    return;
  }

  if (amount < 100) {
    res.status(400).json({
      success: false,
      error: "Minimum payment amount is 100 paise (₹1.00)",
    });
    return;
  }

  try {
    const orderResult = await razorpayService.createOrder({
      amount,
      currency: currency || "INR",
      receipt,
      notes,
    });

    res.status(200).json({
      success: true,
      ...orderResult,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || "Failed to create Razorpay order",
    });
  }
});

export const verifyRazorpayPayment = asyncHandler(async (req: Request, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    res.status(400).json({
      success: false,
      error: "Missing required payment verification parameters: razorpay_order_id, razorpay_payment_id, razorpay_signature",
    });
    return;
  }

  const isValid = razorpayService.verifyPaymentSignature(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature
  );

  if (!isValid) {
    res.status(400).json({
      success: false,
      verified: false,
      error: "Payment verification failed: Invalid Razorpay signature mismatch",
    });
    return;
  }

  res.status(200).json({
    success: true,
    verified: true,
    message: "Payment verified successfully",
    payment_id: razorpay_payment_id,
    order_id: razorpay_order_id,
  });
});
