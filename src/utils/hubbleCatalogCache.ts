import type { BrandItem } from '../components/HubbleCouponsSection';

let cachedBrands: BrandItem[] = [];

export function setCachedHubbleBrands(brands: BrandItem[]): void {
  if (Array.isArray(brands) && brands.length > 0) {
    cachedBrands = brands;
  }
}

export function getCachedHubbleBrands(): BrandItem[] {
  return cachedBrands;
}
