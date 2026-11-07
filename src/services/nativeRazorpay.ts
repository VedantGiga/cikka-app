/**
 * Web / default build: there is no native Razorpay SDK here. Checkout runs with checkout.js
 * (see RazorpayModal). The iOS/Android implementation is in nativeRazorpay.native.ts.
 */
export interface NativeRazorpayCheckout {
  open(options: Record<string, any>): Promise<any>;
}

export const getNativeRazorpay = (): NativeRazorpayCheckout | null => null;
