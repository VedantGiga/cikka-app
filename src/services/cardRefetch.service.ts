import {
  fetchCardBill,
  type CardBill,
  type CardFetchEligibility,
  type CardFetchReason,
  type FetchCardBillResponse,
} from '@/api/billpay';
import { isApiError } from '@/api/client';
import { getBillerForBank } from '@/constants/bankBillerMap';
import { parseIndianBankDate } from '@/utils/dateParser';
import type { AppCardItem } from '@/context/CardContext';

/**
 * Cikka Pay card bill cache helpers.
 *
 * There is no manual fetch. BBPS / NPCI return one full bill cycle, so a bill is fetched when the card is added
 * (reason ADD_CARD) and then automatically by the server once per cycle (with the user's consent).
 * The last cycle's bill stays on screen until the new one arrives. Nothing here runs on app open, tab switch or purchases.
 */

const fmtRupees = (n: number): string =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** `${billerId}:${last4}` used by the backend to identify a card. */
export function cardKeyForCard(card: Pick<AppCardItem, 'last4' | 'bankType' | 'bankName' | 'name' | 'id'>): string | null {
  const last4 = (card.last4 || '').replace(/\D/g, '').slice(-4);
  if (!last4) return null;
  const biller = getBillerForBank(String(card.bankType || card.bankName || card.name || card.id));
  if (!biller?.billerId) return null;
  return `${biller.billerId}:${last4}`;
}

