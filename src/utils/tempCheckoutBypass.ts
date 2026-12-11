/**
 * TEMPORARY CHECKOUT BYPASS
 *
 * Allows bypassing the Razorpay / Add New Card / Card OTP flow on
 * `MallCheckoutScreen` so post-checkout confirmation & order screens can be
 * designed and tested without card/gateway errors.
 *
 * Set `TEMP_BYPASS_CHECKOUT_CARD = false` (or remove references) before
 * production release.
 */
export const TEMP_BYPASS_CHECKOUT_CARD = true;

export interface TempBypassCard {
  id: string;
  razorpayTokenId?: string;
  name: string;
  bankName: string;
  last: string;
  cardNetwork: string;
  dueText?: string;
  cardHolderName?: string;
  expiryMonth?: string;
  expiryYear?: string;
}

/**
 * Creates a ready-to-select temporary card entry when bypassing `+ Add New Card`.
 */
export function createTempBypassCard(): TempBypassCard {
  return {
    id: 'card_temp_bypass_4242',
    name: 'HDFC Bank',
    bankName: 'HDFC Bank',
    last: '4242',
    cardNetwork: 'VISA',
    dueText: 'Bypass card • Ready to pay',
    cardHolderName: 'Cikka Test',
    expiryMonth: '12',
    expiryYear: '29',
  };
}

/**
 * Generates deterministic-format mock Razorpay order/payment IDs for `completeMallOrder`.
 */
export function createTempBypassPaymentResult(): {
  payment_id: string;
  order_id: string;
} {
  const stamp = Date.now().toString(36).toUpperCase();
  return {
    order_id: `ORD_BYPASS_${stamp}`,
    payment_id: `PAY_BYPASS_${stamp}`,
  };
}

/**
 * Resolves a safe payable total even when the backend quote hasn't settled yet.
 */
export function getTempBypassTotal(
  quoteTotal: number,
  itemsList: Array<{ price?: number; qty?: number }>
): number {
  if (Number.isFinite(quoteTotal) && quoteTotal > 0) {
    return quoteTotal;
  }
  const fallback = (itemsList || []).reduce((sum, item) => {
    const price = Number(item?.price || 0);
    const qty = Number(item?.qty || 1);
    return sum + price * qty;
  }, 0);
  return Number.isFinite(fallback) && fallback > 0 ? fallback : 1;
}
