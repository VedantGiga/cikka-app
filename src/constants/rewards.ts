/**
 * Canonical Cikka Loyalty Valuation
 *
 * Immutable ratio: 6 CI Points = ₹1 (1 CI Point = ₹1/6).
 * Keep aligned with cikka-backend `RewardsCalcService.CI_POINTS_PER_RUPEE`.
 */
export const CI_POINTS_PER_RUPEE = 6 as const;

export function rupeesToCiPoints(amountRupees: number): number {
  const safeRupees = Math.max(0, Number(amountRupees) || 0);
  return Math.round(safeRupees * CI_POINTS_PER_RUPEE);
}

export function ciPointsToRupees(ciPoints: number): number {
  const safePoints = Math.max(0, Number(ciPoints) || 0);
  return Math.round((safePoints / CI_POINTS_PER_RUPEE) * 100) / 100;
}
