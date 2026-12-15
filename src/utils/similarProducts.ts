import type { CartItem } from '@/context/CartContext';
import type { MallProduct } from '@/data/mallCatalog';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'pack',
  'size',
  'new',
  'set',
  'pro',
  'edition',
  'series',
  'original',
  'classic',
  'curated',
  'cikka',
  'mall',
  'collection',
]);

const CATEGORY_SYNONYMS: Record<string, string> = {
  cosmetic: 'cosmetic',
  cosmetics: 'cosmetic',
  beauty: 'cosmetic',
  makeup: 'cosmetic',
  skincare: 'cosmetic',
  fashion: 'fashion',
  apparel: 'fashion',
  clothing: 'fashion',
  shoes: 'shoeswear',
  shoeswear: 'shoeswear',
  footwear: 'shoeswear',
  bag: 'bags',
  bags: 'bags',
  handbag: 'bags',
  handbags: 'bags',
  perfume: 'perfume',
  perfumes: 'perfume',
  fragrance: 'perfume',
  watch: 'watches',
  watches: 'watches',
  electronic: 'electronics',
  electronics: 'electronics',
};

function norm(value?: string | null): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalCategory(value?: string | null): string {
  const n = norm(value);
  return CATEGORY_SYNONYMS[n] || n;
}

function tokenize(parts: (string | string[] | undefined | null)[]): Set<string> {
  const tokens = new Set<string>();
  for (const part of parts) {
    const text = Array.isArray(part) ? part.join(' ') : String(part || '');
    for (const word of norm(text).split(' ')) {
      if (word.length >= 3 && !STOPWORDS.has(word)) {
        tokens.add(word);
      }
    }
  }
  return tokens;
}

function shareAnyToken(a: Set<string>, b: Set<string>): number {
  let count = 0;
  for (const token of a) {
    if (b.has(token)) count += 1;
  }
  return count;
}

/**
 * Computes a deterministic similarity score between a candidate catalog product
 * and a reference product currently in the cart.
 */
export function scoreProductSimilarity(
  candidate: MallProduct,
  reference: MallProduct
): { score: number; hasAttributeMatch: boolean } {
  let score = 0;
  let hasAttributeMatch = false;

  const candCat = canonicalCategory(candidate.category);
  const refCat = canonicalCategory(reference.category);
  if (candCat && refCat) {
    if (candCat === refCat) {
      score += 45;
      hasAttributeMatch = true;
    } else {
      const catOverlap = shareAnyToken(tokenize([candCat]), tokenize([refCat]));
      if (catOverlap > 0) {
        score += 20;
        hasAttributeMatch = true;
      }
    }
  }

  const candBizCat = canonicalCategory(candidate.sellerBusinessCategory);
  const refBizCat = canonicalCategory(reference.sellerBusinessCategory);
  if (candBizCat && refBizCat && candBizCat === refBizCat) {
    score += 25;
    hasAttributeMatch = true;
  }

  const candBrand = norm(candidate.brand);
  const refBrand = norm(reference.brand);
  if (candBrand && refBrand) {
    if (candBrand === refBrand) {
      score += 22;
      hasAttributeMatch = true;
    } else if (
      Math.min(candBrand.length, refBrand.length) >= 4 &&
      (candBrand.includes(refBrand) || refBrand.includes(candBrand))
    ) {
      score += 16;
      hasAttributeMatch = true;
    }
  }

  if (candidate.isSpecialSeller && reference.isSpecialSeller) {
    score += 8;
  }

  const candPrice = Number(candidate.price || 0);
  const refPrice = Number(reference.price || 0);
  if (candPrice > 0 && refPrice > 0) {
    const ratio = Math.min(candPrice, refPrice) / Math.max(candPrice, refPrice);
    if (ratio >= 0.65) {
      score += 15;
    } else if (ratio >= 0.4) {
      score += 8;
    }
  }

  const candTokens = tokenize([candidate.title, candidate.specs, candidate.description]);
  const refTokens = tokenize([reference.title, reference.specs, reference.description]);
  const overlap = shareAnyToken(candTokens, refTokens);
  if (overlap > 0) {
    score += Math.min(20, overlap * 5);
    hasAttributeMatch = true;
  }

  return { score, hasAttributeMatch };
}

/**
 * Orders cart reference products so different categories rotate evenly
 * (e.g. [CatA_1, CatB_1, CatA_2]) instead of letting multiple items in one
 * category starve other categories in the cart.
 */
