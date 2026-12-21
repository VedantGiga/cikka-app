import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MallProduct } from '@/data/mallCatalog';
import { isDbProductId } from '@/services/mallPricing';
import {
  fetchActiveProductsFromApi,
  getCachedLiveProducts,
  saveCachedLiveProducts,
  mergeCatalog,
  getInMemoryCatalog,
  fetchProductById,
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

/**
 * Custom SWR-style hook for Cikka Mall:
 * - Instant mount from in-memory cache / AsyncStorage (demo products only in dev builds with EXPO_PUBLIC_MALL_MOCKS=1)
 * - Background revalidation from GET /api/products?status=ACTIVE (approved seller products)
 * - Live seller inventory requires a signed-in user
 * - Real approved products only in release builds (see DEV_MOCK_CATALOG in mallService)
 * - Local offline resilience & pull-to-refresh
 */
export const useMallProducts = (options: UseMallProductsOptions = {}): UseMallProductsResult => {
  const { category, searchQuery, autoFetch = true } = options;
  const { user, token } = useAuth();

  // Initialize with in-memory catalog for instant synchronous 0ms render
  const [allProducts, setAllProducts] = useState<MallProduct[]>(() => {
    const inMem = getInMemoryCatalog();
    return inMem;
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [authRequired, setAuthRequired] = useState<boolean>(() => !token);

  const loadLiveProducts = useCallback(async (isPullToRefresh = false) => {
    if (isPullToRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      // Step 1: Check offline persistent cache on initial mount
      if (!isPullToRefresh) {
        const cached = await getCachedLiveProducts();
        if (cached && cached.length > 0) {
          const merged = mergeCatalog(cached);
          setAllProducts(merged);
        }
      }

      // Step 2: Fetch latest approved products from backend
      const liveProducts = await fetchActiveProductsFromApi();

      if (liveProducts && liveProducts.length > 0) {
        setAuthRequired(false);
        await saveCachedLiveProducts(liveProducts);
        const merged = mergeCatalog(liveProducts);
        setAllProducts(merged);
      } else {
        setAllProducts(mergeCatalog([]));
      }
    } catch (err: any) {
        const errMsg = String(err?.message || '');
        if (
          errMsg.includes('403') ||
          errMsg.includes('Authentication required')
        ) {
          setAuthRequired(true);
        }
        console.warn('[useMallProducts] Revalidation notice:', errMsg || err);
        setError(err);
        const fallback = getInMemoryCatalog();
        setAllProducts(fallback.length > 0 ? fallback : mergeCatalog([]));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, token]);

  useEffect(() => {
    if (autoFetch) {
      loadLiveProducts(false);
    }
  }, [autoFetch, loadLiveProducts, user?.id, token]);

  const refresh = useCallback(async () => {
    await loadLiveProducts(true);
  }, [loadLiveProducts]);

  // Apply optional category and search filters over the merged catalog
  const filteredProducts = useMemo(() => {
    let result = allProducts;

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
  }, [allProducts, category, searchQuery]);

  const trendingProducts = useMemo(() => {
    return allProducts.slice(0, 8);
  }, [allProducts]);

  const getProductById = useCallback(
    (id: string): MallProduct | undefined => {
      return allProducts.find((p) => p.id === id);
    },
    [allProducts]
  );

  return {
    products: filteredProducts,
    trendingProducts,
    loading,
    refreshing,
    error,
    authRequired,
    refresh,
    getProductById,
  };
};
