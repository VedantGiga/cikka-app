import AsyncStorage from '@react-native-async-storage/async-storage';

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

/**
 * Normalizes both https://cikka.club/... and cikkaapp://... incoming URLs
 * into internal Expo Router paths + params.
 */
export function parseCikkaDeepLink(rawUrl: string): ParsedDeepLink | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  try {
    const trimmed = rawUrl.trim();
    const isCustomScheme = /^cikkaapp:\/\//i.test(trimmed);
    const isCikkaWeb = /^https?:\/\/([a-z0-9-]+\.)?cikka\.club(\/|$)/i.test(trimmed);
    if (!isCustomScheme && !isCikkaWeb) return null;

    let pathPart = '';
    const queryParams: Record<string, string> = {};

    if (isCustomScheme) {
      const withoutScheme = trimmed.replace(/^cikkaapp:\/\//i, '');
      const [p, q] = withoutScheme.split('?');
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

    const rawSegments = pathPart
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean)
      .map((s) => decodeURIComponent(s));

    // Strip leading 'api' if requested via api.cikka.club/api/mall/...
    const segments = rawSegments.length > 0 && rawSegments[0].toLowerCase() === 'api'
      ? rawSegments.slice(1)
      : rawSegments;

    if (segments.length === 0) {
      return { pathname: '/(main)/(tabs)/home', params: queryParams };
    }

    const [head, second, third] = segments;
    const headLower = head.toLowerCase();

    // /invite/:code
    if (headLower === 'invite') {
      const code = second || queryParams.code || '';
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