function orderRefsByCategoryBalance(refs: MallProduct[]): MallProduct[] {
  const byCategory = new Map<string, MallProduct[]>();
  for (const ref of refs) {
    const key = canonicalCategory(ref.category) || norm(ref.brand) || String(ref.id);
    const list = byCategory.get(key) || [];
    list.push(ref);
    byCategory.set(key, list);
  }

  const queues = Array.from(byCategory.values());
  const balanced: MallProduct[] = [];
  let round = 0;
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      if (round < q.length) {
        balanced.push(q[round]);
        added = true;
      }
    }
    round += 1;
  }
  return balanced;
}

/**
 * Returns top similar products balanced across ALL items/categories in the cart,
 * excluding items already in the cart. Uses category-balanced round-robin interleaving
 * so every distinct category/product in the cart gets represented instead of being
 * drowned out by one high-count brand/category.
 */
export function getSimilarProductsForCart(
  cartItems: CartItem[],
  catalogProducts: MallProduct[],
  limit: number = 10
): MallProduct[] {
  if (!Array.isArray(cartItems) || cartItems.length === 0) return [];
  if (!Array.isArray(catalogProducts) || catalogProducts.length === 0) return [];

  const cartIds = new Set<string>();
  const cartTitles = new Set<string>();
  const rawRefs: MallProduct[] = [];

  for (const ci of cartItems) {
    if (!ci?.product) continue;
    const id = String(ci.product.id || '').trim();
    if (id) cartIds.add(id);
    const title = norm(ci.product.title);
    if (title) cartTitles.add(title);
    rawRefs.push(ci.product);
  }

  if (rawRefs.length === 0) return [];

  // Build deduplicated eligible catalog list
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const eligible: Array<{ product: MallProduct; isLiveDb: boolean; quality: number }> = [];

  for (const candidate of catalogProducts) {
    if (!candidate) continue;
    const candId = String(candidate.id || '').trim();
    if (!candId || cartIds.has(candId) || seenIds.has(candId)) continue;

    const candTitle = norm(candidate.title);
    if (!candTitle || cartTitles.has(candTitle) || seenTitles.has(candTitle)) continue;
    if (!(Number(candidate.price) > 0) || !candidate.image) continue;

    seenIds.add(candId);
    seenTitles.add(candTitle);
    eligible.push({
      product: candidate,
      isLiveDb: UUID_RE.test(candId),
      quality: (Number(candidate.rating) || 4.5) * Math.log10((Number(candidate.reviews) || 1) + 10),
    });
  }

  if (eligible.length === 0) return [];

  const refs = orderRefsByCategoryBalance(rawRefs);

  // Build per-reference ranked match queues (strict attribute matches only) and global fallback list
  const perRefMatches = refs.map((ref) => {
    const matches = eligible
      .map((entry) => {
        const res = scoreProductSimilarity(entry.product, ref);
        return {
          ...entry,
          score: res.score + (entry.isLiveDb ? 3 : 0),
          hasAttributeMatch: res.hasAttributeMatch,
        };
      })
      .filter((entry) => entry.hasAttributeMatch);

    matches.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.isLiveDb !== b.isLiveDb) return a.isLiveDb ? -1 : 1;
      return b.quality - a.quality;
    });

    return matches;
  });

  const targetLimit = Math.max(0, limit);
  const result: MallProduct[] = [];
  const pickedIds = new Set<string>();
  const cursors = perRefMatches.map(() => 0);

  // Pass 1: Round-robin interleave attribute matches across each cart item/category
  while (result.length < targetLimit) {
    let pickedInRound = false;
    for (let r = 0; r < perRefMatches.length && result.length < targetLimit; r += 1) {
      const list = perRefMatches[r];
      while (cursors[r] < list.length) {
        const cand = list[cursors[r]].product;
        cursors[r] += 1;
        if (!pickedIds.has(cand.id)) {
          pickedIds.add(cand.id);
          result.push(cand);
          pickedInRound = true;
          break;
        }
      }
    }
    if (!pickedInRound) break;
  }

  // Pass 2: Fallback only if fewer than `targetLimit` attribute-matched items exist
  if (result.length < targetLimit) {
    const fallback = eligible
      .filter((entry) => !pickedIds.has(entry.product.id))
      .sort((a, b) => {
        if (a.isLiveDb !== b.isLiveDb) return a.isLiveDb ? -1 : 1;
        return b.quality - a.quality;
      });

    for (const entry of fallback) {
      if (result.length >= targetLimit) break;
      pickedIds.add(entry.product.id);
      result.push(entry.product);
    }
  }

  return result;
}
