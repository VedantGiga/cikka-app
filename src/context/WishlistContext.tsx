import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@cikka_mall_wishlist_v2';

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
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());

  const isLoadedRef = useRef(false);

  // Load persisted favorites from AsyncStorage on startup
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved && isMounted) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setWishlist(new Set(parsed));
          }
        }
      } catch (err) {
        console.warn('Failed to load wishlist:', err);
      } finally {
        if (isMounted) isLoadedRef.current = true;
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  // Persist to storage outside of render cycles
  useEffect(() => {
    if (!isLoadedRef.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(wishlist))).catch((err) => {
      console.warn('Failed to persist wishlist:', err);
    });
  }, [wishlist]);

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
        }
        return next;
      });
    },
    []
  );

  const addToWishlist = useCallback((id: string) => {
    if (!id) return;
    const cleanId = id.split('-inf-')[0];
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

  const value = useMemo(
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

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export const useWishlist = (): WishlistContextType => {
  return useContext(WishlistContext);
};

export default WishlistContext;
