/**
 * Who may use the card-art TEST cards (scripts/cardart/TEST_CARDS.md).
 *
 * Only these three accounts, in any build (including production). For everyone else a test number is
 * just a normal card number: no bill fetch is skipped, no art is unlocked, nothing is special-cased.
 * Matching is on the last 10 digits of the logged-in account's phone, set by AuthContext on login
 * and cleared on logout. Test cards grant nothing on the server (no token, no payment), only local art.
 */
export const TEST_CARD_ACCOUNT_PHONES: readonly string[] = ['9407358891', '8989693739', '7990318345', '8488885653', '9000090001'];

let activeAccountAllowed = false;

const last10 = (phone?: string | null) => String(phone || '').replace(/\D/g, '').slice(-10);

/** Called by AuthContext whenever the signed-in user changes (null / undefined on logout). */
export function setTestCardAccountPhone(phone?: string | null): void {
  activeAccountAllowed = TEST_CARD_ACCOUNT_PHONES.includes(last10(phone));
}

export function isTestCardAccount(): boolean {
  return activeAccountAllowed;
}
