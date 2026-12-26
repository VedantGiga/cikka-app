import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '@/api/client';
import { getBillpayHistory } from '@/api/billpay';
import { getProfileCompletion, type ProfileCompletionStatus } from '@/api/profileCompletion';
import { rupeesToCiPoints } from '@/constants/rewards';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
import type { HomeNotifSlide } from '@/components/home/HomeNotifCarousel';

/** A reward-store offer rotates in slots of this length. */
export const OFFER_SLOT_MS = 12 * 60 * 60 * 1000;
const OFFERS_PER_SLOT = 2;
/** Offers never go below 1,100 CI Points; the gap between offers is at most 2,000 and shrinks for small balances. */
export const OFFER_LADDER_START = 1100;
export const OFFER_LADDER_STEP = 2000;
/** A new / 0-point user is never shown anything above this. */
export const OFFER_CEILING_MIN = 1600;

interface CatalogOffer {
  id: string;
  title: string;
  /** CI Points needed for the cheapest voucher of this brand. */
  points: number;
}

interface StoredSlot {
  slotStart: number;
  ids: string[];
  /** Brands already shown in earlier slots, so the next slot brings new ones. */
  history: string[];
  /** How many 2000-point steps of the ladder earlier slots have already used. */
  cursor?: number;
}


/** Highest advertised price for a balance. 0 points => 1,600 (hard cap); grows only as the balance grows. */
export function offerCeiling(points: number): number {
  const p = Math.max(0, Math.floor(points));
  return Math.max(OFFER_CEILING_MIN, Math.ceil((p * 1.5 + 500) / 100) * 100);
}

/**
 * Two rewards for the two home ad slots. Window = [1,100, offerCeiling(points)].
 * Order: rewards the user can already afford (priciest first), then the closest ones above the balance.
 * Every 12h the pair advances through that list so the ads rotate.
 */
export function pickHomeOffers(
  catalog: CatalogOffer[],
  points: number,
  used: Set<string>,
  slotIndex: number
): string[] {
  const ceil = offerCeiling(points);
  const pool = catalog.filter((o) => o.points >= OFFER_LADDER_START && o.points <= ceil && !used.has(o.id));
  const affordable = pool.filter((o) => o.points <= points).sort((x, y) => y.points - x.points);
  const upcoming = pool.filter((o) => o.points > points).sort((x, y) => x.points - y.points);
  const ordered = [...affordable, ...upcoming];
  if (ordered.length === 0) return [];
  const start = (slotIndex * OFFERS_PER_SLOT) % ordered.length;
  const first = ordered[start];
  // Second ad: next in rotation whose price differs from the first by at least the balance-scaled gap.
  const gap = offerMinGap(points);
  const rest: CatalogOffer[] = [];
  for (let i = 1; i < ordered.length; i++) rest.push(ordered[(start + i) % ordered.length]);
  let second = rest.find((o) => Math.abs(o.points - first.points) >= gap);
  // Window too tight for the full gap: take the most different price, but never an equal one.
  if (!second) {
    second = rest
      .filter((o) => o.points !== first.points)
      .sort((x, y) => Math.abs(y.points - first.points) - Math.abs(x.points - first.points))[0];
  }
  if (!second) return [first.id];
  // Always show the cheaper reward first and the pricier one second.
  return first.points <= second.points ? [first.id, second.id] : [second.id, first.id];
}

