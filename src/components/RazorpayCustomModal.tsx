import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CheckoutSuccessResponse,
  describePaymentError,
  PAYMENT_CONFIRMING_MESSAGE,
  RazorpayOrderInfo,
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

export interface CardFormOptions {
  amountRupees: number;
  email: string;
  contact: string;
  defaultName?: string;
  onRequestOrder: () => Promise<RazorpayOrderInfo>;
  verifyExtra?: Record<string, any>;
  onCardSaved?: (card: { number: string; expiry_month: string; expiry_year: string; name: string }, rawResponse?: any) => void;
}

export interface RazorpayCustomBridgeHandle {
  submitPayment: (payload: CustomCheckoutPaymentPayload, verifyExtra?: Record<string, any>) => void;
  openCardForm: (options: CardFormOptions) => void;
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
  const [cardFormMode, setCardFormMode] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [saveCard, setSaveCard] = useState(false);
  const [cardFormError, setCardFormError] = useState('');
  const [cardSubmitting, setCardSubmitting] = useState(false);
  const cardFormOptsRef = useRef<CardFormOptions | null>(null);
  const pendingSavedCardRef = useRef<{ number: string; expiry_month: string; expiry_year: string; name: string } | null>(null);
  const insets = useSafeAreaInsets();
  const [kbHeight, setKbHeight] = useState(0);
  const slideAnim = useRef(new Animated.Value(Dimensions.get('window').height)).current;

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvt, (e) => {
      setKbHeight(e?.endCoordinates?.height || 0);
    });
    const subHide = Keyboard.addListener(hideEvt, () => {
      setKbHeight(0);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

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
      setCardFormMode(false);
      if (pendingSavedCardRef.current) {
        const saved = pendingSavedCardRef.current;
        pendingSavedCardRef.current = null;
        cardFormOptsRef.current?.onCardSaved?.(saved, result);
      }
      onSuccess({
        payment_id: result.payment_id || resp.razorpay_payment_id,
        order_id: result.order_id || serverOrderId,
        message: result.message || 'Payment verified successfully',
        rawResponse: result,
      });
    } catch (err) {
      pendingSavedCardRef.current = null;
      setChallengeVisible(false);
      setVerifying(false);
      setCardFormMode(false);
      onFailure(describePaymentError(err), err);
    }
  };

  const dispatchCustomPayment = (payload: CustomCheckoutPaymentPayload, verifyExtra: Record<string, any> = {}) => {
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
      setCardFormMode(false);
      setChallengeVisible(true);
      setVerifying(false);
      setStatusText('Complete verification in the bank window...');
      webInFlightRef.current = true;
      rzp.createPayment(createData);
      return;
    }

    setCardFormMode(false);
    setChallengeVisible(true);
    setVerifying(false);
    setStatusText('Connecting to bank...');
    if (!webViewRef.current || !bridgeReadyRef.current) {
      pendingCreateDataRef.current = createData;
      return;
    }
    const js = `window.__cikkaSubmitCustomPayment && window.__cikkaSubmitCustomPayment(${JSON.stringify(createData)}); true;`;
    webViewRef.current.injectJavaScript(js);
  };

  const handleCardFormSubmit = async () => {
    const opts = cardFormOptsRef.current;
    if (!opts || cardSubmitting) return;
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 16) {
      setCardFormError('Please enter a valid card number.');
      return;
    }
    const exp = cardExpiry.trim().match(/^(\d{2})\/(\d{2})$/);
    if (!exp) {
      setCardFormError('Please enter a valid expiry date (MM/YY).');
      return;
    }
    const expMonth = Number(exp[1]);
    const expYear = 2000 + Number(exp[2]);
    const now = new Date();
    if (
      expMonth < 1 ||
      expMonth > 12 ||
      expYear < now.getFullYear() ||
      (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
    ) {
      setCardFormError('Please enter an unexpired MM/YY date.');
      return;
    }
    const cvvDigits = cardCvv.replace(/\D/g, '');
    if (cvvDigits.length < 3 || cvvDigits.length > 4) {
      setCardFormError('Please enter a valid 3 or 4 digit CVV.');
      return;
    }
    const holderName = (cardName || opts.defaultName || 'Cikka Member').trim();
    if (holderName.length < 2) {
      setCardFormError('Please enter the cardholder name.');
      return;
    }

    setCardFormError('');
    setCardSubmitting(true);
    try {
      const orderInfo = await opts.onRequestOrder();
      pendingSavedCardRef.current = saveCard
        ? { number: digits, expiry_month: exp[1], expiry_year: exp[2], name: holderName.toUpperCase() }
        : null;
      dispatchCustomPayment(
        {
          order: orderInfo,
          method: 'card',
          saveCard,
          card: {
            number: digits,
            name: holderName,
            expiry_month: exp[1],
            expiry_year: exp[2],
            cvv: cvvDigits,
          },
          email: opts.email,
          contact: opts.contact,
        },
        { ...(opts.verifyExtra || {}), amount_paise: orderInfo.amount }
      );
    } catch (err: any) {
      setCardFormError(describePaymentError(err) || 'Failed to initiate payment.');
    } finally {
      setCardSubmitting(false);
    }
  };

  useImperativeHandle(ref, () => ({
    submitPayment(payload: CustomCheckoutPaymentPayload, verifyExtra: Record<string, any> = {}) {
      pendingSavedCardRef.current = null;
      dispatchCustomPayment(payload, verifyExtra);
    },
    openCardForm(options: CardFormOptions) {
      cardFormOptsRef.current = options;
      pendingSavedCardRef.current = null;
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCardName(options.defaultName || '');
      setSaveCard(false);
      setCardFormError('');
      setCardSubmitting(false);
      setVerifying(false);
      setCardFormMode(true);
      setChallengeVisible(true);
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
      const detail = data?.raw?.error?.description || data?.raw?.description || data?.error || 'Payment failed';
      setCardFormMode(false);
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

  const screenHeight = Dimensions.get('window').height;

  return (
    <View
      pointerEvents={challengeVisible ? 'auto' : 'none'}
      style={[
        challengeVisible ? styles.fullscreenOverlay : styles.hiddenBridge,
        challengeVisible && kbHeight > 0 ? { paddingBottom: kbHeight } : null,
      ]}
    >
      <Animated.View
        style={[
          styles.modalContainer,
          cardFormMode
            ? {
                height: undefined,
                maxHeight: kbHeight > 0 ? Math.max(260, screenHeight - kbHeight - Math.max(insets.top, 24) - 12) : '88%',
              }
            : null,
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.sheetTopBar}>
          <View style={styles.dragHandle} />
          {!verifying && (
            <TouchableOpacity
              onPress={() => {
                setChallengeVisible(false);
                setVerifying(false);
                setCardFormMode(false);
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
        ) : cardFormMode ? (
          <ScrollView
            contentContainerStyle={[
              styles.cardFormScroll,
              { paddingBottom: kbHeight > 0 ? 16 : Math.max(insets.bottom, 20) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
              <Text style={styles.cardFormTitle}>Pay with Card</Text>
              <Text style={styles.cardFormSubtitle}>
                Enter your debit or credit card details
              </Text>

              <Text style={styles.fieldLabel}>CARD NUMBER</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="4111 1111 1111 1111"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                maxLength={19}
                value={cardNumber}
                onChangeText={(txt) => {
                  const digits = txt.replace(/\D/g, '').slice(0, 16);
                  setCardNumber(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
                  if (cardFormError) setCardFormError('');
                }}
              />

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>EXPIRY</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="MM/YY"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={5}
                    value={cardExpiry}
                    onChangeText={(txt) => {
                      const digits = txt.replace(/\D/g, '').slice(0, 4);
                      setCardExpiry(digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
                      if (cardFormError) setCardFormError('');
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>CVV</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="123"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    value={cardCvv}
                    onChangeText={(txt) => {
                      setCardCvv(txt.replace(/\D/g, '').slice(0, 4));
                      if (cardFormError) setCardFormError('');
                    }}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>CARDHOLDER NAME</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="Name on card"
                placeholderTextColor="#94A3B8"
                autoCapitalize="characters"
                value={cardName}
                onChangeText={(txt) => {
                  setCardName(txt.toUpperCase());
                  if (cardFormError) setCardFormError('');
                }}
              />

              <TouchableOpacity
                style={styles.saveRow}
                onPress={() => setSaveCard((v) => !v)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, saveCard && styles.checkboxActive]}>
                  {saveCard ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <Text style={styles.saveLabel}>Save this card securely as per RBI guidelines</Text>
              </TouchableOpacity>

              {cardFormError ? <Text style={styles.errorText}>{cardFormError}</Text> : null}

              <TouchableOpacity
                style={[styles.payBtn, cardSubmitting && { opacity: 0.7 }]}
                onPress={handleCardFormSubmit}
                disabled={cardSubmitting}
                activeOpacity={0.88}
              >
                {cardSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.payBtnText}>
                    Pay ₹{Number(cardFormOptsRef.current?.amountRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
        ) : null}

        {!verifying && (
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
              setCardFormMode(false);
              onFailure(e?.nativeEvent?.description || 'Failed to load bank verification page.');
            }}
            onHttpError={(e: any) => {
              const code = e?.nativeEvent?.statusCode;
              if (code && code >= 500) {
                setChallengeVisible(false);
                setVerifying(false);
                setCardFormMode(false);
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
            style={cardFormMode ? { width: 0, height: 0, opacity: 0 } : styles.webview}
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
  cardFormScroll: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 20,
  },
  cardFormTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  cardFormSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 10,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  saveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
    marginBottom: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  saveLabel: {
    fontSize: 12.5,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 12,
  },
  payBtn: {
    backgroundColor: '#0F0F14',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  payBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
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
