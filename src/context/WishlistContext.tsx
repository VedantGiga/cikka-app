import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const saveToStorage = async (nextSet: Set<string>) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(nextSet)));
    } catch (err) {
      console.warn('Failed to persist wishlist:', err);
    }
  };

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
      setWishlist((prev) => {
        const cleanId = id.split('-inf-')[0];
        const next = new Set(prev);
        if (next.has(id) || next.has(cleanId)) {
          next.delete(id);
          next.delete(cleanId);
        } else {
          next.add(cleanId);
        }
        saveToStorage(next);
        return next;
      });
    },
    []
  );

  const addToWishlist = useCallback((id: string) => {
    if (!id) return;
    setWishlist((prev) => {
      const cleanId = id.split('-inf-')[0];
      const next = new Set(prev);
      next.add(cleanId);
      saveToStorage(next);
      return next;
    });
  }, []);

  const removeFromWishlist = useCallback((id: string) => {
    if (!id) return;
    setWishlist((prev) => {
      const cleanId = id.split('-inf-')[0];
      const next = new Set(prev);
      next.delete(id);
      next.delete(cleanId);
      saveToStorage(next);
      return next;
    });
  }, []);

  const clearWishlist = useCallback(() => {
    const next = new Set<string>();
    setWishlist(next);
    saveToStorage(next);
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.size,
        isFavorite,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = (): WishlistContextType => {
  return useContext(WishlistContext);
};

export default WishlistContext;
