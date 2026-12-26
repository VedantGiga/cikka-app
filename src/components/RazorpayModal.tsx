import React, { useEffect, useRef, useState } from 'react';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  buildCheckoutOptions,
  CheckoutSuccessResponse,
  describePaymentError,
  isNativeCheckoutCancel,
  nativeCheckoutErrorMessage,
  PAYMENT_CONFIRMING_MESSAGE,
  RazorpayOrderInfo,
  verifyPaymentWithRetry,
} from '../services/razorpayCheckout';
import { getNativeRazorpay } from '../services/nativeRazorpay';
import { CikkaIcon } from './CikkaComponents';

const getNativeWebView = () => {
  if (Platform.OS === 'web') return null;
  try {
    const RNWV = require('react-native-webview');
    return RNWV.default || RNWV.WebView || RNWV;
  } catch {
    return null;
  }
};

/** @deprecated use RazorpayOrderInfo */
export type PrecreatedRazorpayOrder = RazorpayOrderInfo;

export interface RazorpayCheckoutResult {
  payment_id: string;
  order_id: string;
  message: string;
  rawResponse?: any;
}

export interface RazorpayModalProps {
  visible: boolean;
  /**
   * The Razorpay order the backend created (create-order, pay-with-card, initiate-redemption).
   * The screen creates it, so it can handle 409 PRICE_CHANGED and other pricing errors first.
   */
  order: RazorpayOrderInfo | null;
  productName?: string;
  description?: string;
  userPhone?: string;
  userName?: string;
  userEmail?: string;
  /** Open Checkout on the card tab (saved-card payments). */
  preferCard?: boolean;
  /** Only UPI and cards (C-Cart fee). */
  upiAndCardOnly?: boolean;
  verifyEndpoint?: string;
  verifyPayloadExtra?: Record<string, any>;
  /** Skip /payment/verify-payment: the caller verifies the returned triple itself (exchange upgrade). */
  skipVerify?: boolean;
  onClose: () => void;
  onSuccess: (result: RazorpayCheckoutResult) => void;
  /** `error` is the original error (e.g. ApiError 409 refunded) when there is one. */
  onFailure: (errorMessage: string, error?: unknown) => void;
}

type CheckoutMode = 'native' | 'web' | 'webview';

/**
 * The one Razorpay Checkout entry point for Mall, saved-card and Rewards payments.
 *
 * - iOS / Android dev or store build: native Razorpay Checkout (react-native-razorpay).
 * - Expo Go, or a binary without the native module: checkout.js inside a WebView.
 * - Web: checkout.js in the page.
 *
 * Every successful payment is then verified with the backend (`verifyEndpoint`); only the
 * backend's answer counts as success. The modal UI is shown only for the WebView and while the
 * payment is being confirmed.
 */
