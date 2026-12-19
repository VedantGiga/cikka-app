# Card art variant metadata

`variant-meta.csv` lists EVERY art in the library (`artId,bankId,name,networks,cardTypes`). The Card Art picker
uses it to hide variants that cannot match the card the user typed (see `src/utils/cardArtFilter.ts`).

## Fill it in
- `networks`: `;`-separated, upper case, from `VISA MASTERCARD RUPAY AMEX DINERS MAESTRO JCB UNIONPAY`, e.g. `VISA;MASTERCARD`.
  **Blank = unknown = the variant shows for every network.** Only fill what you are sure about: a wrong value hides the right variant
  (users can still tap "Show all <Bank> variants").
- `cardTypes`: `;`-separated from `credit debit prepaid`. Blank = `credit` (Cikka Pay is credit-only).
- Do not change `artId`, `bankId`, `name` (they are checked against the library by the self-check).

## Regenerate
```
node scripts/cardart/generate.js --meta-only     # re-applies the CSV to src/constants/bankCardArts.generated.ts (no cardsfilesart needed)
node scripts/cardart/sync-art-ids.js             # only when arts were added/removed: refreshes cikka-backend/src/constants/cardArtIds.ts
npx tsx scripts/cardart/filter-selfcheck.ts      # filter rules + CSV/backend id lists match the library
```
A full `node scripts/cardart/generate.js /tmp/cardart.json` run (after `extract.js`) also reads the CSV.
Hand-written HDFC arts get their metadata through `EXTRA_ART_META` (same generated file).
New arts must be added to the CSV by hand (a row per art) before their metadata is applied.
