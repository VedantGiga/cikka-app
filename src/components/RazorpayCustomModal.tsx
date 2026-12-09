import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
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
  const [bridgeKey, setBridgeKey] = useState(0);
  const slideAnim = useRef(new Animated.Value(Dimensions.get('window').height)).current;

  useEffect(() => {
    if (challengeVisible) {
      slideAnim.setValue(Dimensions.get('window').height);
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 26,
        mass: 0.85,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [challengeVisible, slideAnim]);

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
      const baseApi = getActiveBaseUrl();
      const publicCallback = /^https:\/\//i.test(baseApi)
        ? `${baseApi}/payment/custom-callback`
        : 'https://api.cikka.club/api/payment/custom-callback';
      const effectivePayload: CustomCheckoutPaymentPayload =
        Platform.OS !== 'web' && !payload.callbackUrl
          ? { ...payload, callbackUrl: publicCallback }
          : payload;
      const createData = buildCustomCreatePaymentData(effectivePayload);
      console.log('[RazorpayCustomBridge Submit]', {
        order_id: createData.order_id,
        amount: createData.amount,
        method: createData.method,
        hasCard: Boolean(createData.card),
        hasToken: Boolean(createData.token),
        save: createData.save,
        callback_url: createData.callback_url,
      });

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
      console.warn('[RazorpayCustomBridge Error]', data);
      setChallengeVisible(false);
      setVerifying(false);
      bridgeReadyRef.current = false;
      setBridgeKey((k) => k + 1);
      const detail = data?.raw?.description || data?.error || 'Payment failed';
      onFailure(detail, data.raw);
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
      <Animated.View style={[styles.modalContainer, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.sheetTopBar}>
          <View style={styles.dragHandle} />
          {!verifying && (
            <TouchableOpacity
              onPress={() => {
                setChallengeVisible(false);
                setVerifying(false);
                bridgeReadyRef.current = false;
                setBridgeKey((k) => k + 1);
                onCancel?.();
              }}
              style={styles.closeBtn}
            >
              <CikkaIcon name="X" size={16} color="#475569" />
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
            key={bridgeKey}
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
              const code = e?.nativeEvent?.statusCode;
              if (code && code >= 500) {
                setChallengeVisible(false);
                setVerifying(false);
                onFailure(`Bank verification error (HTTP ${code}).`);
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
      </Animated.View>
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
    backgroundColor: 'rgba(9, 9, 15, 0.56)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    width: '100%',
    height: '76%',
    maxHeight: 650,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 20,
  },
  sheetTopBar: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  closeBtn: {
    position: 'absolute',
    right: 12,
    top: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
