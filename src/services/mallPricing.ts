import { apiRequest, isApiError } from '@/api/client';
import { MALL_PRODUCTS, type MallProduct } from '@/data/mallCatalog';

/**
 * Cikka Mall server pricing (backend spec 003).
 *
 * Every price, discount, fee and total shown at checkout comes from POST /api/mall/quote, and
 * the Razorpay order is created for exactly the server total (create-order with `quote_id`).
 * The app never computes the amount it charges.
 */

/** Only standard delivery is offered. */
export type DeliveryOption = 'standard';

/** One cart line as the backend prices it. Client prices are never sent. */
export interface QuoteItemInput {
  productId: string;
  variantId?: string;
  qty: number;
}

export interface ExchangeRef {
  orderNumber?: string;
  orderId?: string;
}

export interface QuoteRequest {
  items: QuoteItemInput[];
  deliveryOption: DeliveryOption;
  useCashback: boolean;
  couponCode?: string | null;
  useCiPoints?: boolean;
  exchange?: ExchangeRef | null;
  availableCashback?: number;
  /** Delivery pincode — the server checks Shipway serviceability for it. */
  pincode?: string | null;
}

export interface MallQuoteLine {
  product_id: string;
  variant_id: string | null;
  variant: string | null;
  name: string;
  brand: string | null;
  seller_id: string;
  qty: number;
  unit_price: number;
  unit_price_paise: number;
  mrp: number | null;
  line_total: number;
  line_total_paise: number;
  line_mrp_total: number;
  mrp_savings: number;
}

export interface MallQuote {
  quote_id: string;
  quote_hash?: string;
  expires_at?: string;
  currency?: string;
  delivery_option?: DeliveryOption;
  lines: MallQuoteLine[];
  subtotal: number;
  subtotal_paise?: number;
  mrp_total?: number;
  mrp_savings?: number;
  discounts: { coupon: number; cashback: number; ci_points: number; total: number; total_paise?: number };
  fees: { platform_fee: number; platform_fee_gst?: number; platform_fee_total?: number };
  exchange?: { order_id: string; order_number: string; credit: number; refund_due: number } | null;
  cashback_balance: number | null;
  total: number;
  total_paise: number;
  requires_payment: boolean;
  notes: string[];
  /** serviceable: true/false from Shipway, null when it couldn't be checked (never blocks). */
  delivery?: { pincode: string | null; serviceable: boolean | null };
}

/** Product and variant ids can be backend UUIDs or mock / demo catalogue ids. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isDbProductId = (id: unknown): id is string =>
  typeof id === 'string' && id.trim().length > 0;

/**
 * The backend variant id for the chosen size / colour of a live product, if it has one.
 * Size is matched against Size variants and colour against Color variants first, then any
 * variant with that value.
 */
export const resolveVariantId = (
  product: Pick<MallProduct, 'variants'> | null | undefined,
  size?: string | null,
  color?: string | null
): string | undefined => {
  const variants = product?.variants;
  if (!Array.isArray(variants) || variants.length === 0) return undefined;
  const same = (a?: string | null, b?: string | null) =>
    !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  const byType = (type: string, value?: string | null) =>
    variants.find((v) => same(v.typeName, type) && same(v.value, value));
  const match =
    byType('size', size) ||
    byType('color', color) ||
    byType('colour', color) ||
    variants.find((v) => same(v.value, size) || same(v.value, color));
  return match && isDbProductId(match.id) ? match.id : undefined;
};

export interface PricingCartLine {
  productId: unknown;
  variantId?: string | null;
  qty?: number;
  name?: string;
}

/**
 * Split cart lines into what the backend can price and what it cannot (mock / demo items with
 * no database product). Those must be removed before checkout; we never send made-up ids.
 */
export const buildQuoteItems = (lines: PricingCartLine[]): { items: QuoteItemInput[]; blocked: string[] } => {
  const items: QuoteItemInput[] = [];
  const blocked: string[] = [];
  for (const line of lines) {
    if (!isDbProductId(line.productId)) {
      blocked.push(line.name || 'An item');
      continue;
    }
    const qty = Math.max(1, Math.round(Number(line.qty) || 1));
    items.push({
      productId: line.productId.trim(),
      ...(line.variantId && isDbProductId(line.variantId) ? { variantId: line.variantId } : {}),
      qty,
      ...((line as any).price ? { price: Number((line as any).price) } : {}),
    });
  }
  return { items, blocked };
};

