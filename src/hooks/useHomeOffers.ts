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

  // Pick / rotate the two offers for the current 12h slot.
  useEffect(() => {
    if (!slotLoaded || !userId || catalog.length === 0) return;
    const now = Date.now();
    const byId = new Map(catalog.map((o) => [o.id, o]));
    const stale = !!slot && (slot.cursor === undefined || slot.ids.some((id) => !byId.has(id)));
    const expired = !slot || stale || now - slot.slotStart >= OFFER_SLOT_MS;

    const maxPoints = Math.max(...catalog.map((o) => o.points));
    // Offers depend on what the user already holds:
    //  - the first offer is the nearest goal: at least 1,100, and just above the user's balance;
    //  - the gap between offers grows with the balance (500 for a new user, up to 2,000 for big balances).
    const firstRung = Math.max(OFFER_LADDER_START, Math.floor(points) + 1);
    const step = Math.min(OFFER_LADDER_STEP, Math.max(500, Math.round((points * 0.5) / 100) * 100));

    const pick = (exclude: Set<string>, cursor: number): string[] => {
      const taken = new Set(exclude);
      const ids: string[] = [];
      for (let i = 0; i < OFFERS_PER_SLOT; i++) {
        const target = firstRung + (cursor + i) * step;
        let best: CatalogOffer | null = null;
        // Cheapest voucher at or above the rung, so the first offer is never below 1,100 CI Points.
        for (const o of catalog) {
          if (taken.has(o.id) || o.points < target) continue;
          if (!best || o.points < best.points) best = o;
        }
        // Nothing that expensive left: take the closest one below.
        if (!best) {
          for (const o of catalog) {
            if (taken.has(o.id)) continue;
            if (!best || o.points > best.points) best = o;
          }
        }
        if (best) {
          ids.push(best.id);
          taken.add(best.id);
        }
      }
      return ids;
    };

    let next = slot;
    if (expired) {
      const history = stale ? [] : (slot?.history || []).slice(-40);
      let cursor = stale ? 0 : (slot?.cursor || 0) + (slot ? OFFERS_PER_SLOT : 0);
      // Ran past the most expensive voucher: climb the ladder from the bottom again.
      if (firstRung + cursor * step > maxPoints + step) cursor = 0;
      let ids = pick(new Set([...usedBrandIds, ...history]), cursor);
      let newHistory = history;
      if (ids.length < OFFERS_PER_SLOT) {
        // Seen everything once: start the cycle again.
        cursor = 0;
        ids = pick(new Set(usedBrandIds), cursor);
        newHistory = [];
      }
      next = { slotStart: now, ids, history: [...newHistory, ...ids], cursor };
    } else if (slot) {
      // Same slot: just drop anything that no longer exists in the catalog.
      const ids = slot.ids.filter((id) => byId.has(id));
      if (ids.length !== slot.ids.length) next = { ...slot, ids };
    }
    if (next && next !== slot) {
      setSlot(next);
      if (slotKey) AsyncStorage.setItem(slotKey, JSON.stringify(next)).catch(() => {});
    }
  }, [slotLoaded, userId, catalog, slot, usedBrandIds, points, slotKey]);

  // Re-check when the 12h slot rolls over while the app stays open.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!isActive) return;
    const t = setInterval(() => setTick((n) => n + 1), 60 * 1000);
    return () => clearInterval(t);
  }, [isActive]);
  useEffect(() => {
    if (slot && Date.now() - slot.slotStart >= OFFER_SLOT_MS) setSlot({ ...slot });
  });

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
    for (const id of slot?.ids || []) {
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
  }, [hasPaid, profileStatus, catalog, slot, usedBrandIds, points]);

  return slides;
}
