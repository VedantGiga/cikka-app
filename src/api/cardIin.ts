import { apiRequest, isApiError } from './client';

/**
 * Razorpay IIN lookup (through our backend) — used ONLY for Card Art.
 * PCI: only the first 6 digits (8 in development test cards) ever leave the device here.
 */

export type IinNetwork =
  | 'VISA' | 'MASTERCARD' | 'RUPAY' | 'AMEX' | 'DINERS' | 'MAESTRO' | 'JCB' | 'UNIONPAY' | 'UNKNOWN';
export type IinCardType = 'credit' | 'debit' | 'prepaid' | 'unknown';

export interface CardIinInfo {
  iin: string;
  network: IinNetwork;
  type: IinCardType;
  subType?: string;
  issuerCode?: string;
  issuerName: string;
  /** Our CIKKA_BANKS id (same ids as BANK_CARD_ARTS.bankId), or null when the issuer is not one of ours. */
  bankId: string | null;
  international?: boolean;
  source?: 'RAZORPAY' | 'CACHE' | 'DEV_MOCK';
  suggestions: { artId: string; count: number }[];
}

export type IinLookupResult =
  | { status: 'ok'; info: CardIinInfo }
  | { status: 'not_found' }
  | { status: 'unavailable' };

const IIN_RE = /^\d{6,8}$/;

/** Never throws. 503 / network error / timeout / bad input => 'unavailable'. */
export async function lookupCardIin(iin: string): Promise<IinLookupResult> {
  if (!IIN_RE.test(iin)) return { status: 'unavailable' };
  try {
    const res = await apiRequest<any>('/cards/iin-lookup', {
      method: 'POST',
      body: JSON.stringify({ iin }),
      timeoutMs: 8000,
    });
    if (!res?.success) return { status: 'unavailable' };
    return {
      status: 'ok',
      info: {
        iin: String(res.iin || iin),
        network: (res.network || 'UNKNOWN') as IinNetwork,
        type: (res.type || 'unknown') as IinCardType,
        subType: res.subType,
        issuerCode: res.issuerCode,
        issuerName: String(res.issuerName || ''),
        bankId: typeof res.bankId === 'string' && res.bankId ? res.bankId : null,
        international: res.international,
        source: res.source,
        suggestions: Array.isArray(res.suggestions)
          ? res.suggestions.filter((s: any) => s && typeof s.artId === 'string')
          : [],
      },
    };
  } catch (err) {
    if (isApiError(err) && (err.code === 'IIN_NOT_FOUND' || (err.body && err.body.code === 'IIN_NOT_FOUND'))) {
      return { status: 'not_found' };
    }
    return { status: 'unavailable' };
  }
}

/** Best effort: records which variant was picked. Never throws, never awaited by the UI. */
export function recordVariantChoice(iin: string, artId: string, ticket?: string): void {
  if (!IIN_RE.test(iin) || !artId) return;
  apiRequest('/cards/variant-choice', {
    method: 'POST',
    body: JSON.stringify({ iin, artId, ...(ticket ? { ticket } : {}) }),
    timeoutMs: 8000,
  }).catch(() => { });
}

/** IIN network enum -> the app's lowercase network type; unknown/unsupported -> undefined (never a default). */
export function toAppNetwork(n?: string | null): 'visa' | 'mastercard' | 'rupay' | 'amex' | undefined {
  switch (String(n || '').toUpperCase()) {
    case 'VISA': return 'visa';
    case 'MASTERCARD': return 'mastercard';
    case 'RUPAY': return 'rupay';
    case 'AMEX': return 'amex';
    default: return undefined;
  }
}

/** Best effort: stores the IIN-detected network on the server card (owner-scoped there). Never throws, not retried. */
export function syncCardNetwork(cardId: string, network?: 'visa' | 'mastercard' | 'rupay' | 'amex'): void {
  if (!cardId || !network) return;
  apiRequest(`/cards/${encodeURIComponent(cardId)}/network`, {
    method: 'PATCH',
    body: JSON.stringify({ network }),
    timeoutMs: 8000,
  }).catch(() => { });
}

export type ArtUnlockResult =
  | { ok: true; bankId: string; network: IinNetwork; allowedArtIds: string[]; ticket: string }
  | { ok: false; code: string };

/** Card Art unlock without tokenisation. PCI: ONLY the first 8 and last 4 digits are sent, never the full number. */
export async function verifyArtUnlock(bin6: string, last4: string): Promise<ArtUnlockResult> {
  try {
    const res = await apiRequest<any>('/cards/art-unlock/verify', {
      method: 'POST',
      body: JSON.stringify({ bin6, last4 }),
      timeoutMs: 10000,
    });
    if (!res?.success) return { ok: false, code: 'FAILED' };
    return { ok: true, bankId: String(res.bankId), network: (res.network || 'UNKNOWN') as IinNetwork, allowedArtIds: res.allowedArtIds || [], ticket: String(res.ticket) };
  } catch (err: any) {
    return { ok: false, code: String(err?.body?.code || err?.code || 'FAILED') };
  }
}
