import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MallProduct } from '@/data/mallCatalog';
import { resolveVariantId } from '@/services/mallPricing';
import { useAuth } from './AuthContext';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';

export interface CartItem {
  id: string; // unique item id e.g. `${product.id}_${size || 'default'}`
  /** `product.id` is the backend Product id (UUID) for live products; mock items have none. */
  product: MallProduct;
  qty: number;
  size?: string;
  color?: string;
  /** Backend ProductVariant id for the chosen size / colour, when the product has variants. */
  variantId?: string;
}

export interface CartContextType {
  cartItems: CartItem[];
  cartCount: number;
  addToCart: (product: MallProduct, qty?: number, size?: string, color?: string) => void;
  updateQuantity: (indexOrId: number | string, diff: number) => void;
  removeFromCart: (indexOrId: number | string) => void;
  clearCart: () => void;
  isInCart: (productId: string, size?: string) => boolean;
}

const defaultContext: CartContextType = {
  cartItems: [],
  cartCount: 0,
  addToCart: () => {},
  updateQuantity: () => {},
  removeFromCart: () => {},
  clearCart: () => {},
  isInCart: () => false,
};

const CartContext = createContext<CartContextType>(defaultContext);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const storageKey = token && user?.id ? getUserScopedKey(STORAGE_BASE_KEYS.MALL_CART, user.id) : null;
  const activeStorageKeyRef = useRef<string | null>(storageKey);
  activeStorageKeyRef.current = storageKey;

  // Reset on sign-out / user switch and load user-scoped cart
  useEffect(() => {
    setCartItems([]);
    if (!storageKey) return;

    let isMounted = true;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(storageKey);
        if (saved && isMounted && activeStorageKeyRef.current === storageKey) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setCartItems(parsed);
          }
        }
      } catch (err) {
        console.warn('Failed to load cart items from storage:', err);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [storageKey]);

  const saveToStorage = async (items: CartItem[]) => {
    const targetKey = activeStorageKeyRef.current;
    if (!targetKey) return;
    try {
      await AsyncStorage.setItem(targetKey, JSON.stringify(items));
    } catch (err) {
      console.warn('Failed to persist cart items to storage:', err);
    }
  };

  const addToCart = useCallback((product: MallProduct, qty = 1, size?: string, color?: string) => {
    const key = `${product.id}_${size || 'default'}`;
    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.id === key || (item.product.id === product.id && item.size === size)
      );
      let next: CartItem[];
      if (existingIdx !== -1) {
        next = prev.map((item, idx) =>
          idx === existingIdx ? { ...item, qty: item.qty + qty } : item
        );
      } else {
        const variantId = resolveVariantId(product, size, color);
        next = [...prev, { id: key, product, qty, size, color, ...(variantId ? { variantId } : {}) }];
      }
      saveToStorage(next);
      return next;
    });
  }, []);

  const updateQuantity = useCallback((indexOrId: number | string, diff: number) => {
    setCartItems((prev) => {
      const idx =
        typeof indexOrId === 'number'
          ? indexOrId
          : prev.findIndex((item) => item.id === indexOrId);
      if (idx === -1 || !prev[idx]) return prev;

      const newQty = prev[idx].qty + diff;
      let next: CartItem[];
      if (newQty <= 0) {
        next = prev.filter((_, i) => i !== idx);
      } else {
        next = prev.map((item, i) => (i === idx ? { ...item, qty: newQty } : item));
      }
      saveToStorage(next);
      return next;
    });
  }, []);

  const removeFromCart = useCallback((indexOrId: number | string) => {
    setCartItems((prev) => {
      const next =
        typeof indexOrId === 'number'
          ? prev.filter((_, idx) => idx !== indexOrId)
          : prev.filter((item) => item.id !== indexOrId);
      saveToStorage(next);
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    saveToStorage([]);
  }, []);

  const isInCart = useCallback(
    (productId: string, size?: string) => {
      return cartItems.some(
        (item) => item.product.id === productId && (!size || item.size === size)
      );
    },
    [cartItems]
  );

  const cartCount = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.qty || 1), 0);
  }, [cartItems]);

  const value = useMemo(
    () => ({
      cartItems,
      cartCount,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      isInCart,
    }),
    [cartItems, cartCount, addToCart, updateQuantity, removeFromCart, clearCart, isInCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
