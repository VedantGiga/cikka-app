import { apiRequest, isApiError } from '../api/client';

/**
 * Cart + shipping snapshot sent with POST /payment/create-order (and /payment/pay-with-card).
 * The backend stores it with the Razorpay order so it can fulfil the purchase from the
 * `payment.captured` webhook even if the app is closed before verify-payment is called.
 * Field names match the backend's MALL_SNAPSHOT_FIELDS.
 */
export interface MallOrderSnapshot {
  items?: any[];
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  delivery_address?: string;
  pincode?: string;
  city?: string;
  delivery_option?: 'standard' | 'express';
  is_express?: boolean;
  carrier_name?: string;
}

export interface RazorpayPaymentParams {
  /** Amount in INR (Rupees), e.g., 2999 for ₹2,999 */
  amount: number;
  productName?: string;
  description?: string;
  userPhone?: string;
  userName?: string;
  userEmail?: string;
  /** Cart and shipping details for webhook fulfilment of Mall purchases. */
  snapshot?: MallOrderSnapshot;
}

export interface RazorpayPaymentSuccessResult {
  success: boolean;
  verified: boolean;
  payment_id: string;
  order_id: string;
  /** True when the payment is confirmed but the backend is still placing the order. */
  processing?: boolean;
  /** Raw verify-payment response (processed_orders, cashback_earned, ...). */
  response?: any;
}

/** Message shown while the backend is still placing an order for a confirmed payment (HTTP 202). */
export const PAYMENT_CONFIRMING_MESSAGE = 'Confirming your payment…';

/** Strip undefined/empty values so the backend only snapshots what we actually know. */
export const compactSnapshot = (snapshot?: MallOrderSnapshot): MallOrderSnapshot => {
  const out: Record<string, any> = {};
  if (!snapshot) return out;
  for (const [key, value] of Object.entries(snapshot)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out as MallOrderSnapshot;
};

/**
 * Turn a payment API error into a message for the buyer. Covers the verify-payment,
 * verify-card-otp, pay-with-card and rewards responses (400 with `code`, 401, 402, 403).
 */
export const describePaymentError = (err: unknown, fallback = 'Payment could not be completed. Please try again.'): string => {
  if (isApiError(err)) {
    const code = err.code;
    if (err.status === 401) return 'Please sign in to continue with your payment.';
    if (err.status === 403 || code === 'WRONG_USER') return 'This payment belongs to another account. Please sign in with the account you paid from.';
    if (err.status === 402 || code === 'PAYMENT_NOT_CAPTURED') {
      return 'Your payment was not completed, so no order was placed. If money was debited, it will be refunded to you automatically.';
    }
    switch (code) {
      case 'AMOUNT_MISMATCH':
        return 'The amount paid does not match this order. If money was debited, it will be refunded. Please try again.';
      case 'ORDER_MISMATCH':
      case 'WRONG_CHECKOUT':
      case 'UNKNOWN_ORDER':
        return 'This payment does not match this checkout. Please start the payment again.';
      case 'PAYMENT_NOT_FOUND':
        return 'We could not find this payment with Razorpay. Please try again.';
      default:
        break;
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * POST a payment verification (verify-payment, verify-card-otp, confirm-redemption) and settle it:
 * - 200 → resolved, including `duplicate: true` (the order already exists, treat as success).
 * - 202 `{ processing: true }` → the payment is confirmed and the order is being placed; we call
 *   `onProcessing` and ask again a few times. Re-sending verify is safe: the backend fulfils
 *   each Razorpay order at most once and returns the stored result afterwards.
 *   If it is still processing after the last attempt, the 202 body is returned (`processing: true`).
 * - Network errors / timeouts are retried the same way (the server may still be working on it).
 * - HTTP errors (400 with `code`, 401, 402, 403) are thrown as ApiError; use describePaymentError.
 */
export const verifyPaymentWithRetry = async <T = any>(
  endpoint: string,
  body: Record<string, any>,
  opts: { onProcessing?: () => void; attempts?: number; delayMs?: number } = {}
): Promise<T & { processing?: boolean; duplicate?: boolean }> => {
  const attempts = opts.attempts ?? 5;
  const delayMs = opts.delayMs ?? 2500;
  let lastResponse: any = null;
  let lastNetworkError: unknown = null;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await apiRequest<any>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
        // Verification captures the payment and places the order; give it time.
        timeoutMs: 30000,
      });
      if (!res?.processing) return res;
      lastResponse = res;
      lastNetworkError = null;
      opts.onProcessing?.();
    } catch (err) {
      if (isApiError(err)) throw err;
      lastNetworkError = err;
      opts.onProcessing?.();
    }
    if (attempt < attempts) await wait(delayMs);
  }

  if (lastResponse) return lastResponse;
  throw new Error(
    'We could not confirm your payment yet. If money was debited, your order will still be placed — please check your orders in a few minutes before paying again.' +
      (lastNetworkError instanceof Error && lastNetworkError.message ? ` (${lastNetworkError.message})` : '')
  );
};

