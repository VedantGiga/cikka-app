import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MallProduct } from '@/data/mallCatalog';
import {
  fetchMallProductsPage,
  getCachedLiveProducts,
  saveCachedLiveProducts,
  getInMemoryCatalog,
  setInMemoryCatalog,
  upsertInMemoryCatalog,
  MALL_PAGE_SIZE,
} from '@/services/mallService';

export interface UseMallProductsOptions {
  category?: string;
  searchQuery?: string;
  autoFetch?: boolean;
  pageSize?: number;
}

export interface UseMallProductsResult {
  products: MallProduct[];
  trendingProducts: MallProduct[];
  /** True while the first page is loading and nothing is on screen yet. */
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  total: number;
  error: Error | null;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  getProductById: (id: string) => MallProduct | undefined;
}

const dedupeById = (list: MallProduct[]): MallProduct[] => {
  const seen = new Set<string>();
  return list.filter((p) => {
    const id = String(p.id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

/**
 * Live Cikka Mall catalog from the public seller endpoint GET /api/mall/products.
 * - Renders instantly from the in-memory / AsyncStorage cache of previously loaded live products
 * - Revalidates page 1 on mount and on pull-to-refresh
 * - `loadMore()` fetches the next page (infinite scroll) until `meta.totalPages` is reached
 * - Optional client-side category / search filtering over the loaded products
 */
export const useMallProducts = (options: UseMallProductsOptions = {}): UseMallProductsResult => {
  const { category, searchQuery, autoFetch = true, pageSize = MALL_PAGE_SIZE } = options;

  const [allProducts, setAllProducts] = useState<MallProduct[]>(() => getInMemoryCatalog());
  const [loading, setLoading] = useState<boolean>(() => autoFetch && getInMemoryCatalog().length === 0);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [page, setPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [error, setError] = useState<Error | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadFirstPage = useCallback(
    async (isPullToRefresh: boolean) => {
      const requestId = ++requestIdRef.current;
      if (isPullToRefresh) {
        setRefreshing(true);
      } else if (getInMemoryCatalog().length === 0) {
        // Show the offline cache while the network request runs, if we have one.
        const cached = await getCachedLiveProducts();
        if (cached && cached.length > 0 && mountedRef.current && requestId === requestIdRef.current) {
          setAllProducts(cached);
        } else if (mountedRef.current) {
          setLoading(true);
        }
      }
      setError(null);

      try {
        const result = await fetchMallProductsPage({ page: 1, limit: pageSize });
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        // Page 1 replaces the list; later pages already in memory are dropped so order stays correct.
        setInMemoryCatalog(result.products);
        setAllProducts(result.products);
        setPage(1);
        setTotalPages(result.totalPages);
        setTotal(result.total);
        saveCachedLiveProducts(result.products);
      } catch (err: any) {
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        console.warn('[useMallProducts] Catalog load failed:', err?.message || err);
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [pageSize]
  );

  useEffect(() => {
    if (autoFetch) {
      loadFirstPage(false);
    }
  }, [autoFetch, loadFirstPage]);

  const refresh = useCallback(async () => {
    await loadFirstPage(true);
  }, [loadFirstPage]);

  const hasMore = page > 0 && page < totalPages;

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMoreRef.current || loading || refreshing) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const requestId = requestIdRef.current;
    try {
      const result = await fetchMallProductsPage({ page: page + 1, limit: pageSize });
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      upsertInMemoryCatalog(result.products);
      setAllProducts((prev) => dedupeById([...prev, ...result.products]));
      setPage(result.page);
      setTotalPages(result.totalPages);
      setTotal(result.total);
    } catch (err: any) {
      if (!mountedRef.current) return;
      console.warn('[useMallProducts] Next page failed:', err?.message || err);
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      loadingMoreRef.current = false;
      if (mountedRef.current) setLoadingMore(false);
    }
  }, [hasMore, loading, refreshing, page, pageSize]);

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

  const trendingProducts = useMemo(() => allProducts.slice(0, 8), [allProducts]);

  const getProductById = useCallback(
    (id: string): MallProduct | undefined => allProducts.find((p) => p.id === id),
    [allProducts]
  );

  return {
    products: filteredProducts,
    trendingProducts,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    total,
    error,
    refresh,
    loadMore,
    getProductById,
  };
};
