/**
 * Canonical Cikka Loyalty Valuation & Dual Calculator Engine
 *
 * Implements CIKKA_FINANCIAL_LOGIC_SPEC Section 5:
 * - Immutable ratio: 6 CI Points = ₹1 (1 CI Point = ₹1/6 face value).
 * - Third-Party Brand Coupons (c = 0): 6 CI Points = ₹1 face value (P = ceil(6 * V)).
 * - Normal Seller Product Redemption (c = 0.22): P = ceil(6 * (1 - 0.22) * V) = ceil(4.68 * V).
 * - Special Seller Product Redemption (c = 0.42): P = ceil(6 * (1 - 0.42) * V) = ceil(3.48 * V).
 *
 * Keep strictly aligned with `cikka-backend/src/services/rewardsCalc.service.ts`.
 */

export const CI_POINTS_PER_RUPEE = 6 as const;
export const NORMAL_SELLER_COMMISSION_RATE = 0.22 as const;
export const SPECIAL_SELLER_COMMISSION_RATE = 0.42 as const;

/**
 * Quantize to 2 decimal places to avoid IEEE 754 floating-point inaccuracies before ceiling/floor.
 */
export function quantizePaise(val: number): number {
  return Math.round((Number(val) || 0) * 100) / 100;
}

/**
 * Standard flat coupon conversion (c = 0, e.g. Amazon, Swiggy, Flipkart).
 * ₹100 = 600 pts, ₹1,000 = 6,000 pts.
 */
export function rupeesToCiPoints(amountRupees: number): number {
  const safeRupees = Math.max(0, Number(amountRupees) || 0);
  return Math.round(safeRupees * CI_POINTS_PER_RUPEE);
}

/**
 * Standard flat coupon cash value (c = 0).
 * 600 pts = ₹100, 6,000 pts = ₹1,000.
 */
export function ciPointsToRupees(ciPoints: number): number {
  const safePoints = Math.max(0, Number(ciPoints) || 0);
  return Math.round((safePoints / CI_POINTS_PER_RUPEE) * 100) / 100;
}

/**
 * Mode 1: Target Product Value (V) -> Required CI Points (P)
 * P = ceil( quantize( 6 * (1 - c) * V ) )
 *
 * Examples on ₹1,000 Product:
 * - Coupon (c = 0): 6,000 CI Points
 * - Normal Seller (c = 0.22): 4,680 CI Points (saves 1,320 pts / 22%)
 * - Special Seller (c = 0.42): 3,480 CI Points (saves 2,520 pts / 42%)
 */
export function calculateRewardProductPoints(
  productGsv: number,
  commissionRate: number = NORMAL_SELLER_COMMISSION_RATE
): number {
  const safeVal = Math.max(0, Number(productGsv) || 0);
  const comm = Math.max(0, Math.min(0.99, Number(commissionRate) || 0));
  const rawTarget = CI_POINTS_PER_RUPEE * (1 - comm) * safeVal;
  const quantized = quantizePaise(rawTarget);
  return Math.ceil(quantized);
}

/**
 * Mode 2: Available CI Points Balance (P) -> Max Unlocked Product Value (V) in INR
 * V = floor( P / (6 * (1 - c)) ) to 2 decimal places
 *
 * Examples for P = 2,040 CI Points:
 * - Coupon (c = 0): ₹340.00
 * - Normal Seller (c = 0.22): ₹435.89 (+28.2% boost vs coupon)
 * - Special Seller (c = 0.42): ₹586.20 (+72.4% boost vs coupon)
 */
export function calculatePointsPurchasingPower(
  points: number,
  commissionRate: number = NORMAL_SELLER_COMMISSION_RATE
): number {
  const safePoints = Math.max(0, Number(points) || 0);
  const comm = Math.max(0, Math.min(0.99, Number(commissionRate) || 0));
  const factor = CI_POINTS_PER_RUPEE * (1 - comm);
  if (factor <= 0) return 0;
  return Math.floor((safePoints / factor) * 100) / 100;
}

/**
 * Percentage purchasing power boost compared to baseline third-party coupon redemption.
 * e.g. Normal Seller -> +28.2%, Special Seller -> +72.4%.
 */
export function calculatePointsBoostPercentage(
  commissionRate: number = NORMAL_SELLER_COMMISSION_RATE
): number {
  const comm = Math.max(0, Math.min(0.99, Number(commissionRate) || 0));
  if (comm <= 0) return 0;
  const boost = (1 / (1 - comm) - 1) * 100;
  return Math.round(boost * 10) / 10;
}

