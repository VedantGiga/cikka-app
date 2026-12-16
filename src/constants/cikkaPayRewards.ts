import { getRewardsConfig } from '@/services/rewardsConfig';

/**
 * Cikka Pay — Official Rewards Engine (Credit Cards & Utility Bills)
 * 
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. CREDIT CARDS SLABS BREAKDOWN:
 * S1:  ₹1 - ₹10          -> Cashback: None (X),   CI Points: 15 flat
 * S2:  ₹11 - ₹50         -> Cashback: ₹2 - ₹5,    CI Points: 15 flat
 * S3:  ₹51 - ₹100        -> Cashback: ₹5 - ₹6,    CI Points: 20 flat
 * S4:  ₹101 - ₹1,000     -> Cashback: ₹6 - ₹8,    CI Points: 45 - 55
 * S5:  ₹1,001 - ₹5,000   -> Cashback: ₹10 - ₹11,  CI Points: 60 - 75  (Benchmark: ₹4,300 -> ₹10 & 68 CI Points)
 * S6:  ₹5,001 - ₹10,000  -> Cashback: ₹12 - ₹15,  CI Points: 100 - 180
 * S7:  ₹10,001 - ₹25,000 -> Cashback: ₹16 - ₹18,  CI Points: 180 - 240
 * S8:  ₹25,001 - ₹50,000 -> Cashback: ₹19 - ₹22,  CI Points: 240 - 310
 * S9:  ₹50,001 - ₹75,000 -> Cashback: ₹23 - ₹30,  CI Points: 310 - 330
 * S10: ₹75,001 - ₹100,000-> Cashback: ₹31 - ₹32,  CI Points: 330 - 360
 * S11: > ₹100,000        -> Cashback: ₹33 - ₹34,  CI Points: 360 - 410
 * 
 * ─────────────────────────────────────────────────────────────────────────────
 * 2. UTILITY BILLS SLABS BREAKDOWN (Electricity, Water, Gas, Recharge, Broadband, DTH):
 * U1:  ₹50 - ₹200        -> Cashback: ₹3 - ₹4,    CI Points: 15 - 20
 * U2:  ₹201 - ₹500       -> Cashback: ₹4 - ₹5,    CI Points: 30 - 35
 * U3:  ₹501 - ₹800       -> Cashback: ₹5 - ₹6,    CI Points: 38 - 42
 * U4:  ₹801 - ₹1,100     -> Cashback: ₹5 - ₹6,    CI Points: 50 - 57
 * U5:  ₹1,101 - ₹1,800   -> Cashback: ₹5 - ₹6,    CI Points: 57 - 65
 * U6:  ₹1,801 - ₹2,500   -> Cashback: ₹6 - ₹7,    CI Points: 65 - 70
 * U7:  ₹2,501 - ₹4,000   -> Cashback: ₹6 - ₹7,    CI Points: 70 - 75
 * U8:  ₹4,001 - ₹9,000   -> Cashback: ₹7 - ₹11,   CI Points: 75 - 90
 * U9:  ₹9,001 - ₹12,000  -> Cashback: ₹12 - ₹14,  CI Points: 90 - 150
 * U10: > ₹12,000         -> Cashback: ₹15 flat,   CI Points: 150 - 220
 */

export type CikkaPaymentCategory = 'credit_card' | 'utility';

export interface CikkaPaySlab {
  id: string;
  minAmount: number;
  maxAmount: number;
  cashbackMin: number;
  cashbackMax: number;
  ciPointsMin: number;
  ciPointsMax: number;
  hasCashback: boolean;
  tier: 'STANDARD' | 'PREMIUM' | 'VIP' | 'ELITE';
}

