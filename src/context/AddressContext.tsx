import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';

import { runTryAsync } from '@/utils/tryFlow';
export interface UserAddressItem {
  id: string;
  name: string;
  phone: string;
  houseNo?: string;
  flatNo?: string;
  street?: string;
  landmark?: string;
  city: string;
  state?: string;
  pincode: string;
  fullAddr: string;
  isDefault: boolean;
  tag?: 'HOME' | 'OFFICE' | 'OTHER';
  tagLabel?: string;
}

export interface AddressFormInput {
  id?: string;
  name: string;
  phone: string;
  flatNo?: string;
  houseNo?: string;
  street?: string;
  landmark?: string;
  city: string;
  state?: string;
  pincode: string;
  tag?: 'HOME' | 'OFFICE' | 'OTHER';
  isDefault?: boolean;
}

interface AddressContextType {
  addresses: UserAddressItem[];
  defaultAddress: UserAddressItem | null;
  loading: boolean;
  refreshAddresses: () => Promise<void>;
  saveAddress: (input: AddressFormInput) => Promise<UserAddressItem>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
}

const AddressContext = createContext<AddressContextType>({
  addresses: [],
  defaultAddress: null,
  loading: false,
  refreshAddresses: async () => {},
  saveAddress: async () => ({} as UserAddressItem),
  deleteAddress: async () => {},
  setDefaultAddress: async () => {},
});

const formatFullAddress = (addr: Partial<UserAddressItem>): string => {
  const line1 = addr.houseNo || addr.flatNo || '';
  const parts = [
    line1,
    addr.street,
    addr.landmark ? `Near ${addr.landmark}` : '',
    addr.city,
    addr.state,
    addr.pincode ? `– ${addr.pincode}` : '',
  ].filter(Boolean);
  return parts.join(', ');
};

const mapBackendToAddressItem = (a: any): UserAddressItem => {
  const flat = a.houseNo || a.flatNo || '';
  const full = a.fullAddr || formatFullAddress(a);
  const tag = (a.tag || 'HOME').toUpperCase() as 'HOME' | 'OFFICE' | 'OTHER';
  const tagLabel = tag === 'HOME' ? 'Home' : tag === 'OFFICE' ? 'Office' : 'Other';

  return {
    id: String(a.id),
    name: a.name || 'User',
    phone: a.phone || '',
    houseNo: flat,
    flatNo: flat,
    street: a.street || '',
    landmark: a.landmark || '',
    city: a.city || '',
    state: a.state || '',
    pincode: a.pincode || '',
    fullAddr: full,
    isDefault: Boolean(a.isDefault),
    tag,
    tagLabel,
  };
};

