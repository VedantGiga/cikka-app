import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';

import { runTryAsync } from '@/utils/tryFlow';
import { trackInterest } from '@/services/interestTracker';
export interface WishlistContextType {
  wishlist: Set<string>;
  wishlistCount: number;
  isFavorite: (id: string) => boolean;
  toggleWishlist: (id: string) => void;
  addToWishlist: (id: string) => void;
  removeFromWishlist: (id: string) => void;
  clearWishlist: () => void;
}

const defaultContext: WishlistContextType = {
  wishlist: new Set(),
  wishlistCount: 0,
  isFavorite: () => false,
  toggleWishlist: () => {},
  addToWishlist: () => {},
  removeFromWishlist: () => {},
  clearWishlist: () => {},
};

const WishlistContext = createContext<WishlistContextType>(defaultContext);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());

  const storageKey = token && user?.id ? getUserScopedKey(STORAGE_BASE_KEYS.WISHLIST, user.id) : null;
  const loadedKeyRef = useRef<string | null>(null);
  const activeKeyRef = useRef<string | null>(storageKey);
  activeKeyRef.current = storageKey;

  // Reset on sign-out / user switch and load user-scoped favorites
  useEffect(() => {
    loadedKeyRef.current = null;
    setWishlist(new Set());

    if (!storageKey) return;

    let isMounted = true;
    (async () => {
      return await runTryAsync(async () => {
        const saved = await AsyncStorage.getItem(storageKey);
        if (isMounted && activeKeyRef.current === storageKey) {
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
              setWishlist(new Set(parsed));
            }
          }
        }
      }, async (err) => {
        console.warn('Failed to load wishlist:', err);
      }, async () => {
        if (isMounted && activeKeyRef.current === storageKey) {
          loadedKeyRef.current = storageKey;
        }
      });
    })();

    return () => {
      isMounted = false;
    };
  }, [storageKey]);

  // Persist to storage outside of render cycles only for the active loaded user
  useEffect(() => {
    if (!storageKey || loadedKeyRef.current !== storageKey) return;
    AsyncStorage.setItem(storageKey, JSON.stringify(Array.from(wishlist))).catch((err) => {
      console.warn('Failed to persist wishlist:', err);
    });
  }, [wishlist, storageKey]);

  const isFavorite = useCallback(
    (id: string) => {
      if (!id) return false;
      const cleanId = id.split('-inf-')[0];
      return wishlist.has(id) || wishlist.has(cleanId);
    },
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (id: string) => {
      if (!id) return;
      const cleanId = id.split('-inf-')[0];
      setWishlist((prev) => {
        const next = new Set(prev);
        if (next.has(id) || next.has(cleanId)) {
          next.delete(id);
          next.delete(cleanId);
        } else {
          next.add(cleanId);
          trackInterest({ type: 'WISHLIST_ADD', productId: cleanId });
        }
        return next;
      });
    },
    []
  );

  const addToWishlist = useCallback((id: string) => {
    if (!id) return;
    const cleanId = id.split('-inf-')[0];
    trackInterest({ type: 'WISHLIST_ADD', productId: cleanId });
    setWishlist((prev) => {
      const next = new Set(prev);
      next.add(cleanId);
      return next;
    });
  }, []);

  const removeFromWishlist = useCallback((id: string) => {
    if (!id) return;
    const cleanId = id.split('-inf-')[0];
    setWishlist((prev) => {
      const next = new Set(prev);
      next.delete(id);
      next.delete(cleanId);
      return next;
    });
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlist(new Set<string>());
  }, []);

  const value = useMemo<WishlistContextType>(
    () => ({
      wishlist,
      wishlistCount: wishlist.size,
      isFavorite,
      toggleWishlist,
      addToWishlist,
      removeFromWishlist,
      clearWishlist,
    }),
    [wishlist, isFavorite, toggleWishlist, addToWishlist, removeFromWishlist, clearWishlist]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = (): WishlistContextType => {
  return useContext(WishlistContext);
};

export default WishlistContext;
