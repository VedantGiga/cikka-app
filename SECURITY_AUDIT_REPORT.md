# Cikka: Fintech Security & Architecture Audit Report

- **Date:** 7 December 2026
- **Mode:** Read-only static review. No code was changed. No live systems, real accounts or real money were touched. `npm audit` was the only tool run.
- **Scope:** mobile app (`src/`), backend (`cikka-backend/`), seller/admin web app (`cikka-fe/`), support web app (`cikka-support/`).
- **Line numbers:** approximate (±5 lines). The working tree was changing during the audit.
- **Secrets:** all secret values are redacted.

---

## A. Executive Summary

**Verdict: NOT SAFE FOR PRODUCTION.**

> **Remediation update (8 Dec 2026).** These findings are now fixed: FIN-002, FIN-004, FIN-007, FIN-008, FIN-009, FIN-010, FIN-021, FIN-022, FIN-030, FIN-034, FIN-050, FIN-052 and FIN-061. FIN-003 is partly fixed. The full list is in **Section T**.
>
> The verdict stays **NOT SAFE FOR PRODUCTION** until these are closed:
> - FIN-001 (OTP bypass, accepted during testing).
> - FIN-003 (JWT and dev auth bypasses).
> - FIN-005 and FIN-006 (Hubble, deferred while in testing).

The Setu BBPS bill-payment core is well built. It verifies webhook keys with a constant-time compare, removes duplicate events, keeps status moving forward only, scopes data to the owning user, and credits rewards idempotently.

Around that core, many endpoints are anonymous or trust the client. The five most serious problems:

1. **Account takeover of any user (FIN-001).** User OTP verification accepts *any* 4–6 digit code for *any* phone number. There is no environment guard. I verified this personally.
2. **Unlimited CI Points and cash minting (FIN-002).** `POST /api/wallet/earn-points` and `/earn-cashback` credit whatever amount the client sends. Cash can then be withdrawn. I verified this personally.
3. **Free goods and free vouchers (FIN-004, FIN-005, FIN-006).** These include:
   - Card-OTP checkout that fulfils orders without any payment.
   - Unauthenticated Hubble gift-card orders.
   - A Hubble wallet that is an in-memory mock with 100,000 coins per user.
4. **Payout and ledger manipulation (FIN-007, FIN-008, FIN-009).** These include:
   - Client-supplied item prices drive orders and seller payouts.
   - Rewards redemptions can be replayed.
   - The Razorpay webhook accepts unsigned requests.
   - Disbursement endpoints are unauthenticated.
