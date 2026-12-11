/**
 * Reward config managed from the Founder Note dashboard.
 *
 * The backend publishes the config at GET /api/rewards/config. The app:
 *   1. starts with BUILT-IN defaults (identical to the previous hard-coded logic),
 *   2. swaps in the last cached copy from AsyncStorage,
 *   3. refreshes from the backend on launch and whenever the app returns to the foreground.
 *
 * Reward helpers (getCIPointsForPrice, getCashbackForPrice, …) read from `getRewardsConfig()`
 * synchronously, so every screen follows the dashboard without per-screen changes.
 * The backend stays authoritative for what is actually credited.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { apiRequest } from '../api/client';

export interface RewardSlab {
  min: number;
  max: number | null;
  cashbackMin: number;
  cashbackMax: number;
  cashbackDefault: number;
  label?: string;
}

export interface PublicRewardsConfig {
  version: number;
  ciPointsPerRupee: number;
  mall: {
    enabled: boolean;
    rewardRatePercent: { normal: number; special: number };
    specialSellerCashbackMultiplier: number;
    cashbackSlabs: RewardSlab[];
    rewardHoldDays: number;
  };
  pay: {
    enabled: boolean;
    creditCard: PayChannel;
    utility: PayChannel;
    tierThresholds: { premium: number; vip: number };
  };
}

export interface PayChannel {
  enabled: boolean;
  minAmount: number;
  /** CI Points per ₹1 of bill (0.1 = 1 point per ₹10). */
  ciPointsPerRupeePaid: number;
  slabs: RewardSlab[];
}

/** Matches the backend's built-in Cikka Pay logic (what is actually credited). */
const DEFAULT_PAY_SLABS: RewardSlab[] = [
  { min: 0, max: 99.99, cashbackMin: 2, cashbackMax: 2, cashbackDefault: 2 },
  { min: 100, max: 500, cashbackMin: 4, cashbackMax: 6, cashbackDefault: 5 },
  { min: 500.01, max: 3500, cashbackMin: 10, cashbackMax: 11, cashbackDefault: 10 },
  { min: 3500.01, max: 10000, cashbackMin: 15, cashbackMax: 16, cashbackDefault: 15 },
  { min: 10000.01, max: 50000, cashbackMin: 17, cashbackMax: 18, cashbackDefault: 17 },
  { min: 50000.01, max: 100000, cashbackMin: 19, cashbackMax: 20, cashbackDefault: 19 },
  { min: 100000.01, max: null, cashbackMin: 22, cashbackMax: 22, cashbackDefault: 22 },
];

/** Exactly the logic the app shipped with — used until the backend answers, and offline. */
export const BUILT_IN_REWARDS_CONFIG: PublicRewardsConfig = {
  version: 0,
  ciPointsPerRupee: 6,
  mall: {
    enabled: true,
    rewardRatePercent: { normal: 8.5, special: 25 },
    specialSellerCashbackMultiplier: 2,
    cashbackSlabs: [
      { min: 0, max: 100, cashbackMin: 1, cashbackMax: 2, cashbackDefault: 2 },
      { min: 100.01, max: 500, cashbackMin: 6, cashbackMax: 8, cashbackDefault: 7 },
      { min: 500.01, max: 2000, cashbackMin: 10, cashbackMax: 15, cashbackDefault: 12 },
      { min: 2000.01, max: 5000, cashbackMin: 17, cashbackMax: 25, cashbackDefault: 21 },
      { min: 5000.01, max: null, cashbackMin: 30, cashbackMax: 30, cashbackDefault: 30 },
    ],
    rewardHoldDays: 7,
  },
  pay: {
    enabled: true,
    creditCard: { enabled: true, minAmount: 1, ciPointsPerRupeePaid: 0.1, slabs: DEFAULT_PAY_SLABS },
    utility: { enabled: true, minAmount: 1, ciPointsPerRupeePaid: 0.1, slabs: DEFAULT_PAY_SLABS },
    tierThresholds: { premium: 20000, vip: 50000 },
  },
};

const STORAGE_KEY = 'cikka.rewardsConfig.v2';
const MIN_REFRESH_MS = 15_000;
/** While the app is open, re-check for newly published settings this often. */
const POLL_MS = 30_000;

let current: PublicRewardsConfig = BUILT_IN_REWARDS_CONFIG;
let lastFetchAt = 0;
let started = false;
const listeners = new Set<(c: PublicRewardsConfig) => void>();

export const getRewardsConfig = (): PublicRewardsConfig => current;

