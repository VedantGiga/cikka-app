import { clearSystemPromptBusy, markSystemPromptBusy } from '../utils/systemPromptGate';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';
import { SECURITY_STORAGE_KEYS } from '../utils/sessionStorage';

const LOCK_TYPE_KEY = SECURITY_STORAGE_KEYS.LOCK_TYPE;
const PIN_HASH_KEY = SECURITY_STORAGE_KEYS.PIN_HASH;

export type SecurityLockType = 'DEVICE_LOCK';
export type BiometricType = 'FACE_ID' | 'FINGERPRINT' | 'BIOMETRICS' | 'NONE';

export interface DeviceSecurityStatus {
  hasDeviceLock: boolean; // Phone has PIN, pattern, password, or biometrics set
  hasBiometrics: boolean; // Phone has fingerprint or face enrolled
  biometricType: BiometricType;
  securityLevel: LocalAuthentication.SecurityLevel;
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

let _cachedStatus: DeviceSecurityStatus | null = null;
let _cachedStatusTime = 0;
const STATUS_CACHE_TTL = 60000; // 60 seconds cache

export const SecurityService = {
  /**
   * Invalidate cached device status (e.g. after returning from OS Settings).
   */
  invalidateDeviceStatusCache(): void {
    _cachedStatus = null;
    _cachedStatusTime = 0;
  },

  /**
   * Get user's configured lock type ('DEVICE_LOCK')
   */
  async getLockType(): Promise<SecurityLockType | null> {
    try {
      const val = await AsyncStorage.getItem(LOCK_TYPE_KEY);
      if (val === 'DEVICE_LOCK') {
        return val;
      }
      if (val === 'CIKKA_PIN') {
        // Automatically migrate legacy CIKKA_PIN to native DEVICE_LOCK and delete PIN hash
        await AsyncStorage.setItem(LOCK_TYPE_KEY, 'DEVICE_LOCK');
        await deleteSecureItem(PIN_HASH_KEY);
        return 'DEVICE_LOCK';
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
   * Check if user has already configured native device lock
   */
  async hasSecurityConfigured(): Promise<boolean> {
    const lockType = await this.getLockType();
    return lockType === 'DEVICE_LOCK';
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
   * Determine device security status using native Android/iOS APIs (cached for speed)
   */
  async getDeviceSecurityStatus(forceRefresh = false): Promise<DeviceSecurityStatus> {
    if (!forceRefresh && _cachedStatus && Date.now() - _cachedStatusTime < STATUS_CACHE_TTL) {
      return _cachedStatus;
    }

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

      const status: DeviceSecurityStatus = {
        hasDeviceLock,
        hasBiometrics: isEnrolled,
        biometricType,
        securityLevel: enrolledLevel,
      };
      _cachedStatus = status;
      _cachedStatusTime = Date.now();
      return status;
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

      // Fast check using cached device status to avoid IPC bridge delay
      const status = await this.getDeviceSecurityStatus(false);
      if (!status.hasDeviceLock) {
        return {
          success: false,
          notEnrolled: true,
          error: 'No device lock found',
        };
      }

      markSystemPromptBusy(120_000);
      let result: Awaited<ReturnType<typeof LocalAuthentication.authenticateAsync>>;
      try {
      result = await LocalAuthentication.authenticateAsync({
        promptMessage: title,
        promptSubtitle: subtitle,
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
        requireConfirmation: false,
      });
      } finally {
        clearSystemPromptBusy(1800);
      }

      if (result.success) {
        return { success: true };
      }

      const errCode = String((result as any).error || '').toLowerCase();
      const notEnrolled = ['not_enrolled', 'passcode_not_set', 'no_biometrics'].includes(errCode);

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
