# Play Store flags

What is still open for Google Play. Done items are removed. Companion to `docs/STORE_READINESS.md` (full checklist) and `docs/OPERATIONS.md`.

## 1. Sign-in details (App access)

Reviewer login works on a real build.
- [ ] Complete that account's profile (email + address) and add a test card so every screen has data.
- [ ] In Play Console (App access) click "Add new instructions" and enter: name "Reviewer login", the phone number, the fixed OTP, and
  short steps: "Enter the phone number, tap Continue, enter the OTP. No SMS is sent for this account."
  The card step must match the real onboarding screen (re-check after the 16-digit card onboarding is merged).
- [ ] Note in the instructions that bill payments use Setu (Bharat BillPay) and card payments use Razorpay; the reviewer should
  not need to pay with real money.
- [ ] Turn `REVIEWER_LOGIN_ENABLED` OFF again after the app is approved (the server warns at boot while it is on).

## 2. Payments and financial features

- [ ] Be ready to show the BBPS / Setu partner details if Play asks.
- [ ] Make sure a reviewer can see the payment screens without paying real money (test mode, or a sandbox biller on the reviewer account).
- [ ] Mall purchases are physical goods, so Play Billing is not required; keep it that way (no digital goods sold inside the app).

## 3. Privacy policy

URL: https://www.cikka.club/privacy (public, HTTPS, normal web page: OK).
- [ ] Add a visible Privacy Policy link inside the app that opens that URL (Profile currently opens an embedded copy: make it open the website policy).
- [ ] Update the website text for things the app does that the policy does not say yet:
  - automatic once-per-cycle credit card bill fetch (with consent)
  - first 6 + last 4 digits of the card are sent to our server for Card Art unlock (first 6 stored)
  - cardholder name saved from the bill fetch
  - OTP autofill uses Google's SMS Retriever (no SMS permission)
  - card expiry is only kept for cards saved via Razorpay tokenisation

## 4. Account deletion

- [ ] In-app: set `MSG91_TEMPLATE_ID_DELETE_ACCOUNT` once the DLT template is approved, or the in-app delete flow cannot send its OTP.

## 5. Permissions

- [ ] Only `CAMERA` is declared; location, contacts, SMS and storage are blocked in `app.json`. Keep it that way
  (a new permission means a declaration form).

## 6. Build and signing

- [ ] Build an Android App Bundle with EAS (`eas build -p android --profile production`).
- [ ] Package name `com.cikka.app` (set in `app.json`; cannot change after the first upload).
- [ ] After the first upload copy the app signing SHA-256 (Setup, App signing) into
  `cikka-web-react-app/public/.well-known/assetlinks.json` (still `REPLACE_WITH_RELEASE_SHA256_FINGERPRINT`).
- [ ] Add `google-services.json` from Firebase (missing today) so push notifications work in the release build.
- [ ] Run the backend with `NODE_ENV=production`; the app must point at `https://api.cikka.club/api`, not a dev URL.

## 7. Testing track rule

- [ ] A personal developer account created after Nov 2023 must run a **closed test with at least 12 testers for 14 days**
  before production is allowed. Organisation accounts are exempt. Start the closed test early.

## 8. Store listing

- [ ] App name, short description (80 chars), full description: no unverifiable claims ("guaranteed", "100% cashback").
  Describe rewards the way the app actually works (CI Points, 6 CI Points = ₹1).
- [ ] 512 px icon, at least 2 phone screenshots (use real screens, no fake data). Feature graphic is ready: `docs/play-assets/feature-graphic.png`.
- [ ] Contact email + website (https://www.cikka.club).

## 9. After approval

- [ ] Set `REVIEWER_LOGIN_ENABLED=false` on Cloud Run.
- [ ] Run `infra/gcp/setup-monitoring.sh`.
- [ ] Rotate the Meta WhatsApp token / app secret that were pasted in chat.
