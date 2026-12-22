// Self-check for the card art filter + library data. Run: npx tsx scripts/cardart/filter-selfcheck.ts
// Exits non-zero on failure. No React Native imports are used by the modules under test.
import fs from 'fs';
import path from 'path';
import { CARD_ART_LIBRARY, bankIdFromName } from '../../src/constants/cardArtLibrary';
import { filterCardArts } from '../../src/utils/cardArtFilter';

let failed = 0;
const ok = (c: boolean, m: string) => { if (!c) { failed++; console.error('FAIL', m); } else console.log('ok  ', m); };

const lib = [
  { artId: 'a_visa', bankId: 'a', name: 'Alpha Visa', networks: ['VISA'] },
  { artId: 'a_mc', bankId: 'a', name: 'Alpha Mastercard', networks: ['MASTERCARD', 'RUPAY'] },
  { artId: 'a_any', bankId: 'a', name: 'Alpha Classic' },
  { artId: 'a_debit', bankId: 'a', name: 'Alpha Debit', cardTypes: ['debit'] },
  { artId: 'a_both', bankId: 'a', name: 'Alpha Flex', cardTypes: ['credit', 'debit'] },
  { artId: 'b_one', bankId: 'b', name: 'Beta One' },
];
const ids = (r: { variants: { artId: string }[] }) => r.variants.map((v) => v.artId);

ok(filterCardArts(lib, {}).reason === 'no_bank' && filterCardArts(lib, {}).variants.length === 0, 'no bankId -> nothing, reason no_bank');
ok(filterCardArts(lib, { bankId: 'zzz' }).reason === 'bank_has_no_arts', 'bank without arts -> bank_has_no_arts');
ok(ids(filterCardArts(lib, { bankId: 'b' })).join() === 'b_one', 'only the bank\'s arts');

const unknown = filterCardArts(lib, { bankId: 'a', network: 'UNKNOWN', cardType: 'unknown' });
ok(ids(unknown).join() === 'a_visa,a_mc,a_any,a_debit,a_both' && unknown.hiddenCount === 0, 'unknown detection hides nothing (fail open), stable order');
ok(ids(filterCardArts(lib, { bankId: 'a' })).length === 5, 'undefined detection hides nothing');

const v = filterCardArts(lib, { bankId: 'a', network: 'visa', cardType: 'credit' });
ok(ids(v).join() === 'a_visa,a_any,a_both' && v.hiddenCount === 2 && v.reason === 'filtered', 'visa+credit hides mastercard-only and debit-only (case-insensitive)');
ok(ids(filterCardArts(lib, { bankId: 'a', network: 'RUPAY', cardType: 'credit' })).join() === 'a_mc,a_any,a_both', 'network list membership');
ok(ids(filterCardArts(lib, { bankId: 'a', network: 'VISA', cardType: 'debit' })).join() === 'a_debit,a_both', 'debit shows only debit-tagged arts (untagged = credit)');

const all = filterCardArts(lib, { bankId: 'a', network: 'VISA', cardType: 'credit', showAll: true });
ok(all.variants.length === 5 && all.hiddenCount === 0 && all.bankTotal === 5, 'showAll reveals every variant of the bank');

const sug = filterCardArts(lib, { bankId: 'a', network: 'VISA', cardType: 'credit', suggestions: ['a_both', 'a_visa', 'not_in_list'] });
ok(ids(sug).join() === 'a_both,a_visa,a_any' && sug.variants[0].popular === true && sug.variants[2].popular === undefined, 'suggestions first (in rank order) with popular flag');
const sugHidden = filterCardArts(lib, { bankId: 'a', network: 'VISA', cardType: 'credit', suggestions: ['a_mc'] });
ok(!ids(sugHidden).includes('a_mc'), 'a suggestion that does not match the detected network stays hidden');

const q = filterCardArts(lib, { bankId: 'a', network: 'VISA', cardType: 'credit', query: ' alpha  FLEX ' });
ok(ids(q).join() === 'a_both' && q.hiddenCount === 2, 'query filters by name words, hiddenCount unaffected by query');
ok(filterCardArts(lib, { bankId: 'a', query: 'nomatch' }).variants.length === 0, 'query with no match -> empty');