export const CREDIT_CARD_SLABS: CikkaPaySlab[] = [
  { id: 'S1',  minAmount: 1,      maxAmount: 10,       cashbackMin: 0,  cashbackMax: 0,  ciPointsMin: 15,  ciPointsMax: 15,  hasCashback: false, tier: 'STANDARD' },
  { id: 'S2',  minAmount: 11,     maxAmount: 50,       cashbackMin: 2,  cashbackMax: 5,  ciPointsMin: 15,  ciPointsMax: 15,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'S3',  minAmount: 51,     maxAmount: 100,      cashbackMin: 5,  cashbackMax: 6,  ciPointsMin: 20,  ciPointsMax: 20,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'S4',  minAmount: 101,    maxAmount: 1000,     cashbackMin: 6,  cashbackMax: 8,  ciPointsMin: 45,  ciPointsMax: 55,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'S5',  minAmount: 1001,   maxAmount: 5000,     cashbackMin: 10, cashbackMax: 11, ciPointsMin: 60,  ciPointsMax: 75,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'S6',  minAmount: 5001,   maxAmount: 10000,    cashbackMin: 12, cashbackMax: 15, ciPointsMin: 100, ciPointsMax: 180, hasCashback: true,  tier: 'PREMIUM' },
  { id: 'S7',  minAmount: 10001,  maxAmount: 25000,    cashbackMin: 16, cashbackMax: 18, ciPointsMin: 180, ciPointsMax: 240, hasCashback: true,  tier: 'PREMIUM' },
  { id: 'S8',  minAmount: 25001,  maxAmount: 50000,    cashbackMin: 19, cashbackMax: 22, ciPointsMin: 240, ciPointsMax: 310, hasCashback: true,  tier: 'VIP' },
  { id: 'S9',  minAmount: 50001,  maxAmount: 75000,    cashbackMin: 23, cashbackMax: 30, ciPointsMin: 310, ciPointsMax: 330, hasCashback: true,  tier: 'VIP' },
  { id: 'S10', minAmount: 75001,  maxAmount: 100000,   cashbackMin: 31, cashbackMax: 32, ciPointsMin: 330, ciPointsMax: 360, hasCashback: true,  tier: 'ELITE' },
  { id: 'S11', minAmount: 100001, maxAmount: Infinity, cashbackMin: 33, cashbackMax: 34, ciPointsMin: 360, ciPointsMax: 410, hasCashback: true,  tier: 'ELITE' },
];

export const UTILITY_BILL_SLABS: CikkaPaySlab[] = [
  { id: 'U0',  minAmount: 1,      maxAmount: 49.999,   cashbackMin: 0,  cashbackMax: 0,  ciPointsMin: 15,  ciPointsMax: 15,  hasCashback: false, tier: 'STANDARD' },
  { id: 'U1',  minAmount: 50,     maxAmount: 200,      cashbackMin: 3,  cashbackMax: 4,  ciPointsMin: 15,  ciPointsMax: 20,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'U2',  minAmount: 201,    maxAmount: 500,      cashbackMin: 4,  cashbackMax: 5,  ciPointsMin: 30,  ciPointsMax: 35,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'U3',  minAmount: 501,    maxAmount: 800,      cashbackMin: 5,  cashbackMax: 6,  ciPointsMin: 38,  ciPointsMax: 42,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'U4',  minAmount: 801,    maxAmount: 1100,     cashbackMin: 5,  cashbackMax: 6,  ciPointsMin: 50,  ciPointsMax: 57,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'U5',  minAmount: 1101,   maxAmount: 1800,     cashbackMin: 5,  cashbackMax: 6,  ciPointsMin: 57,  ciPointsMax: 65,  hasCashback: true,  tier: 'STANDARD' },
  { id: 'U6',  minAmount: 1801,   maxAmount: 2500,     cashbackMin: 6,  cashbackMax: 7,  ciPointsMin: 65,  ciPointsMax: 70,  hasCashback: true,  tier: 'PREMIUM' },
  { id: 'U7',  minAmount: 2501,   maxAmount: 4000,     cashbackMin: 6,  cashbackMax: 7,  ciPointsMin: 70,  ciPointsMax: 75,  hasCashback: true,  tier: 'PREMIUM' },
  { id: 'U8',  minAmount: 4001,   maxAmount: 9000,     cashbackMin: 7,  cashbackMax: 11, ciPointsMin: 75,  ciPointsMax: 90,  hasCashback: true,  tier: 'VIP' },
  { id: 'U9',  minAmount: 9001,   maxAmount: 12000,    cashbackMin: 12, cashbackMax: 14, ciPointsMin: 90,  ciPointsMax: 150, hasCashback: true,  tier: 'VIP' },
  { id: 'U10', minAmount: 12001,  maxAmount: Infinity, cashbackMin: 15, cashbackMax: 15, ciPointsMin: 150, ciPointsMax: 220, hasCashback: true,  tier: 'ELITE' },
];

/** Backward-compatible alias for Credit Card slabs */
export const CIKKA_PAY_SLABS = CREDIT_CARD_SLABS;

// ─────────────────────────────────────────────────────────────────────────────
// LIVE LOGIC — managed from the Founder Note dashboard (services/rewardsConfig.ts).
// Same formula as the backend credit path (fixed: slab cashback + bill × rate; scale: both scale inside the slab).
// The legacy slab tables above are kept for reference only and are no longer used.
// ─────────────────────────────────────────────────────────────────────────────

function payChannel(category: CikkaPaymentCategory) {
  const cfg = getRewardsConfig();
  return { cfg, ch: category === 'utility' ? cfg.pay.utility : cfg.pay.creditCard };
}

