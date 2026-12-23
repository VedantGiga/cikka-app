import type { useRouter } from 'expo-router';
import {
  MainTabName,
  normalizeMainTab,
  setGlobalLastActiveTab, isTabsLayoutMounted } from './activeTabState';

export type MainRouter = ReturnType<typeof useRouter>;

let lastAnyPushTs = 0;
let lastPushRoute: { key: string; ts: number } = { key: '', ts: 0 };

export const resetPushGuard = (): void => {
  lastAnyPushTs = 0;
  lastPushRoute = { key: '', ts: 0 };
};

/**
 * Global rapid-tap guard for stack pushes: prevents opening duplicate screens
 * when a user taps a card, category, cart, checkout, or favourite button multiple times.
 */
export const shouldAllowPush = (routeKey: string): boolean => {
  const now = Date.now();
  if (now - lastAnyPushTs < 700) {
    return false;
  }
  if (lastPushRoute.key === routeKey && now - lastPushRoute.ts < 1800) {
    return false;
  }
  lastAnyPushTs = now;
  lastPushRoute = { key: routeKey, ts: now };
  return true;
};

interface HandleMainNavigateOptions {
  /** Additional route params merged for non-tab stack screens (e.g. `{ from: 'profile' }`). */
  extraParams?: Record<string, any>;
  /** Replace current stack route instead of pushing when opening a stack screen. */
  replace?: boolean;
}

const buildTabUrl = (tab: MainTabName, data?: any) => {
  if (!data || typeof data !== 'object') {
    return `/(main)/(tabs)/${tab}` as any;
  }
  const primitiveParams: Record<string, string> = {};
  for (const [key, value] of Object.entries(data)) {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      primitiveParams[key] = String(value);
    }
  }
  if (Object.keys(primitiveParams).length === 0) {
    return `/(main)/(tabs)/${tab}` as any;
  }
  return { pathname: `/(main)/(tabs)/${tab}` as any, params: primitiveParams } as any;
};

const normalizeScreenRoute = (screen: string): string => {
  if (screen === 'history') return 'payment-history';
  if (
    screen === 'rateOrder' ||
    screen === 'rate-order' ||
    screen === 'rateProduct' ||
    screen === 'rate-product' ||
    screen === 'rateReview' ||
    screen === 'rate-review'
  ) {
    return 'rate-review';
  }
  return screen;
};

/**
 * Navigates to one of the 5 virtual `(tabs)` screens (`home`, `pay`, `mall`, `rewards`, `profile`)
 * without creating duplicate `(tabs)` entries on the `(main)` stack.
 */
export const navigateToMainTab = (
  router: MainRouter,
  tab: MainTabName | string,
  data?: any
) => {
  const normalizedTab = normalizeMainTab(tab) || 'home';
  setGlobalLastActiveTab(normalizedTab, data);

  try {
    if (isTabsLayoutMounted() && router.canGoBack() && typeof (router as any).dismissAll === 'function') {
      (router as any).dismissAll();
      return;
    }
    router.replace(buildTabUrl(normalizedTab, data));
  } catch {
    try {
      (router as any).navigate(buildTabUrl(normalizedTab, data));
    } catch { }
  }
};

/**
 * Unified `onNavigate(screen, data)` handler for `(main)` stack screens and tabs.
 */
export const handleMainNavigate = (
  router: MainRouter,
  screen: string,
  data?: any,
  options?: HandleMainNavigateOptions
) => {
  if (!screen) return;

  const performNavigation = () => {
    try {
      if (screen === 'auth') {
        router.replace('/(auth)/onboarding' as any);
        return;
      }

      if (screen === 'add-card') {
        if (!shouldAllowPush('add-card')) return;
        router.push({ pathname: '/(main)/add-card', params: data } as any);
        return;
      }

      const targetTab = normalizeMainTab(screen);
      if (targetTab) {
        navigateToMainTab(router, targetTab, data);
        return;
      }

      const targetScreen = normalizeScreenRoute(screen);
      const mergedParams = options?.extraParams
        ? { ...(data && typeof data === 'object' ? data : {}), ...options.extraParams }
        : data;

      const target = mergedParams
        ? ({ pathname: `/(main)/${targetScreen}` as any, params: mergedParams } as any)
        : (`/(main)/${targetScreen}` as any);

      if (options?.replace) {
        router.replace(target);
      } else {
        const pushKey = mergedParams && typeof mergedParams === 'object'
          ? `${targetScreen}:${mergedParams.id || mergedParams.category || mergedParams.slug || ''}`
          : targetScreen;
        if (!shouldAllowPush(pushKey)) return;
        router.push(target);
      }
    } catch (err: any) {
      console.warn('[mainNavigation] Navigation deferred:', err?.message);
      setTimeout(() => {
        try {
          if (screen === 'auth') {
            router.replace('/(auth)/onboarding' as any);
          } else {
            router.replace('/(auth)/onboarding' as any);
          }
        } catch { }
      }, 50);
    }
  };

  performNavigation();
};

/**
 * Pops back to the exact previous stack screen or `(tabs)` layer without overwriting
 * `activeTabState`. Falls back to `navigateToMainTab` when there is no back stack (cold start).
 */
export const goBackOrToTab = (
  router: MainRouter,
  fallbackTab: MainTabName = 'home',
  fallbackData?: any
) => {
  resetPushGuard();
  if (router.canGoBack()) {
    router.back();
    return;
  }
  navigateToMainTab(router, fallbackTab, fallbackData);
};


/**
 * Leave a stacked flow (checkout → order placed → …) and land on a main tab in one step,
 * without the screens underneath flashing while the stack unwinds.
 */
export const exitFlowToMainTab = (router: MainRouter, tab: MainTabName | string, data?: any) => {
  const normalizedTab = normalizeMainTab(tab) || 'home';
  const r = router as any;
  let canDismiss = false;
  try {
    canDismiss = typeof r.canDismiss === 'function' && r.canDismiss() && typeof r.dismissAll === 'function';
  } catch { }

  // Fast path: the tabs layout is already alive underneath. Switch its tab in place (it listens
  // to the global active-tab state) and pop the flow — no tabs re-mount, no heavy re-render.
  if (canDismiss && isTabsLayoutMounted()) {
    setGlobalLastActiveTab(normalizedTab, data);
    try {
      r.dismissAll();
      return;
    } catch { }
  }
  navigateToMainTab(router, normalizedTab, data);
};
