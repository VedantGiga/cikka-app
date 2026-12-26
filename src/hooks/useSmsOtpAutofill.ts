import { useEffect } from 'react';
import { NativeModules, Platform } from 'react-native';

/**
 * Android SMS Retriever auto-fill for the login OTP.
 *
 * Google's SMS Retriever API hands the app a message WITHOUT any SMS permission, but only when the
 * SMS ends with this app's 11-character hash (see docs/OTP_AUTOFILL.md). Messages without the hash are
 * simply ignored and the user types / taps the suggestion as before, so nothing breaks if the SMS
 * template has not been updated yet.
 *
 * No-op on iOS (the keyboard's one-time-code suggestion covers it), in Expo Go and in builds that do
 * not include the native module.
 */
// The retriever listens for 5 minutes per start: bump `restartKey` (e.g. on Resend) to listen again.
export function useSmsOtpAutofill(onCode: (code: string) => void, enabled = true, digits = 6, restartKey = 0) {
  useEffect(() => {
    if (!enabled || Platform.OS !== 'android') return;
    // Metro reports a throwing require() as a fatal red screen even inside try/catch, so check first.
    if (!NativeModules.OtpVerify) return;
    let stopped = false;
    let module: typeof import('react-native-otp-verify') | null = null;
    try {
      // Required lazily: a build without the native module must not crash the OTP screen.
      module = require('react-native-otp-verify');
    } catch {
      return;
    }
    const pattern = new RegExp(`(?<!\\d)(\\d{${digits}})(?!\\d)`);
    let subscription: { remove: () => void } | null = null;

    try {
      // The package can load in Expo Go while its native half is missing: startOtpListener then THROWS
      // synchronously (not a rejected promise), so it must be inside this try.
      module!
        .startOtpListener((message: string) => {
          if (stopped) return;
          const match = pattern.exec(String(message || ''));
          if (match) onCode(match[1]);
        })
        .then((sub) => {
          if (stopped) sub.remove();
          else subscription = sub;
        })
        .catch(() => {});
    } catch {
      return;
    }

    return () => {
      stopped = true;
      try {
        subscription?.remove();
        module?.removeListener();
      } catch {
        /* module not linked */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, digits, restartKey]);
}

/** Dev helper: prints this build's SMS Retriever hash (the value the SMS template must end with). */
export async function logSmsRetrieverHash(): Promise<string[] | null> {
  if (Platform.OS !== 'android' || !NativeModules.OtpVerify) return null;
  try {
    const { getHash } = require('react-native-otp-verify');
    const hashes: string[] = await getHash();
    console.log(`[SMS Retriever] app hash for this build: ${hashes.join(', ')}`);
    return hashes;
  } catch {
    return null;
  }
}
