// Self-check for the card art filter + library data. Run: npx tsx scripts/cardart/filter-selfcheck.ts
// Exits non-zero on failure. No React Native imports are used by the modules under test.
import fs from 'fs';
import path from 'path';
import { CARD_ART_LIBRARY } from '../../src/constants/cardArtLibrary';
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

// ── Real library / data checks ──
const real = filterCardArts(CARD_ART_LIBRARY, { bankId: 'axis', network: 'VISA', cardType: 'credit' });
ok(real.variants.length > 0 && real.bankTotal >= real.variants.length, 'real library: axis has variants');
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'yes' }).variants.length === 18, 'real library: yes has 18 variants');
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'hsbc' }).variants.length === 8, 'real library: hsbc has 8 variants');
ok(filterCardArts(CARD_ART_LIBRARY, { bankId: 'indusind' }).reason === 'bank_has_no_arts', 'real library: indusind bank -> coming soon');
const idsAll = CARD_ART_LIBRARY.map((a) => a.artId);
ok(new Set(idsAll).size === idsAll.length, 'real library: unique art ids');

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
