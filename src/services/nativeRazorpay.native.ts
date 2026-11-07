import Constants, { ExecutionEnvironment } from 'expo-constants';
import { NativeModules, TurboModuleRegistry } from 'react-native';

/**
 * iOS / Android: the native Razorpay Checkout SDK (react-native-razorpay), when it is linked.
 *
 * The package only works in a development / production build made with `npx expo prebuild` or
 * EAS Build. In Expo Go (and any binary built before the package was added) its native modules
 * are missing, and importing the package then throws: `new NativeEventEmitter(undefined)`
 * on iOS. So we look for the native modules first and only then require the package, inside a
 * try/catch. Callers fall back to the WebView checkout when this returns null.
 */
export interface NativeRazorpayCheckout {
  open(options: Record<string, any>): Promise<any>;
}

let cached: NativeRazorpayCheckout | null | undefined;

const findNativeModule = (name: string): unknown => {
  try {
    const turbo = (TurboModuleRegistry as unknown as { get?: (n: string) => unknown }).get?.(name);
    if (turbo) return turbo;
  } catch {
    // fall through to the legacy bridge
  }
  return (NativeModules as Record<string, unknown>)[name] ?? null;
};

export const getNativeRazorpay = (): NativeRazorpayCheckout | null => {
  if (cached !== undefined) return cached;
  cached = null;
  try {
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return cached; // Expo Go
    if (!findNativeModule('RNRazorpayCheckout') || !findNativeModule('RazorpayEventEmitter')) return cached;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-razorpay');
    const checkout = (mod?.default ?? mod) as NativeRazorpayCheckout | undefined;
    if (checkout && typeof checkout.open === 'function') cached = checkout;
  } catch (err) {
    console.warn('[Razorpay] Native Checkout unavailable, using the in-app web checkout:', (err as Error)?.message);
    cached = null;
  }
  return cached;
};