// ── Real library / data checks (all 10 banks mapped from Cikka Card Art Library.html) ──
const axisAll = filterCardArts(CARD_ART_LIBRARY, { bankId: 'axis' });
ok(axisAll.bankTotal === 25 && axisAll.variants.length === 25, 'real library: axis has all 25 variants');
const axisVisa = filterCardArts(CARD_ART_LIBRARY, { bankId: 'axis', network: 'VISA', cardType: 'credit' });
ok(
  axisVisa.variants.length === 19 &&
    axisVisa.hiddenCount === 6 &&
    ids(axisVisa).includes('axis_atlas') &&
    ids(axisVisa).includes('axis_ace') &&
    ids(axisVisa).includes('axis_airtel_axis_bank') &&
    ids(axisVisa).includes('axis_pride_platinum') &&
    ids(axisVisa).includes('axis_pride_signature') &&
    !ids(axisVisa).includes('axis_kwik_axis_bank') &&
    !ids(axisVisa).includes('axis_fibe_axis_bank') &&
    !ids(axisVisa).includes('axis_indigo_axis_bank') &&
    !ids(axisVisa).includes('axis_rewards'),
  'real library: axis VISA+credit filters to 19 variants'
);
const axisMc = filterCardArts(CARD_ART_LIBRARY, { bankId: 'axis', network: 'MASTERCARD', cardType: 'credit' });
ok(
  axisMc.variants.length === 15 &&
    ids(axisMc).includes('axis_airtel_axis_bank') &&
    ids(axisMc).includes('axis_rewards') &&
    ids(axisMc).includes('axis_miles_and_more') &&
    ids(axisMc).includes('axis_reserve') &&
    !ids(axisMc).includes('axis_atlas') &&
    !ids(axisMc).includes('axis_kwik_axis_bank'),
  'real library: axis MASTERCARD+credit filters to 15 variants'
);
const axisRupay = filterCardArts(CARD_ART_LIBRARY, { bankId: 'axis', network: 'RUPAY', cardType: 'credit' });
ok(
  axisRupay.variants.length === 9 &&
    ids(axisRupay).includes('axis_kwik_axis_bank') &&
    ids(axisRupay).includes('axis_fibe_axis_bank') &&
    ids(axisRupay).includes('axis_indigo_axis_bank') &&
    ids(axisRupay).includes('axis_indianoil_axis_bank') &&
    ids(axisRupay).includes('axis_scapia_axis_bank') &&
    !ids(axisRupay).includes('axis_atlas') &&
    !ids(axisRupay).includes('axis_reserve'),
  'real library: axis RUPAY+credit filters to 9 variants'
);
const axisAmex = filterCardArts(CARD_ART_LIBRARY, { bankId: 'axis', network: 'AMEX', cardType: 'credit' });
ok(ids(axisAmex).join() === 'axis_privilege', 'real library: axis AMEX+credit filters to Privilege');
const axisShowAll = filterCardArts(CARD_ART_LIBRARY, { bankId: 'axis', network: 'AMEX', cardType: 'credit', showAll: true });
ok(axisShowAll.variants.length === 25 && axisShowAll.hiddenCount === 0, 'real library: axis showAll restores all 25');

