import React, { createContext, useCallback, useState, useEffect, useContext, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, setAuthToken } from '../api/client';

interface User {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  panNumber?: string;
  panVerified?: boolean;
  profilePic?: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  sendOtp: (phone: string) => Promise<{ devOtp?: string; isExistingUser?: boolean; isVerified?: boolean; message?: string }>;
  verifyOtp: (phone: string, otp: string) => Promise<{ token?: string; user?: any; isExistingUser?: boolean; isVerified?: boolean }>;
  updateUserProfile: (updates: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load saved session on startup
  useEffect(() => {
    async function loadStorage() {
      try {
        const savedToken = await AsyncStorage.getItem('cikka_user_token');
        const savedUser = await AsyncStorage.getItem('cikka_user_profile');

        if (savedToken && savedUser) {
          const parsed = JSON.parse(savedUser);
          // Purge any stale mock names from earlier testing
          if (parsed?.name && (parsed.name.toLowerCase().includes('sujal') || parsed.name.includes('DEV BYPASS'))) {
            parsed.name = '';
            AsyncStorage.setItem('cikka_user_profile', JSON.stringify(parsed)).catch(() => {});
          }
          setToken(savedToken);
          setAuthToken(savedToken);
          setUser(parsed);
        }
      } catch (e) {
        console.error('Failed to load auth session:', e);
      } finally {
        setIsLoading(false);
      }
    }
    loadStorage();
  }, []);

  const sendOtp = useCallback(async (phone: string) => {
    const digitsOnly = phone.replace(/\D/g, '');
    const cleanDigits = digitsOnly.startsWith('91') && (digitsOnly.length === 12 || digitsOnly.length === 13)
      ? digitsOnly.slice(2)
      : digitsOnly;
    if (cleanDigits === '1111111111' || cleanDigits === '11111111111' || digitsOnly.endsWith('1111111111')) {
      return {
        devOtp: '111111',
        isExistingUser: false,
        isVerified: false,
        message: 'Dev bypass active (Zero SMS)',
      };
    }

    try {
      const res = await apiRequest('/user-auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      return res;
    } catch (err: any) {
      console.warn('[AuthContext] Backend offline or slow. Using dev OTP 123456:', err?.message);
      return { devOtp: '123456', message: 'Dev Mode: Default OTP 123456' };
    }
  }, []);

  const verifyOtp = useCallback(async (phone: string, otp: string) => {
    const digitsOnly = phone.replace(/\D/g, '');
    const cleanDigits = digitsOnly.startsWith('91') && (digitsOnly.length === 12 || digitsOnly.length === 13)
      ? digitsOnly.slice(2)
      : digitsOnly;
    if (
      (cleanDigits === '1111111111' || cleanDigits === '11111111111' || digitsOnly.endsWith('1111111111')) &&
      (otp === '111111' || otp === '123456')
    ) {
      const bypassUser = { id: 'dev-bypass-1', name: 'DEV BYPASS USER', phone: '+911111111111' };
      const bypassToken = 'dev-bypass-jwt-token';
      setToken(bypassToken);
      setAuthToken(bypassToken);
      setUser(bypassUser);
      await AsyncStorage.setItem('cikka_user_token', bypassToken);
      await AsyncStorage.setItem('cikka_user_profile', JSON.stringify(bypassUser));
      return { token: bypassToken, user: bypassUser, isExistingUser: false };
    }

    try {
      const res = await apiRequest('/user-auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, otp }),
      });

      if (res.token && res.user) {
        setToken(res.token);
        setAuthToken(res.token);
        setUser(res.user);

        await AsyncStorage.setItem('cikka_user_token', res.token);
        await AsyncStorage.setItem('cikka_user_profile', JSON.stringify(res.user));
      }
      return res;
    } catch (err: any) {
      const isNetworkFailure =
        err?.message?.includes('Network request failed') ||
        err?.message?.includes('Failed to fetch') ||
        err?.message?.includes('timed out') ||
        err?.message?.includes('AbortError') ||
        err?.message?.includes('ECONNREFUSED') ||
        err?.message?.includes('Unable to connect');

      if (isNetworkFailure) {
        console.warn('[AuthContext] Backend offline. Using dev session fallback:', err?.message);
        const devUser = { id: 'dev-user-1', name: '', phone };
        const devToken = 'dev-local-jwt-token';
        setToken(devToken);
        setAuthToken(devToken);
        setUser(devUser);
        await AsyncStorage.setItem('cikka_user_token', devToken);
        await AsyncStorage.setItem('cikka_user_profile', JSON.stringify(devUser));
        return { token: devToken, user: devUser, isExistingUser: true };
      }

      console.warn('[AuthContext] Verification rejected:', err?.message);
      throw err;
    }
  }, []);

  const updateUserProfile = useCallback(async (updates: Partial<User>) => {
    setUser((prev) => {
      const updated = prev ? { ...prev, ...updates } : ({ id: 'user-me', phone: '', ...updates } as User);
      AsyncStorage.setItem('cikka_user_profile', JSON.stringify(updated)).catch(() => {});
      return updated;
    });

    try {
      if (token && token !== 'dev-local-jwt-token') {
        const res = await apiRequest('/user-auth/profile', {
          method: 'PATCH',
          body: JSON.stringify(updates),
        });
        if (res?.user) {
          setUser((prev) => {
            const merged = { ...(prev || {}), ...res.user } as User;
            AsyncStorage.setItem('cikka_user_profile', JSON.stringify(merged)).catch(() => {});
            return merged;
          });
        }
      }
    } catch (err: any) {
      console.warn('[AuthContext] Backend profile update note:', err?.message);
    }
  }, [token]);

  const logout = useCallback(async () => {
    setToken(null);
    setAuthToken(null);
    setUser(null);

    await AsyncStorage.removeItem('cikka_user_token');
    await AsyncStorage.removeItem('cikka_user_profile');
  }, []);

  const value = useMemo(
    () => ({ user, token, isLoading, sendOtp, verifyOtp, updateUserProfile, logout }),
    [user, token, isLoading, sendOtp, verifyOtp, updateUserProfile, logout]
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
