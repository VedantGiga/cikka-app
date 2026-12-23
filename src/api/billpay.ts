import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseFlexibleDate } from '@/utils/dateFormat';
import { apiRequest, ApiRequestOptions, getActiveBaseUrl, isApiError, isLocalBackendEnabled, PRODUCTION_API_URL } from './client';

/** Dedicated base URL for Cikka Pay BBPS (Setu) endpoints. */
const BBPS_API_BASE_URL = PRODUCTION_API_URL;

const bbpsRequest = <T = any>(path: string, options: ApiRequestOptions = {}) =>
  apiRequest<T>(path, {
    timeoutMs: options.timeoutMs ?? 25000,
    ...options,
    baseUrlOverride: isLocalBackendEnabled() ? undefined : BBPS_API_BASE_URL,
  });

/**
 * BBPS bill pay via Setu's pre-built screens (backend spec 002).
 * Cikka never handles bill money: Setu's screens do biller selection, bill fetch,
 * UPI payment, receipt and complaints. We only create the one-time link and read history.
 */

export type BillpayRedirectTo = 'transactions' | 'disputes';

export type BillpayStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

/** Error codes POST /bbps/session can answer with. */
export type BillpaySessionErrorCode =
  | 'PHONE_NOT_VERIFIED'
  | 'INVALID_PHONE'
  | 'USER_NOT_FOUND'
  | 'SETU_UNAVAILABLE'
  | 'UNAUTHORIZED'
  | 'UNKNOWN';

export interface BillpayParam {
  name: string;
  value: string;
}

export interface CreateBillpaySessionOptions {
  /** Setu category name, pre-filters the biller list (see constants/billpayCategories.ts) */
  categoryName?: string;
  billerId?: string;
  billParams?: BillpayParam[];
  /** Deep-link into Setu's transactions or complaints screen */
  redirectTo?: BillpayRedirectTo;
  /** Optional transaction / BBPS reference ID for Dispute Center prefill */
  transactionRef?: string;
}

export interface BillpaySession {
  /** Single-use Setu link: request a fresh one every time the screen opens */
  link: string;
  sessionId: string;
}

/** Mirrors BillpayHistoryItem in cikka-backend src/services/billpayHistory.service.ts */
export interface BillpayHistoryItem {
  id: string;
  setuOrderId: string | null;
  bbpsTxnId: string | null;
  refId: string | null;
  billerId: string | null;
  billerName: string | null;
  category: string | null;
  mobileNumber: string | null;
  /** Money as a string with 2 decimals, e.g. "601.00" */
  billAmount: string | null;
  amountPaid: string | null;
  status: BillpayStatus;
  /** ISO-8601 */
  paidOn: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  disputeRefId: string | null;
  disputeStatus: string | null;
  createdAt: string;
  updatedAt: string;
  customerName?: string | null;
  paidVia?: string | null;
  /** Reward the backend decided for this payment; null until Setu's success webhook is processed. */
  reward?: { tier: 'FULL' | 'TIER1' | 'NONE' | 'MICRO_CAP' | string; cashback: number; ciPoints: number; showPopup: boolean } | null;
  receiptUrl?: string | null;
  rewards?: BbpsRewardSummary | null;
}

export interface BbpsRewardSummary {
  cashbackEarned: number;
  ciPointsEarned: number;
  slabId?: string | null;
  hasCashback?: boolean;
  alreadyCredited?: boolean;
}

export class BillpaySessionError extends Error {
  code: BillpaySessionErrorCode;
  status?: number;

  constructor(message: string, code: BillpaySessionErrorCode, status?: number) {
    super(message);
    this.name = 'BillpaySessionError';
    this.code = code;
    this.status = status;
  }
}

const KNOWN_SESSION_CODES: BillpaySessionErrorCode[] = [
  'PHONE_NOT_VERIFIED',
  'INVALID_PHONE',
  'USER_NOT_FOUND',
  'SETU_UNAVAILABLE',
];