// HDFC (24: 23 tagged + 1 blank catch-all hdfc_other_cards)
const hdfcAll = filterCardArts(CARD_ART_LIBRARY, { bankId: 'hdfc' });
ok(hdfcAll.bankTotal === 24 && hdfcAll.variants.length === 24, 'real library: hdfc has all 24 variants');
const hdfcDiners = filterCardArts(CARD_ART_LIBRARY, { bankId: 'hdfc', network: 'DINERS', cardType: 'credit' });
ok(
  hdfcDiners.variants.length === 7 &&
    ids(hdfcDiners).includes('hdfc_diners_privilege') &&
    ids(hdfcDiners).includes('hdfc_diners_club_black') &&
    ids(hdfcDiners).includes('hdfc_diners_club_rewardz') &&
    ids(hdfcDiners).includes('hdfc_millennia') &&
    ids(hdfcDiners).includes('hdfc_marriott_bonvoy') &&
    ids(hdfcDiners).includes('hdfc_bizblack') &&
    ids(hdfcDiners).includes('hdfc_other_cards'),
  'real library: hdfc DINERS+credit includes 6 Diners cards + hdfc_other_cards fallback'
);
const hdfcMc = filterCardArts(CARD_ART_LIBRARY, { bankId: 'hdfc', network: 'MASTERCARD', cardType: 'credit' });
ok(
  hdfcMc.variants.length === 11 &&
    ids(hdfcMc).includes('hdfc_swiggy') &&
    ids(hdfcMc).includes('hdfc_all_miles') &&
    ids(hdfcMc).includes('hdfc_bharat') &&
    ids(hdfcMc).includes('hdfc_other_cards') &&
    !ids(hdfcMc).includes('hdfc_shoppers_stop_black'),
  'real library: hdfc MASTERCARD+credit filters to 10 cards + fallback'
);
const hdfcRupay = filterCardArts(CARD_ART_LIBRARY, { bankId: 'hdfc', network: 'RUPAY', cardType: 'credit' });
ok(
  hdfcRupay.variants.length === 12 &&
    ids(hdfcRupay).includes('hdfc_tata_neu_infinity') &&
    ids(hdfcRupay).includes('hdfc_indianoil') &&
    ids(hdfcRupay).includes('hdfc_pixel_yellow') &&
    ids(hdfcRupay).includes('hdfc_bharat') &&
    ids(hdfcRupay).includes('hdfc_other_cards'),
  'real library: hdfc RUPAY+credit filters to 11 cards + fallback'
);

// SBI (27), BOB (17), RBL (39), Kotak (30), IDFC (19), ICICI (16), YES (18), HSBC (8)
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'sbi' }).bankTotal === 27, 'real library: sbi has 27 variants');
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'sbi', network: 'AMEX', cardType: 'credit' }).variants.length === 2, 'real library: sbi AMEX+credit filters to PRIME & ELITE');
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'sbi', network: 'VISA', cardType: 'credit' }).variants.length === 23, 'real library: sbi VISA+credit filters to 23 variants');
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'bob' }).bankTotal === 17, 'real library: bob has 17 variants');
ok(
  ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'bob', network: 'JCB', cardType: 'credit' })).join() === 'bob_bobcard_eterna,bob_bobcard_tiara',
  'real library: bob JCB+credit matches co-badged Eterna & Tiara'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'rbl' }).bankTotal === 39, 'real library: rbl has 39 variants');
ok(
  ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'rbl', network: 'RUPAY', cardType: 'credit' })).length === 6 &&
    !ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'rbl', network: 'VISA', cardType: 'credit' })).includes('rbl_platinum_prime'),
  'real library: rbl RUPAY=6 and Visa hides Mastercard-only Platinum Prime'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'kotak' }).bankTotal === 30, 'real library: kotak has 30 variants');
ok(
  ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'kotak', network: 'JCB', cardType: 'credit' })).join() === 'kotak_kotak_air_plus' &&
    ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'kotak', network: 'RUPAY', cardType: 'credit' })).length === 12,
  'real library: kotak JCB matches Air+ and RUPAY matches 12 variants'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'idfc' }).bankTotal === 19, 'real library: idfc has 19 variants');
ok(
  ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'idfc', network: 'MASTERCARD', cardType: 'credit' })).includes('idfc_lic_classic') &&
    !ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'idfc', network: 'VISA', cardType: 'credit' })).includes('idfc_lic_classic'),
  'real library: idfc LIC Classic is Mastercard-only'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'icici' }).bankTotal === 16, 'real library: icici has 16 variants');
ok(
  filterCardArts(CARD_ART_LIBRARY, { bankId: 'icici', network: 'AMEX', cardType: 'credit' }).variants.length === 7 &&
    filterCardArts(CARD_ART_LIBRARY, { bankId: 'icici', network: 'RUPAY', cardType: 'credit' }).variants.length === 4,
  'real library: icici AMEX=7 and RUPAY=4'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'yes' }).variants.length === 18, 'real library: yes has 18 variants');
