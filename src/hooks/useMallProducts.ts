import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MALL_PRODUCTS, MallProduct } from '@/data/mallCatalog';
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
  panRequired?: boolean;
  refresh: () => Promise<void>;
  getProductById: (id: string) => MallProduct | undefined;
}

/**
 * Custom SWR-style hook for Cikka Mall:
 * - Instant mount from in-memory cache / AsyncStorage / curated mock data (MALL_PRODUCTS)
 * - Background revalidation from GET /api/products?status=ACTIVE (approved seller products)
 * - Protected by PAN verification: only PAN-verified profiles receive live seller inventory
 * - Seamless merger: real approved products appear first, followed by curated mock items
 * - Local offline resilience & pull-to-refresh
 */
export const useMallProducts = (options: UseMallProductsOptions = {}): UseMallProductsResult => {
  const { category, searchQuery, autoFetch = true } = options;
  const { user, token } = useAuth();

  // Initialize with in-memory catalog for instant synchronous 0ms render
  const [allProducts, setAllProducts] = useState<MallProduct[]>(() => {
    const inMem = getInMemoryCatalog();
    return inMem.length > 0 ? inMem : MALL_PRODUCTS;
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [panRequired, setPanRequired] = useState<boolean>(() => !Boolean(user?.panVerified));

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
      try {
        const liveProducts = await fetchActiveProductsFromApi();

        if (liveProducts && liveProducts.length > 0) {
          setPanRequired(false);
          await saveCachedLiveProducts(liveProducts);
          const merged = mergeCatalog(liveProducts);
          setAllProducts(merged);
        } else {
          setAllProducts(mergeCatalog([]));
        }
      } catch (apiErr) {
        setAllProducts(mergeCatalog([]));
        throw apiErr;
      }
    } catch (err: any) {
      const errMsg = String(err?.message || '');
      if (
        errMsg.includes('PAN') ||
        errMsg.includes('PAN_VERIFICATION_REQUIRED') ||
        errMsg.includes('403') ||
        errMsg.includes('Authentication required')
      ) {
        setPanRequired(true);
      }
      console.warn('[useMallProducts] Revalidation notice:', errMsg || err);
      setError(err);
      const fallback = getInMemoryCatalog();
      setAllProducts(fallback.length > 0 ? fallback : MALL_PRODUCTS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, user?.panVerified, token]);

  useEffect(() => {
    if (autoFetch) {
      loadLiveProducts(false);
    }
  }, [autoFetch, loadLiveProducts, user?.id, user?.panVerified, token]);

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
    panRequired,
    refresh,
    getProductById,
  };
};