const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !document.body) {
      resolve(false);
      return;
    }
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      resolve(true);
      return;
    }

    try {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    } catch {
      resolve(false);
    }
  });
};

/**
 * Initiates Razorpay Standard Checkout in a browser (Expo web).
 *
 * On iOS/Android there is no `document`, so Checkout cannot be opened from a plain function:
 * render `<RazorpayModal>` instead, which hosts checkout.js in a WebView. This function throws
 * rather than pretending the buyer paid.
 */
export const processRazorpayPayment = async (
  params: RazorpayPaymentParams
): Promise<RazorpayPaymentSuccessResult> => {
  const amountInPaise = Math.round(params.amount * 100);

  if (amountInPaise < 100) {
    throw new Error('Minimum order amount must be at least ₹1.00');
  }

  if (typeof document === 'undefined') {
    throw new Error('Razorpay Checkout is not available here. Please use the in-app payment screen to pay.');
  }

  const isScriptLoaded = await loadRazorpayScript();
  if (!isScriptLoaded || typeof window === 'undefined' || !(window as any).Razorpay) {
    throw new Error('Could not load Razorpay Checkout. Please check your connection and try again.');
  }

  // 1. Create Razorpay order on Cikka Backend, with the cart/shipping snapshot for webhook fulfilment
  const orderResult = await apiRequest('/payment/create-order', {
    method: 'POST',
    body: JSON.stringify({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `mall_rcpt_${Date.now()}`,
      ...compactSnapshot(params.snapshot),
    }),
  });

  if (!orderResult || !orderResult.success || !orderResult.order_id) {
    throw new Error(orderResult?.error || 'Failed to generate Razorpay payment order');
  }

  const keyId = orderResult.key_id || process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '';
  if (!keyId) {
    throw new Error('Payment gateway is not configured. Please try again later.');
  }

  // 2. Open Web Standard Checkout
  return new Promise((resolve, reject) => {
    const options = {
      key: keyId,
      amount: orderResult.amount,
      currency: orderResult.currency || 'INR',
      name: params.productName || 'Cikka Mall',
      description: params.description || 'Shopping Order Payment',
      order_id: orderResult.order_id,
      prefill: {
        contact: params.userPhone || '',
        name: params.userName || '',
        email: params.userEmail || '',
      },
      theme: {
        color: '#7C3AED',
      },
      handler: async function (response: any) {
        try {
          // 3. Verify signature + capture on backend (retries while the order is being placed)
          const verifyRes = await verifyPaymentWithRetry('/payment/verify-payment', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            ...compactSnapshot(params.snapshot),
          });

          if (verifyRes && verifyRes.success && verifyRes.verified) {
            resolve({
              success: true,
              verified: true,
              processing: Boolean(verifyRes.processing),
              payment_id: response.razorpay_payment_id,
              order_id: response.razorpay_order_id,
              response: verifyRes,
            });
          } else {
            reject(new Error(verifyRes?.error || 'Payment signature verification failed'));
          }
        } catch (err: any) {
          reject(new Error(describePaymentError(err, 'Verification endpoint error')));
        }
      },
      modal: {
        ondismiss: function () {
          reject(new Error('Payment cancelled by user'));
        },
      },
    };

    const rzp = new (window as any).Razorpay(options);
    rzp.on('payment.failed', function (res: any) {
      reject(new Error(res.error?.description || 'Payment processing failed'));
    });
    rzp.open();
  });
};