ok(
  ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'yes', network: 'RUPAY', cardType: 'credit' })).includes('yes_yes_bank_novio_rupay') &&
    !ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'yes', network: 'RUPAY', cardType: 'credit' })).includes('yes_yes_bank_novio_mastercard'),
  'real library: yes novio RuPay vs Mastercard split cleanly'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'hsbc' }).variants.length === 8, 'real library: hsbc has 8 variants');
ok(
  ids(filterCardArts(CARD_ART_LIBRARY, { bankId: 'hsbc', network: 'JCB', cardType: 'credit' })).join() === 'hsbc_hsbc_rupay_platinum,hsbc_hsbc_rupay_cashback',
  'real library: hsbc JCB+credit matches co-badged RuPay Platinum & Cashback'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'hdfc', network: 'VISA', cardType: 'debit' }).variants.length === 0, 'real library: debit card hides all credit arts');

// Razorpay issuer code mapping parity across all banks
ok(
  bankIdFromName('HDFC') === 'hdfc' &&
    bankIdFromName('ICIC') === 'icici' &&
    bankIdFromName('UTIB') === 'axis' &&
    bankIdFromName('Axis Bank') === 'axis' &&
    bankIdFromName('SBIN') === 'sbi' &&
    bankIdFromName('KKBK') === 'kotak' &&
    bankIdFromName('IDFB') === 'idfc' &&
    bankIdFromName('RATN') === 'rbl' &&
    bankIdFromName('BARB') === 'bob' &&
    bankIdFromName('YESB') === 'yes' &&
    bankIdFromName('HSBC') === 'hsbc' &&
    bankIdFromName('Union Bank of India') === 'union',
  'bankIdFromName maps all Razorpay issuer codes cleanly'
);
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'indusind' }).reason === 'bank_has_no_arts', 'real library: indusind bank -> coming soon');
const idsAll = CARD_ART_LIBRARY.map((a) => a.artId);
ok(new Set(idsAll).size === idsAll.length, 'real library: unique art ids');

// consumer / business (Razorpay sub_type) narrowing.
const bizLib = [
  { artId: 'x_gold', bankId: 'x', name: 'Gold' },
  { artId: 'x_plat', bankId: 'x', name: 'Platinum' },
  { artId: 'x_biz', bankId: 'x', name: 'BizBlack' },
];
ok(ids(filterCardArts(bizLib, { bankId: 'x', subType: 'consumer' })).join() === 'x_gold,x_plat', 'consumer card never lists business designs');
ok(ids(filterCardArts(bizLib, { bankId: 'x', subType: 'business' })).join() === 'x_biz', 'business card lists only business designs when the bank has any');
ok(ids(filterCardArts([bizLib[0], bizLib[1]], { bankId: 'x', subType: 'business' })).length === 2, 'business card with no business designs in the bank hides nothing (fail open)');
ok(ids(filterCardArts(bizLib, { bankId: 'x', subType: 'unknown' })).length === 3, 'unknown sub type hides nothing');

const root = path.resolve(__dirname, '../..');
const csv = fs.readFileSync(path.join(__dirname, 'variant-meta.csv'), 'utf8').split(/\r?\n/).filter(Boolean).slice(1).map((l) => l.split(',')[0].replace(/"/g, ''));
ok(csv.length === idsAll.length && idsAll.every((i) => csv.includes(i)), `variant-meta.csv lists every art (${csv.length}/${idsAll.length})`);
const be = path.join(root, 'cikka-backend/src/constants/cardArtIds.ts');
if (fs.existsSync(be)) {
  const beIds = [...fs.readFileSync(be, 'utf8').matchAll(/^  "([a-z0-9_]+)",$/gm)].map((m) => m[1]);
  ok(beIds.length === idsAll.length && idsAll.every((i) => beIds.includes(i)), 'backend cardArtIds.ts matches the app library (else run node scripts/cardart/sync-art-ids.js)');
}
if (failed) { console.error(`${failed} check(s) failed`); process.exit(1); }
console.log('all checks passed');
