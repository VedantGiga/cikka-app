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
  Electricity: 'Electricity',
  DTH: 'DTH',
  Water: 'Water',
  'Piped Gas': 'Gas',
  'Book Cylinder': 'LPG Gas',
  FASTag: 'Fastag',
  'Cable TV': 'Cable TV',
  Insurance: 'Insurance',
  'Loan Repayment': 'Loan Repayment', // Setu webhook sample says "Loan-Repayment"
  Taxes: 'Municipal Taxes',
  'Credit Card': 'Credit Card',
  Broadband: 'Broadband Postpaid',
  'Mobile Postpaid': 'Mobile Postpaid',

  // Not offered as a pre-built BillPay category (or not confirmed): open Setu's home.
  'Mobile Recharge': undefined, // prepaid recharge is a separate Setu product
  'GST Payment': undefined, // GST is not a BBPS biller category
};

/** Setu `categoryName` for an app category; undefined → Setu's all-categories home. */
export function getSetuCategoryName(appCategory?: string | null): string | undefined {
  if (!appCategory) return undefined;
  return SETU_CATEGORY_BY_APP_CATEGORY[appCategory];
}
