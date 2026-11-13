import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';
import { SECURITY_STORAGE_KEYS } from '../utils/sessionStorage';

const LOCK_TYPE_KEY = SECURITY_STORAGE_KEYS.LOCK_TYPE;
const PIN_HASH_KEY = SECURITY_STORAGE_KEYS.PIN_HASH;
const PIN_SALT = 'CIKKA_LUXURY_PIN_SALT_V2';

export type SecurityLockType = 'DEVICE_LOCK' | 'CIKKA_PIN';
export type BiometricType = 'FACE_ID' | 'FINGERPRINT' | 'BIOMETRICS' | 'NONE';

export interface DeviceSecurityStatus {
  hasDeviceLock: boolean; // Phone has PIN, pattern, password, or biometrics set
  hasBiometrics: boolean; // Phone has fingerprint or face enrolled
  biometricType: BiometricType;
  securityLevel: LocalAuthentication.SecurityLevel;
}

async function hashPin(pin: string): Promise<string> {
  return await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${PIN_SALT}_${pin}`
  );
}

async function saveSecureItem(key: string, value: string): Promise<void> {
  try {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (isAvailable && Platform.OS !== 'web') {
      await SecureStore.setItemAsync(key, value);
    }
  } catch (err) {
    console.warn('[SecurityService] SecureStore setItem fallback:', err);
  }
  try {
    await AsyncStorage.setItem(key, value);
  } catch (err) {
    console.warn('[SecurityService] AsyncStorage setItem error:', err);
  }
}

async function getSecureItem(key: string): Promise<string | null> {
  try {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (isAvailable && Platform.OS !== 'web') {
      const val = await SecureStore.getItemAsync(key);
      if (val) return val;
    }
  } catch (err) {
    console.warn('[SecurityService] SecureStore getItem fallback:', err);
  }
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function deleteSecureItem(key: string): Promise<void> {
  try {
    const isAvailable = await SecureStore.isAvailableAsync();
    if (isAvailable && Platform.OS !== 'web') {
      await SecureStore.deleteItemAsync(key);
    }
  } catch (err) {
    console.warn('[SecurityService] SecureStore delete fallback:', err);
  }
  try {
    await AsyncStorage.removeItem(key);
  } catch (err) {
    console.warn('[SecurityService] AsyncStorage delete error:', err);
  }
}

export const SecurityService = {
  /**
   * Get user's configured lock type ('DEVICE_LOCK' or 'CIKKA_PIN')
   */
  async getLockType(): Promise<SecurityLockType | null> {
    try {
      const val = await AsyncStorage.getItem(LOCK_TYPE_KEY);
      if (val === 'DEVICE_LOCK' || val === 'CIKKA_PIN') {
        return val;
      }
      return null;
    } catch {
      return null;
    }
  },

  /**
   * Save user's lock type choice
   */
  async setLockType(type: SecurityLockType): Promise<void> {
    await AsyncStorage.setItem(LOCK_TYPE_KEY, type);
  },

  /**
   * Save custom 6-digit Cikka PIN securely
   */
  async setCikkaPin(pin: string): Promise<boolean> {
    if (!pin || pin.length !== 6 || !/^\d{6}$/.test(pin)) {
      return false;
    }
    const hashed = await hashPin(pin);
    await saveSecureItem(PIN_HASH_KEY, hashed);
    await AsyncStorage.setItem(LOCK_TYPE_KEY, 'CIKKA_PIN');
    return true;
  },

  /**
   * Verify input 6-digit PIN against stored SHA-256 hash
   */
  async verifyCikkaPin(pin: string): Promise<boolean> {
    if (!pin || pin.length !== 6) return false;
    const storedHash = await getSecureItem(PIN_HASH_KEY);
    if (!storedHash) return false;
    const inputHash = await hashPin(pin);
    return inputHash === storedHash;
  },

  /**
   * Check if 6-digit PIN is stored
   */
  async hasPinConfigured(): Promise<boolean> {
    const storedHash = await getSecureItem(PIN_HASH_KEY);
    return Boolean(storedHash);
  },

  /**
   * Check if user has already configured their lock choice
   */
  async hasSecurityConfigured(): Promise<boolean> {
    const lockType = await this.getLockType();
    if (lockType === 'DEVICE_LOCK') return true;
    if (lockType === 'CIKKA_PIN') {
      return await this.hasPinConfigured();
    }
    return false;
  },

  /**
   * Clear persisted security lock settings on sign-out.
   */
  async clearSecurity(): Promise<void> {
    await Promise.allSettled([
      deleteSecureItem(LOCK_TYPE_KEY),
      deleteSecureItem(PIN_HASH_KEY),
    ]);
  },

  /**
   * Determine device security status using native Android/iOS APIs
   */
  async getDeviceSecurityStatus(): Promise<DeviceSecurityStatus> {
    try {
      if (Platform.OS === 'web') {
        return {
          hasDeviceLock: true,
          hasBiometrics: false,
          biometricType: 'NONE',
          securityLevel: LocalAuthentication.SecurityLevel.SECRET,
        };
      }

      const [enrolledLevel, hasHardware, isEnrolled, supportedTypes] = await Promise.all([
        LocalAuthentication.getEnrolledLevelAsync(),
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
        LocalAuthentication.supportedAuthenticationTypesAsync(),
      ]);

      let biometricType: BiometricType = 'NONE';
      if (hasHardware && isEnrolled) {
        if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          biometricType = 'FACE_ID';
        } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          biometricType = 'FINGERPRINT';
        } else if (supportedTypes.length > 0) {
          biometricType = 'BIOMETRICS';
        }
      }

      const hasDeviceLock = enrolledLevel !== LocalAuthentication.SecurityLevel.NONE || isEnrolled;

      return {
        hasDeviceLock,
        hasBiometrics: isEnrolled,
        biometricType,
        securityLevel: enrolledLevel,
      };
    } catch (err) {
      console.warn('[SecurityService] getDeviceSecurityStatus error:', err);
      return {
        hasDeviceLock: false,
        hasBiometrics: false,
        biometricType: 'NONE',
        securityLevel: LocalAuthentication.SecurityLevel.NONE,
      };
    }
  },

  /**
   * Trigger the official native Android / iOS authentication dialog.
   */
  async promptNativeDeviceUnlock(
    title = 'Unlock Cikka',
    subtitle = 'Confirm your fingerprint, face, or phone PIN'
  ): Promise<{ success: boolean; error?: string; notEnrolled?: boolean }> {
    try {
      if (Platform.OS === 'web') {
        return { success: true };
      }

      const status = await this.getDeviceSecurityStatus();
      if (!status.hasDeviceLock) {
        return {
          success: false,
          notEnrolled: true,
          error: 'No device lock found',
        };
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: title,
        promptSubtitle: subtitle,
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
        requireConfirmation: false,
      });

      if (result.success) {
        return { success: true };
      }

      const errCode = String((result as any).error || '').toLowerCase();
      const notEnrolled = ['not_enrolled', 'passcode_not_set', 'not_available', 'no_biometrics'].includes(errCode);

      return {
        success: false,
        notEnrolled,
        error: result.error || 'Authentication canceled',
      };
    } catch (err: any) {
      console.warn('[SecurityService] promptNativeDeviceUnlock error:', err);
      return {
        success: false,
        error: err?.message || 'Authentication failed',
      };
    }
  },

  /**
   * Open OS Security Settings so the user can configure a phone lock (PIN/pattern/biometric).
   */
  async openDeviceSecuritySettings(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      if (Platform.OS === 'android') {
        try {
          await Linking.sendIntent('android.settings.SECURITY_SETTINGS');
          return true;
        } catch {
          try {
            await Linking.sendIntent('android.settings.SETTINGS');
            return true;
          } catch {
            await Linking.openSettings();
            return true;
          }
        }
      }
      await Linking.openSettings();
      return true;
    } catch (err) {
      console.warn('[SecurityService] openDeviceSecuritySettings error:', err);
      return false;
    }
  },
};