export const RazorpayModal: React.FC<RazorpayModalProps> = (props) => {
  const {
    visible,
    order,
    productName = 'Cikka Mall',
    description = 'Order Payment',
    userPhone = '',
    userName = '',
    userEmail = '',
    preferCard = false,
    upiAndCardOnly = false,
    verifyEndpoint = '/payment/verify-payment',
    verifyPayloadExtra,
    skipVerify = false,
    onClose,
    onSuccess,
    onFailure,
  } = props;

  const [verifying, setVerifying] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const vpScaleRef = useViewportScaleRef();

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight((e.endCoordinates?.height || 0) / vpScaleRef.current);
    });
    const s2 = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);
  const [mode, setMode] = useState<CheckoutMode | null>(null);
  // Razorpay order for which Checkout has been opened (never open the same order twice)
  const openedOrderRef = useRef<string | null>(null);

  const display = { name: productName, description, userName, userEmail, userPhone, preferCard, upiAndCardOnly };
  const checkoutOptions = order?.order_id && order?.key_id ? buildCheckoutOptions(order, display) : null;

  /** Verify the Checkout result with the backend and report success/failure exactly once. */
  const finishPayment = async (response: CheckoutSuccessResponse) => {
    if (skipVerify) {
      onSuccess({
        payment_id: response.razorpay_payment_id,
        order_id: response.razorpay_order_id || order?.order_id || '',
        message: 'Payment received',
        rawResponse: response,
      });
      return;
    }
    setVerifying(true);
    setStatusText(PAYMENT_CONFIRMING_MESSAGE);
    try {
      const verifyRes = await verifyPaymentWithRetry(
        verifyEndpoint || '/payment/verify-payment',
        {
          razorpay_order_id: response.razorpay_order_id || order?.order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          ...(verifyPayloadExtra || {}),
        },
        { onProcessing: () => setStatusText(PAYMENT_CONFIRMING_MESSAGE) }
      );

      if (verifyRes && (verifyRes.success || verifyRes.verified)) {
        onSuccess({
          payment_id: response.razorpay_payment_id,
          order_id: verifyRes.order_id || response.razorpay_order_id || order?.order_id || '',
          message: verifyRes.processing
            ? 'Payment received. Your order is being placed and will appear in your orders shortly.'
            : verifyRes.message || 'Payment verified successfully',
          rawResponse: verifyRes,
        });
      } else {
        onFailure(verifyRes?.error || 'Signature verification failed');
      }
    } catch (err: any) {
      onFailure(describePaymentError(err, 'Payment verification failed'), err);
    } finally {
      setVerifying(false);
      setStatusText(null);
    }
  };

  // Launchers capture this once; keep it pointing at the latest props.
  const finishPaymentRef = useRef(finishPayment);
  finishPaymentRef.current = finishPayment;
  const callbacksRef = useRef({ onClose, onFailure });
  callbacksRef.current = { onClose, onFailure };

  useEffect(() => {
    if (!visible) {
      openedOrderRef.current = null;
      setMode(null);
      setErrorText(null);
      setStatusText(null);
      setVerifying(false);
      return;
    }
    if (!order || !checkoutOptions) {
      const msg = 'Payment could not be started. Please try again.';
      setErrorText(msg);
      callbacksRef.current.onFailure(msg);
      return;
    }
    if (openedOrderRef.current === order.order_id) return;
    openedOrderRef.current = order.order_id;
    setErrorText(null);

    if (Platform.OS === 'web') {
      setMode('web');
      launchWebRazorpay({
        options: checkoutOptions,
        onPaid: (response) => finishPaymentRef.current(response),
        onFailure: (msg) => callbacksRef.current.onFailure(msg),
        onClose: () => callbacksRef.current.onClose(),
      });
      return;
    }

    const native = getNativeRazorpay();
    if (native) {
      setMode('native');
      native
        .open(checkoutOptions)
        .then((data: any) =>
          finishPaymentRef.current({
            razorpay_order_id: data?.razorpay_order_id || order.order_id,
            razorpay_payment_id: data?.razorpay_payment_id,
            razorpay_signature: data?.razorpay_signature,
          })
        )
        .catch((err: any) => {
          if (isNativeCheckoutCancel(err)) callbacksRef.current.onClose();
          else callbacksRef.current.onFailure(nativeCheckoutErrorMessage(err), err);
        });
      return;
    }

    setMode('webview');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, order?.order_id]);

  if (!visible) return null;

  const NativeWebViewComponent = getNativeWebView();

  // Native SDK and web open Checkout above the app; only show our modal while confirming
  // the payment (or to show an error before Checkout could open).
  if ((mode === 'native' || mode === 'web') && !verifying) return null;
  if (mode === null && !verifying && !errorText) return null;

  // Official Razorpay Standard Checkout (checkout.js) for the mobile WebView.
  // Options are serialised as JSON (and `<` escaped) so names/emails cannot break the script.
  const checkoutOptionsJson = checkoutOptions ? JSON.stringify(checkoutOptions).replace(/</g, '\\u003c') : '';

  const realRazorpayHtml = checkoutOptions
    ? `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
        <style>
          html, body {
            background-color: transparent;
            color: #FFFFFF;
            font-family: 'Inter', sans-serif;
            margin: 0;
            padding: 0;
            overflow: hidden !important;
            height: 100%;
            touch-action: none;
          }
          body {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            box-sizing: border-box;
          }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      </head>
      <body>

        <script>
          function postMsg(data) {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify(data));
            }
          }

          function openRazorpayModal() {
            var options = ${checkoutOptionsJson};
            options.handler = function(response) {
              postMsg({
                event: 'PAYMENT_SUCCESS',
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              });
            };
            options.modal = {
              ondismiss: function() {
                postMsg({ event: 'PAYMENT_CANCELLED' });
              }
            };

            try {
              if (typeof Razorpay === 'undefined') {
                postMsg({ event: 'PAYMENT_FAILED', error: 'Could not load Razorpay Checkout. Please check your connection.' });
                return;
              }
              var rzp = new Razorpay(options);
              rzp.on('payment.failed', function(res) {
                postMsg({ event: 'PAYMENT_FAILED', error: res.error ? res.error.description : 'Payment processing failed' });
              });
              rzp.open();
            } catch(e) {
              postMsg({ event: 'PAYMENT_FAILED', error: 'Failed to open Razorpay modal' });
            }
          }

          window.onload = function() {
            openRazorpayModal();
          };
        </script>
      </body>
    </html>
  `
    : '';

  const handleMessage = async (rawMessage: string) => {
    let data: any;
    try {
      data = JSON.parse(rawMessage);
    } catch {
      return;
    }

    if (data.event === 'PAYMENT_SUCCESS') {
      await finishPayment(data as CheckoutSuccessResponse);
    } else if (data.event === 'PAYMENT_CANCELLED') {
      onClose();
    } else if (data.event === 'PAYMENT_FAILED') {
      onFailure(data.error || 'Payment failed');
      onClose();
    }
  };

  const webViewMissing = mode === 'webview' && !NativeWebViewComponent;
  const shownError = errorText || (webViewMissing ? 'Secure payment screen is unavailable on this device.' : null);

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={true}
      statusBarTranslucent
      onRequestClose={verifying ? () => {} : onClose}
    >
      <View style={[styles.sheetBackdrop, keyboardHeight > 0 && { paddingBottom: keyboardHeight }]}>
        <SafeAreaView style={[styles.modalContainer, keyboardHeight > 0 && { maxHeight: '85%' }]} edges={['bottom']}>
        {/* Shown while confirming the payment with the backend */}
        {verifying && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7C3AED" />
            {statusText ? <Text style={styles.loadingText}>{statusText}</Text> : null}
          </View>
        )}

        {/* Error Display */}
        {shownError && !verifying && (
          <View style={styles.errorContainer}>
            <CikkaIcon name="AlertCircle" color="#F87171" size={32} />
            <Text style={styles.errorText}>{shownError}</Text>
            <TouchableOpacity onPress={onClose} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Fallback (Expo Go / no native SDK): checkout.js inside a WebView */}
        {mode === 'webview' && !verifying && !shownError && checkoutOptions && NativeWebViewComponent && (
          <NativeWebViewComponent
            originWhitelist={['*']}
            source={{ html: realRazorpayHtml }}
            onMessage={(e: any) => handleMessage(e.nativeEvent?.data)}
            style={styles.webView}
            containerStyle={{ backgroundColor: 'transparent' }}
            scrollEnabled={false}
            nestedScrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            showsVerticalScrollIndicator={false}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            renderLoading={() => (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#7C3AED" />
              </View>
            )}
          />
        )}
        </SafeAreaView>
      </View>
    </Modal>
  );
};

