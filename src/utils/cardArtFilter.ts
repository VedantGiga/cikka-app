/**
 * The ONE filter for the card art library (variant picker, Card art tab, art lookups by bank).
 * Plain TypeScript, no React Native imports, so scripts/cardart/filter-selfcheck.ts can run it with `npx tsx`.
 *
 * Rules (fail open: unknown detection never hides anything):
 *  1. A known bankId is required; only that bank's arts are ever returned (no bankId -> nothing).
 *  2. Art declares `networks` AND detected network is known AND not included -> hidden.
 *  3. Art declares `cardTypes` (default ['credit']) AND detected type is known AND not included -> hidden.
 *  4. `suggestions` (artIds, best first) come first and are flagged `popular`; the rest keep library order.
 *  5. `query` (optional) keeps arts whose name contains every word typed (case-insensitive).
 *  4b. `subType` (consumer | business, from the card-number lookup): a consumer card never lists business
 *      designs; a business card lists only business designs when the bank has any (otherwise nothing hidden).
 *  6. `showAll: true` ignores rules 2-3 so the user can always reveal every variant of the bank
 *     (the detected network/type could be wrong). `hiddenCount` = bank arts hidden by 2-3 (query-independent).
 */
export interface FilterableArt {
  artId: string;
  bankId: string;
  name: string;
  networks?: string[];
  cardTypes?: string[];
}

export interface CardArtFilterOptions {
  bankId?: string | null;
  /** VISA | MASTERCARD | RUPAY | AMEX ... (any case). Unknown/empty = no network filtering. */
  network?: string | null;
  /** credit | debit | prepaid (any case). Unknown/empty = no type filtering. */
  cardType?: string | null;
  /** consumer | business (any case). Unknown/empty = no filtering. */
  subType?: string | null;
  suggestions?: string[];
  query?: string;
  showAll?: boolean;
}

export type CardArtFilterReason =
  | 'no_bank' // bank not detected: nothing to list
  | 'bank_has_no_arts' // known bank, library has no art for it ("coming soon")
  | 'filtered' // some variants hidden by network/type (offer "Show all")
  | 'all'; // nothing hidden

export interface CardArtFilterResult<T> {
  variants: (T & { popular?: boolean })[];
  hiddenCount: number;
  /** All arts the library has for this bank. */
  bankTotal: number;
  reason: CardArtFilterReason;
}

const up = (v?: string | null) => String(v ?? '').trim().toUpperCase();
const isKnown = (v: string) => v !== '' && v !== 'UNKNOWN';
const BUSINESS_ART = /biz|business|corporate|commercial/i;
const isBusinessArt = (a: { artId: string; name: string }) => BUSINESS_ART.test(a.name) || BUSINESS_ART.test(a.artId);

export function filterCardArts<T extends FilterableArt>(library: readonly T[], opts: CardArtFilterOptions): CardArtFilterResult<T> {
  const bankId = opts.bankId ? String(opts.bankId) : '';
  if (!bankId) return { variants: [], hiddenCount: 0, bankTotal: 0, reason: 'no_bank' };

  const bankArts = library.filter((a) => a.bankId === bankId);
  if (bankArts.length === 0) return { variants: [], hiddenCount: 0, bankTotal: 0, reason: 'bank_has_no_arts' };

  const net = up(opts.network);
  const type = up(opts.cardType);
  const sub = up(opts.subType);
  const bankHasBusiness = bankArts.some(isBusinessArt);
  const visible = (a: T) => {
    if (sub === 'CONSUMER' && isBusinessArt(a)) return false;
    if (sub === 'BUSINESS' && bankHasBusiness && !isBusinessArt(a)) return false;
    if (isKnown(net) && a.networks && a.networks.length > 0 && !a.networks.map(up).includes(net)) return false;
    const types = a.cardTypes && a.cardTypes.length > 0 ? a.cardTypes : ['credit'];
    if (isKnown(type) && !types.map(up).includes(type)) return false;
    return true;
  };

  const shown = opts.showAll ? bankArts : bankArts.filter(visible);
  const hiddenCount = opts.showAll ? 0 : bankArts.length - shown.length;

  const words = String(opts.query || '').toLowerCase().split(/\s+/).filter(Boolean);
  const matched = words.length ? shown.filter((a) => words.every((w) => a.name.toLowerCase().includes(w))) : shown;

  const rank = new Map((opts.suggestions || []).map((id, i) => [id, i] as const));
  const popular = matched.filter((a) => rank.has(a.artId)).sort((a, b) => rank.get(a.artId)! - rank.get(b.artId)!);
  const rest = matched.filter((a) => !rank.has(a.artId));
  return {
    variants: [...popular.map((a) => ({ ...a, popular: true })), ...rest],
    hiddenCount,
    bankTotal: bankArts.length,
    reason: hiddenCount > 0 ? 'filtered' : 'all',
  };
}
