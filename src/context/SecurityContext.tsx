import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import {
  SecurityService,
  SecurityLockType,
  BiometricType,
  DeviceSecurityStatus,
} from '../services/security.service';
import { useAuth } from './AuthContext';
import { isSystemPromptBusy } from '@/utils/systemPromptGate';

import { runTryAsync } from '@/utils/tryFlow';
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
  unlockApp: () => Promise<{ success: boolean; notEnrolled?: boolean; error?: string }>;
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
  const lastPromptEndRef = useRef(0);

  const refreshDeviceCapabilities = useCallback(async (force = false): Promise<DeviceSecurityStatus> => {
    const status = await SecurityService.getDeviceSecurityStatus(force);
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

      return await runTryAsync(async () => {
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
      }, async (err) => {
        console.warn('[SecurityContext] Init failed:', err);
      }, async () => {
        if (!cancelled) {
          setIsLoadingSecurity(false);
        }
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, token]);

  const unlockApp = useCallback(async (): Promise<{ success: boolean; notEnrolled?: boolean; error?: string }> => {
    if (isPromptingRef.current) return { success: false };

    return await runTryAsync(async () => {
      isPromptingRef.current = true;
      setIsPrompting(true);

      const result = await SecurityService.promptNativeDeviceUnlock(
        'Unlock Cikka',
        'Confirm your fingerprint, face, or phone PIN'
      );

      if (result.success) {
        setIsLocked(false);
        setHasDeviceLock(true);
        return { success: true };
      }

      if (result.notEnrolled) {
        // Only believe "no device lock" if a fresh check agrees; some phones report it when the prompt
        // is merely dismissed, and flipping this flag made the lock screen flicker.
        const fresh = await SecurityService.getDeviceSecurityStatus(true);
        if (!fresh.hasDeviceLock) setHasDeviceLock(false);
        else return { success: false, error: 'Could not verify. Try again.' };
      }
      return result;
    }, null, async () => {
      lastPromptEndRef.current = Date.now();
      isPromptingRef.current = false;
      setIsPrompting(false);
    });
  }, []);

  const setDeviceLockChoice = useCallback(async (): Promise<DeviceLockChoiceResult> => {
    if (isPromptingRef.current) return { success: false };
    return await runTryAsync(async () => {
      isPromptingRef.current = true;
      setIsPrompting(true);

      const deviceStatus = await SecurityService.getDeviceSecurityStatus(true);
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
    }, null, async () => {
      isPromptingRef.current = false;
      setIsPrompting(false);
    });
  }, []);

  const lockApp = useCallback(() => {
    setIsLocked(true);
  }, []);

  const openDeviceSecuritySettings = useCallback(() => {
    SecurityService.invalidateDeviceStatusCache();
    return SecurityService.openDeviceSecuritySettings();
  }, []);

  // AppState listener:
  // - Never re-lock when returning from Recent Apps in the nav bar.
  // - Refresh device lock enrollment on resume (e.g., returning from OS Settings).
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let shieldTimer: ReturnType<typeof setTimeout> | null = null;
    const clearShieldTimer = () => { if (shieldTimer) { clearTimeout(shieldTimer); shieldTimer = null; } };
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // Android reports 'inactive' for dialogs/permission sheets/system prompts: not a real backgrounding.
        if (Platform.OS === 'android' && nextAppState === 'inactive') return;
        if (isPromptingRef.current || isSystemPromptBusy()) return;
        // Debounce: a quick background->active blip must not flash the privacy shield.
        clearShieldTimer();
        shieldTimer = setTimeout(() => {
          shieldTimer = null;
          if (!isPromptingRef.current && !isSystemPromptBusy() && AppState.currentState !== 'active') {
            setIsBackgrounded(true);
          }
        }, 250);
      } else if (nextAppState === 'active') {
        clearShieldTimer();
        setIsBackgrounded((prev) => (prev ? false : prev));
        // Only refresh device capabilities if returning from external settings,
        // NEVER while or immediately after an in-app biometric/PIN prompt completes!
        // The system prompt closing also fires 'active'; ignore that burst so status doesn't churn.
        if (!isPromptingRef.current && !isSystemPromptBusy() && Date.now() - lastPromptEndRef.current > 1500) {
          refreshDeviceCapabilities(true).catch(() => {});
        }
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => { clearShieldTimer(); sub.remove(); };
  }, [refreshDeviceCapabilities]);

  const securityContextValue = useMemo(
    () => ({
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
      unlockApp,
      lockApp,
      refreshSecurityStatus,
      refreshDeviceCapabilities,
      openDeviceSecuritySettings,
    }),
    [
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
      unlockApp,
      lockApp,
      refreshSecurityStatus,
      refreshDeviceCapabilities,
      openDeviceSecuritySettings,
    ]
  );

  return (
    <SecurityContext.Provider value={securityContextValue}>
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
