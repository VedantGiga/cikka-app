import * as NavigationBar from 'expo-navigation-bar';
import { useEffect } from 'react';
import { isSystemPromptBusy } from './systemPromptGate';
import { AppState, AppStateStatus, Platform } from 'react-native';

/**
 * Android 3-Button Navigation Bar Controller
 *
 * Rules:
 * 1. Navigation bar background MUST be 100% transparent at all times across all screens.
 * 2. Navigation buttons (Back, Home, Recent Apps) MUST be WHITE on all Reward Store & Dark screens.
 * 3. Navigation buttons MUST be BLACK on all other light screens.
 *
 * Expo Navigation Bar Mapping:
 * - White buttons: setButtonStyleAsync('light')
 * - Black buttons: setButtonStyleAsync('dark')
 * - Transparent bar: setPositionAsync('absolute') + setBackgroundColorAsync('#00000000') + setBorderColorAsync('#00000000')
 */

let navBarTimers: ReturnType<typeof setTimeout>[] = [];
let currentAppliedStyle: 'dark' | 'light' = 'dark';
let hasInitializedBarLayout = false;

function clearNavBarTimers(): void {
  navBarTimers.forEach((id) => clearTimeout(id));
  navBarTimers = [];
}

/**
 * Checks whether a given route or screen corresponds to the Reward Store.
 */
export function isRewardStoreScreen(
  screenOrRoute?: string | string[] | null,
  activeTab?: string | null
): boolean {
  if (activeTab === 'rewards') return true;
  if (!screenOrRoute) return false;

  const check = (str: string): boolean => {
    const s = str.toLowerCase().trim();
    if (!s) return false;
    if (
      s === 'rewards' ||
      s.includes('/rewards') ||
      s.includes('reward-') ||
      s.startsWith('reward') ||
      s.includes('coupon-success') ||
      s.includes('coupon-detail') ||
      s.includes('my-coupons') ||
      s.includes('all-categories')
    ) {
      return true;
    }
    return false;
  };

  if (Array.isArray(screenOrRoute)) {
    return screenOrRoute.some((segment) => check(segment));
  }
  return check(screenOrRoute);
}

/**
 * Applies the Android 3-button navigation bar styling with transparency and proper button color.
 * Concurrent execution ensures atomic styling with zero visual flicker.
 */
export async function setAndroidNavBarStyle(style: 'dark' | 'light' = 'dark'): Promise<void> {
  if (Platform.OS !== 'android') return;

  currentAppliedStyle = style;

  try {
    const buttonStyle = style === 'light' ? 'light' : 'dark';

    const ops: Promise<any>[] = [
      typeof NavigationBar.setButtonStyleAsync === 'function'
        ? NavigationBar.setButtonStyleAsync(buttonStyle).catch(() => {})
        : Promise.resolve(),
    ];

    if (!hasInitializedBarLayout) {
      hasInitializedBarLayout = true;
      ops.push(
        typeof NavigationBar.setPositionAsync === 'function'
          ? NavigationBar.setPositionAsync('absolute').catch(() => {})
          : Promise.resolve(),
        typeof NavigationBar.setBackgroundColorAsync === 'function'
          ? NavigationBar.setBackgroundColorAsync('#00000000').catch(() => {})
          : Promise.resolve(),
        typeof NavigationBar.setBorderColorAsync === 'function'
          ? NavigationBar.setBorderColorAsync('#00000000').catch(() => {})
          : Promise.resolve(),
        typeof NavigationBar.setVisibilityAsync === 'function'
          ? NavigationBar.setVisibilityAsync('visible').catch(() => {})
          : Promise.resolve(),
        typeof NavigationBar.setBehaviorAsync === 'function'
          ? NavigationBar.setBehaviorAsync('inset-touch').catch(() => {})
          : Promise.resolve()
      );
    }

    await Promise.all(ops);
  } catch {
    // Gracefully ignore on unsupported devices or missing native bindings
  }
}

/**
 * Schedules applying navbar style immediately and at staggered intervals to survive
 * Android native fragment transitions, keyboard dismissal, and window inset recalculations.
 */
let lastScheduledStyle: 'dark' | 'light' | null = null;

function scheduleNavBarStyle(style: 'dark' | 'light', force = false): void {
  if (Platform.OS !== 'android') return;

  // Already applied: skip. Every native system-bar call can trigger an Android
  // window-insets relayout, which drops frames mid tab-switch animation.
  if (!force && hasInitializedBarLayout && lastScheduledStyle === style) return;
  if (force) {
    hasInitializedBarLayout = false;
  }
  lastScheduledStyle = style;

  clearNavBarTimers();

  // Immediate execution
  setAndroidNavBarStyle(style).catch(() => {});

  // One late retry after transitions settle (survives fragment/keyboard inset changes)
  const delays = [450];
  delays.forEach((delay) => {
    const timer = setTimeout(() => {
      setAndroidNavBarStyle(style).catch(() => {});
    }, delay);
    navBarTimers.push(timer);
  });
}

/**
 * Sets the navigation bar to transparent with BLACK (dark) buttons.
 */
export function setAndroidNavBarDark(): void {
  scheduleNavBarStyle('dark');
}

/**
 * Sets the navigation bar to transparent with WHITE (light) buttons.
 */
export function setAndroidNavBarLight(): void {
  scheduleNavBarStyle('light');
}

/**
 * Updates the navigation bar based on whether the current screen is in the Reward Store.
 * @param isRewardStore true = white buttons, false = black buttons. Transparent bg always.
 */
export function updateAndroidNavBar(isRewardStore: boolean): void {
  if (isRewardStore) {
    setAndroidNavBarLight();
  } else {
    setAndroidNavBarDark();
  }
}

/**
 * Adapts the Android 3-button navigation bar.
 */
export function adaptAndroidNavBarToScreen(screenOrTheme?: string | boolean): void {
  if (typeof screenOrTheme === 'boolean') {
    updateAndroidNavBar(screenOrTheme);
    return;
  }
  if (screenOrTheme === 'rewards' || screenOrTheme === 'reward') {
    setAndroidNavBarLight();
    return;
  }
  // Default to dark/black buttons for light themes, or light/white buttons for dark themes
  setAndroidNavBarDark();
}

/**
 * Hook to automatically adapt the Android 3-button navigation bar when a screen mounts or changes.
 */
export function useAdaptiveAndroidNavBar(screenOrTheme?: string | boolean): void {
  useEffect(() => {
    adaptAndroidNavBarToScreen(screenOrTheme);
  }, [screenOrTheme]);
}

// Global AppState listener to re-apply transparent navigation bar when returning from background
if (Platform.OS === 'android') {
  AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
    // Re-apply only after a real resume, never during/just after the OS biometric prompt (its AppState
    // bursts made every restyle relayout the whole window).
    if (nextAppState === 'active' && !isSystemPromptBusy()) {
      scheduleNavBarStyle(currentAppliedStyle, true);
    }
  });
}
