/**
 * Card number helpers for the add-card screens.
 *
 * PCI: the full card number only ever lives in component state on the device. Nothing in this
 * file sends, stores or logs it. Only `last4`, the detected bank id and the network leave the
 * screen (exactly what the existing Setu fetch and /cards/save already use).
 */
import { BankItem, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { BANK_CARD_ARTS } from '@/constants/bankCardArts.generated';

export type CardNetwork = 'VISA' | 'MASTERCARD' | 'RUPAY' | 'AMEX';

export const digitsOnly = (v: string) => String(v || '').replace(/\D/g, '');

/** Network from the leading digits (worked out locally, no API). */
export function detectNetwork(input: string): CardNetwork | null {
  const d = digitsOnly(input);
  if (!d) return null;
  if (/^3[47]/.test(d)) return 'AMEX';
  // RuPay before Visa/Mastercard: 60, 65, 81, 82, 508, 353, 356
  if (/^(60|65|81|82|508|353|356)/.test(d)) return 'RUPAY';
  if (d[0] === '4') return 'VISA';
  if (/^5[1-5]/.test(d)) return 'MASTERCARD';
  if (d.length >= 4) {
    const p4 = Number(d.slice(0, 4));
    if (p4 >= 2221 && p4 <= 2720) return 'MASTERCARD';
  } else if (/^2[2-7]/.test(d)) {
    return 'MASTERCARD';
  }
  return null;
}

export const cardLengthFor = (network: CardNetwork | null) => (network === 'AMEX' ? 15 : 16);

/** "4111111111111111" → "4111 1111 1111 1111" (Amex: 4-6-5). */
export function formatCardNumber(input: string): string {
  const d = digitsOnly(input);
  if (detectNetwork(d) === 'AMEX') {
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ');
  }
  return (d.match(/.{1,4}/g) || []).join(' ');
}

export function luhnValid(input: string): boolean {
  const d = digitsOnly(input);
  if (d.length < 12) return false;
  let sum = 0;
  let dbl = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = d.charCodeAt(i) - 48;
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function isCompleteCardNumber(input: string): boolean {
  const d = digitsOnly(input);
  return d.length === cardLengthFor(detectNetwork(d)) && luhnValid(d);
}

/**
 * BIN (first 6–8 digits) → Cikka bank id.
 *
 * TEMPORARY: the BIN lookup API is not connected yet, so this is a local prefix table.
 * Prefixes must be verified against the issuer/BIN data before release — a wrong prefix sends
 * the Setu fetch to the wrong biller. Longest prefix wins. Replace `lookupBankId` with the API
 * call later; the screens only use `detectBank`.
 */
export const LOCAL_BIN_TABLE: Record<string, string> = {
  // 'XXXXXX': 'hdfc',
};

function lookupBankId(bin: string): string | null {
  for (let len = Math.min(8, bin.length); len >= 6; len--) {
    const hit = LOCAL_BIN_TABLE[bin.slice(0, len)];
    if (hit) return hit;
  }
  return null;
}

/** Bank detected from the BIN, or null when unknown / fewer than 6 digits typed. */
export function detectBank(input: string): BankItem | null {
  const d = digitsOnly(input);
  if (d.length < 6) return null;
  const id = lookupBankId(d.slice(0, 8));
  return (id && CIKKA_BANKS.find((b) => b.id === id)) || null;
}

/** Neutral look used on the card preview until the bank is known. */
export const NEUTRAL_CARD_GRADIENT: [string, string, string] = ['#1a1033', '#2a1650', '#0d0718'];

/**
 * TEMPORARY (no card-art API yet): specific test card numbers that get a card art on the
 * "card linked" screen. Checked on the device only — the number itself is never sent anywhere.
 */
// Test cards → HDFC card art. Each shows "HDFC Bank" (text only, no logo, no network mark).
const TEST_CARD_ART: Record<string, TestCardArt> = {
  '5555510000081006': { art: 'hdfc_millennia', bankName: 'HDFC Bank', cardName: 'Millennia' },
  '4000000000000010': { art: 'hdfc_regalia_gold', bankName: 'HDFC Bank', cardName: 'Regalia Gold' },
  '4000000000000028': { art: 'hdfc_moneyback_plus', bankName: 'HDFC Bank', cardName: 'MoneyBack+' },
  '4000000000000036': { art: 'hdfc_tata_neu_infinity', bankName: 'HDFC Bank', cardName: 'Tata Neu Infinity' },
  '4000000000000044': { art: 'hdfc_tata_neu_plus', bankName: 'HDFC Bank', cardName: 'Tata Neu Plus' },
  '4000000000000051': { art: 'hdfc_infinia', bankName: 'HDFC Bank', cardName: 'Infinia' },
  '4000000000000069': { art: 'hdfc_diners_privilege', bankName: 'HDFC Bank', cardName: 'Diners Club Privilege' },
  '4000000000000077': { art: 'hdfc_indianoil', bankName: 'HDFC Bank', cardName: 'IndianOil' },
  '4000000000000085': { art: 'hdfc_freedom', bankName: 'HDFC Bank', cardName: 'Freedom' },
  '4000000000000093': { art: 'hdfc_pixel_yellow', bankName: 'HDFC Bank', cardName: 'Pixel (Yellow)' },
  '4000000000000101': { art: 'hdfc_pixel_pink', bankName: 'HDFC Bank', cardName: 'Pixel (Pink)' },
  '4000000000000119': { art: 'hdfc_pixel_ice_blue', bankName: 'HDFC Bank', cardName: 'Pixel (Ice Blue)' },
  '4000000000000127': { art: 'hdfc_marriott_bonvoy', bankName: 'HDFC Bank', cardName: 'Marriott Bonvoy' },
  '4000000000000135': { art: 'hdfc_bizblack', bankName: 'HDFC Bank', cardName: 'BizBlack' },
  '4000000000000143': { art: 'hdfc_shoppers_stop_black', bankName: 'HDFC Bank', cardName: 'Shoppers Stop Black HDFC Bank' },
  '4000000000000150': { art: 'hdfc_shoppers_stop', bankName: 'HDFC Bank', cardName: 'Shoppers Stop HDFC Bank' },
  '4000000000000168': { art: 'hdfc_swiggy_ornge', bankName: 'HDFC Bank', cardName: 'Swiggy ORNGE HDFC Bank' },
  '4000000000000176': { art: 'hdfc_swiggy_blck', bankName: 'HDFC Bank', cardName: 'Swiggy BLCK HDFC Bank' },
  '4000000000000184': { art: 'hdfc_swiggy', bankName: 'HDFC Bank', cardName: 'Swiggy HDFC Bank' },
  '4000000000000192': { art: 'hdfc_all_miles', bankName: 'HDFC Bank', cardName: 'All Miles' },
  '4000000000000200': { art: 'hdfc_bharat', bankName: 'HDFC Bank', cardName: 'Bharat' },
  '4000000000000218': { art: 'hdfc_diners_club_black', bankName: 'HDFC Bank', cardName: 'Diners Club Black' },
  '4000000000000226': { art: 'hdfc_diners_club_rewardz', bankName: 'HDFC Bank', cardName: 'Diners Club Rewardz' },
  '4000000000000234': { art: 'hdfc_other_cards', bankName: 'HDFC Bank', cardName: 'HDFC Bank · Other cards' },
  // Axis, BOBCARD, ICICI, IDFC FIRST, Kotak, RBL, SBI: 4000 01BB NNN0 000C (list: scripts/cardart/TEST_CARDS.md).
  ...Object.fromEntries(
    BANK_CARD_ARTS.map((e) => [
      e.testCard,
      { art: e.artId, bankName: CIKKA_BANKS.find((b) => b.id === e.bankId)?.name || e.bankId, cardName: e.name },
    ])
  ),
};

/**
 * Test cards only work in non-production builds: dev client, or a staging build that sets
 * EXPO_PUBLIC_ENABLE_TEST_CARDS=1. In production a test number is just a normal card number.
 */
export function isTestCardAllowed(): boolean {
  return (typeof __DEV__ !== 'undefined' && __DEV__) || process.env.EXPO_PUBLIC_ENABLE_TEST_CARDS === '1';
}

let testPrefixes: { p6: Set<string>; p8: Set<string> } | null = null;
function testCardPrefixes() {
  if (!testPrefixes) {
    const nums = Object.keys(TEST_CARD_ART);
    testPrefixes = { p6: new Set(nums.map((n) => n.slice(0, 6))), p8: new Set(nums.map((n) => n.slice(0, 8))) };
  }
  return testPrefixes;
}

/**
 * The IIN prefix to look up for what has been typed: exactly 6 digits, or (non-production only) 8
 * digits when the number starts like a Card Art test card (the dev backend keys its mock on 8).
 * null = nothing to look up yet (fewer than 6 digits, or waiting for digits 7-8 of a test prefix).
 */
export function iinPrefixFor(input: string): string | null {
  const d = digitsOnly(input);
  if (d.length < 6) return null;
  if (isTestCardAllowed()) {
    const t = testCardPrefixes();
    if (d.length >= 8 && t.p8.has(d.slice(0, 8))) return d.slice(0, 8);
    if (d.length < 8 && t.p6.has(d.slice(0, 6))) return null;
  }
  return d.slice(0, 6);
}

export interface TestCardArt {
  art: string;
  bankName: string;
  cardName: string;
}

/** TEMPORARY: the test card behind this number, if any (skips tokenisation in Cikka Pay → Card Art). */
export function testCardArtFor(input: string): TestCardArt | undefined {
  return isTestCardAllowed() ? TEST_CARD_ART[digitsOnly(input)] : undefined;
}

export function cardArtForNumber(input: string): string | undefined {
  return testCardArtFor(input)?.art;
}

/** Bank name to show for a test art card (shown as text only, no logo). */
export function testCardBankName(input: string): string | undefined {
  return testCardArtFor(input)?.bankName;
}

/** Card art chosen for a saved card. */
export function cardArtForSavedCard(card: { artId?: string; bankName?: string; name?: string; last4?: string }): string | undefined {
  // Only the design the user picked (Card Art unlocks after Save Card for 1-Tap Payments).
  return card.artId || undefined;
}

const normBank = (v: string) => String(v || '').toLowerCase().replace(/bank|card|ltd|limited|[^a-z0-9]/g, '');

/**
 * TEMPORARY (test cards): Add Card only asks for the bank + last 4 digits. If they match a test card
 * (scripts/cardart/TEST_CARDS.md), the card is added locally without the Setu bill fetch.
 */
export function testCardForBankLast4(bankName: string, last4: string): (TestCardArt & { number: string }) | undefined {
  if (!isTestCardAllowed()) return undefined;
  const l4 = digitsOnly(last4).slice(-4);
  const bank = normBank(bankName);
  if (l4.length !== 4 || !bank) return undefined;
  for (const [number, t] of Object.entries(TEST_CARD_ART)) {
    if (number.endsWith(l4) && normBank(t.bankName) === bank) return { ...t, number };
  }
  return undefined;
}
