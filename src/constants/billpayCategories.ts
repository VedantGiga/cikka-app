/**
 * Maps the app's bill-pay category names (Pay tab tiles, category routes) to the
 * `categoryName` sent to POST /bbps/session, which pre-filters Setu's pre-built screens.
 *
 * `undefined` opens Setu's all-categories home instead (used for categories Setu's
 * pre-built BillPay screens may not offer).
 *
 * TODO: confirm exact Setu category names with Setu (billpay.support@setu.co) or the
 * sandbox biller list. They are best guesses: a Setu webhook sample shows
 * "Loan-Repayment" (hyphenated), so other names may differ from the BBPS display names too.
 */
export const SETU_CATEGORY_BY_APP_CATEGORY: Record<string, string | undefined> = {
  // ── 1. Utilities & Essentials (Recharge & Bills) ──
  Electricity: 'Electricity',
  'Mobile Postpaid': 'Mobile Postpaid',
  'Mobile Recharge': 'Mobile Postpaid',
  'mobile-recharge': 'Mobile Postpaid',
  'mobile-postpaid': 'Mobile Postpaid',
  Mobile: 'Mobile Postpaid',
  Water: 'Water',
  'Piped Gas': 'Gas',
  Gas: 'Gas',
  'Book Cylinder': 'LPG Gas',
  'LPG Gas': 'LPG Gas',
  Broadband: 'Broadband Postpaid',
  'Broadband Postpaid': 'Broadband Postpaid',
  'Landline Postpaid': 'Landline Postpaid',
  DTH: 'DTH',
  'Cable TV': 'Cable TV',

  // ── 2. Finance & Credit (Loans, Cards & Insurance) ──
  'Credit Card': 'Credit Card',
  'Loan Repayment': 'Loan Repayment',
  'Loan EMI': 'Loan Repayment',
  Insurance: 'Insurance',
  'Recurring Deposit': 'Recurring Deposit',
  'Mutual Funds': 'Mutual Funds',

  // ── 3. Travel & Commute (Transit & Mobility) ──
  FASTag: 'Fastag',
  Fastag: 'Fastag',
  Metro: 'Metro',
  'Metro Card': 'Metro',
  'EV Charging': 'EV Charging',

  // ── 4. Civic, Housing & Municipal Taxes ──
  Taxes: 'Municipal Taxes',
  'Municipal Taxes': 'Municipal Taxes',
  'Property Tax': 'Municipal Taxes',
  'Housing Society': 'Housing Society',
  'Municipal Services': 'Municipal Services',
  'Traffic Challan': 'Traffic Challan',
  Challan: 'Traffic Challan',

  // ── 5. Education & Lifestyle Subscriptions ──
  'Education Fees': 'Education Fees',
  Education: 'Education Fees',
  'Clubs and Associations': 'Clubs and Associations',
  Clubs: 'Clubs and Associations',
  'Hospital and Pathology': 'Hospital and Pathology',
  Hospital: 'Hospital and Pathology',
  Subscription: 'Subscription',
  Subscriptions: 'Subscription',

  // Not offered as a pre-built BBPS category: open Setu's home.
  'GST Payment': undefined, // GST is not a BBPS biller category
};

/** Setu `categoryName` for an app category; undefined → Setu's all-categories home. */
export function getSetuCategoryName(appCategory?: string | null): string | undefined {
  if (!appCategory) return undefined;
  if (SETU_CATEGORY_BY_APP_CATEGORY[appCategory]) {
    return SETU_CATEGORY_BY_APP_CATEGORY[appCategory];
  }
  const clean = appCategory.trim().toLowerCase();
  if (
    clean === 'mobile recharge' ||
    clean === 'mobile-recharge' ||
    clean === 'mobile' ||
    clean === 'mobile postpaid' ||
    clean === 'mobile-postpaid'
  ) {
    return 'Mobile Postpaid';
  }
  const foundKey = Object.keys(SETU_CATEGORY_BY_APP_CATEGORY).find(
    (k) => k.toLowerCase() === clean
  );
  return foundKey ? SETU_CATEGORY_BY_APP_CATEGORY[foundKey] : undefined;
}
