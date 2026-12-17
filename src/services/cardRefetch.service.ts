import {
  fetchCardBill,
  type CardBill,
  type CardFetchEligibility,
  type CardFetchReason,
  type FetchCardBillResponse,
} from '@/api/billpay';
import { isApiError } from '@/api/client';
import { getBillerForBank } from '@/constants/bankBillerMap';
import type { AppCardItem } from '@/context/CardContext';

/**
 * Cikka Pay card bill cache helpers.
 *
 * A Setu bill fetch can ONLY start from (a) adding a card (reason ADD_CARD, done by the add-card flow)
 * or (b) the user tapping "Fetch Due" (reason MANUAL).
 * Nothing here runs on app open, foreground, tab switch, due reminders or purchases.
 */

export const FETCH_LOCK_MS = 30 * 60 * 1000;

/**
 * Manual "Fetch Due" cooldown ladder after each fetch:
 * 1st fetch -> instant (0)
 * 2nd fetch -> after 24 hours
 * 3rd fetch -> after 3 days
 * 4th fetch -> after 5 days
 * 5th fetch -> after 10 days
 * After 5th fetch -> no more fetches until user pays (resets to 0).
 */
export const MANUAL_FETCH_COOLDOWN_MS = [
  24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  5 * 24 * 60 * 60 * 1000,
  10 * 24 * 60 * 60 * 1000,
] as const;

export const MAX_MANUAL_FETCHES = 5;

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
export function daysUntilDue(card: Pick<AppCardItem, 'dueDateIso' | 'dueDay' | 'dueMonthIdx' | 'dueYear'>): number | null {
  let target: Date | null = parseIsoLocalDate(card.dueDateIso);
  if (!target && typeof card.dueYear === 'number' && typeof card.dueMonthIdx === 'number' && typeof card.dueDay === 'number') {
    target = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
  }
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const t = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((t.getTime() - today.getTime()) / 86400000);
}

