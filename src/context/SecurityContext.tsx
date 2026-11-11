import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import {
  SecurityService,
  SecurityLockType,
  BiometricType,
} from '../services/security.service';
import { useAuth } from './AuthContext';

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
  setDeviceLockChoice: () => Promise<boolean>;
  setCikkaPinChoice: (pin: string) => Promise<void>;
  unlockApp: () => Promise<boolean>;
  unlockWithPin: (pin: string) => Promise<{ success: boolean; error?: string }>;
  lockApp: () => void;
  refreshSecurityStatus: () => Promise<void>;
}

const SecurityContext = createContext<SecurityContextType | undefined>(undefined);

const BACKGROUND_LOCK_THRESHOLD_MS = 4000;

export function SecurityProvider({ children }: { children: React.ReactNode }) {
  const { token, isLoading: isAuthLoading } = useAuth();

  const [isLoadingSecurity, setIsLoadingSecurity] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [lockType, setLockType] = useState<SecurityLockType | null>(null);
  const [hasSecurityConfigured, setHasSecurityConfigured] = useState(false);
  const [hasDeviceLock, setHasDeviceLock] = useState(true);
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const [biometricType, setBiometricType] = useState<BiometricType>('NONE');
  const [isBackgrounded, setIsBackgrounded] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);

  const backgroundTimestampRef = useRef<number | null>(null);
  const isPromptingRef = useRef(false);

  const refreshSecurityStatus = useCallback(async () => {
    if (!token) {
      setLockType(null);
      setHasSecurityConfigured(false);
      setIsLocked(false);
      setIsBackgrounded(false);
      setIsLoadingSecurity(false);
      return;
    }

    try {
      const [savedLockType, isConfigured, deviceStatus] = await Promise.all([
        SecurityService.getLockType(),
        SecurityService.hasSecurityConfigured(),
        SecurityService.getDeviceSecurityStatus(),
      ]);

      setLockType(savedLockType);
      setHasSecurityConfigured(isConfigured);
      setHasDeviceLock(deviceStatus.hasDeviceLock);
      setHasBiometrics(deviceStatus.hasBiometrics);
      setBiometricType(deviceStatus.biometricType);

      // If user is authenticated and has security configured, lock app by default on launch
      if (token && isConfigured) {
        setIsLocked(true);
      } else {
        setIsLocked(false);
      }
    } catch (err) {
      console.warn('[SecurityContext] Init failed:', err);
    } finally {
      setIsLoadingSecurity(false);
    }
  }, [token]);

  useEffect(() => {
    if (!isAuthLoading) {
      refreshSecurityStatus();
    }
  }, [isAuthLoading, refreshSecurityStatus]);

  // Unlock using native device credentials
  const unlockApp = useCallback(async (): Promise<boolean> => {
    if (isPromptingRef.current) return false;

    try {
      isPromptingRef.current = true;
      setIsPrompting(true);

      const result = await SecurityService.promptNativeDeviceUnlock(
        'Unlock Cikka',
        'Confirm your fingerprint, face, or phone PIN/Pattern'
      );

      if (result.success) {
        setIsLocked(false);
        return true;
      }
      return false;
    } finally {
      isPromptingRef.current = false;
      setIsPrompting(false);
    }
  }, []);

  // Unlock using Cikka 4-digit PIN
  const unlockWithPin = useCallback(async (pin: string): Promise<{ success: boolean; error?: string }> => {
    const isValid = await SecurityService.verifyCikkaPin(pin);
    if (isValid) {
      setIsLocked(false);
      return { success: true };
    }
    return { success: false, error: 'Incorrect PIN' };
  }, []);

  // Save Device Lock preference (prompts once to verify)
  const setDeviceLockChoice = useCallback(async (): Promise<boolean> => {
    const result = await SecurityService.promptNativeDeviceUnlock(
      'Set Screen Lock for Cikka',
      'Confirm your fingerprint, face, or phone PIN/Pattern'
    );
    if (result.success) {
      await SecurityService.setLockType('DEVICE_LOCK');
      setLockType('DEVICE_LOCK');
      setHasSecurityConfigured(true);
      setIsLocked(false);
      return true;
    }
    return false;
  }, []);

  // Save Cikka PIN preference
  const setCikkaPinChoice = useCallback(async (pin: string): Promise<void> => {
    await SecurityService.saveCikkaPin(pin);
    setLockType('CIKKA_PIN');
    setHasSecurityConfigured(true);
    setIsLocked(false);
  }, []);

  // Auto-prompt on cold start if locked and using DEVICE_LOCK
  useEffect(() => {
    if (!isLoadingSecurity && isLocked && token && lockType === 'DEVICE_LOCK' && hasDeviceLock) {
      const timer = setTimeout(() => {
        unlockApp();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [isLoadingSecurity, isLocked, token, lockType, hasDeviceLock, unlockApp]);

  const lockApp = useCallback(() => {
    setIsLocked(true);
  }, []);

  // AppState Listener
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        setIsBackgrounded(true);
        backgroundTimestampRef.current = Date.now();
      } else if (nextAppState === 'active') {
        setIsBackgrounded(false);
        const bgDuration = backgroundTimestampRef.current
          ? Date.now() - backgroundTimestampRef.current
          : 0;

        if (token && hasSecurityConfigured && bgDuration >= BACKGROUND_LOCK_THRESHOLD_MS) {
          setIsLocked(true);
          if (lockType === 'DEVICE_LOCK') {
            setTimeout(() => {
              unlockApp();
            }, 250);
          }
        }
        backgroundTimestampRef.current = null;
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, [token, hasSecurityConfigured, lockType, unlockApp]);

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
        lockApp,
        refreshSecurityStatus,
      }}
    >
      {children}
    </SecurityContext.Provider>
  );
}

export function useSecurity() {
  const context = useContext(SecurityContext);
  if (!context) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return context;
}
