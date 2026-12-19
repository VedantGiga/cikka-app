import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const PENDING_INVITE_CODE_KEY = '@cikka_pending_invite_code_v1';

export interface ParsedDeepLink {
  pathname: string;
  params: Record<string, string>;
  inviteCode?: string;
}

export async function savePendingInviteCode(code: string): Promise<void> {
  const clean = String(code || '').trim();
  if (!clean) return;
  try {
    await AsyncStorage.setItem(PENDING_INVITE_CODE_KEY, clean);
  } catch {}
}

export async function getPendingInviteCode(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(PENDING_INVITE_CODE_KEY);
  } catch {
    return null;
  }
}

export async function clearPendingInviteCode(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PENDING_INVITE_CODE_KEY);
  } catch {}
}

/** Uppercase, keep only A-Z 0-9 and '-', max 32 chars (same rule as the cikka.club invite page — cikka-web-react-app). */
export function sanitizeInviteCode(code: string): string {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);
}

const INSTALL_REFERRER_CHECKED_KEY = '@cikka_install_referrer_checked_v1';

/**
 * Phase 3 (deferred deep link): when a friend installs via the cikka.club invite page — cikka-web-react-app, Google Play
 * hands the app `cikka_ref=CODE` as the install referrer. Read it once on first launch and keep it
 * as the pending invite code (unless a code was already captured from a direct link).
 * Android only; silently no-ops elsewhere or if the native module isn't available.
 */
export async function captureInstallReferrerInviteCode(): Promise<string | null> {
  if (Platform.OS !== 'android') return null;
  try {
    if (await AsyncStorage.getItem(INSTALL_REFERRER_CHECKED_KEY)) return null;
    await AsyncStorage.setItem(INSTALL_REFERRER_CHECKED_KEY, '1');
    const Application = await import('expo-application');
    const referrer = await Application.getInstallReferrerAsync();
    const match = /(?:^|&)cikka_ref=([^&]+)/.exec(decodeURIComponent(referrer || ''));
    const code = match ? sanitizeInviteCode(decodeURIComponent(match[1])) : '';
    if (!code) return null;
    if (!(await getPendingInviteCode())) {
      await savePendingInviteCode(code);
    }
    return code;
  } catch {
    return null;
  }
}

/**
 * Normalizes both https://cikka.club/... and cikkaapp://... incoming URLs
 * into internal Expo Router paths + params.
 */