const toSessionError = (err: unknown): BillpaySessionError => {
  if (isApiError(err)) {
    const code = KNOWN_SESSION_CODES.find((c) => c === err.code);
    if (code) return new BillpaySessionError(err.message, code, err.status);
    if (err.status === 401) return new BillpaySessionError(err.message, 'UNAUTHORIZED', 401);
    return new BillpaySessionError(err.message, 'UNKNOWN', err.status);
  }
  const message = err instanceof Error ? err.message : 'Could not open bill payments.';
  return new BillpaySessionError(message, 'UNKNOWN');
};

/** POST /bbps/session — returns a one-time Setu BillPay link for the logged-in user. */
export async function createBillpaySession(opts: CreateBillpaySessionOptions = {}): Promise<BillpaySession> {
  const baseBody: CreateBillpaySessionOptions = {};
  if (opts.categoryName) baseBody.categoryName = opts.categoryName;
  if (opts.billerId) baseBody.billerId = opts.billerId;
  if (opts.billParams && opts.billParams.length > 0) baseBody.billParams = opts.billParams;
  if (opts.redirectTo) baseBody.redirectTo = opts.redirectTo;

  const cleanRef = opts.transactionRef?.trim();
  const body: CreateBillpaySessionOptions = cleanRef
    ? { ...baseBody, transactionRef: cleanRef }
    : baseBody;

  let response: { success: boolean; link?: string; sessionId?: string; error?: string; code?: string };
  try {
    response = await bbpsRequest('/bbps/session', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  } catch (err) {
    if (cleanRef && isApiError(err) && err.status === 400) {
      try {
        response = await bbpsRequest('/bbps/session', {
          method: 'POST',
          body: JSON.stringify(baseBody),
        });
      } catch (retryErr) {
        throw toSessionError(retryErr);
      }
    } else {
      throw toSessionError(err);
    }
  }

  if (!response?.success || !response.link) {
    throw new BillpaySessionError(response?.error || 'Could not open bill payments.', 'UNKNOWN');
  }
  return { link: response.link, sessionId: response.sessionId || '' };
}

export type CardFetchReason = "ADD_CARD" | "MANUAL";

export interface FetchCardBillParams {
  billerId: string;
  last4: string;
  mobileNumber?: string;
  /** Why the fetch is happening. Background reasons (app open, tab switch, purchases) are not allowed. */
  reason: CardFetchReason;
  /** `${billerId}:${last4}` */
  cardKey?: string;
  cardId?: string;
  /** User agreed to automatic once-per-cycle bill fetching for this card. */
  autoFetchConsent?: boolean;
}

/** Server-side cached bill for one card (rupees). */
export interface CardBill {
  billAmount: number;
  minDue: number;
  dueDate: string | null;
  billDate: string | null;
  billNumber: string | null;
  customerName: string | null;
  lastFetchedAt: string;
  lastPaidAt: string | null;
}

export type CardFetchEligibilityReason = "OK" | "CYCLE_LOCKED" | "NOT_DUE_YET" | "NO_CONSENT" | "RETRY_LIMIT" | "DEAD_CARD" | null;

export interface CardFetchEligibility {
  canFetch: boolean;
  reason: CardFetchEligibilityReason;
  nextFetchAt: string | null;
  lockedUntil: string | null;
  fetchCount: number;
  step: number;
}

export interface ServerCardBillEntry {
  cardKey: string;
  cardId?: string;
  bill: CardBill | null;
  eligibility: CardFetchEligibility;
  isPrimary: boolean;
  streakCount: number;
  dueDaysLeft: number | null;
}

export interface FetchCardBillResponse {
  success: boolean;
  status: 'SUCCESS' | 'NO_BILL_DUE' | 'FAILED' | 'TIMEOUT';
  billAmount?: string;
  dueDate?: string;
  minDue?: string;
  customerName?: string;
  billNumber?: string;
  billDate?: string;
  code?: string;
  message?: string;
  failureReason?: any;
  link?: string;
  sessionId?: string;
  /** Added by the cached-bill backend. */
  bill?: CardBill | null;
  cached?: boolean;
  eligibility?: CardFetchEligibility;
  nextFetchAt?: string | null;
}

/**
 * Headless real-time Bharat Connect bill fetch for Credit Cards.
 * Calls backend /bbps/fetch-card-bill without showing any Setu screens.
 */
export async function fetchCardBill(params: FetchCardBillParams): Promise<FetchCardBillResponse> {
  return await bbpsRequest<FetchCardBillResponse>('/bbps/fetch-card-bill', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

/**
 * GET /bbps/card-bills: cheap read of the bills cached in our DB. NEVER triggers a Setu fetch.
 */
export async function getServerCardBills(): Promise<ServerCardBillEntry[]> {
  const res = await bbpsRequest<{ cards?: ServerCardBillEntry[] }>("/bbps/card-bills");
  return Array.isArray(res?.cards) ? res.cards : [];
}

const LOCAL_RECEIPTS_KEY = '@cikka_billpay_local_receipts_v1';

export interface SaveBillpayReceiptInput {
  bbpsTxnId?: string;
  billerId?: string;
  billerName?: string;
  category?: string;
  amountPaid: number;
  billAmount?: number;
  status?: BillpayStatus;
  errorCode?: string;
  errorMessage?: string;
  paidOn?: string;
  customerName?: string;
  paidVia?: string;
  receiptUrl?: string;
  mobileNumber?: string;
  /**
   * True only for rows read from Setu's own transactions list (explicit status + real transaction id).
   * Anything else (the success-page scraper, retries) is stored as PENDING: the server, fed by Setu's
   * webhook, is the only source that can confirm a payment.
   */
  verified?: boolean;
}

/** A transaction id must never be a phone number (the page scraper sometimes grabs the number below the label). */
export function cleanTxnId(raw?: string | null, mobile?: string | null): string | null {
  const v = String(raw ?? '').trim();
  if (!v || v === '—') return null;
  const digits = v.replace(/\D/g, '');
  const mob = String(mobile ?? '').replace(/\D/g, '').slice(-10);
  if (/^\+?(91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, ''))) return null; // looks like a mobile number
  if (mob.length === 10 && digits.endsWith(mob)) return null;
  if (v.length < 6) return null;
  return v;
}

const receiptDayKey = (raw?: string | null): string => {
  if (!raw) return '';
  const d = parseFlexibleDate(raw);
  if (d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  return String(raw).trim().toLowerCase();
};

const receiptSignature = (r: Partial<BillpayHistoryItem>): string => {
  const name = String(r.billerName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const amt = parseFloat(String(r.amountPaid ?? r.billAmount ?? '0')).toFixed(2);
  const day = receiptDayKey(r.paidOn || r.createdAt);
  return `${name}|${amt}|${r.status || ''}|${day}`;
};

async function readLocalReceipts(): Promise<BillpayHistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seenSigs = new Set<string>();
    const out: BillpayHistoryItem[] = [];
    for (const rawItem of parsed) {
      if (!rawItem) continue;
      let item: BillpayHistoryItem = rawItem;
      const err = String(item?.errorMessage || '').toLowerCase();
      if (item?.status === 'SUCCESS' && /cancel|abort|fail|declin/.test(err)) {
        item = { ...item, status: 'FAILED' as BillpayStatus };
      } else if (item?.status === 'SUCCESS' && /initiat|pending/.test(err)) {
        item = { ...item, status: 'PENDING' as BillpayStatus };
      }
      if (item.status !== 'SUCCESS' && item.status !== 'FAILED' && item.status !== 'PENDING') continue;
      // Receipts saved by older app versions: a SUCCESS that has no real transaction id was never confirmed.
      if (item.status === 'SUCCESS' && !cleanTxnId(item.bbpsTxnId, item.mobileNumber)) {
        item = { ...item, status: 'PENDING' as BillpayStatus, bbpsTxnId: null };
      } else if (item.bbpsTxnId && !cleanTxnId(item.bbpsTxnId, item.mobileNumber)) {
        item = { ...item, bbpsTxnId: null };
      }
      const sig = item.bbpsTxnId ? `txn:${item.bbpsTxnId}` : receiptSignature(item);
      if (seenSigs.has(sig)) continue;
      seenSigs.add(sig);
      out.push(item);
    }
    return out;
  } catch {
    return [];
  }
}

export async function removeConflictingLocalSuccess(
  billerName: string,
  amountPaid: number,
  paidOn?: string
): Promise<void> {
  try {
    const existing = await readLocalReceipts();
    const targetName = billerName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const targetAmt = amountPaid.toFixed(2);
    const targetDay = receiptDayKey(paidOn);
    const cleaned = existing.filter((r) => {
      if (r.status !== 'SUCCESS' || r.bbpsTxnId) return true;
      const rName = String(r.billerName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const rAmt = parseFloat(String(r.amountPaid ?? r.billAmount ?? '0')).toFixed(2);
      const rDay = receiptDayKey(r.paidOn || r.createdAt);
      return !(rName === targetName && rAmt === targetAmt && (!targetDay || rDay === targetDay));
    });
    if (cleaned.length !== existing.length) {
      await AsyncStorage.setItem(LOCAL_RECEIPTS_KEY, JSON.stringify(cleaned));
    }
  } catch {}
}

async function upsertLocalReceipt(item: BillpayHistoryItem): Promise<void> {
  try {
    const existing = await readLocalReceipts();
    const itemSig = receiptSignature(item);
    const filtered = existing.filter((r) => {
      if (r.id === item.id) return false;
      if (item.bbpsTxnId && r.bbpsTxnId === item.bbpsTxnId) return false;
      if (receiptSignature(r) === itemSig && (!r.bbpsTxnId || !item.bbpsTxnId)) return false;
      return true;
    });
    await AsyncStorage.setItem(LOCAL_RECEIPTS_KEY, JSON.stringify([item, ...filtered].slice(0, 50)));
  } catch {}
}

/**
 * Persists a verified Setu payment transaction/receipt to the user's account (`POST /bbps/history`)
 * and caches it locally so Payment History & Profile Statements update immediately.
 */
export async function saveBillpayReceipt(input: SaveBillpayReceiptInput): Promise<BillpayHistoryItem> {
  const nowIso = new Date().toISOString();
  const txnId = cleanTxnId(input.bbpsTxnId, input.mobileNumber);
  // Only Setu's own list (verified) may say SUCCESS. A failure is always trusted; everything else waits for the server.
  const status: BillpayStatus = input.status === 'FAILED' ? 'FAILED' : input.verified && txnId && input.status === 'SUCCESS' ? 'SUCCESS' : 'PENDING';
  const localFallback: BillpayHistoryItem = {
    id: txnId ? `local_${txnId}` : `local_${status}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    setuOrderId: null,
    bbpsTxnId: txnId,
    refId: null,
    billerId: input.billerId || null,
    billerName: input.billerName || null,
    category: input.category || 'Bill Payment',
    mobileNumber: input.mobileNumber || null,
    billAmount: (input.billAmount ?? input.amountPaid).toFixed(2),
    amountPaid: input.amountPaid.toFixed(2),
    status,
    paidOn: input.paidOn || nowIso,
    errorCode: input.errorCode || null,
    errorMessage: input.errorMessage || null,
    disputeRefId: null,
    disputeStatus: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    customerName: input.customerName || null,
    paidVia: input.paidVia || 'UPI',
    receiptUrl: input.receiptUrl || null,
  };

  // The backend has no POST /bbps/history: payment records are written only by Setu's webhook, and the
  // history list is read from there. This local copy only bridges the few seconds until the webhook lands.
  await upsertLocalReceipt(localFallback);
  return localFallback;
}

/** GET /bbps/history — the caller's last 50 bill payments, newest first (merged with local cache). */
export async function getBillpayHistory(): Promise<BillpayHistoryItem[]> {
  let remote: BillpayHistoryItem[] = [];
  try {
    const response = await bbpsRequest<{ success: boolean; history: BillpayHistoryItem[] }>('/bbps/history');
    remote = response?.history || [];
  } catch (err) {
    console.warn('[Billpay] getBillpayHistory fallback to local cache:', err);
  }

  const local = await readLocalReceipts();
  if (local.length === 0) return remote;

  // The server (Setu webhook) is the truth. A local receipt is shown only while the server has no matching
  // payment yet, and always as PENDING ("confirming") unless Setu's own list verified it. After 30 minutes an
  // unmatched local receipt is dropped: the server never recorded it, so it must not look like a payment.
  const LOCAL_GRACE_MS = 30 * 60 * 1000;
  const MATCH_WINDOW_MS = 60 * 60 * 1000;
  const amt2 = (r: Partial<BillpayHistoryItem>) => parseFloat(String(r.amountPaid ?? r.billAmount ?? '0')).toFixed(2);
  const when = (r: Partial<BillpayHistoryItem>) => parseFlexibleDate(r.paidOn, r.createdAt)?.getTime() || 0;
  const serverMatches = (item: BillpayHistoryItem) =>
    remote.some(
      (r) =>
        r.id === item.id ||
        (item.bbpsTxnId && r.bbpsTxnId && r.bbpsTxnId === item.bbpsTxnId) ||
        (amt2(r) === amt2(item) && Math.abs(when(r) - when(item)) <= MATCH_WINDOW_MS)
    );
  const now = Date.now();
  const extra: BillpayHistoryItem[] = [];
  for (const item of local) {
    if (serverMatches(item)) continue;
    const age = now - (when(item) || now);
    if (item.status === 'PENDING' && age > LOCAL_GRACE_MS) continue;
    if (item.status === 'SUCCESS' && !item.bbpsTxnId) continue;
    if (extra.some((e) => e.id === item.id || (item.bbpsTxnId && e.bbpsTxnId === item.bbpsTxnId))) continue;
    extra.push(item);
  }
  return [...remote, ...extra].sort((a, b) => when(b) - when(a));
}

/** GET /bbps/history/:id — one of the caller's bill payments, or null if not found. */
export async function getBillpayPayment(id: string): Promise<BillpayHistoryItem | null> {
  try {
    const response = await bbpsRequest<{ success: boolean; payment: BillpayHistoryItem }>(
      `/bbps/history/${encodeURIComponent(id)}`
    );
    return response?.payment || null;
  } catch (err) {
    if (isApiError(err) && err.status === 404) return null;
    throw err;
  }
}

/**
 * Webhook-recorded status of the caller's payment in one Setu link session.
 * `null` while Setu's webhook hasn't reached our backend yet.
 */
export async function getBillpayStatusBySession(sessionId: string): Promise<BillpayHistoryItem | null> {
  const response = await bbpsRequest<{ success: boolean; payment: BillpayHistoryItem | null }>(
    `/bbps/session/${encodeURIComponent(sessionId)}/status`
  );
  return response?.payment || null;
}

export interface BillpayRewardHold {
  /** HELD = shown in the wallet, locked until Setu confirms; CONFIRMED = Setu already confirmed; NONE = nothing earned. */
  status: 'HELD' | 'CONFIRMED' | 'NONE';
  ciPoints: number;
  cashback: number;
  showPopup: boolean;
}

/** Right after Setu's success page: put this payment's rewards in the wallet on hold until Setu confirms it. */
export async function createBillpayRewardHold(input: {
  sessionId: string;
  amount: number;
  billerName?: string;
  category?: string;
  billerId?: string;
  mobileNumber?: string;
}): Promise<BillpayRewardHold | null> {
  const response = await bbpsRequest<{ success: boolean; hold?: BillpayRewardHold }>('/bbps/rewards/hold', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response?.hold || null;
}

/** Uploads a base64 Setu PDF blob to the temporary relay and returns a direct download URL. */
export async function createReceiptPdfDownloadUrl(base64: string, filename?: string): Promise<string> {
  const response = await bbpsRequest<{ success: boolean; token?: string }>('/bbps/receipt-pdf', {
    method: 'POST',
    body: JSON.stringify({ base64, filename }),
  });
  if (!response?.success || !response.token) {
    throw new Error('Could not prepare PDF download');
  }
  const base =
    process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND === 'true' ? getActiveBaseUrl() : BBPS_API_BASE_URL;
  return `${base.replace(/\/+$/, '')}/bbps/receipt-pdf/${encodeURIComponent(response.token)}`;
}

/** Consent for automatic once-per-cycle bill fetch (there is no manual fetch). */
export async function setCardAutoFetch(cardKey: string, enabled: boolean): Promise<boolean> {
  try {
    const res = await bbpsRequest<{ success?: boolean }>('/bbps/card-bills/auto-fetch', {
      method: 'PATCH',
      body: JSON.stringify({ cardKey, enabled }),
    });
    return !!res?.success;
  } catch {
    return false;
  }
}
