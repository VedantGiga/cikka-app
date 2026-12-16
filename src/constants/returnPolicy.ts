/**
 * Seller's per-SKU Return / Exchange / Non-returnable policy (set in the seller portal,
 * approved by admin, returned by the products API as `returnPolicy`).
 */
export type ReturnPolicyCode = '7_DAY_RETURN' | '15_DAY_RETURN' | '30_DAY_RETURN' | '7_DAY_EXCHANGE' | 'NON_RETURNABLE';

export interface ReturnPolicyInfo {
  code: ReturnPolicyCode;
  title: string;
  subtitle: string;
  kind: 'return' | 'exchange' | 'none';
}

const POLICIES: Record<ReturnPolicyCode, ReturnPolicyInfo> = {
  '7_DAY_RETURN': { code: '7_DAY_RETURN', title: '7 Days Return', subtitle: 'Easy Pickup', kind: 'return' },
  '15_DAY_RETURN': { code: '15_DAY_RETURN', title: '15 Days Return', subtitle: 'Easy Pickup', kind: 'return' },
  '30_DAY_RETURN': { code: '30_DAY_RETURN', title: '30 Days Return', subtitle: 'Easy Pickup', kind: 'return' },
  '7_DAY_EXCHANGE': { code: '7_DAY_EXCHANGE', title: '7 Days Exchange', subtitle: 'Exchange Only', kind: 'exchange' },
  NON_RETURNABLE: { code: 'NON_RETURNABLE', title: 'Non-Returnable', subtitle: 'No Return / Exchange', kind: 'none' },
};

/** Unknown / missing → null (caller decides what to show). */
export function getReturnPolicyInfo(code?: string | null): ReturnPolicyInfo | null {
  if (!code) return null;
  return (POLICIES as Record<string, ReturnPolicyInfo>)[code] || null;
}
