// Must be the host that serves /.well-known/assetlinks.json with a plain 200 (no redirect). cikka.club 308-redirects
// to www, which makes Android App Links verification fail for the bare domain, so shared links use www.
export const CIKKA_WEB_ORIGIN = 'https://www.cikka.club';
export const CIKKA_APP_SCHEME = 'cikkaapp://';

export const PLAY_STORE_ANDROID_URI = 'market://details?id=com.cikka.app';
export const PLAY_STORE_WEB_URL = 'https://play.google.com/store/apps/details?id=com.cikka.app';
export const APP_STORE_IOS_URL = 'https://apps.apple.com/in/app/cikka/id0000000000';

export function buildReferralInviteUrl(code?: string | null): string {
  const clean = String(code || '').trim().replace(/\s+/g, '') || 'CIKKA6000';
  return `${CIKKA_WEB_ORIGIN}/invite-${encodeURIComponent(clean)}`;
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
    message: `Join Cikka with my referral link ${url} and get ₹50 cashback + 300 CI Points when you complete your profile (for new Cikka users).`,
  };
}

export interface ProductShareMeta {
  title?: string;
  brand?: string;
  price?: number;
  points?: number;
  image?: string;
}

export function buildMallProductUrl(productId: string | number, meta?: ProductShareMeta): string {
  const base = `${CIKKA_WEB_ORIGIN}/mall/${encodeURIComponent(String(productId))}`;
  if (!meta) return base;
  const params = new URLSearchParams();
  if (meta.title) params.set('title', meta.title);
  if (meta.brand) params.set('brand', meta.brand);
  if (meta.price !== undefined) params.set('price', String(Math.round(meta.price)));
  if (meta.image) params.set('image', meta.image);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function buildRewardProductUrl(productId: string | number, meta?: ProductShareMeta): string {
  const base = `${CIKKA_WEB_ORIGIN}/rewards/product/${encodeURIComponent(String(productId))}`;
  if (!meta) return base;
  const params = new URLSearchParams();
  if (meta.title) params.set('title', meta.title);
  if (meta.brand) params.set('brand', meta.brand);
  if (meta.points !== undefined) params.set('points', String(Math.round(meta.points)));
  if (meta.image) params.set('image', meta.image);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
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
  image?: string;
  isRewardStore?: boolean;
}): { url: string; message: string } {
  const isReward = Boolean(opts.isRewardStore);
  const url = isReward
    ? buildRewardProductUrl(opts.id, {
        title: opts.title,
        brand: opts.brand,
        points: opts.points,
        image: opts.image,
      })
    : buildMallProductUrl(opts.id, {
        title: opts.title,
        brand: opts.brand,
        price: opts.price,
        image: opts.image,
      });
  const label = opts.brand ? `${opts.brand} ${opts.title}` : opts.title;

  if (isReward) {
    const pts = Math.round(Number(opts.points ?? opts.price ?? 0));
    return {
      url,
      message: `${label}\nRedeem for ${pts.toLocaleString('en-IN')} CI Points on Cikka Reward Store\n\n${url}`,
    };
  }

  const rupeePrice = Math.round(Number(opts.price ?? 0));
  return {
    url,
    message: `${label}: ₹${rupeePrice.toLocaleString('en-IN')} on Cikka Mall\n\n${url}`,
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
    message: `${opts.brandTitle} Gift Card${deal} on Cikka Reward Store, Never Expires\n${url}`,
  };
}
