import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MallProduct } from '@/data/mallCatalog';
import {
  fetchActiveProductsFromApi,
  getCachedLiveProducts,
  getInMemoryCatalog,
  mergeCatalog,
  saveCachedLiveProducts,
} from '@/services/mallService';

export interface UseMallProductsOptions {
  category?: string;
  searchQuery?: string;
  autoFetch?: boolean;
}

export interface UseMallProductsResult {
  products: MallProduct[];
  trendingProducts: MallProduct[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  authRequired?: boolean;
  refresh: () => Promise<void>;
  getProductById: (id: string) => MallProduct | undefined;
}

interface MallCatalogStoreSnapshot {
  allProducts: MallProduct[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  authRequired: boolean;
}

// ── Shared Module-Level SWR Store (deduplicated across Mall, Rewards, Cart, Category screens) ──
const REVALIDATE_COOLDOWN_MS = 45_000;

let storeSnapshot: MallCatalogStoreSnapshot = {
  allProducts: getInMemoryCatalog(),
  loading: false,
  refreshing: false,
  error: null,
  authRequired: false,
};

let lastFingerprint = '';
let lastAuthScopeKey = '';
let lastSuccessFetchAt = 0;
let hasHydratedDiskCache = false;
let inFlightPromise: Promise<void> | null = null;
const storeListeners = new Set<() => void>();

const computeFingerprint = (items: MallProduct[]): string => {
  if (!items || items.length === 0) return '0';
  let out = `${items.length}|`;
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    out += `${p.id}:${p.price}:${p.title}:${p.image || ''}:${p.stockQty ?? ''};`;
  }
  return out;
};

const emitStoreChange = () => {
  storeListeners.forEach((l) => {
    try {
      l();
    } catch {
      /* isolate subscriber errors */
    }
  });
};

const updateStore = (patch: Partial<MallCatalogStoreSnapshot>) => {
  let changed = false;
  if (patch.allProducts !== undefined) {
    const fp = computeFingerprint(patch.allProducts);
    if (fp !== lastFingerprint) {
      lastFingerprint = fp;
      changed = true;
    } else {
      patch = { ...patch, allProducts: storeSnapshot.allProducts };
    }
  }
  const next: MallCatalogStoreSnapshot = { ...storeSnapshot, ...patch };
  if (
    changed ||
    next.loading !== storeSnapshot.loading ||
    next.refreshing !== storeSnapshot.refreshing ||
    next.error !== storeSnapshot.error ||
    next.authRequired !== storeSnapshot.authRequired
  ) {
    storeSnapshot = next;
    emitStoreChange();
  }
};

const subscribeMallStore = (listener: () => void) => {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
};

const getMallStoreSnapshot = () => storeSnapshot;

/**
 * Shared deduplicated loader:
 * 1. Hydrates AsyncStorage cache once (before network returns) for instant non-empty first paint.
 * 2. Deduplicates concurrent calls from TabsLayout prefetch + MallScreen + RewardsScreen.
 * 3. Avoids redundant React re-renders when fresh API data matches cached data.
 */
export const loadSharedMallCatalog = async (
  opts: { isPullToRefresh?: boolean; force?: boolean; authScopeKey?: string } = {}
): Promise<void> => {
  const { isPullToRefresh = false, force = false, authScopeKey } = opts;

  if (authScopeKey !== undefined && authScopeKey !== lastAuthScopeKey) {
    lastAuthScopeKey = authScopeKey;
    lastSuccessFetchAt = 0;
  }

  // Cooldown skip when fresh data is already in memory and not pull-to-refresh
  if (
    !isPullToRefresh &&
    !force &&
    lastSuccessFetchAt > 0 &&
    Date.now() - lastSuccessFetchAt < REVALIDATE_COOLDOWN_MS &&
    storeSnapshot.allProducts.length > 0
  ) {
    return;
  }

  if (inFlightPromise && !isPullToRefresh) {
    return inFlightPromise;
  }

  let run!: Promise<void>;
  run = (async () => {
    if (isPullToRefresh) {
      updateStore({ refreshing: true, error: null });
    } else if (storeSnapshot.allProducts.length === 0) {
      updateStore({ loading: true, error: null });
    }

    try {
      // Step 1: Hydrate offline persistent cache once on cold launch
      if (!isPullToRefresh && !hasHydratedDiskCache) {
        hasHydratedDiskCache = true;
        const cached = await getCachedLiveProducts();
        if (cached && cached.length > 0) {
          const merged = mergeCatalog(cached);
          updateStore({ allProducts: merged, loading: false });
        }
      }

      // Step 2: Fetch latest approved products from backend
      const liveProducts = await fetchActiveProductsFromApi();

      if (liveProducts && liveProducts.length > 0) {
        lastSuccessFetchAt = Date.now();
        const merged = mergeCatalog(liveProducts);
        updateStore({
          allProducts: merged,
          authRequired: false,
          error: null,
          loading: false,
          refreshing: false,
        });
        // Non-blocking background disk persist
        saveCachedLiveProducts(liveProducts).catch(() => {});
      } else {
        lastSuccessFetchAt = Date.now();
        updateStore({
          allProducts: mergeCatalog([]),
          error: null,
          loading: false,
          refreshing: false,
        });
      }
    } catch (err: any) {
      const errMsg = String(err?.message || '');
      const isAuthErr = errMsg.includes('403') || errMsg.includes('Authentication required');
      console.warn('[useMallProducts] Revalidation notice:', errMsg || err);
      const fallback = getInMemoryCatalog();
      updateStore({
        allProducts: fallback.length > 0 ? fallback : mergeCatalog([]),
        authRequired: isAuthErr ? true : storeSnapshot.authRequired,
        error: err,
        loading: false,
        refreshing: false,
      });
    } finally {
      if (inFlightPromise === run) {
        inFlightPromise = null;
      }
    }
  })();

  inFlightPromise = run;
  return run;
};

/** Fire-and-forget catalog prefetch safe to call right on TabsLayout mount. */
export const prefetchMallCatalog = (): void => {
  loadSharedMallCatalog({ isPullToRefresh: false, force: false }).catch(() => {});
};

/**
 * Custom SWR-style hook for Cikka Mall backed by a single shared store:
 * - Instant 0ms mount from shared in-memory catalog / AsyncStorage cache
 * - Single deduplicated background revalidation across all screens
 * - Real approved products only in release builds (see DEV_MOCK_CATALOG in mallService)
 */
export const useMallProducts = (options: UseMallProductsOptions = {}): UseMallProductsResult => {
  const { category, searchQuery, autoFetch = true } = options;
  const { user, token } = useAuth();
  const snapshot = useSyncExternalStore(
    subscribeMallStore,
    getMallStoreSnapshot,
    getMallStoreSnapshot
  );

  const authScopeKey = `${user?.id || 'anon'}:${token ? '1' : '0'}`;

  useEffect(() => {
    if (autoFetch) {
      loadSharedMallCatalog({ isPullToRefresh: false, authScopeKey });
    }
  }, [autoFetch, authScopeKey]);

  const refresh = useCallback(async () => {
    await loadSharedMallCatalog({ isPullToRefresh: true, force: true, authScopeKey });
  }, [authScopeKey]);

  const filteredProducts = useMemo(() => {
    let result = snapshot.allProducts;

    if (category && category.toLowerCase() !== 'all') {
      const catLower = category.toLowerCase();
      result = result.filter(
        (p) =>
          (p.category && p.category.toLowerCase() === catLower) ||
          (p.brand && p.brand.toLowerCase().includes(catLower))
      );
    }

    if (searchQuery && searchQuery.trim().length > 0) {
      const qLower = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          (p.title && p.title.toLowerCase().includes(qLower)) ||
          (p.brand && p.brand.toLowerCase().includes(qLower)) ||
          (p.category && p.category.toLowerCase().includes(qLower))
      );
    }

    return result;
  }, [snapshot.allProducts, category, searchQuery]);

  const trendingProducts = useMemo(() => {
    return snapshot.allProducts.slice(0, 8);
  }, [snapshot.allProducts]);

  const getProductById = useCallback(
    (id: string): MallProduct | undefined => {
      return snapshot.allProducts.find((p) => p.id === id);
    },
    [snapshot.allProducts]
  );

  return {
    products: filteredProducts,
    trendingProducts,
    loading: snapshot.loading,
    refreshing: snapshot.refreshing,
    error: snapshot.error,
    authRequired: snapshot.authRequired || !token,
    refresh,
    getProductById,
  };
};
