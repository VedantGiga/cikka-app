import AsyncStorage from '@react-native-async-storage/async-storage';
import { setTestCardAccountPhone } from '../utils/testCardAccess';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, setAuthToken } from '../api/client';
import { SecurityService } from '../services/security.service';
import { clearPendingInviteCode, getPendingInviteCode } from '../utils/deepLinks';
import { deviceIdHeaders } from '../utils/deviceId';
import { getAuthToken, saveAuthToken } from '../utils/secureToken';
import { AUTH_STORAGE_KEYS, clearUserSessionStorage } from '../utils/sessionStorage';

import { runTryAsync } from '@/utils/tryFlow';
interface User {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  profilePic?: string | null;
  referralCode?: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  offerNotApplicablePending: boolean;
  clearOfferNotApplicablePending: () => void;
  sendOtp: (phone: string) => Promise<{ devOtp?: string; isExistingUser?: boolean; isVerified?: boolean; message?: string }>;
  verifyOtp: (phone: string, otp: string) => Promise<{
    token?: string;
    user?: any;
    isExistingUser?: boolean;
    isVerified?: boolean;
    referralApplied?: boolean;
    /** NONE | APPLIED | INVALID | NOT_ELIGIBLE */
    referralStatus?: string;
  }>;
  updateUserProfile: (updates: Partial<User>) => Promise<boolean>;
  /** Re-fetches the profile from the server (e.g. to get the real referral code). */
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const sanitizeProfileForStorage = (u: any) => {
  if (!u || typeof u !== 'object') return u;
  // Android AsyncStorage SQLite CursorWindow has a ~2MB row limit; strip large base64 data URIs
  // from the persisted auth profile so multiGet never throws and logs the user out.
  if (typeof u.profilePic === 'string' && u.profilePic.startsWith('data:') && u.profilePic.length > 400_000) {
    return { ...u, profilePic: null };
  }
  return u;
};

const persistAuthProfile = (u: any) =>
  AsyncStorage.setItem(AUTH_STORAGE_KEYS.PROFILE, JSON.stringify(sanitizeProfileForStorage(u))).catch(() => {});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [offerNotApplicablePending, setOfferNotApplicablePending] = useState(false);
  // Card-art test cards are enabled only while one of the allow-listed test accounts is signed in.
  useEffect(() => {
    setTestCardAccountPhone(user?.phone);
  }, [user?.phone]);
  const userIdRef = useRef<string | undefined>(user?.id);
  userIdRef.current = user?.id;
  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const clearOfferNotApplicablePending = useCallback(() => setOfferNotApplicablePending(false), []);

  // Load saved session on startup
  useEffect(() => {
    async function loadStorage() {
      return await runTryAsync(async () => {
        const savedToken = await getAuthToken();
        let savedUser: string | null = null;
        try {
          savedUser = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE);
        } catch (storageErr) {
          console.warn('[AuthContext] Clearing unreadable profile cache:', storageErr);
          await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.PROFILE).catch(() => {});
        }

        if (savedToken) {
          if (savedToken === 'dev-bypass-jwt-token' || savedToken === 'dev-local-jwt-token') {
            await Promise.allSettled([
              SecurityService.clearSecurity(),
              clearUserSessionStorage(),
            ]);
          } else {
            setToken(savedToken);
            setAuthToken(savedToken);
            if (savedUser) {
              try {
                const parsed = JSON.parse(savedUser);
                setUser(parsed);
              } catch {
                await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.PROFILE).catch(() => {});
              }
            }
          }
        }
      }, async (e) => {
        console.error('Failed to load auth session:', e);
      }, async () => {
        setIsLoading(false);
      });
    }
    loadStorage();
  }, []);

  const sendOtp = useCallback(async (phone: string) => {
    try {
      const res = await apiRequest('/user-auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      // The server returns devOtp only outside production. Release builds never pre-fill a code.
      return __DEV__ ? { ...res, devOtp: res?.devOtp || '111111' } : res;
    } catch (err: any) {
      if (__DEV__) {
        console.warn('[AuthContext] Dev bypass mode active (Zero MSG91 calls):', err?.message);
        return { devOtp: '111111', message: 'Dev Mode: Default OTP 111111' };
      }
      throw err;
    }
  }, []);

  const verifyOtp = useCallback(async (phone: string, otp: string) => {
    const pendingReferralCode = await getPendingInviteCode();
    const res = await apiRequest('/user-auth/verify-otp', {
      method: 'POST',
      headers: await deviceIdHeaders(),
      body: JSON.stringify({
        phone,
        otp,
        ...(pendingReferralCode ? { referralCode: pendingReferralCode } : {}),
      }),
    });

    if (res.token && res.user) {
      await clearPendingInviteCode();
      if (pendingReferralCode && res.referralStatus === 'NOT_ELIGIBLE') {
        setOfferNotApplicablePending(true);
      }
      let previousUserId = userIdRef.current;
      if (!previousUserId) {
        await runTryAsync(async () => {
          const prevRaw = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE);
          previousUserId = prevRaw ? JSON.parse(prevRaw)?.id : undefined;
        }, async () => {
          previousUserId = undefined;
        }, null);
      }

      if (previousUserId && previousUserId !== res.user.id) {
        await Promise.allSettled([
          SecurityService.clearSecurity(),
          clearUserSessionStorage(),
        ]);
      }

      setToken(res.token);
      setAuthToken(res.token);
      setUser(res.user);

      await saveAuthToken(res.token);
      await persistAuthProfile(res.user);
    }
    return res;
  }, []);

  const updateUserProfile = useCallback(async (updates: Partial<User>) => {
    setUser((prev) => {
      const updated = prev ? { ...prev, ...updates } : ({ id: 'user-me', phone: '', ...updates } as User);
      persistAuthProfile(updated);
      return updated;
    });

    try {
      const activeToken = tokenRef.current;
      if (activeToken && activeToken !== 'dev-local-jwt-token') {
        const res = await apiRequest('/user-auth/profile', {
          method: 'PATCH',
          body: JSON.stringify(updates),
        });
        if (res?.user) {
          setUser((prev) => {
            const merged = { ...(prev || {}), ...res.user } as User;
            persistAuthProfile(merged);
            return merged;
          });
        }
      }
      return true;
    } catch (err: any) {
      console.warn('[AuthContext] Backend profile update note:', err?.message);
      return false;
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = tokenRef.current;
    if (!activeToken || activeToken === 'dev-local-jwt-token') return;
    try {
      const res = await apiRequest('/user-auth/me');
      if (res?.user) {
        setUser((prev) => {
          if (!prev) return prev;
          const merged = { ...prev, ...res.user } as User;
          persistAuthProfile(merged);
          return merged;
        });
      }
    } catch (err: any) {
      console.warn('[AuthContext] Profile refresh note:', err?.message);
    }
  }, []);

  const logout = useCallback(async () => {
    setToken(null);
    setAuthToken(null);
    setUser(null);

    await Promise.allSettled([
      SecurityService.clearSecurity(),
      clearUserSessionStorage(),
    ]);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      token,
      isLoading,
      offerNotApplicablePending,
      clearOfferNotApplicablePending,
      sendOtp,
      verifyOtp,
      updateUserProfile,
      refreshUser,
      logout,
    }),
    [
      user,
      token,
      isLoading,
      offerNotApplicablePending,
      clearOfferNotApplicablePending,
      sendOtp,
      verifyOtp,
      updateUserProfile,
      refreshUser,
      logout,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
