import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Safely sets the Android system 3-button navigation bar to transparent
 * with proper icon contrast (dark or light buttons).
 *
 * - 'dark': dark icons on transparent background (for light/white screens).
 * - 'light': light/white icons on transparent background (for dark/black screens).
 */
export async function setAndroidNavBarStyle(style: 'dark' | 'light' = 'dark'): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    const NavigationBar = await import('expo-navigation-bar');
    const buttonStyle = style === 'dark' ? 'dark' : 'light';

    if (NavigationBar) {
      if (typeof NavigationBar.setPositionAsync === 'function') {
        await NavigationBar.setPositionAsync('absolute').catch(() => {});
      }
      if (typeof NavigationBar.setBackgroundColorAsync === 'function') {
        // Transparent navigation bar background
        await NavigationBar.setBackgroundColorAsync('#00000000').catch(() => {});
      }
      if (typeof NavigationBar.setBorderColorAsync === 'function') {
        await NavigationBar.setBorderColorAsync('#00000000').catch(() => {});
      }
      if (typeof NavigationBar.setButtonStyleAsync === 'function') {
        await NavigationBar.setButtonStyleAsync(buttonStyle).catch(() => {});
      }
    }
  } catch {
    // Gracefully ignore on unsupported devices or missing native bindings
  }
}

/**
 * Sets the navigation bar to transparent with DARK icons (for white/light screens).
 */
export function setAndroidNavBarDark(): void {
  // Run immediately, then after transition delays so native stack fragment transitions do not overwrite it
  setAndroidNavBarStyle('dark').catch(() => {});
  setTimeout(() => {
    setAndroidNavBarStyle('dark').catch(() => {});
  }, 100);
  setTimeout(() => {
    setAndroidNavBarStyle('dark').catch(() => {});
  }, 300);
  setTimeout(() => {
    setAndroidNavBarStyle('dark').catch(() => {});
  }, 600);
}

/**
 * Sets the navigation bar to transparent with LIGHT (white) icons (for dark/black screens).
 */
export function setAndroidNavBarLight(): void {
  setAndroidNavBarStyle('light').catch(() => {});
  setTimeout(() => {
    setAndroidNavBarStyle('light').catch(() => {});
  }, 100);
  setTimeout(() => {
    setAndroidNavBarStyle('light').catch(() => {});
  }, 300);
  setTimeout(() => {
    setAndroidNavBarStyle('light').catch(() => {});
  }, 600);
}

/**
 * Adapts the Android 3-button navigation bar to a specific screen theme:
 * - 'light' screen (white/light bg): transparent background with dark buttons.
 * - 'dark' screen (dark/black bg): transparent background with light (white) buttons.
 */
export function adaptAndroidNavBarToScreen(screenTheme: 'light' | 'dark'): void {
  if (screenTheme === 'light') {
    setAndroidNavBarDark();
  } else {
    setAndroidNavBarLight();
  }
}

/**
 * Hook to automatically adapt the Android 3-button navigation bar when a screen mounts or changes theme.
 * @param screenTheme 'light' for light/white screens, 'dark' for dark/black screens.
 */
export function useAdaptiveAndroidNavBar(screenTheme: 'light' | 'dark' = 'dark'): void {
  useEffect(() => {
    adaptAndroidNavBarToScreen(screenTheme);
  }, [screenTheme]);
}
