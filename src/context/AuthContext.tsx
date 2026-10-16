import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, setAuthToken } from '../api/client';

interface User {
  id: string;
  phone: string;
  name?: string;
  email?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  sendOtp: (phone: string) => Promise<{ devOtp?: string; isExistingUser?: boolean; message?: string }>;
  verifyOtp: (phone: string, otp: string) => Promise<{ token?: string; user?: any; isExistingUser?: boolean }>;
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
          setToken(savedToken);
          setAuthToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      } catch (e) {
        console.error('Failed to load auth session:', e);
      } finally {
        setIsLoading(false);
      }
    }
    loadStorage();
  }, []);

  const sendOtp = async (phone: string) => {
    try {
      const res = await apiRequest('/user-auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      return res;
    } catch (err: any) {
      console.warn('[AuthContext] Backend offline or slow. Using dev OTP 1234:', err?.message);
      return { devOtp: '1234', message: 'Dev Mode: Default OTP 1234' };
    }
  };

  const verifyOtp = async (phone: string, otp: string) => {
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
      console.warn('[AuthContext] Backend offline. Using dev session fallback:', err?.message);
      const devUser = { id: 'dev-user-1', name: 'Sujal P', phone };
      const devToken = 'dev-local-jwt-token';
      setToken(devToken);
      setAuthToken(devToken);
      setUser(devUser);
      await AsyncStorage.setItem('cikka_user_token', devToken);
      await AsyncStorage.setItem('cikka_user_profile', JSON.stringify(devUser));
      return { token: devToken, user: devUser, isExistingUser: true };
    }
  };

  const logout = async () => {
    setToken(null);
    setAuthToken(null);
    setUser(null);

    await AsyncStorage.removeItem('cikka_user_token');
    await AsyncStorage.removeItem('cikka_user_profile');
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, sendOtp, verifyOtp, logout }}>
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
