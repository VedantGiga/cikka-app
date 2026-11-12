export const CIKKA_WEB_ORIGIN = 'https://cikka.club';
export const CIKKA_APP_SCHEME = 'cikkaapp://';

export const PLAY_STORE_ANDROID_URI = 'market://details?id=com.cikka.app';
export const PLAY_STORE_WEB_URL = 'https://play.google.com/store/apps/details?id=com.cikka.app';
export const APP_STORE_IOS_URL = 'https://apps.apple.com/in/app/cikka/id0000000000';

export function buildReferralInviteUrl(code?: string | null): string {
  const clean = String(code || '').trim().replace(/\s+/g, '') || 'CIKKA6000';
  return `${CIKKA_WEB_ORIGIN}/invite/${encodeURIComponent(clean)}`;
}

export function buildReferralShareMessage(code?: string | null): {
  code: string;
  url: string;
  message: string;
} {
  const cleanCode = String(code || '').trim().replace(/\s+/g, '') || 'CIKKA6000';
  const url = buildReferralInviteUrl(cleanCode);
  return {
    code: cleanCode,
    url,
    message: `Join me on Cikka — pay credit card & utility bills via BBPS and unlock up to 6,000 CI Points.\n\nUse invite code: ${cleanCode}\n${url}`,
  };
}

export function buildMallProductUrl(productId: string | number): string {
  return `${CIKKA_WEB_ORIGIN}/mall/${encodeURIComponent(String(productId))}`;
}

export function buildRewardProductUrl(productId: string | number): string {
  return `${CIKKA_WEB_ORIGIN}/rewards/product/${encodeURIComponent(String(productId))}`;
}

export function buildCouponBrandUrl(brandId: string | number): string {
  return `${CIKKA_WEB_ORIGIN}/rewards/coupon/${encodeURIComponent(String(brandId))}`;
}

export function buildProductShareMessage(opts: {
  id: string | number;
  title: string;
  brand?: string;
  price?: number;
  points?: number;
  isRewardStore?: boolean;
}): { url: string; message: string } {
  const isReward = Boolean(opts.isRewardStore);
  const url = isReward ? buildRewardProductUrl(opts.id) : buildMallProductUrl(opts.id);
  const label = opts.brand ? `${opts.brand} ${opts.title}` : opts.title;

  if (isReward) {
    const pts = Math.round(Number(opts.points ?? opts.price ?? 0));
    return {
      url,
      message: `${label}\nRedeem for ${pts.toLocaleString('en-IN')} CI Points on Cikka Reward Store\n${url}`,
    };
  }

  const rupeePrice = Math.round(Number(opts.price ?? 0));
  return {
    url,
    message: `${label} — ₹${rupeePrice.toLocaleString('en-IN')} on Cikka Mall\n${url}`,
  };
}

export function buildCouponDiscoveryShareMessage(opts: {
  brandId: string | number;
  brandTitle: string;
  discountPercent?: number;
}): { url: string; message: string } {
  const url = buildCouponBrandUrl(opts.brandId);
  const deal = opts.discountPercent ? ` (${opts.discountPercent}% off with CI Points)` : '';
  return {
    url,
    message: `${opts.brandTitle} Gift Card${deal} on Cikka Reward Store — Never Expires\n${url}`,
  };
}