export const AddressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const [addresses, setAddresses] = useState<UserAddressItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const activeUserId = user?.id || (token ? 'auth_user' : null);
  const storageKey = activeUserId
    ? getUserScopedKey(STORAGE_BASE_KEYS.ADDRESSES, activeUserId)
    : STORAGE_BASE_KEYS.CHECKOUT_ADDRESS;
  const activeUserIdRef = useRef<string | null>(activeUserId);
  activeUserIdRef.current = activeUserId;
  const activeStorageKeyRef = useRef<string | null>(storageKey);
  activeStorageKeyRef.current = storageKey;

  const persistAddresses = useCallback((items: UserAddressItem[], targetKey = activeStorageKeyRef.current) => {
    const key = targetKey || STORAGE_BASE_KEYS.CHECKOUT_ADDRESS;
    AsyncStorage.setItem(key, JSON.stringify(items)).catch(() => {});
  }, []);

  // Fetch addresses from authoritative server API
  const refreshAddresses = useCallback(async () => {
    const requestUserId = activeUserId;
    const reqStorageKey = storageKey;
    if (!requestUserId || !reqStorageKey) {
      setAddresses([]);
      return;
    }

    setLoading(true);
    return await runTryAsync(async () => {
      const userPhone = user?.phone || '';
      const params = new URLSearchParams();
      if (user?.id) params.append('userId', user.id);
      if (userPhone) params.append('phone', userPhone);
      const queryParam = params.toString() ? `?${params.toString()}` : '';

      const res = await apiRequest<{
        success: boolean;
        addresses?: any[];
        address?: any;
      }>(`/user/address${queryParam}`).catch(() => null);

      if (activeUserIdRef.current !== requestUserId) {
        return;
      }

      if (res && res.success && Array.isArray(res.addresses)) {
        const mapped = res.addresses.map(mapBackendToAddressItem);
        setAddresses(mapped);
        persistAddresses(mapped, reqStorageKey);
      } else {
        // Network/API failed: hydrate from this user's local cache only
        const cached = await AsyncStorage.getItem(reqStorageKey);
        if (cached && activeUserIdRef.current === requestUserId) {
          try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed)) {
              setAddresses(parsed);
            }
          } catch (_e) {}
        }
      }
    }, async (err: any) => {
      console.warn('[AddressContext] Fetch addresses error:', err.message);
    }, async () => {
      if (activeUserIdRef.current === requestUserId) {
        setLoading(false);
      }
    });
  }, [user?.id, user?.phone, activeUserId, storageKey, persistAddresses]);

  // Reset on sign-out / account switch, hydrate user-scoped cache, and sync with server
  useEffect(() => {
    setAddresses([]);
    if (!activeUserId || !storageKey) {
      return;
    }

    let isMounted = true;
    const targetKey = storageKey;

    (async () => {
      try {
        const cached = await AsyncStorage.getItem(targetKey);
        if (cached && isMounted && activeStorageKeyRef.current === storageKey) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAddresses(parsed);
          }
        }
      } catch (e) {
        console.warn('[AddressContext] Cache load error:', e);
      }
    })();

    refreshAddresses();

    return () => {
      isMounted = false;
    };
  }, [user?.id, token, activeUserId, storageKey, refreshAddresses]);

  // Save (create or update) address
  const saveAddress = useCallback(
    async (input: AddressFormInput): Promise<UserAddressItem> => {
      setLoading(true);
      const targetKey = storageKey || STORAGE_BASE_KEYS.CHECKOUT_ADDRESS;
      return await runTryAsync(async () => {
        const effectivePhone = input.phone || user?.phone || '';
        const effectiveHouseNo = input.flatNo || input.houseNo || '';
        const payload = {
          id: input.id,
          userId: user?.id || undefined,
          name: input.name,
          phone: effectivePhone,
          houseNo: effectiveHouseNo,
          flatNo: effectiveHouseNo,
          street: input.street || '',
          landmark: input.landmark || '',
          city: input.city || '',
          state: input.state || '',
          pincode: input.pincode,
          isDefault: input.isDefault ?? (addresses.length === 0),
        };

        const res = await apiRequest<{
          success: boolean;
          address: any;
          message?: string;
        }>('/user/address', {
          method: 'POST',
          body: JSON.stringify(payload),
        });

        if (res && res.success && res.address) {
          const savedItem = mapBackendToAddressItem(res.address);
          if (input.tag) {
            savedItem.tag = input.tag;
            savedItem.tagLabel = input.tag === 'HOME' ? 'Home' : input.tag === 'OFFICE' ? 'Office' : 'Other';
          }

          setAddresses((prev) => {
            let next: UserAddressItem[];
            const existingIdx = prev.findIndex((a) => a.id === savedItem.id);
            if (existingIdx >= 0) {
              next = [...prev];
              next[existingIdx] = savedItem;
            } else {
              next = [savedItem, ...prev];
            }
            if (savedItem.isDefault) {
              next = next.map((a) => (a.id === savedItem.id ? a : { ...a, isDefault: false }));
            }
            persistAddresses(next, targetKey);
            return next;
          });

          return savedItem;
        }
        throw new Error('Server failed to save address');
      }, async (err: any) => {
        // Offline / optimistic fallback
        const localId = input.id || `addr_local_${Date.now()}`;
        const localItem: UserAddressItem = {
          id: localId,
          name: input.name,
          phone: input.phone || user?.phone || '',
          houseNo: input.flatNo || input.houseNo || '',
          flatNo: input.flatNo || input.houseNo || '',
          street: input.street || '',
          landmark: input.landmark || '',
          city: input.city || '',
          state: input.state || '',
          pincode: input.pincode,
          fullAddr: formatFullAddress({
            houseNo: input.flatNo || input.houseNo,
            street: input.street,
            landmark: input.landmark,
            city: input.city,
            state: input.state,
            pincode: input.pincode,
          }),
          isDefault: input.isDefault ?? (addresses.length === 0),
          tag: input.tag || 'HOME',
          tagLabel: input.tag === 'OFFICE' ? 'Office' : input.tag === 'OTHER' ? 'Other' : 'Home',
        };

        setAddresses((prev) => {
          const existingIdx = prev.findIndex((a) => a.id === localItem.id);
          let next = existingIdx >= 0 ? [...prev] : [localItem, ...prev];
          if (existingIdx >= 0) next[existingIdx] = localItem;
          if (localItem.isDefault) {
            next = next.map((a) => (a.id === localItem.id ? a : { ...a, isDefault: false }));
          }
          persistAddresses(next, targetKey);
          return next;
        });

        return localItem;
      }, async () => {
        setLoading(false);
      });
    },
    [user?.id, user?.phone, addresses.length, storageKey, persistAddresses]
  );

  // Delete address
  const deleteAddress = useCallback(async (id: string): Promise<void> => {
    try {
      if (!id.startsWith('addr_local_')) {
        await apiRequest(`/user/address/${id}`, { method: 'DELETE' });
      }
    } catch (err: any) {
      console.warn('[AddressContext] Delete address server error:', err.message);
    }
    setAddresses((prev) => {
      const remaining = prev.filter((a) => a.id !== id);
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        remaining[0].isDefault = true;
      }
      persistAddresses(remaining);
      return remaining;
    });
  }, [persistAddresses]);

  // Set default address
  const setDefaultAddress = useCallback(
    async (id: string): Promise<void> => {
      const target = addresses.find((a) => a.id === id);
      if (!target) return;

      setAddresses((prev) => {
        const next = prev.map((a) => ({
          ...a,
          isDefault: a.id === id,
        }));
        persistAddresses(next);
        return next;
      });

      if (!id.startsWith('addr_local_')) {
        try {
          await apiRequest('/user/address', {
            method: 'POST',
            body: JSON.stringify({
              id: target.id,
              name: target.name,
              phone: target.phone,
              houseNo: target.houseNo || target.flatNo,
              street: target.street,
              landmark: target.landmark,
              city: target.city,
              state: target.state,
              pincode: target.pincode,
              isDefault: true,
            }),
          });
        } catch (err: any) {
          console.warn('[AddressContext] Set default server error:', err.message);
        }
      }
    },
    [addresses, persistAddresses]
  );

  const defaultAddress = useMemo(() => {
    return addresses.find((a) => a.isDefault) || addresses[0] || null;
  }, [addresses]);

  const value = useMemo(
    () => ({
      addresses,
      defaultAddress,
      loading,
      refreshAddresses,
      saveAddress,
      deleteAddress,
      setDefaultAddress,
    }),
    [addresses, defaultAddress, loading, refreshAddresses, saveAddress, deleteAddress, setDefaultAddress]
  );

  return <AddressContext.Provider value={value}>{children}</AddressContext.Provider>;
};

export const useAddress = (): AddressContextType => {
  return useContext(AddressContext);
};