/** Accept a server payload only if it has the shape the helpers rely on. */
function sanitize(raw: any, version: number): PublicRewardsConfig | null {
  const m = raw?.mall;
  const slabs = m?.cashbackSlabs;
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  if (!m || !Array.isArray(slabs) || slabs.length === 0) return null;
  if (!num(m.rewardRatePercent?.normal) || !num(m.rewardRatePercent?.special) || !num(m.specialSellerCashbackMultiplier)) return null;
  if (!slabs.every((s: any) => num(s.min) && num(s.cashbackDefault) && (s.max === null || num(s.max)))) return null;
  const p = raw?.pay;
  const channel = (c: any): PayChannel | null => {
    if (!c || !Array.isArray(c.slabs) || c.slabs.length === 0 || !num(c.ciPointsPerRupeePaid)) return null;
    if (!c.slabs.every((s: any) => num(s.min) && num(s.cashbackDefault) && (s.max === null || num(s.max)))) return null;
    return {
      enabled: c.enabled !== false,
      minAmount: num(c.minAmount) ? c.minAmount : 0,
      ciPointsPerRupeePaid: c.ciPointsPerRupeePaid,
      slabs: c.slabs.map((s: any) => ({ min: s.min, max: s.max, cashbackMin: s.cashbackMin ?? s.cashbackDefault, cashbackMax: s.cashbackMax ?? s.cashbackDefault, cashbackDefault: s.cashbackDefault })),
    };
  };
  const cc = channel(p?.creditCard);
  const ut = channel(p?.utility);
  if (!cc || !ut || !num(p?.tierThresholds?.premium) || !num(p?.tierThresholds?.vip)) return null;

  return {
    version: Number(version) || 0,
    ciPointsPerRupee: 6, // INVARIANT (AGENTS.md): never taken from the network
    mall: {
      enabled: m.enabled !== false,
      rewardRatePercent: { normal: m.rewardRatePercent.normal, special: m.rewardRatePercent.special },
      specialSellerCashbackMultiplier: m.specialSellerCashbackMultiplier,
      cashbackSlabs: slabs.map((s: any) => ({
        min: s.min, max: s.max, cashbackMin: s.cashbackMin ?? s.cashbackDefault,
        cashbackMax: s.cashbackMax ?? s.cashbackDefault, cashbackDefault: s.cashbackDefault, label: s.label,
      })),
      rewardHoldDays: num(m.rewardHoldDays) ? m.rewardHoldDays : 7,
    },
    pay: {
      enabled: p.enabled !== false,
      creditCard: cc,
      utility: ut,
      tierThresholds: { premium: p.tierThresholds.premium, vip: p.tierThresholds.vip },
    },
  };
}

function apply(next: PublicRewardsConfig) {
  if (next.version === current.version && JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  listeners.forEach((l) => {
    try { l(current); } catch { /* listener errors must not break others */ }
  });
}

/** Fetch the published config. Safe to call often (throttled) and never throws. */
export async function refreshRewardsConfig(force = false): Promise<void> {
  if (!force && Date.now() - lastFetchAt < MIN_REFRESH_MS) return;
  lastFetchAt = Date.now();
  try {
    const res = await apiRequest<{ success: boolean; version: number; config: any }>('/rewards/config', { timeoutMs: 8000 });
    const next = res?.success ? sanitize(res.config, res.version) : null;
    if (!next) return;
    apply(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Offline / backend down: keep the cached or built-in config.
  }
}

/** Call once at app start. */
export function startRewardsConfigSync(): () => void {
  if (started) return () => {};
  started = true;
  AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const cached = sanitize(parsed, parsed?.version);
      // Only use the cache if the network hasn't already delivered something newer.
      if (cached && current.version <= cached.version) apply(cached);
    })
    .catch(() => {})
    .finally(() => { refreshRewardsConfig(true); });

  let poll: ReturnType<typeof setInterval> | null = setInterval(() => refreshRewardsConfig(), POLL_MS);
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      refreshRewardsConfig(true);
      if (!poll) poll = setInterval(() => refreshRewardsConfig(), POLL_MS);
    } else if (poll) {
      clearInterval(poll); // no polling in the background
      poll = null;
    }
  });
  return () => { sub.remove(); if (poll) clearInterval(poll); started = false; };
}

export function subscribeRewardsConfig(fn: (c: PublicRewardsConfig) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Re-render a screen when a new config arrives. Returns the active config. */
export function useRewardsConfig(): PublicRewardsConfig {
  const [cfg, setCfg] = useState(current);
  useEffect(() => {
    setCfg(current);
    return subscribeRewardsConfig(setCfg);
  }, []);
  return cfg;
}
