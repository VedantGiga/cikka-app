# AGENTS.md — Cikka Workspace Rules

## Invariant Financial Rules

### CI Points to INR Conversion (`6 CI Points = ₹1`)
- **NEVER change the CI Points ↔ INR conversion ratio:** **`6 CI Points = ₹1`** (`CI_POINTS_PER_RUPEE = 6`, i.e., `1 CI Point = ₹1/6`).
- Single sources of truth:
  - Frontend: `src/constants/rewards.ts` (`CI_POINTS_PER_RUPEE = 6`, `rupeesToCiPoints`, `ciPointsToRupees`).
  - Backend: `cikka-backend/src/services/rewardsCalc.service.ts` (`RewardsCalcService.CI_POINTS_PER_RUPEE = 6`, `RewardsCalcService.COUPON_CI_POINTS_PER_RUPEE = 6`, `RewardsCalcService.calculateCouponPointsRequired`).
- Examples (must never drift):
  - `₹100` coupon = `600 CI Points`
  - `₹250` coupon = `1,500 CI Points`
  - `₹500` coupon = `3,000 CI Points`
  - `₹1,000` coupon = `6,000 CI Points`
  - `₹2,000` coupon = `12,000 CI Points`
- Always convert CI Points to Rupee value using `points / 6` (never `1:1`, `4:1` / `* 0.25`, or `6.5:1`).
