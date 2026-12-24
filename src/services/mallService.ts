import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, getActiveBaseUrl } from '@/api/client';
import { MallProduct, MALL_PRODUCTS, optimizeImageUrl } from '@/data/mallCatalog';
import { isDbProductId } from '@/services/mallPricing';

const CACHE_KEY = '@cikka_mall_live_products_cache_v4';
const CACHE_TIMESTAMP_KEY = '@cikka_mall_cache_timestamp_v4';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export const isTestProductTitle = (name?: string | null): boolean => {
  if (!name) return false;
  const n = name.toLowerCase().trim();
  return (
    n.includes('variant prod') ||
    n.includes('return prod') ||
    n.includes('low stock') ||
    n.includes('high stock') ||
    n === 'product 1' ||
    n === 'test prod' ||
    n.includes('dummy')
  );
};

export interface BackendProductVariant {
  id: string;
  typeName: string;
  value: string;
  stockQty: number;
  price?: number | string | null;
}

export interface BackendSellerSummary {
  id: string;
  businessName: string;
  onboardingStatus?: string;
  rating?: number;
  isSpecialSeller?: boolean;
  onboarding?: {
    businessCategory?: string | null;
  } | null;
}

export interface BackendProduct {
  /** Real review aggregates from the backend (null / 0 when nobody has reviewed yet). */
  ratingAvg?: number | null;
  reviewCount?: number;
  id: string;
  name: string;
  brandName?: string | null;
  sku: string;
  category?: string | null;
  description?: string | null;
  mrp?: number | string | null;
  price: number | string;
  loyaltyPoints?: number;
  stockQty?: number;
  imageUrl?: string | null;
  imageUrls?: string[] | string | null;
  videoUrl?: string | null;
  status: string;
  createdAt?: string;
  isSpecialSeller?: boolean;
  returnPolicy?: string | null;
  sellerTier?: string | null;
  seller?: BackendSellerSummary | null;
  variants?: BackendProductVariant[];
}

const getCategoryFallbackImage = (cat?: string | null): string => {
  const c = (cat || '').toLowerCase();
  if (c.includes('shoe') || c.includes('footwear')) {
    return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000&q=90';
  }
  if (c.includes('fashion') || c.includes('apparel') || c.includes('cloth')) {
    return 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&q=90';
  }
  if (c.includes('cosmetic') || c.includes('beauty') || c.includes('skin')) {
    return 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=1000&q=90';
  }
  if (c.includes('bag')) {
    return 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=1000&q=90';
  }
  if (c.includes('watch')) {
    return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&q=90';
  }
  if (c.includes('electronic') || c.includes('phone') || c.includes('audio')) {
    return 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000&q=90';
  }
  return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&q=90';
};

/**
 * Maps a PostgreSQL Prisma Product entity to the mobile app's MallProduct interface.
 */
