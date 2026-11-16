import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, getActiveBaseUrl } from '@/api/client';
import { MallProduct, optimizeImageUrl } from '@/data/mallCatalog';
import { isDbProductId } from '@/services/mallPricing';

const CACHE_KEY = '@cikka_mall_live_products_cache_v3';
const CACHE_TIMESTAMP_KEY = '@cikka_mall_cache_timestamp_v3';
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
}

export interface BackendProduct {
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
  seller?: BackendSellerSummary | null;
  variants?: BackendProductVariant[];
}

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

  // Seller uploads are served from `${API}/files/<key>`; products with no upload get no image
  // (cards show their neutral background) rather than an unrelated stock photo.
  const rawImage = resolvedImages[0] || '';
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
  const loyaltyPoints = raw.loyaltyPoints ?? 0;
  const multiplier = loyaltyPoints > 0 ? Math.max(1, Math.round(loyaltyPoints / 100)) : 5;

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
    rating: raw.seller?.rating || 4.9,
    reviews: (raw.id.charCodeAt(0) % 50) + 24,
    multiplier,
    image: displayImage,
    images: resolvedImages.length > 0 ? resolvedImages : displayImage ? [displayImage] : [],
    description: displayDescription,
    colors: colorVariants.length > 0 ? colorVariants : undefined,
    sizes: sizeVariants.length > 0 ? sizeVariants : undefined,
    sale: Boolean(mrp && mrp > price),
    variants: Array.isArray(raw.variants)
      ? raw.variants
          .filter((v) => v && v.id && v.value)
          .map((v) => ({ id: String(v.id), typeName: v.typeName || '', value: v.value }))
      : undefined,
  };
};

/**
 * In-memory cache of the live seller catalog (every product loaded so far, newest first), shared by
 * the listing screens and the product / reviews / pricing screens for instant synchronous lookups.
 */
let memoryCatalogCache: MallProduct[] = [];

export const getInMemoryCatalog = (): MallProduct[] => memoryCatalogCache;

export const setInMemoryCatalog = (products: MallProduct[]) => {
  memoryCatalogCache = Array.isArray(products) ? products : [];
};

/** Adds or replaces products in the in-memory catalog, keeping existing order. */
export const upsertInMemoryCatalog = (products: MallProduct[]) => {
  if (!products || products.length === 0) return;
  const incoming = new Map(products.map((p) => [String(p.id), p]));
  const updated = memoryCatalogCache.map((p) => incoming.get(String(p.id)) || p);
  const known = new Set(updated.map((p) => String(p.id)));
  const added = products.filter((p) => !known.has(String(p.id)));
  memoryCatalogCache = [...updated, ...added];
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
      const clean = parsed.filter((p) => p && isDbProductId(p?.id) && !isTestProductTitle(p?.title));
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

export interface FetchProductsFilter {
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface MallProductsPage {
  products: MallProduct[];
  page: number;
  totalPages: number;
  total: number;
}

/** Default page size for the public mall catalog. */
export const MALL_PAGE_SIZE = 20;

const toFriendlyCatalogError = (err: any): Error => {
  const rawMsg = String(err?.message || err || '');
  if (!rawMsg || /<!doctype|<html\b/i.test(rawMsg)) {
    return new Error('Cikka Mall catalog is temporarily unavailable. Please try again.');
  }
  if (/abort|timed? ?out|network request failed|failed to fetch/i.test(rawMsg)) {
    return new Error('Could not reach Cikka Mall. Check your connection and try again.');
  }
  return err instanceof Error ? err : new Error(rawMsg);
};

/**
 * Fetches one page of the public seller catalog: GET /api/mall/products?page=&limit=&category=&q=
 * Response: `{ data: BackendProduct[], meta: { total, page, limit, totalPages } }`.
 */
export const fetchMallProductsPage = async (
  filters: FetchProductsFilter = {}
): Promise<MallProductsPage> => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.max(1, filters.limit || MALL_PAGE_SIZE);
  const queryParams = new URLSearchParams();
  queryParams.set('page', String(page));
  queryParams.set('limit', String(limit));
  if (filters.category && filters.category.toLowerCase() !== 'all') {
    queryParams.set('category', filters.category);
  }
  if (filters.q && filters.q.trim().length > 0) {
    queryParams.set('q', filters.q.trim());
  }

  let response: { data?: BackendProduct[]; meta?: { total?: number; page?: number; totalPages?: number } };
  try {
    response = await apiRequest(`/mall/products?${queryParams.toString()}`);
  } catch (err: any) {
    const friendly = toFriendlyCatalogError(err);
    console.warn('[MallService] fetchMallProductsPage error:', friendly.message);
    throw friendly;
  }

  const rawList = Array.isArray(response?.data) ? response.data : [];
  const products = rawList
    .filter((item) => isDbProductId(item?.id) && !isTestProductTitle(item?.name))
    .map(mapBackendProductToMallProduct);
  const total = Number(response?.meta?.total ?? rawList.length) || 0;
  const totalPages = Number(response?.meta?.totalPages ?? (rawList.length < limit ? page : page + 1)) || page;

  return { products, page: Number(response?.meta?.page) || page, totalPages, total };
};

/**
 * Fetches the first page of approved seller products (convenience wrapper).
 */
export const fetchActiveProductsFromApi = async (
  filters: FetchProductsFilter = {}
): Promise<MallProduct[]> => {
  const { products } = await fetchMallProductsPage(filters);
  return products;
};

/**
 * Resolves a single live product by ID: in-memory catalog first, then the public catalog.
 * (GET /api/products/:id requires a seller/admin token, so the app pages the mall catalog.)
 */
export const fetchProductById = async (id: string): Promise<MallProduct | undefined> => {
  const idStr = String(id);
  const existing = getInMemoryCatalog().find((p) => String(p.id) === idStr);
  if (existing) return existing;
  if (!isDbProductId(idStr)) return undefined;

  try {
    let page = 1;
    let totalPages = 1;
    do {
      const result = await fetchMallProductsPage({ page, limit: 60 });
      upsertInMemoryCatalog(result.products);
      const matched = result.products.find((p) => String(p.id) === idStr);
      if (matched) return matched;
      totalPages = result.totalPages;
      page += 1;
    } while (page <= totalPages && page <= 10);
  } catch (err) {
    console.warn(`[MallService] Could not fetch product ${idStr}:`, err);
  }
  return undefined;
};
