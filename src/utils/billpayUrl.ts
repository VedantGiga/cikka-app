/**
 * URL routing rules for the Setu BillPay webview.
 *
 * Only http(s) pages on setu.co or *.setu.co load inside the webview. Everything else
 * (upi://, phonepe://, gpay://, tez://, paytmmp://, intent://, tel:, mailto:, other hosts)
 * is handed to the OS so the UPI app / dialer / browser opens it.
 *
 * Kept free of react-native imports so it can be checked with plain node.
 */

const SETU_HOST = 'setu.co';

const getScheme = (url: string): string => {
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(url.trim());
  return match ? match[1].toLowerCase() : '';
};

const getHost = (url: string): string => {
  // scheme://[userinfo@]host[:port][/?#...] — browsers also end the authority at a backslash
  const match = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/([^/?#\\]*)/.exec(url.trim());
  if (!match) return '';
  const authority = match[1];
  const hostPort = authority.slice(authority.lastIndexOf('@') + 1);
  return hostPort.replace(/:\d*$/, '').toLowerCase();
};

/** true when the host is setu.co or a subdomain of it (not e.g. "evilsetu.co"). */
export const isSetuHost = (host: string): boolean => {
  const h = host.toLowerCase().replace(/\.$/, '');
  return h === SETU_HOST || h.endsWith(`.${SETU_HOST}`);
};

/**
 * Should this navigation leave the webview and open with Linking.openURL?
 * about:blank / about:srcdoc / data: / blob: are internal webview pages and stay inside.
 */
export function shouldOpenExternally(url: string): boolean {
  if (!url) return false;
  const scheme = getScheme(url);
  if (scheme === 'about' || scheme === 'data' || scheme === 'blob' || scheme === 'javascript') {
    return false;
  }
  if (scheme === 'http' || scheme === 'https') {
    return !isSetuHost(getHost(url));
  }
  // upi:, phonepe:, gpay:, tez:, paytmmp:, intent:, tel:, mailto:, market:, ...
  return true;
}

/**
 * Android `intent://` URLs (intent://pay?...#Intent;scheme=upi;package=...;S.browser_fallback_url=...;end)
 * can't be opened by Linking.openURL directly. We rebuild the real URL from the `scheme`
 * extra (e.g. upi://pay?...), and fall back to S.browser_fallback_url. Returns the list of
 * URLs to try in order. Non-intent URLs are returned as-is.
 */
export function resolveExternalUrlCandidates(url: string): string[] {
  if (getScheme(url) !== 'intent') return [url];

  const hashIdx = url.indexOf('#Intent;');
  const base = hashIdx >= 0 ? url.slice(0, hashIdx) : url;
  const extras = hashIdx >= 0 ? url.slice(hashIdx + '#Intent;'.length).split(';') : [];

  let scheme: string | undefined;
  let fallback: string | undefined;
  for (const part of extras) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (key === 'scheme') scheme = value;
    if (key === 'S.browser_fallback_url') {
      try {
        fallback = decodeURIComponent(value);
      } catch {
        fallback = value;
      }
    }
  }

  const candidates: string[] = [];
  if (scheme) candidates.push(`${scheme}://${base.slice('intent://'.length)}`);
  if (fallback) candidates.push(fallback);
  return candidates;
}

/**
 * Schemes the bill-pay flow may hand to the OS. Anything else (file:, content:, the
 * app's own deep-link scheme, javascript:, plain http:) is refused, so a script in the
 * WebView can't launch arbitrary intents or re-enter the app with crafted deep links.
 */
const EXTERNAL_SCHEME_ALLOWLIST = new Set([
  'https',
  'upi',
  'phonepe',
  'gpay',
  'tez',
  'paytmmp',
  'paytm',
  'bhim',
  'credpay',
  'tel',
  'mailto',
  'market',
]);

export function isAllowedExternalUrl(url: string): boolean {
  if (!url) return false;
  return EXTERNAL_SCHEME_ALLOWLIST.has(getScheme(url));
}

/** true when a WebView message came from a Setu page (or the initial blank document). */
export function isTrustedSetuMessageOrigin(pageUrl: string | undefined | null): boolean {
  if (!pageUrl) return false;
  const scheme = getScheme(pageUrl);
  if (scheme === 'about') return true;
  if (scheme !== 'https') return false;
  return isSetuHost(getHost(pageUrl));
}
