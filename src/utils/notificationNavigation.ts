import { apiRequest } from '@/api/client';
import { parseCikkaDeepLink } from '@/utils/deepLinks';
import { handleMainNavigate, navigateToMainTab, type MainRouter } from '@/utils/mainNavigation';

/** Pending "focus this card on the Pay screen" request (set by a deep link, consumed by PayScreen). */
let pendingPayFocus: { cardRef: string; boost?: string } | null = null;

export function setPendingPayFocus(cardRef: string, boost?: string) {
  pendingPayFocus = cardRef ? { cardRef, boost } : null;
}

export function peekPendingPayFocus() {
  return pendingPayFocus;
}

export function clearPendingPayFocus() {
  pendingPayFocus = null;
}

export interface NotificationRouteData {
  url?: string;
  screen?: string;
  params?: Record<string, any>;
  [k: string]: any;
}

/** Navigate to an already-parsed deep link. Never throws. */
export function navigateToParsedLink(
  router: MainRouter,
  parsed: { pathname: string; params: Record<string, string> },
) {
  try {
    const tabMatch = /^\/\(main\)\/\(tabs\)\/(\w+)$/.exec(parsed.pathname);
    if (tabMatch && tabMatch[1] === 'pay' && parsed.params?.cardRef) {
      setPendingPayFocus(parsed.params.cardRef, parsed.params.boost);
    }
    if (tabMatch) {
      navigateToMainTab(router, tabMatch[1], parsed.params);
      return;
    }
    router.push({ pathname: parsed.pathname as any, params: parsed.params } as any);
  } catch {
    try {
      navigateToMainTab(router, 'home');
    } catch { }
  }
}

/**
 * Single entry point for push taps and in-app notification rows: prefers `data.url`
 * (parsed by parseCikkaDeepLink), falls back to legacy `screen`/`params`, else Home.
 */
export function routeNotificationData(router: MainRouter, data: NotificationRouteData | undefined | null) {
  try {
    const url = typeof data?.url === 'string' ? data.url : '';
    if (url) {
      const parsed = parseCikkaDeepLink(url);
      if (parsed && !parsed.inviteCode) {
        navigateToParsedLink(router, parsed);
        return;
      }
    }
    if (data?.screen && typeof data.screen === 'string') {
      handleMainNavigate(router, data.screen, data.params);
      return;
    }
    navigateToMainTab(router, 'home');
  } catch {
    try {
      navigateToMainTab(router, 'home');
    } catch { }
  }
}

const trackedOpens = new Set<string>();

/** Fire-and-forget POST /user-notifications/:id/opened. Never throws, never awaited by navigation. */
export function trackNotificationOpened(notificationId?: string | null) {
  const id = String(notificationId || '').trim();
  if (!id || id.startsWith('mock') || trackedOpens.has(id)) return;
  trackedOpens.add(id);
  try {
    Promise.resolve(apiRequest(`/user-notifications/${encodeURIComponent(id)}/opened`, { method: 'POST' })).catch(() => { });
  } catch { }
}
