import { Router } from "express";
import { createRazorpayOrder, verifyRazorpayPayment } from "../controllers/payment.controller";

const router = Router();

// Endpoint 1: Create Razorpay Order
router.post("/create-order", createRazorpayOrder);

// Endpoint 2: Verify Payment Signature
router.post("/verify-payment", verifyRazorpayPayment);

export default router;
