import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';

export interface RewardCartItem {
  id: string | number;
  cat?: string;
  brand: string;
  title: string;
  pts: string;
  ptsNum: number;
  cash?: string;
  image?: string;
  images?: string[];
  selectedColor?: string;
  selectedSize?: string;
  [key: string]: any;
}

interface RewardCartContextType {
  cartItem: RewardCartItem | null;
  cartCount: number;
  addToCart: (item: RewardCartItem) => Promise<void>;
  removeFromCart: () => Promise<void>;
  clearCart: () => Promise<void>;
}

const RewardCartContext = createContext<RewardCartContextType | undefined>(undefined);

export const RewardCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [cartItem, setCartItemState] = useState<RewardCartItem | null>(null);

  const storageKey = token && user?.id ? getUserScopedKey(STORAGE_BASE_KEYS.REWARD_CART, user.id) : null;
  const activeStorageKeyRef = useRef<string | null>(storageKey);
  activeStorageKeyRef.current = storageKey;

  useEffect(() => {
    setCartItemState(null);
    if (!storageKey) return;

    let isMounted = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored && isMounted && activeStorageKeyRef.current === storageKey) {
          setCartItemState(JSON.parse(stored));
        }
      } catch (err) {
        console.warn('[RewardCartContext] Load error:', err);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [storageKey]);

  const addToCart = useCallback(async (item: RewardCartItem) => {
    try {
      setCartItemState(item);
      const targetKey = activeStorageKeyRef.current;
      if (targetKey) {
        await AsyncStorage.setItem(targetKey, JSON.stringify(item));
      }
    } catch (err) {
      console.warn('[RewardCartContext] Save error:', err);
    }
  }, []);

  const removeFromCart = useCallback(async () => {
    try {
      setCartItemState(null);
      const targetKey = activeStorageKeyRef.current;
      if (targetKey) {
        await AsyncStorage.removeItem(targetKey);
      }
    } catch (err) {
      console.warn('[RewardCartContext] Remove error:', err);
    }
  }, []);

  const clearCart = useCallback(async () => {
    await removeFromCart();
  }, [removeFromCart]);

  const cartCount = cartItem ? 1 : 0;

  const value = useMemo<RewardCartContextType>(
    () => ({ cartItem, cartCount, addToCart, removeFromCart, clearCart }),
    [cartItem, cartCount, addToCart, removeFromCart, clearCart]
  );

  return (
    <RewardCartContext.Provider value={value}>
      {children}
    </RewardCartContext.Provider>
  );
};

export const useRewardCart = (): RewardCartContextType => {
  const context = useContext(RewardCartContext);
  if (!context) {
    // Graceful fallback if rendered outside provider
    return {
      cartItem: null,
      cartCount: 0,
      addToCart: async () => {},
      removeFromCart: async () => {},
      clearCart: async () => {},
    };
  }
  return context;
};

