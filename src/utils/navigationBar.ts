import { Platform } from 'react-native';

/**
 * Safely sets the Android system 3-button navigation bar style.
 * 'dark' style turns the navigation icons (back, home, recents) to dark/black.
 * 'light' style turns the navigation icons to light/white.
 */
export async function setAndroidNavBarStyle(style: 'dark' | 'light' = 'dark'): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    const NavigationBar = await import('expo-navigation-bar');
    const buttonStyle = style === 'dark' ? 'dark' : 'light';
    const bgColor = style === 'dark' ? '#ffffff' : '#050507';
    const borderColor = style === 'dark' ? '#e2e8f0' : '#1e1e24';

    if (NavigationBar) {
      if (typeof NavigationBar.setButtonStyleAsync === 'function') {
        await NavigationBar.setButtonStyleAsync(buttonStyle).catch(() => {});
      }
      if (typeof NavigationBar.setBackgroundColorAsync === 'function') {
        await NavigationBar.setBackgroundColorAsync(bgColor).catch(() => {});
      }
      if (typeof NavigationBar.setBorderColorAsync === 'function') {
        await NavigationBar.setBorderColorAsync(borderColor).catch(() => {});
      }
    }
  } catch {
    // Gracefully ignore on unsupported devices or missing native bindings
  }
}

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

export function setAndroidNavBarLight(): void {
  setAndroidNavBarStyle('light').catch(() => {});
  setTimeout(() => {
    setAndroidNavBarStyle('light').catch(() => {});
  }, 100);
  setTimeout(() => {
    setAndroidNavBarStyle('light').catch(() => {});
  }, 300);
}


