import { apiRequest, isApiError } from '../api/client';

/**
 * Shipping details sent with POST /payment/create-order and /payment/pay-with-card.
 * The backend prices the cart itself (items + quote) and stores these with the Razorpay order
 * so it can fulfil the purchase from the `payment.captured` webhook even if the app is closed
 * before verify-payment is called. Field names match the backend's shipping fields.
 */
export interface MallOrderSnapshot {
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  delivery_address?: string;
  pincode?: string;
  city?: string;
  state?: string;
  delivery_option?: 'standard';
  carrier_name?: string;
}

/**
 * A Razorpay order created by the backend (create-order, pay-with-card, initiate-redemption).
 * `amount` is in paise, exactly as the backend returned it.
 */
export interface RazorpayOrderInfo {
  order_id: string;
  key_id: string;
  amount: number;
  currency?: string;
  /** Razorpay customer of the signed-in buyer: Checkout shows and saves their cards. */
  customer_id?: string | null;
  /** Saved card token chosen in the app (pay-with-card). */
  token_id?: string | null;
}

/** What Checkout shows: merchant line, description and the buyer's prefilled details. */
export interface CheckoutDisplay {
  name?: string;
  description?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  /** Open on the card tab (saved-card payments). */
  preferCard?: boolean;
  /** Only UPI and cards (C-Cart ₹11.79 fee). The server also rejects and refunds other methods. */
  upiAndCardOnly?: boolean;
}

export interface CheckoutSuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

/**
 * Razorpay Checkout options, shared by the native SDK, the WebView and the browser.
 * With `customer_id` and `save: 1` Checkout lists the buyer's saved cards and offers to save a
 * new one (Razorpay tokenises it; the app never sees card numbers).
 */
export const buildCheckoutOptions = (order: RazorpayOrderInfo, display: CheckoutDisplay = {}): Record<string, any> => {
  const options: Record<string, any> = {
    key: order.key_id,
    amount: Number(order.amount),
    currency: order.currency || 'INR',
    name: display.name !== undefined ? display.name : ' ',
    description: display.description || 'Order Payment',
    order_id: order.order_id,
    prefill: {
      contact: display.userPhone || '',
      name: display.userName || '',
      email: display.userEmail || '',
      ...(display.preferCard ? { method: 'card' } : {}),
    },
    hidden: {
      contact: true,
      email: true,
    },
    readonly: {
      contact: true,
      email: true,
    },
    theme: { color: '#7C3AED', hide_topbar: true },
  };
  if (display.upiAndCardOnly) {
    options.config = {
      display: {
        hide: [{ method: 'netbanking' }, { method: 'wallet' }, { method: 'paylater' }, { method: 'emi' }, { method: 'cardless_emi' }],
        preferences: { show_default_blocks: true },
      },
    };
  }
  if (order.customer_id) {
    options.customer_id = order.customer_id;
    options.save = 1;
    options.remember_customer = false;
  }
  if (order.token_id) {
    options.token = order.token_id;
  }
  return options;
};

/** Native SDK error: `{ code, description }`; description is sometimes a JSON string. */
const nativeErrorDescription = (err: any): string => {
  const raw = err?.description ?? err?.message ?? '';
  if (typeof raw === 'string' && raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      return parsed?.error?.description || parsed?.description || raw;
    } catch {
      return raw;
    }
  }
  return typeof raw === 'string' ? raw : '';
};

/**
 * True when the buyer closed native Checkout. Android reports code 0 (PAYMENT_CANCELED),
 * iOS code 2; both say "cancelled" in the description.
 */
export const isNativeCheckoutCancel = (err: any): boolean => {
  const code = Number(err?.code);
  const desc = nativeErrorDescription(err).toLowerCase();
  return code === 0 || code === 2 || desc.includes('cancel');
};

export const nativeCheckoutErrorMessage = (err: any): string =>
  nativeErrorDescription(err) || 'Payment could not be completed. Please try again.';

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

/** ₹ amount for messages, from paise. */
const rupeesFromPaise = (paise: unknown): string | null => {
  const n = Number(paise);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `₹${(n / 100).toLocaleString('en-IN', { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

/**
 * Verify answered 409 `{ refunded: true, refund_id }`: the payment was taken but the order could
 * not be placed in full (out of stock, product withdrawn, exchange no longer allowed…), so the
 * whole payment was refunded.
 */
export const isRefundedPaymentError = (err: unknown): boolean =>
  isApiError(err) && err.status === 409 && err.body?.refunded === true;

export const refundedPaymentMessage = (err: unknown): string => {
  const body = isApiError(err) ? err.body : null;
  const amount = rupeesFromPaise(body?.amount_refunded_paise);
  return `We couldn't complete your order, your payment${amount ? ` of ${amount}` : ''} has been refunded.`;
};

/**
 * Turn a payment API error into a message for the buyer. Covers the create-order, pay-with-card,
 * verify-payment, verify-card-otp and rewards responses (400/404/409 with `code`, 401, 402, 403).
 */
export const describePaymentError = (err: unknown, fallback = 'Payment could not be completed. Please try again.'): string => {
  if (isApiError(err)) {
    const code = err.code;
    if (isRefundedPaymentError(err)) return refundedPaymentMessage(err);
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
      case 'CARD_NOT_FOUND':
        return 'That saved card is no longer on your account. Please choose another card.';
      case 'UNDERPAID':
        return 'The amount paid was less than the order total, so the order was not placed. If money was debited it will be refunded. Please try again.';
      case 'QUOTE_MISMATCH':
      case 'AMOUNT_QUOTE_MISMATCH':
      case 'QUOTE_EXPIRED':
        return 'The price changed while you were paying. Please review the updated total and try again.';
      case 'ITEMS_REQUIRED':
      case 'CART_REQUIRED':
        return 'We could not read the items in your bag. Please go back to your bag and try again.';
      case 'PRODUCT_UNAVAILABLE':
        return 'An item is no longer available. Please remove it and try again.';
      case 'PRODUCT_WEIGHT_MISSING':
        return 'This item cannot be shipped right now. Please try again later.';
      case 'PHONE_REQUIRED':
        return 'Please add a valid mobile number to your profile or delivery address to continue.';
      case 'PRICE_CHANGED':
        return 'The price has changed. Please review the new total and confirm again.';
      case 'NO_PAYMENT_REQUIRED':
        return 'There is nothing to pay for this order.';
      case 'AMOUNT_TOO_SMALL':
        return 'The minimum payable amount is ₹1.';
      case 'INSUFFICIENT_POINTS': {
        const shortfall = Number(err.body?.shortfall);
        return Number.isFinite(shortfall) && shortfall > 0
          ? `You need ${shortfall.toLocaleString('en-IN')} more CI Points to redeem this reward.`
          : "You don't have enough CI Points to redeem this reward.";
      }
      case 'UNKNOWN_PRODUCT':
        return 'This item is no longer available.';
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
