import { Platform } from 'react-native';

/**
 * Safely sets the Android system 3-button navigation bar to transparent
 * with proper icon contrast (dark or light buttons).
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