/** Minimum price difference between the two ads: 200 for a new user, 15% of the balance as it grows (max 2,000). */
export function offerMinGap(points: number): number {
  const p = Math.max(0, Math.floor(points));
  return Math.min(2000, Math.max(200, Math.round((p * 0.15) / 100) * 100));
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');

function minVoucherRupees(b: any): number {
  const r = b?.amountRestrictions || {};
  const denoms: number[] = Array.isArray(r.denominations) ? r.denominations.filter((d: any) => Number(d) > 0) : [];
  if (denoms.length) return Math.min(...denoms.map(Number));
  const min = Number(r.minVoucherAmount || r.minOrderAmount || 0);
  return min > 0 ? min : 0;
}

/**
 * Home carousel slides:
 *  1. "Earn 300 CI Points + ₹50" until the user's first Cikka Pay bill payment or Mall order.
 *  2. Two reward-store offers per 12h slot. An offer stays until the user redeems that brand;
 *     the next slot brings two different brands.
 */
export function useHomeOffers(isActive: boolean) {
  const { user } = useAuth();
  const { wallet } = useWallet();
  const userId = user?.id || null;
  const points = Math.max(0, Number(wallet?.mainCiPoints ?? 0));

  const [hasPaid, setHasPaid] = useState<boolean | null>(null);
  const [profileStatus, setProfileStatus] = useState<ProfileCompletionStatus | null>(null);
  const [rawCatalog, setCatalog] = useState<CatalogOffer[]>([]);
  // Never advertise anything cheaper than the first rung of the ladder.
  const catalog = useMemo(() => rawCatalog.filter((o) => o.points >= OFFER_LADDER_START), [rawCatalog]);
  const [usedBrandIds, setUsedBrandIds] = useState<Set<string>>(new Set());
  const [slot, setSlot] = useState<StoredSlot | null>(null);
  const [slotLoaded, setSlotLoaded] = useState(false);
  const loadingRef = useRef(false);

  const paidKey = getUserScopedKey(STORAGE_BASE_KEYS.HOME_HAS_PAID, userId);
  const slotKey = getUserScopedKey(STORAGE_BASE_KEYS.HOME_OFFER_SLOT, userId);
  const catalogKey = getUserScopedKey(STORAGE_BASE_KEYS.HOME_OFFER_CATALOG, userId);

  // Restore the cached state first so the home screen never flashes the wrong banner.
  useEffect(() => {
    let alive = true;
    setHasPaid(null);
    setSlot(null);
    setSlotLoaded(false);
    (async () => {
      try {
        if (paidKey && (await AsyncStorage.getItem(paidKey)) === '1' && alive) setHasPaid(true);
        if (slotKey) {
          const raw = await AsyncStorage.getItem(slotKey);
          if (raw && alive) setSlot(JSON.parse(raw));
        }
        // Offers must be there on the very first frame: use the last saved catalog.
        if (catalogKey) {
          const rawCat = await AsyncStorage.getItem(catalogKey);
          const cached = rawCat ? JSON.parse(rawCat) : null;
          if (Array.isArray(cached) && cached.length && alive) setCatalog((prev) => (prev.length ? prev : cached));
        }
      } catch { /* ignore corrupt cache */ }
      if (alive) setSlotLoaded(true);
    })();
    return () => { alive = false; };
  }, [paidKey, slotKey, catalogKey]);

  const refresh = useCallback(async () => {
    if (!userId || loadingRef.current) return;
    loadingRef.current = true;
    try {
      // 1) Has the user paid yet (Cikka Pay bill payment or Mall order)?
      let paid: boolean | null = null;
      try {
        const orders: any = await apiRequest('/user/orders/my-orders?limit=1', { method: 'GET' });
        const list = orders?.orders ?? orders?.data?.orders ?? [];
        if (Array.isArray(list) && list.length > 0) paid = true;
        else paid = false;
      } catch { /* leave null */ }
      if (paid !== true) {
        try {
          const history = await getBillpayHistory();
          if (history.length > 0) paid = true;
          else if (paid === null) paid = null; // orders call failed and no bills: unknown
        } catch { /* leave as is */ }
      }
      if (paid === true) {
        setHasPaid(true);
        if (paidKey) AsyncStorage.setItem(paidKey, '1').catch(() => {});
      } else if (paid === false) {
        setHasPaid((prev) => (prev === true ? true : false));
      }

      // 2) Profile completion status (hide once complete).
      try {
        const pc = await getProfileCompletion();
        if (pc) setProfileStatus(pc);
      } catch { /* keep previous */ }

      // 3) Brands the user has already redeemed (offer used => disappears).
      try {
        const res: any = await apiRequest(`/user/vouchers${user?.phone ? `?phone=${encodeURIComponent(user.phone)}` : ''}`);
        const vouchers: any[] = Array.isArray(res?.vouchers) ? res.vouchers : [];
        setUsedBrandIds(new Set(vouchers.map((v) => String(v.productId || '')).filter(Boolean)));
      } catch { /* keep previous */ }

      // 3) Reward-store catalog.
      try {
        const res: any = await apiRequest('/hubble/brands?limit=300', { timeoutMs: 25000 });
        const rows: any[] = Array.isArray(res?.data) ? res.data : [];
        const offers: CatalogOffer[] = rows
          .map((b) => ({ id: String(b.id), title: String(b.title || ''), points: rupeesToCiPoints(minVoucherRupees(b)) }))
          .filter((o) => o.id && o.title && o.points > 0);
        if (offers.length) {
          setCatalog(offers);
          if (catalogKey) AsyncStorage.setItem(catalogKey, JSON.stringify(offers)).catch(() => {});
        }
      } catch { /* keep previous */ }
    } finally {
      loadingRef.current = false;
    }
  }, [userId, user?.phone, paidKey, catalogKey]);

  useEffect(() => {
    if (isActive) refresh();
  }, [isActive, refresh]);

  useFocusEffect(
    useCallback(() => {
      if (isActive) refresh();
    }, [isActive, refresh])
  );

  // Re-render when the 12h rotation slot rolls over while the app stays open.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!isActive) return;
    const t = setInterval(() => setTick((n) => n + 1), 60 * 1000);
    return () => clearInterval(t);
  }, [isActive]);

  // Balance-based recommendation, recomputed whenever the CI Points balance (or catalog) changes.
  // Nothing is persisted, so a stale pick can never outlive a balance change.
  const offerIds = useMemo(
    () => pickHomeOffers(catalog, points, usedBrandIds, Math.floor(Date.now() / OFFER_SLOT_MS)),
    // `tick` makes the memo re-evaluate once the 12h slot index changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog, points, usedBrandIds, tick]
  );

  const slides = useMemo<HomeNotifSlide[]>(() => {
    const out: HomeNotifSlide[] = [];
    // Show the welcome banner from the very first frame; it hides the moment a payment is confirmed
    // (or was cached as confirmed on an earlier open).
    if (hasPaid !== true) {
      out.push({
        id: 'welcome-first-payment',
        title: 'Earn 300 CI Points + ₹50',
        meta: 'On your first bill payment or shopping',
        screen: 'pay',
      });
    }
    if (!profileStatus || !profileStatus.profileComplete) {
      const ciPts = profileStatus ? Number(profileStatus.bonus?.ciPoints || 0) : 300;
      const cashRs = profileStatus ? Number(profileStatus.bonus?.cashRupees || 0) : 50;
      const boostLabel = profileStatus
        ? (profileStatus.boost?.displayLabel || profileStatus.boost?.label || '')
        : 'Up to 2X';
      const rewardParts: string[] = [];
      if (ciPts > 0) rewardParts.push(`${fmt(ciPts)} CI Points`);
      if (cashRs > 0) rewardParts.push(`₹${fmt(cashRs)}`);
      const titleText = rewardParts.length > 0 ? `Earn ${rewardParts.join(' + ')}` : 'Complete your profile';
      const metaText = boostLabel
        ? `Complete your profile · ${boostLabel} boost`
        : 'Complete your profile to unlock rewards';
      out.push({
        id: 'complete-profile-offer',
        title: titleText,
        meta: metaText,
        screen: 'complete-profile',
      });
    }
    const byId = new Map(catalog.map((o) => [o.id, o]));
    for (const id of offerIds) {
      const o = byId.get(id);
      if (!o || usedBrandIds.has(id)) continue;
      const canRedeem = points >= o.points;
      out.push({
        id: `offer-${id}`,
        title: canRedeem
          ? `Redeem ${o.title} for ${fmt(o.points)} CI Points`
          : `At ${fmt(o.points)} CI Points redeem ${o.title}`,
        meta: canRedeem
          ? `You have ${fmt(points)} CI Points · redeem now`
          : `You have ${fmt(points)} · earn ${fmt(o.points - points)} more`,
        screen: 'rewards',
        data: { brandId: id },
      });
    }
    return out;
  }, [hasPaid, profileStatus, catalog, offerIds, usedBrandIds, points]);

  return slides;
}