/** Same as backend rewardCalc.scaleInSlab: lo at slab start → hi at slab end (open slab: up to 2× start). */
function scaleInSlab(s: { min: number; max: number | null }, amount: number, lo: number, hi: number): number {
  if (hi <= lo) return Math.round(lo);
  const end = s.max ?? s.min * 2;
  const span = end - s.min;
  const frac = span > 0 ? Math.min(1, Math.max(0, (amount - s.min) / span)) : 0;
  return Math.round(lo + frac * (hi - lo));
}

/** Cashback + CI Points for a slab, exactly as the backend credits them. */
function slabRewards(
  ch: ReturnType<typeof payChannel>['ch'],
  s: ReturnType<typeof payChannel>['ch']['slabs'][number],
  total: number
): { cashback: number; ciPoints: number } {
  if (ch.slabMode === 'scale' && s.ciPointsMin !== undefined && s.ciPointsMax !== undefined) {
    return {
      cashback: scaleInSlab(s, total, s.cashbackMin, s.cashbackMax),
      ciPoints: scaleInSlab(s, total, s.ciPointsMin, s.ciPointsMax),
    };
  }
  return { cashback: s.cashbackDefault, ciPoints: Math.round(total * ch.ciPointsPerRupeePaid) };
}

function payTier(total: number): CikkaPaySlab['tier'] {
  const t = getRewardsConfig().pay.tierThresholds;
  return total >= t.vip ? 'VIP' : total >= t.premium ? 'PREMIUM' : 'STANDARD';
}

export function findCikkaPaySlab(
  amount: number,
  category: CikkaPaymentCategory = 'credit_card'
): CikkaPaySlab | null {
  const total = Math.max(0, Number(amount) || 0);
  if (total <= 0) return null;
  const { cfg, ch } = payChannel(category);
  if (!cfg.pay.enabled || !ch.enabled || total < ch.minAmount) return null;

  let idx = 0;
  ch.slabs.forEach((s, i) => { if (total >= s.min) idx = i; });
  const s = ch.slabs[idx];
  const { cashback, ciPoints: pts } = slabRewards(ch, s, total);
  return {
    id: `${category === 'utility' ? 'U' : 'S'}${idx + 1}`,
    minAmount: s.min,
    maxAmount: s.max ?? Infinity,
    cashbackMin: s.cashbackMin,
    cashbackMax: s.cashbackMax,
    ciPointsMin: pts,
    ciPointsMax: pts,
    hasCashback: (ch.slabMode === 'scale' ? cashback : s.cashbackDefault) > 0,
    tier: payTier(total),
  };
}

export function getCikkaPayEstimate(
  amount: number,
  category: CikkaPaymentCategory = 'credit_card'
) {
  const total = Math.max(0, Number(amount) || 0);
  const slab = findCikkaPaySlab(total, category);
  if (!slab) {
    return {
      amount: total,
      slabId: 'NONE',
      hasCashback: false,
      cashbackMin: 0,
      cashbackMax: 0,
      ciPointsMin: 0,
      ciPointsMax: 0,
      teaser: 'Pay your bill to earn CI Points & Cashback!',
      tier: 'STANDARD',
    };
  }
  const r = calculateClientCikkaPayRewards(total, category);
  const teaser = r.hasCashback
    ? `Earn ₹${r.cashback} Cashback + ${r.ciPoints} CI Points!`
    : `Earn ${r.ciPoints} CI Points!`;
  return {
    amount: total,
    slabId: slab.id,
    hasCashback: slab.hasCashback,
    cashbackMin: slab.cashbackMin,
    cashbackMax: slab.cashbackMax,
    ciPointsMin: slab.ciPointsMin,
    ciPointsMax: slab.ciPointsMax,
    teaser,
    tier: slab.tier,
  };
}

/** Rewards for a bill payment — identical to what the backend credits. */
export function calculateClientCikkaPayRewards(
  amount: number,
  category: CikkaPaymentCategory = 'credit_card'
): {
  cashback: number;
  ciPoints: number;
  slabId: string;
  hasCashback: boolean;
} {
  const total = Math.max(0, Number(amount) || 0);
  const slab = findCikkaPaySlab(total, category);
  if (!slab) return { cashback: 0, ciPoints: 0, slabId: 'NONE', hasCashback: false };

  const { ch } = payChannel(category);
  let s = ch.slabs[0];
  for (const x of ch.slabs) if (total >= x.min) s = x;
  const { cashback, ciPoints } = slabRewards(ch, s, total);
  return { cashback, ciPoints, slabId: slab.id, hasCashback: cashback > 0 };
}
