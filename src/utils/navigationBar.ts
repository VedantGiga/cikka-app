import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Android 3-Button Navigation Bar Controller
 *
 * Rules:
 * 1. Navigation bar background MUST be transparent at all times across all screens.
 * 2. Navigation buttons (Back, Home, Recent Apps) MUST be WHITE on all Reward Store screens.
 * 3. Navigation buttons MUST be BLACK on all other screens.
 *
 * Expo Navigation Bar Mapping:
 * - White buttons: setButtonStyleAsync('light')
 * - Black buttons: setButtonStyleAsync('dark')
 * - Transparent bar: setPositionAsync('absolute') + setBackgroundColorAsync('#00000000') + setBorderColorAsync('#00000000')
 */

let navBarTimers: ReturnType<typeof setTimeout>[] = [];

function clearNavBarTimers(): void {
  navBarTimers.forEach((id) => clearTimeout(id));
  navBarTimers = [];
}

/**
 * Checks whether a given route or screen corresponds to the Reward Store.
 *
 * Reward Store screens include:
 * - The Rewards tab ('rewards' or '/(tabs)/rewards')
 * - Reward product details ('reward-product')
 * - Reward cart ('reward-cart')
 * - Reward checkout ('reward-checkout')
 * - Reward order placed ('reward-order-placed')
 * - Reward 3D experience ('reward-3d-experience')
 * - Reward coupon claim / detail / my coupons ('coupon-success', 'coupon-detail', 'my-coupons')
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
      s.includes('my-coupons')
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
 * Includes fallback handling for edge-to-edge Android versions.
 */
export async function setAndroidNavBarStyle(style: 'dark' | 'light' = 'dark'): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    const NavigationBar = await import('expo-navigation-bar');
    if (!NavigationBar) return;

    // 1. Ensure absolute positioning so navigation bar floats transparently over content
    if (typeof NavigationBar.setPositionAsync === 'function') {
      await NavigationBar.setPositionAsync('absolute').catch(() => {});
    }

    // 2. Ensure transparent background color (#00000000)
    if (typeof NavigationBar.setBackgroundColorAsync === 'function') {
      await NavigationBar.setBackgroundColorAsync('#00000000').catch(() => {});
    }

    // 3. Ensure transparent top border/divider
    if (typeof NavigationBar.setBorderColorAsync === 'function') {
      await NavigationBar.setBorderColorAsync('#00000000').catch(() => {});
    }

    // 4. Set button color: 'light' = white buttons, 'dark' = black buttons
    const buttonStyle = style === 'light' ? 'light' : 'dark';
    if (typeof NavigationBar.setButtonStyleAsync === 'function') {
      await NavigationBar.setButtonStyleAsync(buttonStyle).catch(() => {});
    }
  } catch {
    // Gracefully ignore on unsupported devices or missing native bindings
  }
}

/**
 * Schedules applying navbar style immediately and at staggered intervals to survive
 * Android native fragment transitions and window inset recalculations.
 */
function scheduleNavBarStyle(style: 'dark' | 'light'): void {
  if (Platform.OS !== 'android') return;

  clearNavBarTimers();

  // Immediate execution
  setAndroidNavBarStyle(style).catch(() => {});

  // Staggered retries for native fragment animation completion
  const delays = [80, 250, 500];
  delays.forEach((delay) => {
    const timer = setTimeout(() => {
      setAndroidNavBarStyle(style).catch(() => {});
    }, delay);
    navBarTimers.push(timer);
  });
}

/**
 * Sets the navigation bar to transparent with BLACK (dark) buttons.
 * Used for all non-reward store screens.
 */
export function setAndroidNavBarDark(): void {
  scheduleNavBarStyle('dark');
}

/**
 * Sets the navigation bar to transparent with WHITE (light) buttons.
 * Used for all Reward Store screens.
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
 * In accordance with app navigation rules:
 * - Transparent background on all screens.
 * - White buttons on reward store screens.
 * - Black buttons on all other screens.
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
  // All other screens get dark/black buttons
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