/** Parse an ISO (or date-only) string as a LOCAL calendar date (no timezone drift on date-only values). */
function parseIsoLocalDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Whole days from today to the card's due date (negative = overdue); null when unknown. */
export function daysUntilDue(
  card: Pick<AppCardItem, 'dueDateIso' | 'dueDay' | 'dueMonthIdx' | 'dueYear'> & { dueDate?: string }
): number | null {
  let target: Date | null = parseIsoLocalDate(card.dueDateIso);
  if (!target && typeof card.dueYear === 'number' && typeof card.dueMonthIdx === 'number' && typeof card.dueDay === 'number') {
    target = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
  }
  if (!target && card.dueDate) {
    target = parseIndianBankDate(card.dueDate);
  }
  if (!target || Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const t = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((t.getTime() - today.getTime()) / 86400000);
}

const DUE_UPCOMING_LABEL = 'Due upcoming';

/** Map a server CardBill to the fields stored on AppCardItem (incl. the legacy formatted strings). */
export function billToCardUpdates(bill: CardBill): Partial<AppCardItem> {
  const billAmount = Math.max(0, Number(bill.billAmount) || 0);
  const minDue = Math.max(0, Number(bill.minDue) || 0);
  const due = parseIsoLocalDate(bill.dueDate);
  const tmp: Pick<AppCardItem, 'dueDateIso' | 'dueDay' | 'dueMonthIdx' | 'dueYear'> = {
    dueDateIso: due ? (bill.dueDate || undefined) : undefined,
    dueDay: due ? due.getDate() : undefined,
    dueMonthIdx: due ? due.getMonth() : undefined,
    dueYear: due ? due.getFullYear() : undefined,
  };
  const diff = daysUntilDue(tmp);
  let dueText = DUE_UPCOMING_LABEL;
  if (billAmount === 0) dueText = DUE_UPCOMING_LABEL;
  else if (diff !== null) {
    if (diff > 1) dueText = `in ${diff} days`;
    else if (diff === 1) dueText = 'Due tomorrow';
    else if (diff === 0) dueText = 'Due today';
    else dueText = `${Math.abs(diff)} days overdue`;
  }
  const formatted = fmtRupees(billAmount);
  return {
    ...(bill.customerName ? { cardholder: bill.customerName.toUpperCase(), customerName: bill.customerName } : {}),
    billAmount,
    minDueAmount: minDue,
    dueAmount: formatted,
    balance: formatted,
    minDue: fmtRupees(minDue),
    dueDateIso: tmp.dueDateIso,
    dueDate: due ? due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '',
    dueDay: tmp.dueDay,
    dueMonthIdx: tmp.dueMonthIdx,
    dueYear: tmp.dueYear,
    dueText,
    billDate: bill.billDate || undefined,
    billNumber: bill.billNumber || undefined,
    lastFetchedAt: bill.lastFetchedAt,
    ...(bill.lastPaidAt ? { lastPaidAt: bill.lastPaidAt } : {}),
  };
}

export function eligibilityToCardUpdates(e?: CardFetchEligibility | null): Partial<AppCardItem> {
  if (!e) return {};
  return {
    canFetch: e.canFetch,
    fetchBlockReason: e.reason ?? undefined,
    lockedUntil: e.lockedUntil || undefined,
    nextFetchAt: e.nextFetchAt || undefined,
    fetchCount: e.fetchCount,
    fetchStep: e.step,
  };
}

export interface NewCardBillData {
  billAmount: string;
  minDue?: string;
  dueDate?: string;
  customerName?: string;
  billNumber?: string;
  billDate?: string;
}

export type AddCardFetchOutcome =
  /** `billData` undefined = the server has no bill for this card yet (e.g. cooldown after a failed earlier attempt). */
  | { ok: true; billData?: NewCardBillData; extra: Partial<AppCardItem>; cached: boolean }
  | { ok: false; reason: string; extra: Partial<AppCardItem> };

/**
 * Add-card bill fetch (reason ADD_CARD) through the counted server path: the backend enforces
 * the cycle rule, logs the Setu call (5:1 monitor) and caches the bill. Re-adding a card whose cache row
 * exists is answered from the cache, so remove + re-add cannot trigger extra Setu fetches.
 * `extra` carries the exact app card fields Fetch Due would set (amounts, due date, lastFetchedAt,
 * lockedUntil, eligibility ...) and is spread into addCard().
 */
export async function fetchBillForNewCard(params: {
  billerId: string;
  last4: string;
  mobileNumber?: string;
  /** User's consent to automatic once-per-cycle bill fetching. */
  autoFetchConsent?: boolean;
}): Promise<AddCardFetchOutcome> {
  const last4 = (params.last4 || '').replace(/\D/g, '').slice(-4);
  const cardKey = `${params.billerId}:${last4}`;
  const fromBill = (bill: CardBill, e: CardFetchEligibility | undefined, cached: boolean): AddCardFetchOutcome => {
    const extra: Partial<AppCardItem> = { ...billToCardUpdates(bill), ...eligibilityToCardUpdates(e) };
    return {
      ok: true,
      cached,
      extra,
      billData: {
        billAmount: Number(bill.billAmount || 0).toFixed(2),
        minDue: Number(bill.minDue || 0).toFixed(2),
        dueDate: bill.dueDate || undefined,
        customerName: bill.customerName || undefined,
        billNumber: bill.billNumber || undefined,
        billDate: bill.billDate || undefined,
      },
    };
  };
  try {
    const res = await fetchCardBill({
      billerId: params.billerId,
      last4,
      mobileNumber: params.mobileNumber || undefined,
      reason: 'ADD_CARD',
      cardKey,
      autoFetchConsent: params.autoFetchConsent === true,
    });
    if (res.bill) return fromBill(res.bill, res.eligibility, !!res.cached);
    const nowIso = new Date().toISOString();
    const parseTopAmt = (v?: string | number | null): number => {
      const n = parseFloat(String(v ?? '0').replace(/[₹,\s]/g, ''));
      return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
    };
    const isNoBillCode = (v?: string | null) =>
      Boolean(v && /no.?bill|no.?due|no.?outstanding|already.?paid|zero.?due|no.?amount.?due|bill.?not.?found/i.test(v));

    if (res.status === 'SUCCESS') {
      return fromBill(
        {
          billAmount: parseTopAmt(res.billAmount),
          minDue: parseTopAmt(res.minDue),
          dueDate: res.dueDate || null,
          billDate: res.billDate || null,
          billNumber: res.billNumber || null,
          customerName: res.customerName || null,
          lastFetchedAt: nowIso,
          lastPaidAt: null,
        },
        res.eligibility,
        !!res.cached
      );
    }
    if (res.status === 'NO_BILL_DUE' || isNoBillCode(res.code) || isNoBillCode(res.message)) {
      return fromBill(
        {
          billAmount: 0,
          minDue: 0,
          dueDate: null,
          billDate: null,
          billNumber: null,
          customerName: res.customerName || null,
          lastFetchedAt: nowIso,
          lastPaidAt: null,
        },
        res.eligibility,
        !!res.cached
      );
    }
    return { ok: false, reason: res.code || res.message || res.status || 'FAILED', extra: eligibilityToCardUpdates(res.eligibility) };
  } catch (err: any) {
    if (isApiError(err) && err.status === 429) {
      const body = (err.body || {}) as Partial<FetchCardBillResponse>;
      if (body.bill) return fromBill(body.bill, body.eligibility, true);
      return { ok: false, reason: body.code || 'FETCH_COOLDOWN', extra: eligibilityToCardUpdates(body.eligibility) };
    }
    return { ok: false, reason: (isApiError(err) && err.code) || err?.message || 'ERROR', extra: {} };
  }
}
