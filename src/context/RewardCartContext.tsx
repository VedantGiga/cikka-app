import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

const STORAGE_KEY = '@cikka_reward_cart_v1';

const RewardCartContext = createContext<RewardCartContextType | undefined>(undefined);

export const RewardCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItem, setCartItemState] = useState<RewardCartItem | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          setCartItemState(JSON.parse(stored));
        }
      } catch (err) {
        console.warn('[RewardCartContext] Load error:', err);
      }
    })();
  }, []);

  const addToCart = useCallback(async (item: RewardCartItem) => {
    try {
      setCartItemState(item);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(item));
    } catch (err) {
      console.warn('[RewardCartContext] Save error:', err);
    }
  }, []);

  const removeFromCart = useCallback(async () => {
    try {
      setCartItemState(null);
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('[RewardCartContext] Remove error:', err);
    }
  }, []);

  const clearCart = useCallback(async () => {
    await removeFromCart();
  }, [removeFromCart]);

  const cartCount = cartItem ? 1 : 0;

  return (
    <RewardCartContext.Provider value={{ cartItem, cartCount, addToCart, removeFromCart, clearCart }}>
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

