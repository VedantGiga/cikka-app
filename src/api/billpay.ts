import { apiRequest, ApiRequestOptions, isApiError, PRODUCTION_API_URL } from './client';

/** Dedicated base URL for Cikka Pay BBPS (Setu) endpoints. */
const BBPS_API_BASE_URL = PRODUCTION_API_URL;

const bbpsRequest = <T = any>(path: string, options: ApiRequestOptions = {}) =>
  apiRequest<T>(path, {
    timeoutMs: options.timeoutMs ?? 25000,
    ...options,
    baseUrlOverride: process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND === 'true' ? undefined : BBPS_API_BASE_URL,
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

export interface FetchCardBillParams {
  billerId: string;
  last4: string;
  mobileNumber?: string;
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


/** GET /bbps/history — the caller's last 50 bill payments, newest first. */
export async function getBillpayHistory(): Promise<BillpayHistoryItem[]> {
  const response = await bbpsRequest<{ success: boolean; history: BillpayHistoryItem[] }>('/bbps/history');
  return response?.history || [];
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
