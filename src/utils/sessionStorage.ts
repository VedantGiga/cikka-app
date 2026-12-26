import AsyncStorage from '@react-native-async-storage/async-storage';

export const AUTH_STORAGE_KEYS = {
  TOKEN: 'cikka_user_token',
  PROFILE: 'cikka_user_profile',
} as const;

export const SECURITY_STORAGE_KEYS = {
  LOCK_TYPE: 'cikka_security_lock_type_v1',
  PIN_HASH: 'cikka_pin_hash_v1',
} as const;

/**
 * Base storage keys for user-owned or session-scoped client state.
 * Always use `getUserScopedKey(baseKey, user?.id)` when reading/writing so
 * data from different accounts never mixes on shared devices.
 */
export const STORAGE_BASE_KEYS = {
  WALLET: '@cikka_wallet_cache_v1',
  WALLET_LEDGER: '@cikka_wallet_ledger_v1',
  WALLET_VIEWED: '@cikka_wallet_viewed',
  WALLET_CAUTION_SEEN: '@cikka_wallet_caution_seen_v1',
  REWARD_WITHDRAWN_ORDERS: '@cikka_reward_withdrawn_orders_v1',
  ADDRESSES: '@cikka_saved_user_addresses_v2',
  CHECKOUT_ADDRESS: '@cikka_saved_user_address',
  CARDS: '@cikka_saved_cards_v1',
  WISHLIST: '@cikka_mall_wishlist_v2',
  MALL_CART: '@cikka_mall_cart_v2',
  REWARD_CART: '@cikka_reward_cart_v1',
  SHOPPING_CART: '@cikka_shopping_cart',
  NOTIFICATIONS: '@cikka_notifications_v1',
  NOTIF_PREFS: '@cikka_notif_prefs_v1',
  NOTIFS_VIEWED: '@cikka_notifs_viewed',
  RECENT_SEARCHES: '@cikka_recent_searches',
  PROFILE_PIC: '@cikka_user_profile_pic',
  HOME_HAS_PAID: '@cikka_home_has_paid_v1',
  HOME_OFFER_SLOT: '@cikka_home_offer_slot_v2',
  HOME_OFFER_CATALOG: '@cikka_home_offer_catalog_v1',
} as const;

/**
 * Public, non-user catalog caches preserved across sign-out so the Mall catalog
 * does not have to be re-downloaded needlessly.
 */
export const PRESERVED_PUBLIC_CACHE_KEYS = [
  '@cikka_mall_live_products_cache_v4',
  '@cikka_mall_cache_timestamp_v3',
] as const;

const USER_DATA_BASE_LIST: readonly string[] = Object.values(STORAGE_BASE_KEYS);
const STATIC_USER_KEYS: readonly string[] = [
  ...Object.values(AUTH_STORAGE_KEYS),
  ...Object.values(SECURITY_STORAGE_KEYS),
  ...USER_DATA_BASE_LIST,
];
const PRESERVED_KEY_SET = new Set<string>(PRESERVED_PUBLIC_CACHE_KEYS);

export function getUserScopedKey(
  baseKey: string,
  userId?: string | null
): string | null {
  const cleanUserId = typeof userId === 'string' ? userId.trim() : '';
  if (!cleanUserId) {
    return null;
  }
  return `${baseKey}_${cleanUserId}`;
}

function isUserSessionKey(key: string): boolean {
  if (PRESERVED_KEY_SET.has(key)) {
    return false;
  }
  if (STATIC_USER_KEYS.includes(key)) {
    return true;
  }
  return USER_DATA_BASE_LIST.some(
    (baseKey) =>
      key === baseKey ||
      key.startsWith(`${baseKey}_`) ||
      key.startsWith(`${baseKey}:`)
  );
}

/**
 * Removes all auth, security, and user-scoped cached keys from AsyncStorage
 * while preserving public non-user catalog caches. Never throws.
 */
export async function clearUserSessionStorage(): Promise<void> {
  await (await import('./secureToken')).clearAuthToken();
  const keysToRemove = new Set<string>(STATIC_USER_KEYS);

  try {
    const existingKeys = await AsyncStorage.getAllKeys();
    for (const key of existingKeys) {
      if (isUserSessionKey(key)) {
        keysToRemove.add(key);
      }
    }
  } catch (err) {
    console.warn('[sessionStorage] Failed to enumerate AsyncStorage keys:', err);
  }

  const keyList = Array.from(keysToRemove);
  if (keyList.length === 0) {
    return;
  }

  try {
    await AsyncStorage.multiRemove(keyList);
  } catch (err) {
    console.warn(
      '[sessionStorage] multiRemove failed, falling back to per-key removal:',
      err
    );
    await Promise.allSettled(
      keyList.map((key) => AsyncStorage.removeItem(key))
    );
  }
}

export async function clearAuthStorageOnly(): Promise<void> {
  await (await import('./secureToken')).clearAuthToken();
  try {
    await AsyncStorage.multiRemove([
      AUTH_STORAGE_KEYS.TOKEN,
      AUTH_STORAGE_KEYS.PROFILE,
    ]);
  } catch (err) {
    console.warn('[sessionStorage] Failed to clear auth storage keys:', err);
  }
}

