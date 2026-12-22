/**
 * Bank-wise card art library for Cikka Pay "Card Art".
 *
 * After "Save Card for 1-Tap Payments", Razorpay tells us the card's Bank (issuer) and Network.
 * We show the designs that match both, so the user can pick their exact card variant.
 *
 * `networks`: the networks this variant is issued on. Leave it out when unknown — the design is then
 * offered for every network of that bank. Add tags here as they are confirmed with the bank.
 */
import { BANK_CARD_ARTS, EXTRA_ART_META } from './bankCardArts.generated';
import { filterCardArts, type CardArtFilterOptions, type CardArtFilterResult } from '../utils/cardArtFilter';

export { filterCardArts };
export type { CardArtFilterOptions, CardArtFilterResult };

export interface CardArtVariant {
  /** Key in CARD_ART_XML / CARD_ART_IMAGES (src/components/card/LifestyleCardArt.tsx). */
  artId: string;
  /** Cikka bank id (matches CIKKA_BANKS ids). */
  bankId: string;
  name: string;
  networks?: string[];
  cardTypes?: string[];
}

const RAW_ART_LIBRARY: CardArtVariant[] = [
  { artId: 'hdfc_regalia_gold', bankId: 'hdfc', name: 'Regalia Gold' },
  { artId: 'hdfc_moneyback_plus', bankId: 'hdfc', name: 'MoneyBack+' },
  { artId: 'hdfc_millennia', bankId: 'hdfc', name: 'Millennia' },
  { artId: 'hdfc_tata_neu_infinity', bankId: 'hdfc', name: 'Tata Neu Infinity' },
  { artId: 'hdfc_tata_neu_plus', bankId: 'hdfc', name: 'Tata Neu Plus' },
  { artId: 'hdfc_infinia', bankId: 'hdfc', name: 'Infinia' },
  { artId: 'hdfc_diners_privilege', bankId: 'hdfc', name: 'Diners Club Privilege', networks: ['DINERS'] },
  { artId: 'hdfc_indianoil', bankId: 'hdfc', name: 'IndianOil' },
  { artId: 'hdfc_freedom', bankId: 'hdfc', name: 'Freedom' },
  { artId: 'hdfc_pixel_yellow', bankId: 'hdfc', name: 'Pixel (Yellow)' },
  { artId: 'hdfc_pixel_pink', bankId: 'hdfc', name: 'Pixel (Pink)' },
  { artId: 'hdfc_pixel_ice_blue', bankId: 'hdfc', name: 'Pixel (Ice Blue)' },
  { artId: 'hdfc_marriott_bonvoy', bankId: 'hdfc', name: 'Marriott Bonvoy' },
  { artId: 'hdfc_bizblack', bankId: 'hdfc', name: 'BizBlack' },
  { artId: 'hdfc_shoppers_stop_black', bankId: 'hdfc', name: 'Shoppers Stop Black HDFC Bank' },
  { artId: 'hdfc_shoppers_stop', bankId: 'hdfc', name: 'Shoppers Stop HDFC Bank' },
  { artId: 'hdfc_swiggy_ornge', bankId: 'hdfc', name: 'Swiggy ORNGE HDFC Bank' },
  { artId: 'hdfc_swiggy_blck', bankId: 'hdfc', name: 'Swiggy BLCK HDFC Bank' },
  { artId: 'hdfc_swiggy', bankId: 'hdfc', name: 'Swiggy HDFC Bank' },
  { artId: 'hdfc_all_miles', bankId: 'hdfc', name: 'All Miles' },
  { artId: 'hdfc_bharat', bankId: 'hdfc', name: 'Bharat' },
  { artId: 'hdfc_diners_club_black', bankId: 'hdfc', name: 'Diners Club Black' },
  { artId: 'hdfc_diners_club_rewardz', bankId: 'hdfc', name: 'Diners Club Rewardz' },
  { artId: 'hdfc_other_cards', bankId: 'hdfc', name: 'HDFC Bank · Other cards' },
  // Axis, BOBCARD, ICICI, IDFC FIRST, Kotak, RBL and SBI official designs (from cardsfilesart/).
  ...BANK_CARD_ARTS.map(({ artId, bankId, name, networks, cardTypes }) => ({
    artId,
    bankId,
    name,
    ...(networks ? { networks } : {}),
    ...(cardTypes ? { cardTypes } : {}),
  })),
];

/** Library with scripts/cardart/variant-meta.csv metadata applied (hand-written HDFC arts included). */
export const CARD_ART_LIBRARY: CardArtVariant[] = RAW_ART_LIBRARY.map((v) =>
  EXTRA_ART_META[v.artId] ? { ...v, ...EXTRA_ART_META[v.artId] } : v
);

const BANK_ALIASES: Record<string, string[]> = {
  hdfc: ['hdfc'],
  icici: ['icici', 'icic'],
  axis: ['axis', 'utib'],
  sbi: ['sbi', 'state bank', 'sbin', 'sbic'],
  kotak: ['kotak', 'kkbk'],
  federal: ['federal', 'fdrl'],
  idfc: ['idfc', 'idfb'],
  rbl: ['rbl', 'ratnakar', 'ratn'],
  bob: ['bob', 'bank of baroda', 'baroda', 'barb', 'bobc'],
  yes: ['yes bank', 'yesb'],
  hsbc: ['hsbc'],
  indusind: ['indusind', 'indb'],
  canara: ['canara', 'cnrb'],
  pnb: ['punjab national', 'punb'],
  au: ['au small', 'au bank', 'aubl'],
  union: ['union bank', 'ubin'],
  indian: ['indian bank', 'idib'],
  iob: ['indian overseas', 'ioba'],
  csb_one: ['catholic syrian', 'csbk'],
  boi: ['bank of india', 'bkid'],
  idbi: ['idbi', 'ibkl'],
  bandhan: ['bandhan', 'bdbl'],
  dbs: ['dbs', 'dbss'],
};

/** Cikka bank id from a bank / issuer name (e.g. Razorpay issuer "HDFC" or "HDFC Bank"). */
export function bankIdFromName(name?: string | null): string | null {
  const n = String(name || '').toLowerCase();
  for (const [id, aliases] of Object.entries(BANK_ALIASES)) {
    if (aliases.some((a) => n.includes(a))) return id;
  }
  return null;
}

/** Library filter for one bank (rules: src/utils/cardArtFilter.ts). */
export function filterCardArtLibrary(opts: CardArtFilterOptions): CardArtFilterResult<CardArtVariant> {
  return filterCardArts(CARD_ART_LIBRARY, opts);
}

/** Designs for this bank + network via the shared filter (an unknown network hides nothing). */
export function getCardArtsForBank(
  bankId: string | null | undefined,
  network?: string | null,
  suggestedArtIds: string[] = []
): (CardArtVariant & { popular?: boolean })[] {
  return filterCardArtLibrary({ bankId, network, suggestions: suggestedArtIds }).variants;
}

/** Designs for this bank + network (untagged designs match any network). */
export function getMatchingCardArts(bankName?: string | null, network?: string | null): CardArtVariant[] {
  return getCardArtsForBank(bankIdFromName(bankName), network);
}