export const mapBackendProductToMallProduct = (raw: BackendProduct): MallProduct => {
  let images: string[] = [];
  if (Array.isArray(raw.imageUrls)) {
    images = raw.imageUrls.filter((url) => typeof url === 'string' && url.trim().length > 0);
  } else if (typeof raw.imageUrls === 'string') {
    try {
      const parsed = JSON.parse(raw.imageUrls);
      if (Array.isArray(parsed)) {
        images = parsed.filter((url) => typeof url === 'string' && url.trim().length > 0);
      } else if (raw.imageUrls.trim().length > 0) {
        images = [raw.imageUrls.trim()];
      }
    } catch {
      if (raw.imageUrls.trim().length > 0) {
        images = [raw.imageUrls.trim()];
      }
    }
  }

  if (images.length === 0 && raw.imageUrl && typeof raw.imageUrl === 'string' && raw.imageUrl.trim().length > 0) {
    images = [raw.imageUrl.trim()];
  }

  const backendOrigin = getActiveBaseUrl().replace(/\/api\/?$/, '');
  const resolvedImages = images
    .map((url) => {
      if (typeof url !== 'string') return '';
      const trimmed = url.trim();
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
        return trimmed;
      }
      const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
      return `${backendOrigin}${cleanPath}`;
    })
    .filter(Boolean);

  const rawImage = resolvedImages[0] || getCategoryFallbackImage(raw.category);
  const displayImage = rawImage.startsWith('http') ? optimizeImageUrl(rawImage, 600) : rawImage;

  const price = typeof raw.price === 'number' ? raw.price : parseFloat(raw.price || '0');
  const mrp = raw.mrp ? (typeof raw.mrp === 'number' ? raw.mrp : parseFloat(String(raw.mrp))) : undefined;

  const colorVariants: string[] = [];
  const sizeVariants: string[] = [];

  if (Array.isArray(raw.variants)) {
    raw.variants.forEach((v) => {
      const type = (v.typeName || '').toLowerCase().trim();
      if (type === 'color' && v.value && !colorVariants.includes(v.value)) {
        colorVariants.push(v.value);
      } else if (type === 'size' && v.value && !sizeVariants.includes(v.value)) {
        sizeVariants.push(v.value);
      }
    });
  }

  const sellerBrand = raw.brandName || raw.seller?.businessName || 'Cikka Exclusive';
  const isSpecial = Boolean(raw.seller?.isSpecialSeller || (raw as any).isSpecialSeller); // Normal / Special is the seller's tier
  const loyaltyPoints = raw.loyaltyPoints ?? 0;
  const multiplier = loyaltyPoints > 0 ? Math.max(1, Math.round(loyaltyPoints / 100)) : (isSpecial ? 15 : 5);

  const displayDescription =
    raw.description && raw.description.trim().length > 0
      ? raw.description.trim()
      : `Authentic ${raw.name || 'product'} from verified merchant ${sellerBrand}. Inspected and approved by Cikka Seller Admin for quality craftsmanship and fastest dispatch.`;

  return {
    id: String(raw.id),
    title: raw.name || 'Verified Product',
    brand: sellerBrand,
    category: raw.category || 'Curated',
    price,
    originalPrice: mrp && mrp > price ? mrp : undefined,
    rating: typeof raw.ratingAvg === 'number' ? raw.ratingAvg : 0,
    reviews: typeof raw.reviewCount === 'number' ? raw.reviewCount : 0,
    multiplier,
    image: displayImage,
    images: resolvedImages.length > 0 ? resolvedImages : [displayImage],
    description: displayDescription,
    colors: colorVariants.length > 0 ? colorVariants : undefined,
    sizes: sizeVariants.length > 0 ? sizeVariants : undefined,
    sale: Boolean(mrp && mrp > price),
    isSpecialSeller: isSpecial,
    sellerBusinessCategory: raw.seller?.onboarding?.businessCategory || null,
    returnPolicy: raw.returnPolicy || null,
    stockQty: typeof raw.stockQty === 'number' ? raw.stockQty : undefined,
    variants: Array.isArray(raw.variants)
      ? raw.variants
          .filter((v) => v && v.id && v.value)
          .map((v) => ({ id: String(v.id), typeName: v.typeName || '', value: v.value }))
      : undefined,
  };
};

/**
 * Curated demo products. Only in a dev build with EXPO_PUBLIC_MALL_MOCKS=1 — the Mall otherwise
 * shows admin-approved seller SKUs only (they can't be bought: checkout needs a real product).
 */
export const DEV_MOCK_CATALOG: MallProduct[] =
  [];

/** In-memory cache holding the latest catalog for instant synchronous lookups. */
let memoryCatalogCache: MallProduct[] = [...DEV_MOCK_CATALOG];

export const getInMemoryCatalog = (): MallProduct[] => {
  if (memoryCatalogCache.length === 0) {
    memoryCatalogCache = [...DEV_MOCK_CATALOG];
  }
  return memoryCatalogCache;
};

export const setInMemoryCatalog = (products: MallProduct[]) => {
  memoryCatalogCache = products && products.length > 0 ? products : [...DEV_MOCK_CATALOG];
};

/**
 * Reads cached live products from AsyncStorage.
 */
export const getCachedLiveProducts = async (): Promise<MallProduct[] | null> => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const clean = parsed.filter((p) => p && !isTestProductTitle(p?.title));
      return clean.length > 0 ? clean : null;
    }
  } catch (err) {
    console.warn('[MallService] Error reading cached products:', err);
  }
  return null;
};

/**
 * Persists live products to AsyncStorage.
 */
export const saveCachedLiveProducts = async (products: MallProduct[]): Promise<void> => {
  try {
    const clean = (products || []).filter((p) => p && !isTestProductTitle(p?.title));
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(clean));
    await AsyncStorage.setItem(CACHE_TIMESTAMP_KEY, String(Date.now()));
  } catch (err) {
    console.warn('[MallService] Error saving cached products:', err);
  }
};

/**
 * Normalizes and caches verified purchasable catalog products.
 * Merges approved live backend products first, followed by curated mock products.
 */
export const mergeCatalog = (liveProducts: MallProduct[]): MallProduct[] => {
  const liveClean = Array.isArray(liveProducts)
    ? liveProducts.filter((p) => isDbProductId(p?.id) && !isTestProductTitle(p?.title))
    : [];

  const liveTitles = new Set(liveClean.map((p) => (p.title || '').toLowerCase().trim()));
  const existingIds = new Set(liveClean.map((p) => String(p.id)));
  const remainingMock = DEV_MOCK_CATALOG.filter(
    (m) => !existingIds.has(String(m.id)) && !liveTitles.has((m.title || '').toLowerCase().trim())
  );
  const combined = [...liveClean, ...remainingMock];

  setInMemoryCatalog(combined);
  return combined;
};

