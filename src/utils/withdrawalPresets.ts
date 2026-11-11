export interface WithdrawalPresetOption {
  label: string;
  val: string;
}

const NICE_PRESET_AMOUNTS: readonly number[] = [
  1, 2, 5,
  10, 15, 20, 25, 30, 40, 50, 75,
  100, 150, 200, 250, 300, 400, 500, 750,
  1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500,
  10000, 15000, 20000, 25000, 30000, 40000, 50000, 75000,
  100000,
];

function snapNearestPreset(target: number, strictMax: number): number | null {
  const candidates = NICE_PRESET_AMOUNTS.filter((n) => n < strictMax);
  if (candidates.length === 0) return null;

  let best = candidates[0];
  let bestDiff = Math.abs(best - target);
  for (let i = 1; i < candidates.length; i += 1) {
    const diff = Math.abs(candidates[i] - target);
    // Prefer higher clean step on exact ties (e.g., 10 over 5 at 7.5, 25 over 20 at 22.5)
    if (diff <= bestDiff) {
      best = candidates[i];
      bestDiff = diff;
    }
  }
  return best;
}

export function normalizeAvailableBalance(balance: number, allowDecimals: boolean): number {
  if (!Number.isFinite(balance) || balance <= 0) return 0;
  return allowDecimals ? Math.round(balance * 100) / 100 : Math.floor(balance);
}

export function formatWithdrawalValue(amount: number, allowDecimals: boolean): string {
  const normalized = normalizeAvailableBalance(amount, allowDecimals);
  if (normalized <= 0) return '0';
  return Number.isInteger(normalized) ? String(normalized) : normalized.toFixed(2);
}

/**
 * Generates up to 3 relatable preset amounts scaled to the user's available
 * balance (strictly below `available`) plus a `Max` pill, so small balances like
 * ₹30 never display unreachable ₹500/₹1,000/₹2,000 buttons.
 */
export function buildWithdrawalPresets(
  balance: number,
  options: { allowDecimals?: boolean; maxCap?: number } = {},
): WithdrawalPresetOption[] {
  const allowDecimals = options.allowDecimals ?? false;
  let available = normalizeAvailableBalance(balance, allowDecimals);
  if (options.maxCap && options.maxCap > 0) {
    available = Math.min(available, options.maxCap);
  }
  if (available <= 0) return [];

  const integerMax = Math.floor(available);
  const picked: number[] = [];
  const fractions = [0.25, 0.5, 0.75];

  for (const frac of fractions) {
    const snapped = snapNearestPreset(integerMax * frac, integerMax);
    if (snapped !== null && !picked.includes(snapped)) {
      picked.push(snapped);
    }
  }

  picked.sort((a, b) => a - b);

  const presets: WithdrawalPresetOption[] = picked.map((n) => ({
    label: n.toLocaleString('en-IN'),
    val: String(n),
  }));

  presets.push({
    label: 'Max',
    val: formatWithdrawalValue(available, allowDecimals),
  });

  return presets;
}

export function getDefaultWithdrawalAmount(
  balance: number,
  options: { allowDecimals?: boolean; maxCap?: number } = {},
): string {
  const presets = buildWithdrawalPresets(balance, options);
  if (presets.length === 0) return '';
  if (presets.length === 1) return presets[0].val;
  // Default to the middle preset chip so an achievable amount is pre-selected
  const middleIdx = Math.floor((presets.length - 1) / 2);
  return presets[middleIdx].val;
}