// Web Browser Direct Launcher helper: opens Checkout and hands the result back to the modal,
// which verifies it with the same endpoint and payload as on native.

function launchWebRazorpay(opts: {
  options: Record<string, any>;
  onPaid: (response: CheckoutSuccessResponse) => void;
  onFailure: (err: string) => void;
  onClose: () => void;
}) {
  const loadScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      if (typeof document === 'undefined' || !document.body) {
        resolve(false);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  loadScript().then((loaded) => {
    if (!loaded || !(window as any).Razorpay) {
      opts.onFailure('Failed to load Razorpay SDK');
      opts.onClose();
      return;
    }

    const options = {
      ...opts.options,
      handler: function (response: any) {
        opts.onPaid({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        });
      },
      modal: {
        ondismiss: function () {
          opts.onClose();
        },
      },
    };

    const rzp = new (window as any).Razorpay(options);
    rzp.on('payment.failed', function (res: any) {
      opts.onFailure(res.error?.description || 'Payment processing failed');
      opts.onClose();
    });
    rzp.open();
  });
}

const styles = StyleSheet.create({
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  modalContainer: {
    height: 440,
    maxHeight: '72%',
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#120F1E',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rzpBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  rzpBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 7, 18, 0.65)',
    gap: 12,
  },
  loadingText: {
    color: '#A78BFA',
    fontSize: 14,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorText: {
    color: '#F87171',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#7C3AED',
    borderRadius: 12,
  },
  retryBtnText: {
    color: '#FFF',
    fontWeight: '700',
  },
  webView: {
    flex: 1,
    marginTop: -62,
    backgroundColor: 'transparent',
    opacity: 0.99,
  },
});

export default RazorpayModal;
