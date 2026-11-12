import { Clipboard, Platform } from 'react-native';

/**
 * Copies text reliably on iOS, Android, and Web without relying on web-only navigator APIs.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  const value = String(text ?? '');
  if (!value) return false;

  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }

    Clipboard.setString(value);
    return true;
  } catch (err) {
    try {
      Clipboard.setString(value);
      return true;
    } catch {
      console.warn('[clipboard] Failed to copy text:', err);
      return false;
    }
  }
}