export interface FetchProductsFilter {
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
}

/**
 * Fetches approved products from GET /api/products?status=ACTIVE.
 */
export const fetchActiveProductsFromApi = async (
  filters: FetchProductsFilter = {}
): Promise<MallProduct[]> => {
  const queryParams = new URLSearchParams();
  queryParams.set('status', 'ACTIVE'); // ONLY Admin-approved products

  if (filters.category && filters.category.toLowerCase() !== 'all') {
    queryParams.set('category', filters.category);
  }
  if (filters.q && filters.q.trim().length > 0) {
    queryParams.set('q', filters.q.trim());
  }
  if (filters.page) {
    queryParams.set('page', String(filters.page));
  }
  if (filters.limit) {
    queryParams.set('limit', String(filters.limit));
  } else {
    queryParams.set('limit', '500');
  }

  const queryStr = queryParams.toString();
  const candidateEndpoints = [
    `/products?${queryStr}`,
    `/mall/products?${queryStr}`,
    `/products/mall?${queryStr}`,
  ];
  try {
    let response: { data: BackendProduct[]; meta?: any } | null = null;
    let lastEndpointErr: any = null;
    for (const endpoint of candidateEndpoints) {
      try {
        response = await apiRequest<{ data: BackendProduct[]; meta?: any }>(endpoint, { timeoutMs: 3500 });
        lastEndpointErr = null;
        break;
      } catch (err: any) {
        lastEndpointErr = err;
        const msg = String(err?.message || '');
        const status = Number(err?.status || err?.statusCode || 0);
        const shouldTryNextEndpoint =
          status === 401 ||
          status === 403 ||
          status === 404 ||
          status >= 500 ||
          /Authentication required|Missing or malformed Authorization|401|403|404|500|Internal server error|Cannot GET/i.test(msg);
        if (!shouldTryNextEndpoint) {
          throw err;
        }
      }
    }
    if (lastEndpointErr || !response) {
      throw lastEndpointErr || new Error('Unable to load Cikka Mall products');
    }
    const rawList = Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response)
      ? (response as BackendProduct[])
      : [];

    if (rawList.length === 0) {
      return [];
    }

    const cleanRawList = rawList.filter(
      (item) => isDbProductId(item?.id) && !isTestProductTitle(item?.name)
    );
    const mapped = cleanRawList.map(mapBackendProductToMallProduct);
    console.log(
      `[MallService] Loaded ${mapped.length} approved seller products:`,
      mapped.map((p) => `${p.title} (₹${p.price})`).join(', ')
    );
    return mapped;
  } catch (err: any) {
    const rawMsg = String(err?.message || err || 'Unable to load Cikka Mall products');
    const cleanMsg = /<!doctype|<html\b/i.test(rawMsg)
      ? 'Cikka Mall catalog service is temporarily unavailable'
      : rawMsg;
    console.warn('[MallService] fetchActiveProductsFromApi error:', cleanMsg);
    if (cleanMsg !== rawMsg) {
      throw new Error(cleanMsg);
    }
    throw err;
  }
};

/**
 * Fetches a single live product by ID (checks in-memory catalog, then remote API).
 */
export const fetchProductById = async (id: string): Promise<MallProduct | undefined> => {
  // 1. Search in-memory catalog / MALL_PRODUCTS first
  const inMem = getInMemoryCatalog();
  const existing =
    inMem.find((p) => String(p.id) === String(id)) ||
    DEV_MOCK_CATALOG.find((p) => String(p.id) === String(id));
  if (existing) return existing;

  // 2. Query backend directly for UUID products
  if (isDbProductId(id)) {
    try {
      const rawResp = await apiRequest<BackendProduct | { data?: BackendProduct }>(`/products/${encodeURIComponent(id)}`);
      const raw = (rawResp as any)?.id ? (rawResp as BackendProduct) : (rawResp as any)?.data;
      if (raw && isDbProductId(raw.id)) {
        const mapped = mapBackendProductToMallProduct(raw);
        setInMemoryCatalog([mapped, ...memoryCatalogCache.filter((p) => p.id !== mapped.id)]);
        return mapped;
      }
    } catch (err) {
      console.warn(`[MallService] Could not fetch product ${id}:`, err);
    }
  }

  // 3. Fallback to active catalog endpoints if single-product query failed
  try {
    const publicList = await fetchActiveProductsFromApi();
    const matched = publicList.find((p) => p.id === id);
    if (matched) {
      setInMemoryCatalog(mergeCatalog(publicList));
      return matched;
    }
  } catch {}

  return undefined;
};
