import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import {
  SecurityService,
  SecurityLockType,
  BiometricType,
  DeviceSecurityStatus,
} from '../services/security.service';
import { useAuth } from './AuthContext';

export interface DeviceLockChoiceResult {
  success: boolean;
  notEnrolled?: boolean;
  error?: string;
}

interface SecurityContextType {
  isLoadingSecurity: boolean;
  isLocked: boolean;
  lockType: SecurityLockType | null;
  hasSecurityConfigured: boolean;
  hasDeviceLock: boolean;
  hasBiometrics: boolean;
  biometricType: BiometricType;
  isBackgrounded: boolean;
  isPrompting: boolean;
  setDeviceLockChoice: () => Promise<DeviceLockChoiceResult>;
  setCikkaPinChoice: (pin: string) => Promise<{ success: boolean; error?: string }>;
  unlockApp: () => Promise<{ success: boolean; notEnrolled?: boolean; error?: string }>;
  unlockWithPin: (pin: string) => Promise<{ success: boolean; error?: string }>;
  verifyCikkaPin: (pin: string) => Promise<boolean>;
  lockApp: () => void;
  refreshSecurityStatus: () => Promise<void>;
  refreshDeviceCapabilities: () => Promise<DeviceSecurityStatus>;
  openDeviceSecuritySettings: () => Promise<boolean>;
}

const SecurityContext = createContext<SecurityContextType | undefined>(undefined);

