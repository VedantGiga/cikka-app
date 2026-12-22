# Login OTP auto-fill

iPhone: nothing to do. The OTP box uses `textContentType="oneTimeCode"`, so iOS offers the code above the keyboard.

Android: `src/hooks/useSmsOtpAutofill.ts` uses Google's SMS Retriever (package `react-native-otp-verify`).
No SMS permission is needed. It only works when the SMS **ends with this build's app hash**.

## One-time setup

1. **Rebuild the app** (new native module): `eas build --profile preview --platform android` (or a dev build).
   It does not work in Expo Go.
2. **Get the app hash** for each signing key:
   - Dev / preview build signed by EAS: run the app in dev mode, open the OTP screen, read the log line
     `[SMS Retriever] app hash for this build: XXXXXXXXXXX`.
   - Play Store build: Play App Signing re-signs the app, so the hash differs. Compute it from the
     **app signing key** certificate (Play Console > Setup > App signing) with Google's
     `AppSignatureHelper` / `keytool`, or install the Play build (internal testing) and read the log line.
3. **Change the SMS template** in MSG91 and register it on the DLT portal (it needs approval again).
   The message must start with `<#>` and end with the hash on its own line:

   ```
   <#> ##OTP## is your Cikka verification code. Valid for 10 minutes. Do not share it.
   XXXXXXXXXXX
   ```
   Keep the template id env vars (`MSG91_TEMPLATE_ID_APP_LOGIN`, `MSG91_TEMPLATE_ID_APP_SIGNUP`) pointing at the new
   approved template. The backend needs no code change: it only sends the OTP value.
4. The hash is per signing key. Use one template per key, or one template that ends with the production
   hash (debug builds then fall back to tapping the keyboard suggestion).

Until the template is updated, behaviour is unchanged (the user types the code or taps the keyboard suggestion).
