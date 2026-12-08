import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckoutSuccessResponse,
  describePaymentError,
  PAYMENT_CONFIRMING_MESSAGE,
  verifyPaymentWithRetry,
} from '../services/razorpayCheckout';
import { getActiveBaseUrl } from '../api/client';
import {
  buildCustomCreatePaymentData,
  buildRazorpayCustomBridgeHtml,
  CustomCheckoutPaymentPayload,
  RazorpayMethodsResponse,
} from '../services/razorpayCustomCheckout';
import { CikkaIcon } from './CikkaComponents';
import type { RazorpayCheckoutResult } from './RazorpayModal';

const getNativeWebView = () => {
  if (Platform.OS === 'web') return null;
  try {
    const RNWV = require('react-native-webview');
    return RNWV.default || RNWV.WebView || RNWV;
  } catch {
    return null;
  }
};

export interface RazorpayCustomBridgeHandle {
  submitPayment: (payload: CustomCheckoutPaymentPayload, verifyExtra?: Record<string, any>) => void;
}

export interface RazorpayCustomBridgeProps {
  keyId: string;
  verifyEndpoint?: string;
  onMethodsReady?: (methods: RazorpayMethodsResponse) => void;
  onSuccess: (result: RazorpayCheckoutResult) => void;
  onFailure: (errorMessage: string, error?: unknown) => void;
  onCancel?: () => void;
}

/**
 * Invisible-until-3DS Razorpay Custom Checkout (`razorpay.js`) bridge.
 * - On mount, loads `razorpay.js` and emits `onMethodsReady(methods)` via `razorpay.once('ready')`.
 * - When `submitPayment(payload)` is called from Cikka's native Mall Checkout UI,
 *   executes `razorpay.createPayment(data)` and opens the modal only for 3DS / bank auth
 *   and backend signature verification (`/api/payment/verify-payment`).
 */
export const RazorpayCustomBridge = React.forwardRef<
  RazorpayCustomBridgeHandle,
  RazorpayCustomBridgeProps