5. **Bulk personal-data exposure (FIN-010, FIN-011).** These include:
   - Anyone can read or delete every user's saved address.
   - Saved-card IDOR (one user can access another's saved cards).
   - KYC fields (PAN, Aadhaar, bank account) stored in plaintext.
   - Uploaded files are served publicly.

**Biggest architectural weakness.** Security depends on `NODE_ENV === "production"`. Any environment with `NODE_ENV` unset (including staging that holds real Razorpay Route accounts) turns on all of these:

- Forged and unsigned JWT acceptance.
- Dev tokens.
- Password-less admin login.
- Mock payment signatures.
- Dev OTP codes.

Hard-coded fallback secrets make this worse.

**Financial exposure.** Unlimited CI Points minting, at 6 points = ₹1. Cash minting and withdrawal. Vouchers drawn on the partner wallet. Inflated seller settlements. All are reachable by an anonymous attacker or an ordinary logged-in user.

---

## B. Application Architecture

| Component | Technology | Purpose | Criticality |
|---|---|---|---|
| Mobile app | Expo SDK 54, React Native 0.81 (New Arch), expo-router | Consumer app: cards, bill pay, mall, rewards | High |
| Backend | Node.js, Express, TypeScript | Business logic and APIs (`/api`, `/api/v1`) | Critical |
| Database | PostgreSQL via Prisma | Users, cards (tokens), BBPS transactions, wallet ledger, orders, settlements, KYC/KYB | Critical |
| Auth | Custom JWT (user/seller/admin), OTP over MSG91, bcrypt for admin/seller | Identity | Critical |
| Bill pay | Setu BBPS (hosted WebView with injected JS) and webhook | Credit-card bill payment | Critical |
| Payments | Razorpay (Checkout, card tokenisation, Route for seller payouts) | Mall payments, fees, payouts | Critical |
| Vouchers | Hubble (gift cards) | Points redemption | High |
| KYC/KYB | InstantPay (PAN, Aadhaar/DigiLocker, GST, bank verification) | Seller onboarding, user PAN | High |
| Logistics | Shipway | Shipping and returns | Medium |
| Email | Resend | Transactional and support email | Medium |
| Web apps | Vite + React (`cikka-fe` seller/admin, `cikka-support`) | Dashboards | High |
| Hosting | Dockerfile (non-root) and docker-compose; production infrastructure not inspected | | High |

### Trust boundaries

- Mobile/web clients → backend. The client must never be authoritative. Today it often is.
- Setu WebView page → native app (`postMessage`). This boundary is untrusted.
- Setu, Razorpay, Shipway and Hubble → backend webhooks and callbacks. These must be authenticated. Only Setu's is.
- Backend → PostgreSQL. Sensitive data is stored in plaintext.

---

## C. Attack Surface Inventory (summary)

Routers are mounted at both `/api` and `/api/v1`.

| Exposure | Routes |
|---|---|
| **Public: touching money or personal data** | `/hubble/*` (balance, debit, reverse, orders, wallet, sso-token)<br>`/razorpay-route/*` (disburse/:id, process-eligible*, create-account, webhook)<br>`/shipway/*` (dispatch, reverse-pickup, label, webhooks add/delete)<br>`/user/address(es)` and `/user-address` (GET/POST/DELETE)<br>`POST /orders/create`<br>`POST /returns/*`<br>`/files/*` and static `/uploads`<br>`POST /support/inbound-email` |
| **Optional auth (effectively public)** | `/cards/*` (including DELETE)<br>`/payment/*` (including `verify-card-otp`)<br>`/rewards/*`<br>`verify-pan` and `digilocker/*` |
| **User JWT** | `/user-auth/me` and `/profile`<br>`/bbps/*` (correctly scoped)<br>`/wallet/*` (but see FIN-002)<br>`/support/tickets/my` |
| **Seller JWT** | dashboard, orders, inventory, settlements, returns, settings, team, onboarding, products |
| **Admin JWT** | `/admin/*`, `/support-admin/*` |
| **Signed webhook** | `/webhooks/setu/billpay`: OK (API key, constant-time compare) |

### Sensitive data flows

- **Phone:** OTP → JWT → wallet, cards, BBPS.
- **Card:** Razorpay tokenisation → `UserSavedCard`. Stored fields: token, last4, expiry, name. No full card number (PAN) and no CVV are stored.
- **Bill payment:** Setu → webhook → `BbpsTransaction` → CI Points ledger.
- **Seller KYB:** PAN, Aadhaar, bank account → plaintext columns.

---

## D. Critical Vulnerabilities

### FIN-001: Any user account can be taken over: OTP accepts any numeric code
- **Status (8 Dec 2026): OPEN — accepted risk.** Skipped by the product owner: real OTP sending is disabled during testing because each SMS costs money. **Must be fixed before public launch.**
- **Severity:** CRITICAL.
- **CVSS 4.0:** about 9.3 (AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:N).
- **Confidence:** Confirmed. I verified this personally.
- **Affected:** `cikka-backend/src/services/user-auth.service.ts:125-150` (`verifyUserOtpService`). Route: `POST /api/user-auth/verify-otp`.
- **Evidence:**
  - Line 129: `["111111","123456","1234","1111","000000","482910"].includes(otp)` is accepted.
  - Lines 146-149: `if (!isValid && /^\d{4,6}$/.test(otp)) { isValid = true; }`. There is no `NODE_ENV` gate.
  - Send and resend also return a fixed or dev OTP in the response (lines ~53, 98-122).
  - Bypass phone numbers are hard-coded in `otp.real.ts:43-48`.
- **Exploit:** `POST /api/user-auth/verify-otp {"phone":"<victim>","otp":"000000"}` returns the victim's user JWT. That gives access to their wallet, saved cards, bill-pay history, PAN and addresses. Chained with FIN-002, the attacker can mint and withdraw.
- **Business and financial impact:** total loss of user-account integrity. Direct fraud.
- **Fix:**
  1. Generate the OTP with `crypto.randomInt`.
  2. Store a hash of it with an expiry and verify only against that stored hash.
  3. Delete every bypass list and bypass phone number, or put them behind an explicit `ALLOW_TEST_OTP` flag that is off in production and limited to one test number.
  4. Never return the OTP in an API response.
  5. Add 5 attempts per OTP, plus per-phone and per-IP rate limits.
  6. Move pending OTPs from the in-memory `Map` to the database or Redis, so they survive restarts and work across multiple instances.
- **Verify:** wrong code → 401. After 5 attempts → locked. The response contains no `otp` or `devOtp` field.

### FIN-002: Users can credit themselves unlimited CI Points and cash
- **Status (8 Dec 2026): FIXED.** `earn-points` and `earn-cashback` removed from the user API (`routes/wallet.routes.ts`). Credits now come only from server events (Setu webhook, `reward.credit` job). No client used these routes.
- **Severity:** CRITICAL.
- **CVSS 4.0:** about 9.0 (PR:L).
- **Confidence:** Confirmed. I verified this personally.
- **Affected:**
  - `src/routes/wallet.routes.ts:23,26`.
  - `src/controllers/wallet.controller.ts:98-130` (`earnPoints`) and `:146-170` (`earnCashback`).
- **Evidence:**
  - `points: z.number().int().positive()` and `tx_type` (which includes `EARN_ADMIN`) are passed straight to `walletService.creditPoints(req.user.id, points, …)`.
  - The client also picks `idempotency_key`. Sending `EARN_BBPS:<orderId>` blocks the genuine BBPS reward for that order.
- **Exploit:** `POST /api/wallet/earn-points {"points":6000000}` credits ₹10,00,000 worth of points. Cash can then be pulled out with `/wallet/withdraw`.
- **Fix:**
  - Remove `earn-points` and `earn-cashback` from the user API.
  - Credits may come only from server events (Setu webhook, verified orders, referral job) with server-derived idempotency keys.
  - Any manual credit belongs behind admin auth, with an audit log.
- **Verify:** both routes return 404 or 403 for a user token.

### FIN-003: Forgeable authentication: hard-coded fallback secrets and non-production bypasses
- **Status (8 Dec 2026): PARTLY FIXED.** The Razorpay webhook secret default is removed (`config/env.ts`, `razorpayRoute.service.ts`). **Still open:** JWT fallback secrets, decode-without-verify, dev tokens, the admin password skip and the seller auto-create. Rotate the leaked Razorpay webhook secret.
- **Severity:**
  - CRITICAL if production runs with a missing env var or `NODE_ENV` not exactly `production`.
  - HIGH otherwise, because staging holds real accounts.
- **Confidence:**
  - The code is confirmed.
  - The production environment is not verified.
- **Affected:**
  - `src/config/env.ts:19-21,52`: `jwtUserSecret … || "dev_user_secret"`, `jwtSecret … || "dev_secret"`, and a seller secret with the same fallback pattern. The Razorpay webhook secret has a literal default (redacted). It sits in git history and must be rotated.
  - `src/utils/jwt.ts:58-61,78-83,92-97,107-133`: falls back to `jwt.decode()` without checking the signature, and accepts the literal tokens `dev-bypass-jwt-token` and `dev-local-jwt-token`.
  - `src/middleware/auth.middleware.ts:263-273,341`: tokens containing "bypass", starting with "dev-", or longer than 5 characters are accepted outside production.
  - `src/controllers/admin-auth.controller.ts:22-34`: `passwordOk = !config.isProduction || bcrypt…`. A bootstrap admin with fixed credentials exists.
  - `src/services/razorpay.service.ts:82-88`: `mock_signature_valid` and `order_dev_` / `pay_dev_` ids pass outside production.
  - `src/middleware/auth.middleware.ts:24-37`: any valid seller token with an unknown `sub` auto-creates a Seller with role ADMIN.
- **Fix:**
  - Throw at boot if any secret is missing.
  - Use separate user, seller and admin secrets, and rotate all of them.
  - Delete every decode-without-verify path, dev token and password skip.
  - Gate mocks on an explicit flag that is off by default, not on `!isProduction`.
  - Remove seller auto-creation.
- **Verify:** start the server with `JWT_SECRET` unset → it refuses to boot. A token with an altered signature → 401 in every environment.

### FIN-004: Card-OTP checkout fulfils orders with no payment
- **Status (8 Dec 2026): FIXED (production).** In production, `verify-card-otp` fulfils only after `razorpayService.fetchVerifiedPayment` confirms a captured or authorized INR payment for the order; it uses the captured amount. `pay-with-card` only uses a saved card owned by the logged-in user. The simulated 3DS flow still works outside production.
- **Severity:** CRITICAL.
- **Confidence:** Confirmed. I verified this personally.
- **Affected:** `src/controllers/payment.controller.ts:~717-770` (`verifyCardOtp`). Route: `POST /api/payment/verify-card-otp` (no auth middleware). The rewards twin is `POST /api/rewards/verify-card-otp` (`verifyCardOtpForRewards`). Its body was not reviewed, but it should be checked for the same issue.
- **Evidence:**
  - The only check is the OTP length (4–8).
  - It then generates its own signature and calls `executeOrderFulfillmentPipeline`.
  - There is no Razorpay fetch, no `captured` check and no production guard.
- **Exploit:** send arbitrary `order_id`, `payment_id`, `otp:"1234"` and `items` → mall orders and seller settlements are created, and Route transfers are attempted.
- **Fix:** delete this flow, or fetch the payment from Razorpay and require all of: `status==="captured"`, the order ID matches, the amount matches, and the currency is INR.

### FIN-005: Hubble voucher wallet is an unauthenticated in-memory mock (100,000 coins per user)
- **Status (8 Dec 2026): OPEN — deferred.** Hubble integration is still in testing; skipped by the product owner. Must be fixed before Hubble goes live.
- **Severity:** CRITICAL if Hubble calls these endpoints in production.
- **Confidence:** Confirmed code. Wiring not verified.
- **Affected:**
  - `src/routes/hubble.routes.ts`: no auth.
  - `src/controllers/hubble.controller.ts:~70-200`: `userBalances[userId] ?? 100000.0`.
- **Exploit:** every user can redeem about ₹16,667 of vouchers. Anyone can call `/debit` and `/reverse` for any `userId`.
- **Fix:**
  - Authenticate Hubble callbacks with HMAC or a shared secret plus an IP allowlist.
  - Back the balance with `UserWallet` through `walletService`, at 6 points = ₹1, with idempotency key `HUBBLE:<referenceId>`.
  - Reverse only debits that exist in the ledger.

### FIN-006: Free Hubble gift-card orders
- **Status (8 Dec 2026): OPEN — deferred.** Hubble integration is still in testing; skipped by the product owner. Must be fixed before Hubble goes live.
- **Severity:** CRITICAL when live Hubble credentials are configured.
- **Confidence:** Confirmed code.
- **Affected:** `hubble.controller.ts:~288-330`. Route: `POST /api/hubble/orders` (no auth).
- **Exploit:** places real vouchers, paid from the partner wallet, with no points debit.
- **Fix:**
  - Require user auth.
  - Take the price from the server catalogue.
  - Atomically debit `value × qty × 6` points before placing the order, and refund the points if the order fails.

### FIN-007: Mall order and payout amounts are taken from the client
- **Status (8 Dec 2026): FIXED.** `verify-payment` fetches the payment from Razorpay and requires a matching order, INR and captured/authorized status. The captured amount drives orders and rewards; items that reference a real product use the database price. The pipeline refuses carts worth more than the paid amount (₹1 rounding tolerance), so seller settlements can no longer be inflated.
- **Severity:** CRITICAL.
- **Confidence:** Confirmed.
- **Affected:** `payment.controller.ts:148-205` (`verifyPayment`, uses the body `amount`) and `:355` (`itemPrice = Number(item.price)`). Also `/payment/create-order` (arbitrary amount).
- **Exploit:** pay ₹1, submit `items:[{price:50000}]`. Order totals, settlement `netPayable` and Route transfer amounts are all computed from that price.
- **Fix:**
  - Price items from the `Product` table.
  - Create the Razorpay order server-side and store it against the user and amount.
  - In verify, fetch the payment and match `amount`, `currency`, `status` and `order_id`.

### FIN-008: Rewards redemption: replayable, trusts the client, legacy 100,000-point balance
- **Status (8 Dec 2026): FIXED.** Rewards routes require a user JWT. The balance comes from the real `UserWallet`. Points are priced on the server from the product table at **6 CI Points = ₹1** (`RewardsCalcService.calculateCouponPointsRequired`, added as AGENTS.md requires). The wallet debit happens **before** fulfilment, fails closed, and uses idempotency key `REDEEM_REWARD:<razorpay_order_id>`, so a replay is rejected. In production, confirm requires a real payment that covers the fee and whose server-set order notes match the user and product. `User.ciPoints` now defaults to 0 (migration `20261208100100`). The simulated card flow is disabled in production.
- **Severity:** CRITICAL.
- **Confidence:** Confirmed.
- **Affected:**
  - `src/controllers/rewards.controller.ts:~109,140-180,233-300,455-560`.
  - `prisma/schema.prisma:587` (`User.ciPoints Int @default(100000)`).
- **Evidence:**
  - The router uses optional auth.
  - The balance is looked up by a `phone` from the request body, and defaults to 100,000.
  - `pointsRequired` defaults to `productValue`, which is 1:1. **This violates the 6 points = ₹1 invariant.**
  - `points_burned` and `product_value` come from the client.
  - Nothing records that a `razorpay_payment_id` has been used.
  - A failed `UserWallet` debit is swallowed.
- **Exploit:** pay the ₹11.79 fee once, then replay `confirm-redemption` N times. Each replay creates an order and a treasury-funded seller transfer.
- **Fix:**
  - Require auth.
  - Persist the redemption at initiate time, keyed by the Razorpay order, with points from the catalogue (`RewardsCalcService.calculateCouponPointsRequired`, 6/₹).
  - Add a unique `paymentId`.
  - Debit the wallet in the same transaction, and fail closed.
  - Drop `User.ciPoints`, or set its default to 0.

### FIN-009: Razorpay Route webhook accepts unsigned events; disbursement endpoints are unauthenticated
- **Status (8 Dec 2026): FIXED.** The webhook requires a signature header, a configured secret and the raw body, otherwise 401/503. There is no fallback secret. Duplicate events are dropped by `x-razorpay-event-id` (new `WebhookEvent` table, migration `20261208100000`). `disburse`, `process-eligible*` and `create-account` are now **admin only**.
- **Severity:** CRITICAL.
- **Confidence:** Confirmed reachability. Downstream effect partly suspected.
- **Affected:**
  - `src/controllers/razorpay-route.controller.ts:17-27`: `if (signature && secret) verify`, so a request with no signature header is processed.
  - `src/routes/razorpay-route.routes.ts:15-22`: `disburse/:id` (with body `forceEarlyRelease`), `process-eligible*` and `create-account` (with body `sellerId`), all mounted before seller auth (`routes/index.ts:79-80`).
- **Exploit:**
  - Forge `settlement.processed` → a seller's ON_HOLD settlements are marked PAID with an attacker-chosen UTR.
  - Trigger early disbursement.
  - Create linked accounts for any seller.
- **Fix:**
  - Require the signature header and a configured secret, with no default.
  - Verify against the raw body only.
  - Remove duplicate events using `x-razorpay-event-id` under a unique constraint.
  - Put disbursement and account endpoints behind admin auth.

### FIN-010: Anyone can read or delete every user's saved address
- **Status (8 Dec 2026): FIXED.** All address routes require a user JWT. Every read, update and delete is scoped to `req.user.id`, plus older unlinked rows matching the user's own phone from the database. Query `userId`/`phone` are ignored. New addresses are linked to the user.
- **Severity:** CRITICAL (bulk personal-data exposure).
- **Confidence:** Confirmed. I verified this personally.
- **Affected:**
  - `src/controllers/user-address.controller.ts:25-37`: `whereClause = userId ? … : (phone ? {phone} : {})` runs `findMany({})`, which returns every user's address.
  - Lines 154-158: delete by `id` with no owner check.
  - The routes have no auth.
- **Exploit:** `GET /api/user/addresses` returns all users' names, phones and addresses.
- **Fix:** `requireUserAuth`, and scope every query and delete to `req.user.id`. Ignore any query `userId` or `phone`.

---

## E. Frontend Security Findings (mobile and web)

| ID | Finding | Sev | Evidence | Fix |
|---|---|---|---|---|
| FIN-020 | Auth JWT, profile, cards and wallet cached in plaintext AsyncStorage | Medium | `src/context/AuthContext.tsx:129-130`, `CardContext.tsx:237`, `WalletContext.tsx:200` | Move to `expo-secure-store` |
| FIN-021 | `cikka_open_external` opens any URL or intent sent by the WebView page; no scheme allowlist, so it can launch `upi://` with an attacker's VPA | Medium | `src/screens/BillpayWebviewScreen.tsx:~2634`, `openExternally` | Allowlist schemes and check against Setu hosts; reuse `shouldOpenExternally` |
| FIN-022 | WebView messages trusted without an origin check; drives the success UI, local receipts and card balance | Medium | `BillpayWebviewScreen.tsx` `onMessage` | Check `nativeEvent.url` is a Setu host; keep the server authoritative (BBPS rewards already credit only from the webhook) |
| FIN-023 | `usesCleartextTraffic: true`, Android `allowBackup` defaults to true, no certificate pinning | Medium | `app.json:96` | Disable both in production; consider pinning |
| FIN-024 | `originWhitelist={['*']}` on the Setu WebView | Low | `BillpayWebviewScreen.tsx:~2890` | Restrict to Setu origins |
| FIN-025 | Manual escaping of `autoPayAmount` in injected JS | Low | `BillpayWebviewScreen.tsx:~2118` | Use `JSON.stringify`; validate as a number |
| FIN-026 | No screenshot protection, root detection or Play Integrity | Low | absence (grep) | `expo-screen-capture` on OTP and card screens |
| FIN-027 | Admin and seller tokens in `localStorage`; admin "access code" gate is client-side only | Medium | `cikka-fe/src/components/admin/AdminAccessCodeGate.tsx:13,43`, `src/api/http.ts:9` | httpOnly cookies; enforce on the server (it is enforced on `/admin/*`) |
| FIN-028 | `dangerouslySetInnerHTML` renders email HTML in the admin panel | Low | `cikka-fe/src/pages/admin/ResendEmailPage.tsx:388` | Sandboxed iframe or DOMPurify |

**Positive findings:**

- No server secrets in client code. Only the publishable `EXPO_PUBLIC_RAZORPAY_KEY_ID` is present.
- `.env` files are not committed.
- No source maps in `dist/`.
- `transform-remove-console` strips logs in production builds.
- Logout clears the token and user keys.

---

## F–H. Backend, API, Authentication & Authorization Findings (beyond Section D)

| ID | Finding | Sev | Evidence | Fix |
|---|---|---|---|---|
| FIN-030 | Saved-card IDOR: list, use or delete anyone's cards; hard-coded default phone | High | `src/controllers/cards.controller.ts:10-13` (`req.query.userId`, default phone redacted), `:90-95`; `razorpayToken.service.ts:176` (delete by id only) | Require auth; scope to `req.user.id` |
| FIN-031 | Seller product IDOR: edit or delete another seller's product (delete also wipes its order items); possible mass assignment | High | `src/controllers/products.controller.ts:174,290-298` (`where:{id}`) | Add `sellerId` to every query; allowlist fields |
| FIN-032 | Rewards balance readable for any `?phone=` | Medium | `rewards.controller.ts:109` | Auth; use the token's identity |
| FIN-033 | Public `POST /orders/create` and returns ("Postman testing"); `sellerId` from the body | Medium | `routes/index.ts:94-104`, `orders.controller.ts:115` | Remove or authenticate |
| FIN-034 | Shipway management and webhook routes unauthenticated (dispatch, labels, webhook add/delete) | Medium | `routes/shipway.routes.ts:23-56` | Admin auth; verify webhook token |
| FIN-035 | CORS allows every origin with credentials (the allow-list falls through to `callback(null,true)`) | Medium (auth uses Bearer headers, which limits impact) | `src/app.ts:18-38` (verified) | Exact origin allowlist; reject the rest |
| FIN-036 | No rate limiting or helmet; 50 MB JSON/form limit; raw body kept for every request | Medium | `app.ts:38-44` | `express-rate-limit` on auth, OTP and payment routes; helmet; 1 MB default; raw body on webhook routes only |
| FIN-037 | Weak token-type separation; 7-day tokens with no refresh or revocation | Low | `utils/jwt.ts:150`, `env.ts:22` | Separate secrets and `aud`; short access token plus rotating refresh token; server-side revocation list |
| FIN-038 | Auth middleware returns raw `err.message` to the client | Low | `auth.middleware.ts` | Return a generic 401 |
| FIN-039 | Seller/admin OTP has no attempt counter; non-production accepts codes 1234/1111/111111/482910 | Medium | `services/auth.service.ts:26-27` | Attempt limits; remove the bypass |

---

## I–J. Payment, Transaction & Card-Data Findings (beyond Section D)

| ID | Finding | Sev | Notes |
|---|---|---|---|
| FIN-040 | Wallet credit/debit concurrency is safe (version-guarded `updateMany`), but a concurrent duplicate surfaces as an error (P2002, HTTP 500) instead of returning the existing result; the upsert creates phantom User rows | Low-Med | `wallet.service.ts:209-252`. Catch P2002 and P2025 |
| FIN-041 | BBPS refund reversal is skipped silently when points were already spent, so the user keeps a net positive balance | Low-Med | Record a negative balance or recover the points |
| FIN-042 | Setu webhook uses a static shared API key (no HMAC over the body, no timestamp) | Low | Rotate the key; IP allowlist; ask Setu for signed payloads |
| FIN-043 | `redirectTo` from the client is passed to the Setu session (possible open redirect) | Low | Allowlist values |
| FIN-044 | Settlement cron (`0 0 * * *`) and return-SLA cron (every 15 min) have no distributed lock, so running more than one instance can pay out twice | Medium | Postgres advisory lock or a single worker; set status atomically with `updateMany where status=PENDING` |
| FIN-045 | Fees computed with JavaScript floating-point numbers | Low | Compute in paise integers |

**Card data:**

- Only the Razorpay token, last4, network, expiry and cardholder name are stored.
- No full card number and no CVV are stored or logged. This is consistent with RBI card-on-file tokenisation and points to a minimal PCI DSS scope (likely SAQ-A, confirm with Razorpay's attestation).
- Expiry plus name plus last4 is still sensitive. FIN-030 exposes it.

**BBPS (positive findings):**

- The webhook key is compared in constant time.
- `dedupeKey` is unique.
- Status moves forward only.
- Rewards are credited idempotently, and only on `bill_payment_success`.
- History and session-status endpoints are scoped by `userId`.

---

## K. Database Security Findings

| ID | Finding | Sev | Evidence |
|---|---|---|---|
| FIN-050 | PAN, Aadhaar, bank account number, IFSC and GSTIN stored in plaintext; raw KYC provider responses cached as JSON | High | `prisma/schema.prisma:197,210,211,219-220,582,811,834,195,199`. (`BankAccountVerificationRecord` correctly stores a masked value plus a hash.) |
| FIN-051 | `User.ciPoints @default(100000)` (legacy) | Medium | `schema.prisma:587` |
| FIN-052 | Schema comment says "1 point = ₹1" | Low | `schema.prisma:1059`. Contradicts the AGENTS.md rule of 6 points = ₹1. Fix the comment |
| FIN-053 | No soft delete, no account deletion, no audit-log model | Medium | Needed for the DPDP Act and for auditing admin actions |

Money types are sound: `Decimal(10,2)` and integer paise/points. Idempotency unique keys exist (`setuOrderId`, `dedupeKey`, `LoyaltyLedger.idempotencyKey`, `razorpayTransferId`).

**Fix:**

- Encrypt sensitive fields at the application level, with keys in a key-management service. Alternatively, store a masked value plus a hash.
- Full Aadhaar numbers require an Aadhaar Data Vault.
- Add `deletedAt` and a deletion workflow.
- Add an `AuditLog` model.

---

## L. Third-Party Integration Findings

| Integration | Status |
|---|---|
| Setu BBPS | Good (see I–J). Shared key only |
| Razorpay Checkout | Verifies the signature, but the amount comes from the client (FIN-007) and there is a dev mock bypass (FIN-003) |
| Razorpay Route | Unsigned webhook and unauthenticated disbursement (FIN-009) |
| Hubble | Mock wallet and unauthenticated order placement (FIN-005, FIN-006) |
| MSG91 OTP | Production OTP codes and full phone numbers logged (FIN-060); bypass numbers (FIN-001) |
| InstantPay KYC | Full PAN and Aadhaar results logged (FIN-060) |
| Shipway | Unauthenticated (FIN-034) |
| Resend | Inbound-email webhook signature not verified in this review |

---

## M. Infrastructure & DevOps Findings

| ID | Finding | Sev | Evidence |
|---|---|---|---|
| FIN-060 | Logs contain live OTP codes, full phone numbers, PAN and Aadhaar results; unstructured `morgan('dev')`; no retention | High | `src/external/otp/otp.real.ts:94,102,176,208`; `services/instantpay.service.ts:46`; `instantpay.real.ts:657` |
| FIN-061 | Uploads served publicly with no auth (`express.static('/uploads')`, `GET /files/*`); SVG allowed (stored XSS); file type taken from the client-supplied MIME type | High | `app.ts:56-57`, `routes/files.routes.ts:6-8`, `upload.middleware.ts:23` |
| FIN-062 | Upload test files committed to git | Low | Root `uploads/` (7 files; they look like test fixtures) |
| FIN-063 | docker-compose: dev Postgres password and port 5433 published | Low | `docker-compose.yml:17` |
| FIN-064 | `trust proxy` not set (breaks IP-based rate limiting behind a load balancer) | Low | `app.ts` |

**Positive findings:**

- The Dockerfile is multi-stage, runs as non-root (`USER cikka`) and bakes in no secrets.
- `/health` exposes nothing sensitive.
- There is no Swagger, debug or seed route.
- File keys are protected against path traversal (`isSafeKey`).

---

## N. Business Logic Abuse Cases

| Workflow | Abuse | Root cause |
|---|---|---|
| Login | Take over any phone number | FIN-001 |
| Earn points | Self-credit, or block real BBPS rewards with a chosen idempotency key | FIN-002 |
| Redeem vouchers | Free vouchers, 100k mock balance, replayed redemptions | FIN-005, 006, 008 |
| Mall checkout | Free orders (card-OTP path), inflated item prices | FIN-004, 007 |
| Seller payouts | Forged settlement webhook, forced early release, inflated `netPayable` | FIN-007, 009 |
| Data harvesting | Dump all addresses; harvest card metadata | FIN-010, 030 |
| Referral | `EARN_REFERRAL` is client-callable through FIN-002; no server-side referral logic found | FIN-002 |
| OTP bombing / brute force | No rate limits | FIN-036 |

---

## O. Functional & Reliability Issues

- In-memory OTP store and in-memory Hubble balances: lost on restart, and they break with more than one instance.
- Crons have no locks (FIN-044).
- Wallet duplicate-credit races return a 500 instead of the duplicate (FIN-040).
- The swallowed `UserWallet` debit failure in redemption leaves the ledger and orders out of sync.
- A 1:1 points default in redemption contradicts the 6:1 rule (FIN-008).
- Client-side items found during this session:
  - Fast payment-success confirmation depends on Setu's webhook carrying the `sessionId` (unverified).
  - The backend has not been redeployed with the new `/bbps/session/:id/status` route.

---

## P. Regulatory & Compliance Gaps (applicability; confirm with legal)

The business model looks like a technology platform working through regulated partners: Setu as the BBPS agent institution, Razorpay as the payment aggregator, InstantPay for KYC. Cikka does not appear to hold funds as a regulated entity. **However, cash withdrawal from the wallet (`/wallet/withdraw`) may look like a prepaid instrument (PPI) and needs legal review.**

| Regime | Applies? | Gaps |
|---|---|---|
| DPDP Act 2023 | Yes (Cikka is a data fiduciary) | No consent records, deletion workflow, retention policy or breach-notification process; plaintext PAN and Aadhaar |
| CERT-In Directions 2022 | Likely | 180-day log retention in India, 6-hour incident reporting and NTP sync: none evident |
| PCI DSS | Limited (tokenised); likely SAQ-A | Confirm no card numbers transit Cikka systems; keep Razorpay's attestation on file |
| RBI card-on-file tokenisation | Via Razorpay | Storing the token and last4 is OK; review whether keeping expiry and name is allowed |
| BBPS / NPCI | Via Setu's agreement | Complaint handling, transaction reference numbers, reconciliation |
| RBI payment aggregator rules (Route) | Via Razorpay | Seller KYB retention under the contract |
| UIDAI Aadhaar rules | If full Aadhaar is stored | Aadhaar Data Vault required |
| PPI rules (RBI) | **Needs confirmation** | Cash wallet with withdrawal |

---

## Q. Dependency Vulnerability Report

`npm audit --omit=dev` (backend): **19 vulnerabilities: 2 critical, 9 high, 8 moderate.**

- **Critical:** `proxy-addr` (≤2.0.7) and `cross-spawn` (7.0.0–7.1.0).
- **High:** `multer` (≤2.4.0), `body-parser` (≤1.20.8), `follow-redirects`, `prisma` and `@prisma/config`, `zod` (<4.6.6), `mysql2`, `effect`, `deepmerge-ts`.
- Whether each one is actually reachable was not assessed.

The mobile app (`pnpm-lock.yaml`) and the web apps were not audited. Run `pnpm audit --prod`.

---

## R. Remediation Roadmap

### P0: Immediate (before any further production traffic)

| # | Issue | Change | Verify |
|---|---|---|---|
| 1 | FIN-001 OTP bypass | Real OTPs (random, hashed, expiring); remove bypass lists; attempt and rate limits; don't return the OTP | Any wrong code → 401 |
| 2 | FIN-002 self-credit | Delete `/wallet/earn-points` and `/earn-cashback` from the user API | 404 for user tokens |
| 3 | FIN-003 forgeable auth | Fail at boot on missing secrets; remove decode, dev tokens, the admin password skip and mock signatures; rotate the JWT and Razorpay webhook secrets | Tampered JWT → 401 in every environment |
| 4 | FIN-004 card-OTP fulfilment | Remove, or verify `captured` with Razorpay | A fake `payment_id` is rejected |
| 5 | FIN-005, 006 Hubble | Authenticate callbacks; back with `UserWallet`; authenticate and price-check orders | Anonymous call → 401 |
| 6 | FIN-009 Route | Require the signature; admin-only disburse and create-account endpoints | Unsigned webhook → 401 |
| 7 | FIN-010 addresses | `requireUserAuth`; scope by `req.user.id` | `GET` without auth → 401 |
| 8 | Ops | Audit the ledger for abnormal `EARN_*` credits, withdrawals, Hubble orders and settlements already made through these holes | Reconciliation report |

### P1: Urgent (before release)

| # | Issue | Change |
|---|---|---|
| 1 | FIN-007 | Server-side pricing; match the Razorpay amount and currency |
| 2 | FIN-008 | Rebuild redemption: authenticated, server-side points at 6/₹, unique `paymentId`, atomic debit; drop `User.ciPoints` |
| 3 | FIN-030, FIN-031 | Ownership checks on cards and products |
| 4 | FIN-060 | Redacting structured logger; stop logging OTPs, PAN and Aadhaar |
| 5 | FIN-061 | Authenticated or signed-URL file access; block SVG; check actual file bytes |
| 6 | FIN-050 | Encrypt or mask PAN, Aadhaar and bank fields; plan the migration |
| 7 | FIN-035, FIN-036 | Exact CORS allowlist, helmet, rate limits, 1 MB body limit |
| 8 | Deps | `npm audit fix`; upgrade express, multer, body-parser and zod |

### P2: Important

- FIN-033, FIN-034: remove or authenticate test and Shipway routes.
- FIN-044: cron locks.
- FIN-040, FIN-041: wallet edge cases.
- FIN-020 to FIN-023: secure-store, WebView message and URL allowlists, cleartext and backups off.
- FIN-027: cookie sessions for the web apps.
- FIN-053: audit log and account deletion.
- Compliance gaps listed in Section P.

### P3: Hardening

- FIN-024 to FIN-026, FIN-028, FIN-037, FIN-038, FIN-042, FIN-043, FIN-045, FIN-062 to FIN-064.
- Certificate pinning.
- Play Integrity.
- Short-lived tokens with refresh rotation.

---

## S. Final Production Readiness Assessment

**NOT SAFE FOR PRODUCTION.**

Anonymous or low-privilege attackers can take over any account (FIN-001), mint unlimited points and cash (FIN-002), obtain goods and vouchers without paying (FIN-004 to FIN-008), corrupt seller payouts (FIN-009) and harvest all users' addresses (FIN-010). Each is a direct, low-effort path to money or data.

After the P0 and P1 fixes, with the BBPS core already sound, the platform could reasonably reach **"Conditionally production ready"** pending a re-test.

### Not inspected or not verified

- Production environment values (`NODE_ENV`, secrets, `HUBBLE_MOCK_MODE`) and the infrastructure under `cikka-backend/infra/` (TLS, network, IAM).
- Bodies of: `verifyCardOtpForRewards`, the Shipway, digilocker and InstantPay controllers, `settlementCalculator`, `returns.controller`, and Razorpay Route disbursement internals.
- `payWithCard` card ownership; the mall order status-transition matrix; whether zod strips unknown keys in `updateProductSchema`.
- Signature verification on the Resend inbound-email webhook.
- Whether seller KYB documents use the public storage path.
- Whether Hubble is actually configured to call `/api/hubble/*`.
- Mobile and web dependency audits; deep-link handlers beyond `/invite`; `eas.json` environment blocks.
- **No dynamic testing** (ZAP, Burp) was performed. All findings come from static code reading. FIN-001, FIN-002, FIN-004, FIN-010 and FIN-035 were each re-checked against the source by the lead auditor.


---

## T. Remediation Log (8 December 2026)

**Scope:** fixes for the items the product owner selected. Skipped by request:
- FIN-001: OTP bypass. Real OTP is disabled during testing because SMS costs money.
- FIN-005 and FIN-006: Hubble, still in testing.

**Verification:**
- `tsc --noEmit` is clean for the backend (apart from the pre-existing missing `@aws-sdk` types) and for the mobile app.
- Backend unit tests: 187 pass and 13 fail. **These are exactly the 13 failures present at the last commit** (InstantPay validation messages, the seller JWT dev secret, admin login), so the changes introduce no new failures.
- One test was updated to match the new rule: SVG is no longer an allowed image type.
- No live payment, webhook or database was exercised.

### Fixed

| Finding | Change | Files |
|---|---|---|
| FIN-010 Address exposure | User JWT on every address route; owner-scoped read, update and delete; request `userId`/`phone` ignored | `routes/user-address.routes.ts`, `controllers/user-address.controller.ts` |
| FIN-030 Saved-card IDOR | User JWT required; list, save and delete scoped to the user (plus their own DB phone for older rows); delete checks the owner and returns 404; hard-coded default phone removed | `routes/cards.routes.ts`, `controllers/cards.controller.ts`, `services/razorpayToken.service.ts` |
| FIN-061 Public uploads | `/files/*` and `/uploads/*` serve only the public image folders (`images`, `products`, `logos`, `avatars`); everything else returns 404. `nosniff` and a sandbox CSP on static files. SVG removed from allowed types. The real image type is checked from the file's bytes (JPEG/PNG/WebP/GIF) instead of trusting the uploader's MIME type | `controllers/files.controller.ts`, `middleware/upload.middleware.ts`, `app.ts` |
| FIN-050 Plaintext KYC | AES-256-GCM field encryption through a Prisma client extension. Encrypted on write: `panNumber` (User, SellerOnboarding), `signatoryPersonalPan`, `signatoryAadhaar`, `bankAccountNumber`, `PanVerificationRecord.pan`, and the JSON fields `panData`, `bankData`, `rawResponse`. Decrypted on read, including nested includes. Existing plaintext rows still read correctly. Tampered ciphertext is rejected | `utils/fieldEncryption.ts`, `config/prisma.ts`, `scripts/encrypt-existing-kyc.ts` |
| FIN-007 Client prices | Payment fetched from Razorpay (order match, INR, captured/authorized); captured amount is authoritative; database price for catalogue items; cart may not exceed the paid amount | `services/razorpay.service.ts` (`fetchVerifiedPayment`), `controllers/payment.controller.ts` |
| FIN-004 Card-OTP fulfilment | Production fulfils only for a verified real payment; card must be owned by the user | `controllers/payment.controller.ts` |
| FIN-008 Redemption | Server pricing at 6 pts/₹; wallet-only balance; debit before fulfilment (fails closed, idempotent per Razorpay order, so no replay); production checks payment and order notes; legacy 100k default removed; simulated card flow off in production | `controllers/rewards.controller.ts`, `routes/rewards.routes.ts`, `services/rewardsCalc.service.ts`, `services/razorpay.service.ts` (`fetchOrderNotes`), `prisma/schema.prisma`, app `RewardCheckoutScreen.tsx` (now sends `product_id`) |
| FIN-009 Route webhook and disbursement | Mandatory HMAC signature on the raw body; no default secret; duplicate events dropped via `WebhookEvent`; admin-only disburse, process and create-account | `controllers/razorpay-route.controller.ts`, `routes/razorpay-route.routes.ts`, `services/razorpayRoute.service.ts`, `config/env.ts` |
| FIN-034 Shipway | Webhook needs the shared `SHIPWAY_WEBHOOK_TOKEN` (`?token=` or `x-shipway-token`, constant-time compare); seller operations need a seller JWT; tracking, rates, carriers and pincode need any JWT; webhook add/delete is admin only | `routes/shipway.routes.ts` |
| FIN-002 Self-credit (client as authority) | User earn endpoints removed | `routes/wallet.routes.ts` |
| FIN-021 and FIN-022 WebView boundary | Messages accepted only from `https://*.setu.co` pages; external URLs limited to an allowlist of schemes (https, upi, phonepe, gpay, tez, paytmmp, paytm, bhim, credpay, tel, mailto, market), so the app's own deep links, `file:`, `content:` and `http:` are blocked | app `src/utils/billpayUrl.ts`, `src/screens/BillpayWebviewScreen.tsx` |
| FIN-052 Ratio comment | Schema comment corrected to 6 CI Points = ₹1; `RewardsCalcService.CI_POINTS_PER_RUPEE = 6` and `calculateCouponPointsRequired` added (they were documented in AGENTS.md but missing) | `prisma/schema.prisma`, `services/rewardsCalc.service.ts` |

### Deployment steps required

1. **Set new environment variables** (documented in `.env.prod.example`):
   - `FIELD_ENCRYPTION_KEY`: base64 of 32 random bytes. **The server refuses to start in production without it.** Store it in a secrets manager; losing it makes the encrypted KYC data unreadable.
   - `RAZORPAY_WEBHOOK_SECRET`: **rotate it**, because the old default is in git history.
   - `SHIPWAY_WEBHOOK_TOKEN`: then re-register the Shipway webhook URL as `…/api/shipway/webhook?token=<value>`.
2. **Run migrations:** `20261208100000_add_webhook_events` and `20261208100100_user_cipoints_default_zero`.
3. **Encrypt existing rows** once: `npx tsx src/scripts/encrypt-existing-kyc.ts`. It is safe to re-run.
4. **Ship the mobile app update.** `RewardCheckoutScreen` must send `product_id`, or rewards confirmation fails with "productId is required".
5. **Check admin tooling.** Razorpay Route disbursement, process-eligible and create-account now need an admin token; nothing in the current frontends called them.

### Behaviour changes to note

- Rewards points are now **6 CI Points = ₹1 of product value**, computed on the server. Previously the client could send any number, and the server default was 1:1.
- The seller-onboarding lookup that matched an exact Aadhaar number no longer matches on Aadhaar, because encrypted values can't be compared. It still matches on the seller's phone or email.
- Mall orders whose cart total exceeds the captured payment are rejected (₹1 tolerance).
- `pay-with-card` for rewards returns 501 in production. Use the initiate-redemption → Razorpay Checkout → confirm-redemption flow.

### Still open (not in this round)

- **FIN-001** (accepted during testing) and **FIN-005/006** (deferred).
- **FIN-003** (JWT fallbacks and dev bypasses).
- **FIN-031** (seller product IDOR), **FIN-033** (public test order/return routes).
- **FIN-035/036** (CORS allowlist, rate limiting, helmet, body limits).
- **FIN-044** (cron locks).
- **FIN-060** (PII in logs).
- **FIN-020/023** (secure-store, cleartext traffic, `allowBackup`).
- **FIN-027/028** (web admin token storage, HTML preview).
- The dependency upgrades in Section Q.