/** Map a server CardBill to the fields stored on AppCardItem (incl. the legacy formatted strings). */
export function billToCardUpdates(bill: CardBill): Partial<AppCardItem> {
  const billAmount = Math.max(0, Number(bill.billAmount) || 0);
  const minDue = Math.max(0, Number(bill.minDue) || 0);
  const due = parseIsoLocalDate(bill.dueDate);
  const tmp: Pick<AppCardItem, 'dueDateIso' | 'dueDay' | 'dueMonthIdx' | 'dueYear'> = {
    dueDateIso: bill.dueDate || undefined,
    dueDay: due ? due.getDate() : undefined,
    dueMonthIdx: due ? due.getMonth() : undefined,
    dueYear: due ? due.getFullYear() : undefined,
  };
  const diff = daysUntilDue(tmp);
  let dueText = '';
  if (billAmount === 0) dueText = 'No dues pending';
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

export type CardFetchUiState = 'eligible' | 'locked' | 'cooldown' | 'exhausted' | 'dead';

/** What the Fetch Due control should show for a card right now (server fields + local lock). */
export function getCardFetchUi(card: AppCardItem, nowMs: number = Date.now()): { state: CardFetchUiState; until?: string } {
  if (card.fetchBlockReason === 'DEAD_CARD') return { state: 'dead' };
  if (card.fetchBlockReason === 'LADDER_EXHAUSTED' || (card.fetchCount || 0) >= MAX_MANUAL_FETCHES) {
    return { state: 'exhausted' };
  }
  const nextMs = card.nextFetchAt ? new Date(card.nextFetchAt).getTime() : 0;
  if (nextMs > nowMs) return { state: 'cooldown', until: card.nextFetchAt };
  const lockedMs = card.lockedUntil ? new Date(card.lockedUntil).getTime() : 0;
  if (lockedMs > nowMs) return { state: 'cooldown', until: card.lockedUntil };
  if (card.canFetch === false && card.fetchBlockReason === 'COOLDOWN') return { state: 'cooldown', until: card.nextFetchAt };
  return { state: 'eligible' };
}

/** "0 hours ago" / "3 hours ago" / "2 days ago" label from lastFetchedAt. */
export function formatLastFetchedAgo(iso?: string | null, nowMs: number = Date.now()): string {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (!Number.isFinite(t)) return '';
  const hrs = Math.max(0, Math.floor((nowMs - t) / 3600000));
  if (hrs < 24) return `${hrs} ${hrs === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

/** "Updated 3 hrs ago" style label from lastFetchedAt. */
export function formatUpdatedAgo(iso?: string | null, nowMs: number = Date.now()): string {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (!Number.isFinite(t)) return '';
  const mins = Math.max(0, Math.floor((nowMs - t) / 60000));
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Updated ${hrs} hr${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  return `Updated ${days} day${days === 1 ? '' : 's'} ago`;
}

/** "2 days 4 hrs" / "35 min" until a future ISO time. */
export function formatTimeUntil(iso?: string | null, nowMs: number = Date.now()): string {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (!Number.isFinite(t) || t <= nowMs) return '';
  const mins = Math.ceil((t - nowMs) / 60000);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'}`;
  const days = Math.floor(hrs / 24);
  const remH = hrs % 24;
  return remH ? `${days} day${days === 1 ? '' : 's'} ${remH} hr${remH === 1 ? '' : 's'}` : `${days} day${days === 1 ? '' : 's'}`;
}

/**
 * Fields to store for a bill that was just fetched by the add-card Setu flow (no server eligibility
 * available): numeric values + a local 30-minute lock. Server state is merged on the next card-bills read.
 */
export function fetchedBillMeta(
  bill: { customerName?: string; billNumber?: string; billDate?: string } | undefined,
  amounts: { billAmount: number; minDue: number; dueDateIso?: string }
): Partial<AppCardItem> {
  const now = Date.now();
  return {
    billAmount: amounts.billAmount,
    minDueAmount: amounts.minDue,
    ...(amounts.dueDateIso ? { dueDateIso: amounts.dueDateIso } : {}),
    ...(bill?.customerName ? { customerName: bill.customerName } : {}),
    ...(bill?.billNumber ? { billNumber: bill.billNumber } : {}),
    ...(bill?.billDate ? { billDate: bill.billDate } : {}),
    lastFetchedAt: new Date(now).toISOString(),
    lockedUntil: new Date(now + FETCH_LOCK_MS).toISOString(),
    fetchCount: 1,
  };
}

export type ManualFetchOutcome =
  | { ok: true; updates: Partial<AppCardItem>; cached: boolean }
  | { ok: false; updates: Partial<AppCardItem>; code: string; message: string };

/**
 * "Fetch Due" tap: fetches ONE card (reason MANUAL). 429 (cooldown / exhausted) is not an error screen:
 * the cached bill + eligibility are returned as updates.
 */
export async function fetchDueForCard(card: AppCardItem, mobileNumber: string): Promise<ManualFetchOutcome> {
  const last4 = (card.last4 || '').replace(/\D/g, '').slice(-4);
  const biller = getBillerForBank(String(card.bankType || card.bankName || card.name || card.id));
  if (!last4 || !biller?.billerId) {
    return { ok: false, updates: {}, code: 'UNSUPPORTED_CARD', message: 'This card cannot be fetched.' };
  }
  const cardKey = `${biller.billerId}:${last4}`;
  const fromResponse = (res: Partial<FetchCardBillResponse> | undefined): Partial<AppCardItem> => ({
    ...(res?.bill ? billToCardUpdates(res.bill) : {}),
    ...eligibilityToCardUpdates(res?.eligibility),
  });
  try {
    const reason: CardFetchReason = 'MANUAL';
    const res = await fetchCardBill({
      billerId: biller.billerId,
      last4,
      mobileNumber: mobileNumber || undefined,
      reason,
      cardKey,
      cardId: card.id,
    });
    if (res.bill) return { ok: true, updates: fromResponse(res), cached: !!res.cached };
    if (res.status === 'NO_BILL_DUE') {
      const now = Date.now();
      return {
        ok: true,
        cached: false,
        updates: {
          ...billToCardUpdates({
            billAmount: 0, minDue: 0, dueDate: null, billDate: null, billNumber: null,
            customerName: null, lastFetchedAt: new Date(now).toISOString(), lastPaidAt: null,
          }),
          ...eligibilityToCardUpdates(res.eligibility),
        },
      };
    }
    return { ok: false, updates: eligibilityToCardUpdates(res.eligibility), code: res.code || res.status || 'FAILED', message: res.message || 'Could not fetch the bill right now.' };
  } catch (err: any) {
    if (isApiError(err) && err.status === 429) {
      const body = err.body || {};
      return {
        ok: false,
        updates: fromResponse(body),
        code: body.code || 'FETCH_COOLDOWN',
        message: body.code === 'LADDER_EXHAUSTED' ? 'Fetch limit reached. Use Pay Now to see your live due.' : 'Fetch is on cooldown.',
      };
    }
    return { ok: false, updates: {}, code: (isApiError(err) && err.code) || 'ERROR', message: err?.message || 'Could not fetch the bill right now.' };
  }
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
 * lock / ladder, logs the Setu call (5:1 monitor) and caches the bill. Re-adding a card whose cache row
 * exists is treated like MANUAL by the server (lock/ladder), so remove + re-add cannot bypass the ladder.
 * `extra` carries the exact app card fields Fetch Due would set (amounts, due date, lastFetchedAt,
 * lockedUntil, eligibility ...) and is spread into addCard().
 */
export async function fetchBillForNewCard(params: {
  billerId: string;
  last4: string;
  mobileNumber?: string;
}): Promise<AddCardFetchOutcome> {
  const last4 = (params.last4 || '').replace(/\D/g, '').slice(-4);
  const cardKey = `${params.billerId}:${last4}`;
  const fromBill = (bill: CardBill, e: CardFetchEligibility | undefined, cached: boolean): AddCardFetchOutcome => {
    const extra: Partial<AppCardItem> = { ...billToCardUpdates(bill), ...eligibilityToCardUpdates(e) };
    if (!extra.lockedUntil) extra.lockedUntil = new Date(new Date(bill.lastFetchedAt).getTime() + FETCH_LOCK_MS).toISOString();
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
    });
    if (res.bill) return fromBill(res.bill, res.eligibility, !!res.cached);
    return { ok: false, reason: res.code || res.message || res.status || 'FAILED', extra: eligibilityToCardUpdates(res.eligibility) };
  } catch (err: any) {
    if (isApiError(err) && err.status === 429) {
      const body = (err.body || {}) as Partial<FetchCardBillResponse>;
      if (body.bill) return fromBill(body.bill, body.eligibility, true);
      return { ok: true, cached: false, extra: eligibilityToCardUpdates(body.eligibility) };
    }
    return { ok: false, reason: (isApiError(err) && err.code) || err?.message || 'ERROR', extra: {} };
  }
}
