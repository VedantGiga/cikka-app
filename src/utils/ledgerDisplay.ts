/**
 * Client-side wallet & ledger display formatter.
 * Ensures historical DB records, cached entries, and new transactions use calm, subtle copy
 * without exposing vendor names ("Hubble"), full order/voucher IDs, or uppercase DB enums.
 */

export interface FormattedLedgerEntry {
  title: string;
  subtitleType: string;
}

const TX_TYPE_LABELS: Record<string, string> = {
  EARN_ORDER: 'Order Reward',
  EARN_CASHBACK: 'Cashback Credited',
  EARN_SIGNUP: 'Welcome Bonus',
  EARN_REFERRAL: 'Referral Bonus',
  EARN_ADMIN: 'Points Restored',
  REDEEM_REWARD: 'Reward Redeemed',
  CASHBACK_REDEEM: 'Cashback Applied',
  DEBIT_EXPIRY: 'Points Expired',
  DEBIT_REFUND: 'Return Adjustment',
  DEBIT_ADMIN: 'Balance Adjustment',
};

const ORDER_REF_SUFFIX_RE =
  /(?:\s*(?:for|to|of)?\s*(?:order|redemption|transaction|tx|ref)\s*#?:?\s*|\s*#\s*)(?:order_|hubble_ord_|ord-rw-|rdm-|vchr-)?[a-z0-9_-]{6,}/gi;

const LONG_OPAQUE_ID_RE =
  /\b(?:0[0-9a-hjkmnp-tv-z]{25}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?:order|hubble_ord)_[a-z0-9_-]+)\b/gi;

export function maskLedgerRef(ref?: string | null): string {
  const cleaned = (ref || '').trim();
  if (!cleaned) return 'Verified';
  if (cleaned.length <= 6) return cleaned;
  return `••••${cleaned.slice(-4)}`;
}

export function formatLedgerEntry(
  rawDescription?: string | null,
  txType?: string | null,
  isCredit?: boolean
): FormattedLedgerEntry {
  const raw = (rawDescription || '').trim();
  const normalizedType = (txType || '').toUpperCase();

  let title: string;
  let subtitleType = TX_TYPE_LABELS[normalizedType] || (isCredit ? 'Credited' : 'Redeemed');

  if (/hubble\s+(?:voucher|gift\s*card)/i.test(raw) || /voucher\s+purchase\s*:/i.test(raw)) {
    title = 'Brand Voucher Redeemed';
    subtitleType = 'Voucher Redeemed';
  } else if (/hubble\s+reversal|failed\s+hubble\s+voucher|voucher\s+points\s+restored/i.test(raw)) {
    title = 'Voucher Points Restored';
    subtitleType = 'Points Restored';
  } else if (/voucher$/i.test(raw) || /voucher redeemed/i.test(raw)) {
    title = raw.replace(/\(\s*₹[\d,]+(?:\.\d+)?\s*\)/g, '').trim() || 'Brand Voucher Redeemed';
    subtitleType = 'Voucher Redeemed';
  } else if (/^cikka\s+mall\s+ci\s+points/i.test(raw)) {
    title = 'Cikka Mall CI Points';
    subtitleType = 'Order Reward';
  } else if (/^cikka\s+mall\s+cashback/i.test(raw)) {
    title = 'Cikka Mall Cashback';
    subtitleType = 'Cashback Credited';
  } else if (/^cashback\s+discount\s+applied|^cashback\s+applied/i.test(raw)) {
    title = 'Cashback Applied';
    subtitleType = 'Checkout Discount';
  } else if (/^cikka\s+pay\s+cashback\s+for\s+/i.test(raw)) {
    title = 'Cikka Pay Cashback';
    subtitleType = raw.replace(/^cikka\s+pay\s+cashback\s+for\s+/i, '').trim() || 'Bill Payment';
  } else if (/^cikka\s+pay\s+ci\s+points\s+for\s+/i.test(raw)) {
    title = 'Cikka Pay CI Points';
    subtitleType = raw.replace(/^cikka\s+pay\s+ci\s+points\s+for\s+/i, '').trim() || 'Bill Payment';
  } else if (/^rewards\s+store\s+redemption\s*:/i.test(raw)) {
    title = raw.replace(/^rewards\s+store\s+redemption\s*:\s*/i, '').trim() || 'Rewards Store Order';
    subtitleType = 'Reward Redeemed';
  } else if (/^withdrawal\s+of\s+/i.test(raw)) {
    title = normalizedType === 'CASHBACK_REDEEM' ? 'Cashback Withdrawal' : 'CI Points Redemption';
  } else if (/rate\s+cikka/i.test(raw)) {
    title = 'Rate Cikka Bonus';
    subtitleType = 'App Rating Reward';
  } else if (raw) {
    title = raw
      .replace(/\bhubble\b/gi, 'Brand')
      .replace(ORDER_REF_SUFFIX_RE, '')
      .replace(LONG_OPAQUE_ID_RE, '')
      .replace(/\(\s*ref\s*:[^)]*\)/gi, '')
      .replace(/\(\s*₹[\d,]+(?:\.\d+)?\s*\)/g, '')
      .replace(/[:•-]\s*$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  } else {
    title = isCredit ? 'Wallet Credit' : 'Wallet Debit';
  }

  if (!title) {
    title = isCredit ? 'Wallet Credit' : 'Wallet Debit';
  }

  return { title, subtitleType };
}