>(({ keyId, verifyEndpoint = '/payment/verify-payment', onMethodsReady, onSuccess, onFailure, onCancel }, ref) => {
  const NativeWebViewComponent = getNativeWebView();
  const webViewRef = useRef<any>(null);
  const bridgeReadyRef = useRef(false);
  const pendingCreateDataRef = useRef<Record<string, any> | null>(null);
  const webRzpRef = useRef<any>(null);
  const verifyExtraRef = useRef<Record<string, any>>({});
  const orderIdRef = useRef<string>('');
  const webInFlightRef = useRef(false);
  const callbacksRef = useRef({ onMethodsReady, onSuccess, onFailure });
  callbacksRef.current = { onMethodsReady, onSuccess, onFailure };

  const [challengeVisible, setChallengeVisible] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [statusText, setStatusText] = useState('');

  const bridgeHtml = useMemo(
    () => (keyId ? buildRazorpayCustomBridgeHtml(keyId) : ''),
    [keyId]
  );

  // Web platform: load https://checkout.razorpay.com/v1/razorpay.js directly
  useEffect(() => {
    if (Platform.OS !== 'web' || !keyId) return;
    let active = true;
    const w = window as any;

    const initWebRzp = () => {
      if (!active || typeof w.Razorpay === 'undefined') return;
      try {
        const rzp = new w.Razorpay({ key: keyId });
        webRzpRef.current = rzp;
        rzp.once('ready', (resp: any) => {
          if (active && resp?.methods) {
            callbacksRef.current.onMethodsReady?.(resp.methods);
          }
        });
        rzp.on('payment.success', (resp: CheckoutSuccessResponse) => {
          if (!active || !webInFlightRef.current) return;
          webInFlightRef.current = false;
          finishPayment(resp);
        });
        rzp.on('payment.error', (resp: any) => {
          if (!active || !webInFlightRef.current) return;
          webInFlightRef.current = false;
          setChallengeVisible(false);
          const desc = resp?.error?.description || resp?.error?.reason || 'Payment failed';
          callbacksRef.current.onFailure(desc, resp?.error);
        });
      } catch { }
    };

    if (typeof w.Razorpay !== 'undefined') {
      initWebRzp();
    } else {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/razorpay.js';
      script.async = true;
      script.onload = initWebRzp;
      document.head.appendChild(script);
    }

    return () => {
      active = false;
    };
  }, [keyId]);

  const finishPayment = async (resp: CheckoutSuccessResponse) => {
    setVerifying(true);
    setStatusText(PAYMENT_CONFIRMING_MESSAGE);
    try {
      const serverOrderId = orderIdRef.current || resp.razorpay_order_id;
      const result = await verifyPaymentWithRetry(
        verifyEndpoint,
        {
          razorpay_order_id: serverOrderId,
          razorpay_payment_id: resp.razorpay_payment_id,
          razorpay_signature: resp.razorpay_signature,
        },
        verifyExtraRef.current
      );
      setChallengeVisible(false);
      setVerifying(false);
      onSuccess({
        payment_id: result.payment_id || resp.razorpay_payment_id,
        order_id: result.order_id || serverOrderId,
        message: result.message || 'Payment verified successfully',
        rawResponse: result,
      });
    } catch (err) {
      setChallengeVisible(false);
      setVerifying(false);
      onFailure(describePaymentError(err), err);
    }
  };

  useImperativeHandle(ref, () => ({
    submitPayment(payload: CustomCheckoutPaymentPayload, verifyExtra: Record<string, any> = {}) {
      verifyExtraRef.current = verifyExtra;
      orderIdRef.current = payload.order.order_id;
      const effectivePayload: CustomCheckoutPaymentPayload =
        Platform.OS !== 'web' && !payload.callbackUrl
          ? { ...payload, callbackUrl: `${getActiveBaseUrl()}/payment/custom-callback` }
          : payload;
      const createData = buildCustomCreatePaymentData(effectivePayload);

      if (Platform.OS === 'web') {
        const rzp = webRzpRef.current;
        if (!rzp) {
          onFailure('Razorpay Custom Checkout is still loading. Please try again.');
          return;
        }
        setChallengeVisible(true);
        setVerifying(false);
        setStatusText('Complete verification in the bank window...');
        webInFlightRef.current = true;
        rzp.createPayment(createData);
        return;
      }

      setChallengeVisible(true);
      setVerifying(false);
      setStatusText('Connecting to bank...');
      if (!webViewRef.current || !bridgeReadyRef.current) {
        pendingCreateDataRef.current = createData;
        return;
      }
      const js = `window.__cikkaSubmitCustomPayment && window.__cikkaSubmitCustomPayment(${JSON.stringify(createData)}); true;`;
      webViewRef.current.injectJavaScript(js);
    },
  }));

  const handleBridgeMessage = async (raw: string) => {
    let data: any;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }

    if (data.event === 'METHODS_READY') {
      onMethodsReady?.(data.methods || {});
    } else if (data.event === 'PAYMENT_SUCCESS') {
      await finishPayment(data as CheckoutSuccessResponse);
    } else if (data.event === 'PAYMENT_ERROR' || data.event === 'BRIDGE_ERROR') {
      setChallengeVisible(false);
      setVerifying(false);
      onFailure(data.error || 'Payment failed', data.raw);
    }
  };

  if (!keyId || Platform.OS === 'web' || !NativeWebViewComponent) {
    return (
      <Modal visible={challengeVisible} transparent animationType="fade" onRequestClose={() => {}}>
        <View style={styles.webOverlay}>
          <View style={styles.webCard}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.webText}>{statusText || 'Processing payment...'}</Text>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <View
      pointerEvents={challengeVisible ? 'auto' : 'none'}
      style={challengeVisible ? styles.fullscreenOverlay : styles.hiddenBridge}
    >
      <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Secure Bank Verification</Text>
          {!verifying && (
            <TouchableOpacity
              onPress={() => {
                setChallengeVisible(false);
                onCancel?.();
              }}
              style={styles.closeBtn}
            >
              <CikkaIcon name="X" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>

        {verifying ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.loadingText}>{statusText}</Text>
          </View>
        ) : (
          <NativeWebViewComponent
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: bridgeHtml, baseUrl: 'https://checkout.razorpay.com' }}
            onMessage={(e: any) => handleBridgeMessage(e.nativeEvent.data)}
            onLoadEnd={() => {
              bridgeReadyRef.current = true;
              if (pendingCreateDataRef.current && webViewRef.current) {
                const pending = pendingCreateDataRef.current;
                pendingCreateDataRef.current = null;
                const js = `window.__cikkaSubmitCustomPayment && window.__cikkaSubmitCustomPayment(${JSON.stringify(pending)}); true;`;
                webViewRef.current.injectJavaScript(js);
              }
            }}
            onError={(e: any) => {
              setChallengeVisible(false);
              setVerifying(false);
              onFailure(e?.nativeEvent?.description || 'Failed to load bank verification page.');
            }}
            onHttpError={(e: any) => {
              if (e?.nativeEvent?.statusCode >= 400) {
                setChallengeVisible(false);
                setVerifying(false);
                onFailure(`Bank verification error (HTTP ${e.nativeEvent.statusCode}).`);
              }
            }}
            javaScriptEnabled
            javaScriptCanOpenWindowsAutomatically
            setSupportMultipleWindows={false}
            domStorageEnabled
            thirdPartyCookiesEnabled
            sharedCookiesEnabled
            mixedContentMode="always"
            style={styles.webview}
          />
        )}
      </SafeAreaView>
    </View>
  );
});

const styles = StyleSheet.create({
  hiddenBridge: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    top: -100,
    left: -100,
  },
  fullscreenOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: '#FFFFFF',
  },
  modalContainer: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: { color: '#0F172A', fontSize: 15, fontWeight: '700' },
  closeBtn: { padding: 6 },
  webview: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: '#FFFFFF' },
  loadingText: { color: '#475569', fontSize: 14, fontWeight: '500' },
  webOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webCard: {
    backgroundColor: '#18181b',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    gap: 12,
  },
  webText: { color: '#f8fafc', fontSize: 14, fontWeight: '600' },
});
