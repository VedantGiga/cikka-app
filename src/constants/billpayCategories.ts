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
  NCMC: 'NCMC Recharge',
  'NCMC Recharge': 'NCMC Recharge',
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
  'education-fees': 'Education Fees',
  'Clubs and Associations': 'Clubs and Associations',
  Clubs: 'Clubs and Associations',
  'clubs-associations': 'Clubs and Associations',
  'Hospital and Pathology': 'Hospital and Pathology',
  Hospital: 'Hospital and Pathology',
  Subscription: 'Subscription',
  Subscriptions: 'Subscription',
  'ott-subscriptions': 'Subscription',
  'OTT & Subscriptions': 'Subscription',
  'Amazon Prime': 'Subscription',
  'amazon-prime': 'Subscription',
  'Jio Hotstar': 'Subscription',
  'jio-hotstar': 'Subscription',
  'Sony Liv': 'Subscription',
  'sony-liv': 'Subscription',
  'Zee 5': 'Subscription',
  'zee-5': 'Subscription',
  'Sun NXT': 'Subscription',
  'sun-nxt': 'Subscription',
  Aha: 'Subscription',
  'aha-video': 'Subscription',
  Hoichoi: 'Subscription',
  hoichoi: 'Subscription',
  Chaupal: 'Subscription',
  chaupal: 'Subscription',
  Stage: 'Subscription',
  'stage-ott': 'Subscription',
  ShemarooMe: 'Subscription',
  'shemaroo-me': 'Subscription',
  'Hungama Play': 'Subscription',
  'hungama-play': 'Subscription',
  'Lionsgate Play': 'Subscription',
  'lionsgate-play': 'Subscription',
  'Discovery+': 'Subscription',
  'discovery-plus': 'Subscription',
  'Pocket FM': 'Subscription',
  'pocket-fm': 'Subscription',
  'Kuku FM': 'Subscription',
  'kuku-fm': 'Subscription',
  'Gaana Plus': 'Subscription',
  'gaana-plus': 'Subscription',
  Spotify: 'Subscription',
  spotify: 'Subscription',
  'Airtel Xstream': 'Subscription',
  'airtel-xstream': 'Subscription',
  'Hindustan Times': 'Subscription',
  'hindustan-times': 'Subscription',
  'Indian Express': 'Subscription',
  'The Indian Express': 'Subscription',
  'indian-express': 'Subscription',
  'Apollo 24|7': 'Subscription',
  'apollo-247': 'Subscription',
  Fitpass: 'Subscription',
  fitpass: 'Subscription',
  MediBuddy: 'Subscription',
  medibuddy: 'Subscription',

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
  if (
    clean.includes('amazon') ||
    clean.includes('prime') ||
    clean.includes('hotstar') ||
    clean.includes('sony') ||
    clean.includes('zee') ||
    clean.includes('subscription') ||
    clean.includes('ott')
  ) {
    return 'Subscription';
  }
  const foundKey = Object.keys(SETU_CATEGORY_BY_APP_CATEGORY).find(
    (k) => k.toLowerCase() === clean
  );
  return foundKey ? SETU_CATEGORY_BY_APP_CATEGORY[foundKey] : undefined;
}