export function parseCikkaDeepLink(rawUrl: string): ParsedDeepLink | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  try {
    const trimmed = rawUrl.trim();
    const isCustomScheme = /^(cikkaapp|cikka):\/\//i.test(trimmed);
    const isCikkaWeb = /^https?:\/\/(www\.)?cikka\.club(\/|$)/i.test(trimmed);
    if (!isCustomScheme && !isCikkaWeb) return null;

    let pathPart = '';
    const queryParams: Record<string, string> = {};

    if (isCustomScheme) {
      const withoutScheme = trimmed.replace(/^(cikkaapp|cikka):\/\//i, '');
      const qIdx = withoutScheme.indexOf('?');
      const p = qIdx >= 0 ? withoutScheme.slice(0, qIdx) : withoutScheme;
      const q = qIdx >= 0 ? withoutScheme.slice(qIdx + 1) : '';
      pathPart = p || '';
      if (q) {
        for (const pair of q.split('&')) {
          const [k, v] = pair.split('=');
          if (k) queryParams[decodeURIComponent(k)] = decodeURIComponent(v || '');
        }
      }
    } else {
      const parsed = new URL(trimmed);
      pathPart = parsed.pathname;
      parsed.searchParams.forEach((v, k) => {
        queryParams[k] = v;
      });
    }

    const segments = pathPart
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean)
      .map((s) => decodeURIComponent(s));

    if (segments.length === 0) {
      return { pathname: '/(main)/(tabs)/home', params: queryParams };
    }

    const [head, second, third] = segments;
    const headLower = head.toLowerCase();

    // cikka://pay, cikka://pay/bill/{bill_id}[?boost=golden_hour]
    if (headLower === 'pay') {
      const billId = (second || '').toLowerCase() === 'bill' ? third : undefined;
      return {
        pathname: '/(main)/(tabs)/pay',
        params: { ...queryParams, ...(billId ? { cardRef: billId } : {}) },
      };
    }

    // cikka://wallet/rewards (CI Points), cikka://wallet/main (cash wallet), cikka://wallet/vouchers/{id}
    if (headLower === 'wallet') {
      const sec = (second || '').toLowerCase();
      if (sec === 'vouchers' || sec === 'voucher') {
        return {
          pathname: '/(main)/my-coupons',
          params: { ...queryParams, ...(third ? { voucherId: third } : {}) },
        };
      }
      if (sec === 'rewards') return { pathname: '/(main)/wallet', params: { ...queryParams, tab: 'points' } };
      if (sec === 'main') return { pathname: '/(main)/wallet', params: { ...queryParams, tab: 'cashback' } };
      return { pathname: '/(main)/wallet', params: queryParams };
    }

    // cikka://profile/kyc → profile details drawer (no dedicated KYC/PAN screen exists)
    if (headLower === 'profile' && (second || '').toLowerCase() === 'kyc') {
      return { pathname: '/(main)/profile', params: { ...queryParams, openDrawer: 'detail', section: 'kyc' } };
    }

    // cikka://mall/product/{id}, mall/collection/{slug}, mall/events/{id}
    if (headLower === 'mall' && second) {
      const sec = second.toLowerCase();
      if (sec === 'product' && third) {
        return { pathname: '/(main)/mall-product', params: { ...queryParams, id: third } };
      }
      if (sec === 'collection' || sec === 'collections') {
        return { pathname: '/(main)/(tabs)/mall', params: { ...queryParams, ...(third ? { collection: third } : {}) } };
      }
      if (sec === 'events' || sec === 'event') {
        return { pathname: '/(main)/(tabs)/mall', params: { ...queryParams, ...(third ? { eventId: third } : {}) } };
      }
    }

    // /invite-:code or /invite/:code
    if (headLower === 'invite' || headLower.startsWith('invite-')) {
      const code = headLower.startsWith('invite-')
        ? head.slice('invite-'.length)
        : second || queryParams.code || '';
      return {
        pathname: '/(main)/profile',
        inviteCode: code || undefined,
        params: {
          ...queryParams,
          openDrawer: 'referrals',
          ...(code ? { inviteCode: code } : {}),
        },
      };
    }

    // /mall/:id or /cikkamall/:id
    if (headLower === 'mall' || headLower === 'cikkamall') {
      if (second) {
        return {
          pathname: '/(main)/mall-product',
          params: { ...queryParams, id: second },
        };
      }
      return { pathname: '/(main)/(tabs)/mall', params: queryParams };
    }

    // /rewards/product/:id, /rewards/coupon/:id, /rewardstore/:id, /gift-cards/:id
    if (headLower === 'rewardstore' && second) {
      return {
        pathname: '/(main)/reward-product',
        params: { ...queryParams, id: second },
      };
    }

    if ((headLower === 'gift-cards' || headLower === 'coupon') && second) {
      return {
        pathname: '/(main)/(tabs)/rewards',
        params: { ...queryParams, tab: 'coupons', brandId: second },
      };
    }

    if (headLower === 'rewards') {
      const secLower = (second || '').toLowerCase();
      if (secLower === 'product' && third) {
        return {
          pathname: '/(main)/reward-product',
          params: { ...queryParams, id: third },
        };
      }
      if ((secLower === 'coupon' || secLower === 'coupons') && third) {
        return {
          pathname: '/(main)/(tabs)/rewards',
          params: { ...queryParams, tab: 'coupons', brandId: third },
        };
      }
      return { pathname: '/(main)/(tabs)/rewards', params: queryParams };
    }

    if (headLower === 'wallet') {
      return { pathname: '/(main)/wallet', params: queryParams };
    }
    if (headLower === 'orders') {
      return {
        pathname: '/(main)/orders',
        params: { ...queryParams, ...(second ? { highlightOrderId: second } : {}) },
      };
    }
    if (headLower === 'my-coupons' || headLower === 'vouchers') {
      return {
        pathname: '/(main)/my-coupons',
        params: { ...queryParams, ...(second ? { voucherId: second } : {}) },
      };
    }
    if (headLower === 'payment-history' || headLower === 'pay-history') {
      return { pathname: '/(main)/payment-history', params: queryParams };
    }
    if (headLower === 'statements') {
      return { pathname: '/(main)/statements', params: queryParams };
    }
    if (headLower === 'notifications') {
      return { pathname: '/(main)/notifications', params: queryParams };
    }
    if (headLower === 'security-settings') {
      return { pathname: '/(main)/security-settings', params: queryParams };
    }
    if (headLower === 'profile') {
      return { pathname: '/(main)/profile', params: queryParams };
    }

    return null;
  } catch {
    return null;
  }
}