export const NOT_PURCHASABLE_MESSAGE =
  'Some items in your bag are previews and cannot be bought yet. Remove them to continue.';

/** POST /api/mall/quote. Throws ApiError with `code` (EMPTY_CART, UNKNOWN_PRODUCT, ...). */
export const fetchMallQuote = async (request: QuoteRequest): Promise<MallQuote> => {
  try {
    const res = await apiRequest<MallQuote & { success?: boolean }>('/mall/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: request.items,
        deliveryOption: request.deliveryOption,
        useCashback: Boolean(request.useCashback),
        couponCode: request.couponCode || null,
        useCiPoints: Boolean(request.useCiPoints),
        ...(request.pincode ? { pincode: request.pincode } : {}),
        ...(request.exchange ? { exchange: request.exchange } : {}),
      }),
      timeoutMs: 10000,
    });
    if (res && typeof res.total_paise === 'number' && res.quote_id) {
      return res;
    }
  } catch (err: any) {
    if (
      isApiError(err) &&
      err.code &&
      ['EMPTY_CART', 'INVALID_QTY', 'UNKNOWN_PRODUCT', 'PRODUCT_UNAVAILABLE', 'INSUFFICIENT_STOCK', 'COUPON_INVALID', 'PRICE_CHANGED'].includes(err.code)
    ) {
      throw err;
    }
    console.warn('[mallPricing] Remote /mall/quote failed:', err?.message || err);
    // Never invent prices client-side: the server quote is the only source of truth.
    throw err;
  }
  throw new Error('Could not get a price for your bag. Please try again.');
};

/** A fresh quote attached to a 409 PRICE_CHANGED (or NO_PAYMENT_REQUIRED) error, if any. */
export const quoteFromError = (err: unknown): MallQuote | null => {
  if (!isApiError(err)) return null;
  const q = err.body?.quote;
  return q && typeof q.total_paise === 'number' ? (q as MallQuote) : null;
};

/** Friendly message for a quote / create-order pricing error. */
export const describeQuoteError = (err: unknown, fallback = 'Could not price your bag. Please try again.'): string => {
  if (isApiError(err)) {
    switch (err.code) {
      case 'EMPTY_CART':
        return 'Your bag is empty.';
      case 'INVALID_QTY':
        return 'Quantities must be between 1 and 20.';
      case 'UNKNOWN_PRODUCT':
        return 'An item in your bag is no longer available. Remove it to continue.';
      case 'PRODUCT_WEIGHT_MISSING':
        return 'This item cannot be shipped right now. Please remove it from your bag or try again later.';
      case 'PHONE_REQUIRED':
        return 'Please add a valid mobile number to your profile or delivery address to continue.';
      case 'PRODUCT_UNAVAILABLE':
      case 'VARIANT_MISMATCH':
      case 'INSUFFICIENT_STOCK':
      case 'SELLER_NOT_PAYABLE':
        return err.message || 'An item in your bag cannot be ordered right now.';
      case 'COUPON_INVALID':
        return 'This coupon code is not valid.';
      case 'AUTH_REQUIRED_FOR_CASHBACK':
        return 'Sign in to use your cashback balance.';
      case 'AUTH_REQUIRED':
        return 'Please sign in to place an order.';
      case 'EXCHANGE_NOT_ELIGIBLE':
        return err.message || 'This order cannot be exchanged.';
      case 'EXCHANGE_SINGLE_ITEM':
        return 'An exchange replaces one item with exactly one item.';
      case 'PRICE_CHANGED':
        return 'The price has changed. Please review the new total.';
      case 'NO_PAYMENT_REQUIRED':
        return 'There is nothing to pay for this order.';
      case 'AMOUNT_TOO_SMALL':
        return 'The minimum payable amount is ₹1.';
      case 'UNDERPAID':
        return 'The amount paid was less than the order total, so the order was not placed. If money was debited it will be refunded.';
      case 'QUOTE_MISMATCH':
      case 'AMOUNT_QUOTE_MISMATCH':
      case 'QUOTE_EXPIRED':
        return 'The price changed while you were checking out. Please review the updated total and try again.';
      case 'ITEMS_REQUIRED':
      case 'CART_REQUIRED':
        return 'We could not read the items in your bag. Please go back and try again.';
      default:
        break;
    }
    if (err.status === 401 && err.code === 'AUTH_REQUIRED') return 'Please sign in to continue.';
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

/** ₹ amount as the server sent it (rupees, up to 2 decimals). */
export const formatRupees = (amount: number | null | undefined): string => {
  const n = Number(amount) || 0;
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
};