export function SecurityProvider({ children }: { children: React.ReactNode }) {
  const { token, isLoading: isAuthLoading } = useAuth();

  const [isLoadingSecurity, setIsLoadingSecurity] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [lockType, setLockType] = useState<SecurityLockType | null>(null);
  const [hasSecurityConfigured, setHasSecurityConfigured] = useState(false);
  const [hasDeviceLock, setHasDeviceLock] = useState(false);
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const [biometricType, setBiometricType] = useState<BiometricType>('NONE');
  const [isBackgrounded, setIsBackgrounded] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);

  // Only cold launches (app process freshly opened after being killed / removed from Recents)
  // lock the app. Returning from Recents keeps the live runtime unlocked.
  const coldBootEvaluatedRef = useRef(false);
  const isPromptingRef = useRef(false);

  const refreshDeviceCapabilities = useCallback(async (): Promise<DeviceSecurityStatus> => {
    const status = await SecurityService.getDeviceSecurityStatus();
    setHasDeviceLock(status.hasDeviceLock);
    setHasBiometrics(status.hasBiometrics);
    setBiometricType(status.biometricType);
    return status;
  }, []);

  const refreshSecurityStatus = useCallback(async () => {
    try {
      const deviceStatus = await SecurityService.getDeviceSecurityStatus();
      setHasDeviceLock(deviceStatus.hasDeviceLock);
      setHasBiometrics(deviceStatus.hasBiometrics);
      setBiometricType(deviceStatus.biometricType);

      if (!token) {
        setLockType(null);
        setHasSecurityConfigured(false);
        setIsLocked(false);
        setIsBackgrounded(false);
        return;
      }

      const [savedLockType, isConfigured] = await Promise.all([
        SecurityService.getLockType(),
        SecurityService.hasSecurityConfigured(),
      ]);

      setLockType(savedLockType);
      setHasSecurityConfigured(isConfigured);
    } catch (err) {
      console.warn('[SecurityContext] Refresh failed:', err);
    }
  }, [token]);

  useEffect(() => {
    if (isAuthLoading) return;

    let cancelled = false;
    (async () => {
      const isColdBoot = !coldBootEvaluatedRef.current;
      coldBootEvaluatedRef.current = true;

      try {
        const deviceStatus = await SecurityService.getDeviceSecurityStatus();
        if (cancelled) return;
        setHasDeviceLock(deviceStatus.hasDeviceLock);
        setHasBiometrics(deviceStatus.hasBiometrics);
        setBiometricType(deviceStatus.biometricType);

        if (!token) {
          setLockType(null);
          setHasSecurityConfigured(false);
          setIsLocked(false);
          setIsBackgrounded(false);
          return;
        }

        const [savedLockType, isConfigured] = await Promise.all([
          SecurityService.getLockType(),
          SecurityService.hasSecurityConfigured(),
        ]);
        if (cancelled) return;

        setLockType(savedLockType);
        setHasSecurityConfigured(isConfigured);

        if (isColdBoot) {
          setIsLocked(Boolean(isConfigured));
        }
      } catch (err) {
        console.warn('[SecurityContext] Init failed:', err);
      } finally {
        if (!cancelled) {
          setIsLoadingSecurity(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, token]);

  const unlockApp = useCallback(async (): Promise<{ success: boolean; notEnrolled?: boolean; error?: string }> => {
    if (isPromptingRef.current) return { success: false };

    try {
      isPromptingRef.current = true;
      setIsPrompting(true);

      const result = await SecurityService.promptNativeDeviceUnlock(
        'Unlock Cikka',
        'Confirm your fingerprint, face, or phone PIN'
      );

      if (result.success) {
        setHasDeviceLock(true);
        setIsLocked(false);
        return { success: true };
      }

      if (result.notEnrolled) {
        setHasDeviceLock(false);
      }
      return result;
    } finally {
      isPromptingRef.current = false;
      setIsPrompting(false);
    }
  }, []);

  const setDeviceLockChoice = useCallback(async (): Promise<DeviceLockChoiceResult> => {
    if (isPromptingRef.current) return { success: false };
    try {
      isPromptingRef.current = true;
      setIsPrompting(true);

      const deviceStatus = await SecurityService.getDeviceSecurityStatus();
      setHasDeviceLock(deviceStatus.hasDeviceLock);
      setHasBiometrics(deviceStatus.hasBiometrics);
      setBiometricType(deviceStatus.biometricType);

      if (!deviceStatus.hasDeviceLock) {
        return {
          success: false,
          notEnrolled: true,
          error: 'No device lock found. Enable a phone lock in OS Settings first.',
        };
      }

      const result = await SecurityService.promptNativeDeviceUnlock(
        'Enable Device Lock',
        'Confirm your fingerprint, face, or phone PIN'
      );

      if (result.success) {
        await SecurityService.setLockType('DEVICE_LOCK');
        setLockType('DEVICE_LOCK');
        setHasSecurityConfigured(true);
        setIsLocked(false);
        return { success: true };
      }

      if (result.notEnrolled) {
        setHasDeviceLock(false);
      }

      return {
        success: false,
        notEnrolled: result.notEnrolled,
        error: result.error,
      };
    } finally {
      isPromptingRef.current = false;
      setIsPrompting(false);
    }
  }, []);

  const setCikkaPinChoice = useCallback(async (pin: string): Promise<{ success: boolean; error?: string }> => {
    if (!pin || pin.length !== 6) {
      return { success: false, error: 'PIN must be exactly 6 digits.' };
    }
    const ok = await SecurityService.setCikkaPin(pin);
    if (ok) {
      setLockType('CIKKA_PIN');
      setHasSecurityConfigured(true);
      setIsLocked(false);
      return { success: true };
    }
    return { success: false, error: 'Failed to save PIN. Please try again.' };
  }, []);

  const verifyCikkaPin = useCallback(async (pin: string): Promise<boolean> => {
    return await SecurityService.verifyCikkaPin(pin);
  }, []);

  const unlockWithPin = useCallback(async (pin: string): Promise<{ success: boolean; error?: string }> => {
    const valid = await SecurityService.verifyCikkaPin(pin);
    if (valid) {
      setIsLocked(false);
      return { success: true };
    }
    return { success: false, error: 'Incorrect PIN' };
  }, []);

  // Auto-prompt once on cold start if locked with DEVICE_LOCK and phone lock exists
  useEffect(() => {
    if (!isLoadingSecurity && isLocked && token && lockType === 'DEVICE_LOCK' && hasDeviceLock) {
      const timer = setTimeout(() => {
        unlockApp();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isLoadingSecurity, isLocked, token, lockType, hasDeviceLock, unlockApp]);

  const lockApp = useCallback(() => {
    setIsLocked(true);
  }, []);

  const openDeviceSecuritySettings = useCallback(() => {
    return SecurityService.openDeviceSecuritySettings();
  }, []);

  // AppState listener:
  // - Never re-lock when returning from Recent Apps in the nav bar.
  // - Refresh device lock enrollment on resume (e.g., returning from OS Settings).
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        if (!isPromptingRef.current) {
          setIsBackgrounded(true);
        }
      } else if (nextAppState === 'active') {
        setIsBackgrounded(false);
        refreshDeviceCapabilities().catch(() => {});
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, [refreshDeviceCapabilities]);

  return (
    <SecurityContext.Provider
      value={{
        isLoadingSecurity,
        isLocked,
        lockType,
        hasSecurityConfigured,
        hasDeviceLock,
        hasBiometrics,
        biometricType,
        isBackgrounded,
        isPrompting,
        setDeviceLockChoice,
        setCikkaPinChoice,
        unlockApp,
        unlockWithPin,
        verifyCikkaPin,
        lockApp,
        refreshSecurityStatus,
        refreshDeviceCapabilities,
        openDeviceSecuritySettings,
      }}
    >
      {children}
    </SecurityContext.Provider>
  );
}

export function useSecurity() {
  const ctx = useContext(SecurityContext);
  if (!ctx) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return ctx;
}
