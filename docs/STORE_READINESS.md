# Cikka: Store Readiness (Google Play + Apple App Store)

Package / bundle id: `com.cikka.app` | Expo owner: `vedant_6691` | EAS project: `78340aa3-d896-4628-ab61-3a9f53bff5f7`
Status of accounts: Google Play developer account (USD 25): DONE. Apple Developer account (USD 99): DONE.

Tick the boxes as you go. Items marked **BLOCKER** will stop a release if skipped.

---

## 0. Before the first store build (both stores)

- [ ] **BLOCKER** `npm install` (installs `@expo-google-fonts/poppins`), then a clean build.
- [ ] **BLOCKER** Firebase project created; Android app `com.cikka.app` added; `google-services.json` uploaded as the EAS file secret `GOOGLE_SERVICES_JSON` (`eas secret:create` / EAS dashboard). Without it Android push notifications do not work (the build still succeeds, it only warns).
- [ ] FCM credentials uploaded to EAS: `eas credentials -p android`.
- [ ] APNs key created by EAS for iOS push: `eas credentials -p ios`.
- [ ] Production profile points at `https://api.cikka.club/api` (already in `eas.json`). Cleartext traffic is OFF for release builds (`app.config.js`).
- [ ] Privacy policy URL live (e.g. https://cikka.club/privacy) and a support URL / email.
- [ ] Account deletion: in-app (Help Center, exists) AND a public web page (https://cikka.club/delete-account). Backend needs `MSG91_TEMPLATE_ID_DELETE_ACCOUNT` for that page's OTP SMS.
- [ ] Reviewer login for store review set on Cloud Run: `REVIEWER_LOGIN_ENABLED=true`, `REVIEWER_LOGIN_PHONE`, `REVIEWER_LOGIN_OTP`. Turn it OFF after approval.
- [ ] Real-device smoke test done on an internal build (see section 5).

---

## 1. Android SMS OTP autofill (no SMS permission)

The app uses Google's SMS Retriever (`react-native-otp-verify`). It needs NO `READ_SMS` / `RECEIVE_SMS` (both are blocked in `app.json`; Play rejects apps that ask for them without a core reason).

- [ ] SMS template (DLT + MSG91) must START with `<#>` and END with the 11-character app hash, with the 6-digit code in the text.
- [ ] The hash depends on package name + signing certificate. Debug, EAS-preview and Play-signed builds each have a different hash. For Play builds use the certificate in Play Console (Setup -> App signing; with Play App Signing use Google's certificate, not the upload key).
- [ ] Native build only (does not work in Expo Go).
- [ ] iOS needs nothing extra: the OTP field already has `textContentType="oneTimeCode"` / `autoComplete="one-time-code"`.
- Details: `docs/OTP_AUTOFILL.md`.

---

## 2. Google Play

### Account and build
- [ ] Play Console app created: name Cikka, package `com.cikka.app`, free app, category Finance (or Shopping), default language.
- [ ] Personal developer account? A closed test with **at least 12 testers for 14 days** is required before production access. (Organisation accounts skip this.)
- [ ] Build: `eas build -p android --profile production` (outputs an app bundle, `autoIncrement` is on).
- [ ] Upload to the **Internal testing** track first (already the default in `eas.json` submit: track `internal`, `draft`).
- [ ] Play service account (Play Console -> Setup -> API access) with release permission; save its JSON key and set `serviceAccountKeyPath` in `eas.json` submit.production.android (do NOT commit the key), or upload the first bundle by hand.
- [ ] Play App Signing enabled (default). Keep the EAS upload key backed up (`eas credentials`).

### Deep links (Android App Links)
- [ ] **BLOCKER for links** `cikka-web-react-app/public/.well-known/assetlinks.json` currently contains `REPLACE_WITH_RELEASE_SHA256_FINGERPRINT`.
  Replace with the **SHA-256 of the app signing certificate** from Play Console (Setup -> App signing). If you also test sideloaded EAS builds, add the EAS keystore SHA-256 as a second entry.
- [ ] Deploy the website, then check https://cikka.club/.well-known/assetlinks.json returns JSON (HTTP 200, no redirect).
- [ ] `app.json` already has `autoVerify` intent filters for cikka.club / www.cikka.club (`/invite`, `/mall`, `/cikkamall`, `/rewards`, `/rewardstore`, `/gift-cards`).

### Store listing
- [ ] Short description (80 chars) and full description (4000 chars).
- [ ] App icon 512x512 PNG; feature graphic 1024x500; at least 2 phone screenshots (recommended 4-8).
- [ ] Contact email, website, privacy policy URL.

### Policy forms (Play Console -> Policy and programs)
- [ ] **Data safety** form. Declare collected data: phone number, name, email, address, photos (profile / support attachments), device and other IDs, push token, purchase history, financial info (card last 4 and bill data; NOT full card numbers). Say data is encrypted in transit and that users can request deletion (give the deletion URL).
- [ ] **App content**: content rating questionnaire, target audience (18+), ads declaration (No), news app (No), government app (No).
- [ ] **Financial features** declaration: bill payments (BBPS), rewards/wallet. Be ready to state you are not a lender.
- [ ] **Permissions**: only `CAMERA` and `POST_NOTIFICATIONS` requested; `READ_SMS`, `RECEIVE_SMS`, location, contacts, storage are blocked in `app.json`. Biometric (Face ID / fingerprint) is added by `expo-local-authentication`.
- [ ] **App access**: give the reviewer login (phone + fixed OTP from the `REVIEWER_LOGIN_*` env vars) and short instructions.
- [ ] Target API level meets the current Play requirement (Expo SDK 54 default is fine).

### Release
- [ ] Internal test OK -> (personal account: closed test 12 testers / 14 days) -> Production release (staged rollout 10-20% first).

---

## 3. Apple App Store

### Account and build
- [ ] Apple Developer Program active. Note the **Team ID** (Membership details) and, for submissions, the **App Store Connect app id** (`ascAppId`).
- [ ] App Store Connect: New App, bundle id `com.cikka.app` (register it first at developer.apple.com -> Identifiers if EAS has not), SKU, primary language.
- [ ] Build: `eas build -p ios --profile production`; submit with `eas submit -p ios` (fill `appleId` and `ascAppId` in `eas.json` submit.production.ios, currently `{}`), or upload via Transporter.
- [ ] Capabilities on the App ID: Push Notifications, Associated Domains (already in `app.json`), Sign in nothing else needed.
- [ ] TestFlight internal testing first.

### Universal links (iOS)
- [ ] **BLOCKER for links** There is NO `apple-app-site-association` file yet (not in the web app, not served by the backend). `app.json` declares `applinks:cikka.club` and `applinks:www.cikka.club`.
  Host `https://cikka.club/.well-known/apple-app-site-association` (no file extension, `Content-Type: application/json`, no redirect) containing:
  ```json
  {
    "applinks": {
      "details": [
        {
          "appIDs": ["<TEAM_ID>.com.cikka.app"],
          "components": [
            { "/": "/invite*" },
            { "/": "/mall*" },
            { "/": "/cikkamall*" },
            { "/": "/rewards*" },
            { "/": "/rewardstore*" },
            { "/": "/gift-cards*" }
          ]
        }
      ]
    }
  }
  ```
  Replace `<TEAM_ID>` with your Apple Team ID (give it to the developer and the file can be added to `cikka-web-react-app/public/.well-known/`). There is a known failing backend unit test about the AASA file: check what it expects once the file exists.

### Store listing
- [ ] Name, subtitle, description, keywords, support URL, marketing URL, privacy policy URL.
- [ ] Screenshots: 6.9" / 6.7" iPhone and 6.5" iPhone sets. iPad screenshots are required only if `supportsTablet` is true (set it to `false` in `app.json` to skip iPad).
- [ ] App icon 1024x1024, no transparency (set in `app.json`).
- [ ] Age rating questionnaire; category Finance or Shopping.

### App Privacy and review
- [ ] **App Privacy** labels: contact info (phone, email, name, address), identifiers (user id, device id), purchases, financial info (card last 4, bill data), user content (photos), diagnostics. Mark whether data is linked to the user (yes) and used for tracking (no, unless you add ad SDKs).
- [ ] Privacy manifest declared in `app.json` (done). `ITSAppUsesNonExemptEncryption` is false (done).
- [ ] Permission texts present: camera, photo library, Face ID (done in `app.json`).
- [ ] **Account deletion** in-app is mandatory (exists in Help Center; keep it working).
- [ ] **Review notes**: reviewer phone + OTP (`REVIEWER_LOGIN_*`), explain BBPS bill payments (Setu), Razorpay payments, rewards/CI Points, and that no loans are offered. Financial apps get extra scrutiny: be ready to show RBI / BBPS partner details if asked.
- [ ] If Apple asks about in-app purchases: physical goods and bill payments are not IAP items; rewards points are not sold for money.

---

## 4. Backend and services that must be ready before store review

- [ ] Cloud Run `cikka-backend` boots with `[env] production environment validated` (DONE, confirmed).
- [ ] Real OTP SMS works with the approved DLT templates (login, alternate number `MSG91_TEMPLATE_ID_ALT_PHONE`, delete account `MSG91_TEMPLATE_ID_DELETE_ACCOUNT`).
- [ ] Razorpay LIVE keys and webhook (DONE per you). Test one live Mall payment (card and UPI). Known open issue: a live UPI intent payment once failed with Razorpay `SERVER_ERROR / payment_initiation` (Razorpay side); raise with Razorpay support if it repeats.
- [ ] Setu webhook `https://api.cikka.club/api/webhooks/setu/billpay` registered with key `SETU_BILLPAY_WEBHOOK_API_KEY`. Test one small bill payment: status must reach SUCCESS in the app (an earlier test showed "money deducted but failed").
- [ ] Hubble live secret `HUBBLE_APP_SECRET` set; one voucher bought (done once, works).
- [ ] WhatsApp seller alerts env (`META_WHATSAPP_*`) and webhook verified.
- [ ] Alerts + backups: run `infra/gcp/setup-monitoring.sh` and the uptime check from `docs/OPERATIONS.md`.
- [ ] Multi-instance: crons already use a database leader lock (`src/cron/leaderLock.ts`), so no max-instance cap is needed. See `docs/OPERATIONS.md`.

---

## 5. Real-device smoke test (internal build, both platforms)

- [ ] Fresh install -> onboarding -> OTP login (autofill on Android).
- [ ] Add a credit card (bank + last 4) -> bill fetched; Card Art unlock with card number (first 6 + last 4 only sent).
- [ ] Small real BBPS bill payment -> status reaches SUCCESS, bill amount reduces, "Payment successful" notification arrives.
- [ ] Mall order with live Razorpay (card and UPI); order appears in Orders.
- [ ] Hubble voucher purchase -> appears in My Coupons.
- [ ] Profile: add alternate number with real SMS OTP.
- [ ] Push notification arrives; tapping opens the right screen; a `https://cikka.club/invite...` link opens the app.
- [ ] Delete account flow (use a throwaway account).
- [ ] No crash on airplane-mode toggles; app works on a low-end Android and an older iPhone.

---

## 6. Suggested order

1. Firebase + `google-services.json` + EAS credentials (push).
2. First Android production build -> Play internal testing; copy SHA-256 from Play App Signing -> `assetlinks.json` -> deploy site; compute the SMS autofill hash from the same certificate and update the SMS template.
3. Give the Apple Team ID -> add `apple-app-site-association`; create the App Store Connect app; first iOS build -> TestFlight.
4. Run the section 5 smoke test on both builds; fix what it finds.
5. Fill the store listings, Data safety and App Privacy, add reviewer login, submit for review (Play: after the closed-test requirement if personal account).

## 7. Values still needed from you

| Item | Needed for |
|---|---|
| Apple Team ID | `apple-app-site-association` |
| App Store Connect app id (`ascAppId`) and Apple ID email | `eas submit` for iOS |
| Play app-signing SHA-256 | `assetlinks.json` and the SMS autofill hash |
| Play service account JSON (keep private) | `eas submit` for Android |
| Firebase `google-services.json` | Android push |
| Privacy policy and deletion page URLs | both stores |
| Reviewer phone number and OTP | both stores |
