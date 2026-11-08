import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isApiError } from '@/api/client';
import { describeQuoteError, fetchMallQuote, MallQuote, QuoteRequest } from '@/services/mallPricing';

export interface UseMallQuoteResult {
  /** Last quote the server returned (may be for an older request while `stale`). */
  quote: MallQuote | null;
  loading: boolean;
  /** True while the shown quote does not match the current cart / options. */
  stale: boolean;
  error: string | null;
  errorCode: string | null;
  refresh: () => void;
  /** Replace the quote with one the server sent back (e.g. 409 PRICE_CHANGED). */
  acceptQuote: (quote: MallQuote) => void;
}

/**
 * Keeps a server quote (POST /mall/quote) in sync with the cart, delivery option and cashback
 * toggle. `request` null means "nothing to price" (empty bag or items that cannot be bought).
 * Requests are debounced and out-of-order responses are dropped.
 */
export const useMallQuote = (
  request: QuoteRequest | null,
  opts: { initialQuote?: MallQuote | null; debounceMs?: number } = {}
): UseMallQuoteResult => {
  const key = useMemo(() => (request ? JSON.stringify(request) : ''), [request]);
  const [quote, setQuote] = useState<MallQuote | null>(opts.initialQuote ?? null);
  const [quoteKey, setQuoteKey] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const seq = useRef(0);
  const requestRef = useRef(request);
  requestRef.current = request;
  const debounceMs = opts.debounceMs ?? 250;

  useEffect(() => {
    const current = requestRef.current;
    const mySeq = ++seq.current;
    if (!key || !current) {
      setLoading(false);
      setError(null);
      setErrorCode(null);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const q = await fetchMallQuote(current);
        if (mySeq !== seq.current) return;
        setQuote(q);
        setQuoteKey(key);
        setError(null);
        setErrorCode(null);
      } catch (err) {
        if (mySeq !== seq.current) return;
        setError(describeQuoteError(err));
        setErrorCode(isApiError(err) ? err.code || String(err.status) : 'NETWORK');
      } finally {
        if (mySeq === seq.current) setLoading(false);
      }
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [key, nonce, debounceMs]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  const acceptQuote = useCallback(
    (q: MallQuote) => {
      seq.current += 1; // drop any in-flight response for the old request
      setQuote(q);
      setQuoteKey(key);
      setError(null);
      setErrorCode(null);
      setLoading(false);
    },
    [key]
  );

  return {
    quote,
    loading,
    stale: !key || loading || !!error || quoteKey !== key,
    error,
    errorCode,
    refresh,
    acceptQuote,
  };
};
