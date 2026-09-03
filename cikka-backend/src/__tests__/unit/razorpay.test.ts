import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import crypto from "crypto";
import app from "../../app";
import { razorpayService } from "../../services/razorpay.service";
import { config } from "../../config/env";

describe("Razorpay Integration Endpoints", () => {
  it("POST /api/create-order should validate minimum amount (< 100 paise)", async () => {
    const res = await request(app)
      .post("/api/create-order")
      .send({ amount: 50 }); // Less than 100 paise

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain("Minimum payment amount");
  });

  it("POST /api/create-order should create order with valid amount", async () => {
    // Mock razorpayService.createOrder to avoid live external API call during unit test
    const mockOrder = {
      order_id: "order_mock_12345",
      amount: 50000,
      currency: "INR",
      key_id: config.razorpayKeyId,
    };
    const spy = vi.spyOn(razorpayService, "createOrder").mockResolvedValueOnce(mockOrder);

    const res = await request(app)
      .post("/api/create-order")
      .send({ amount: 50000, currency: "INR" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.order_id).toBe("order_mock_12345");
    expect(res.body.amount).toBe(50000);
    expect(res.body.key_id).toBe(config.razorpayKeyId);

    spy.mockRestore();
  });

  it("POST /api/verify-payment should reject missing fields", async () => {
    const res = await request(app)
      .post("/api/verify-payment")
      .send({ razorpay_order_id: "order_123" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain("Missing required payment verification parameters");
  });

  it("POST /api/verify-payment should reject invalid signature", async () => {
    const res = await request(app).post("/api/verify-payment").send({
      razorpay_order_id: "order_123",
      razorpay_payment_id: "pay_123",
      razorpay_signature: "invalid_signature_hash",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.verified).toBe(false);
    expect(res.body.error).toContain("mismatch");
  });

  it("POST /api/verify-payment should verify valid HMAC SHA256 signature", async () => {
    const orderId = "order_test_999";
    const paymentId = "pay_test_888";
    const validSignature = crypto
      .createHmac("sha256", config.razorpayKeySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const res = await request(app).post("/api/verify-payment").send({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: validSignature,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.verified).toBe(true);
    expect(res.body.message).toBe("Payment verified successfully");
  });
});
