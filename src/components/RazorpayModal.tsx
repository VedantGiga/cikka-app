import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiRequest } from '../api/client';
import {
  compactSnapshot,
  describePaymentError,
  PAYMENT_CONFIRMING_MESSAGE,
  verifyPaymentWithRetry,
} from '../services/razorpayCheckout';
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

/** A Razorpay order that already exists (e.g. created by /payment/pay-with-card). */
export interface PrecreatedRazorpayOrder {
  order_id: string;
  key_id: string;
  /** In paise, as returned by the backend. */
  amount: number;
  currency?: string;
}

export interface RazorpayModalProps {
  visible: boolean;
  amount: number; // in Rupees (e.g. 32989)
  productName?: string;
  description?: string;
  userPhone?: string;
  userName?: string;
  userEmail?: string;
  pincode?: string;
  city?: string;
  deliveryAddress?: string;
  deliveryOption?: 'standard' | 'express';
  express?: boolean;
  selectedCarrier?: any;
  carrierName?: string;
  items?: any[];
  /** Skip create-order and open Checkout for this order instead. */
  order?: PrecreatedRazorpayOrder | null;
  createOrderEndpoint?: string;
  createOrderPayload?: Record<string, any>;
  verifyEndpoint?: string;
  verifyPayloadExtra?: Record<string, any>;
  onClose: () => void;
  onSuccess: (result: { payment_id: string; order_id: string; message: string; rawResponse?: any }) => void;
  onFailure: (errorMessage: string) => void;
}

interface CheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export const RazorpayModal: React.FC<RazorpayModalProps> = (props) => {
  const {
    visible,
    amount,
    productName = 'Cikka Mall Purchase',
    description = 'Order Payment',
    userPhone = '',
    userName = '',
    userEmail = '',
    pincode,
    city,
    deliveryAddress,
    deliveryOption,
    express = false,
    selectedCarrier,
    carrierName,
    items = [],
    order,
    createOrderEndpoint,
    createOrderPayload,
    verifyEndpoint = '/payment/verify-payment',
    verifyPayloadExtra,
    onClose,
    onSuccess,
    onFailure,
  } = props;

  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [orderData, setOrderData] = useState<{
    order_id: string;
    amount: number;
    currency: string;
    key_id: string;
  } | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const isExpress = express || deliveryOption === 'express';
  // Cart + shipping snapshot, so the backend can fulfil a Mall order from the payment webhook.
  const mallSnapshot = compactSnapshot({
    items,
    customer_name: userName,
    customer_email: userEmail,
    customer_phone: userPhone,
    delivery_address: deliveryAddress,
    pincode,
    city,
    delivery_option: deliveryOption || (isExpress ? 'express' : 'standard'),
    is_express: isExpress,
    carrier_name: carrierName || selectedCarrier?.courier_name,
  });

  /** Verify the Checkout result with the backend and report success/failure exactly once. */
  const finishPayment = async (response: CheckoutResponse) => {
    setVerifying(true);
    setLoading(true);
    setStatusText(PAYMENT_CONFIRMING_MESSAGE);
    try {
      const verifyRes = await verifyPaymentWithRetry(
        verifyEndpoint || '/payment/verify-payment',
        {
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          ...mallSnapshot,
          express: isExpress,
          carrier_id: selectedCarrier?.carrier_id,
          ...(verifyPayloadExtra || {}),
        },
        { onProcessing: () => setStatusText(PAYMENT_CONFIRMING_MESSAGE) }
      );

      if (verifyRes && (verifyRes.success || verifyRes.verified)) {
        onSuccess({
          payment_id: response.razorpay_payment_id,
          order_id: verifyRes.order_id || response.razorpay_order_id,
          message: verifyRes.processing
            ? 'Payment received. Your order is being placed and will appear in your orders shortly.'
            : verifyRes.message || 'Payment verified successfully via Razorpay Gateway',
          rawResponse: verifyRes,
        });
      } else {
        onFailure(verifyRes?.error || 'Signature verification failed');
      }
    } catch (err: any) {
      onFailure(describePaymentError(err, 'Payment verification failed'));
    } finally {
      setVerifying(false);
      setLoading(false);
      setStatusText(null);
    }
  };

  // The web launcher captures this once; keep it pointing at the latest props.
  const finishPaymentRef = useRef(finishPayment);
  finishPaymentRef.current = finishPayment;

  useEffect(() => {
    if (!visible) {
      setOrderData(null);
      setLoading(true);
      setErrorText(null);
      setStatusText(null);
      setVerifying(false);
      return;
    }

    let isMounted = true;
    const initOrder = async () => {
      try {
        setLoading(true);
        setErrorText(null);

        let effective: { order_id: string; amount: number; currency: string; key_id: string };

        if (order) {
          if (!order.order_id || !order.key_id) {
            throw new Error('Payment could not be started. Please try again.');
          }
          effective = {
            order_id: order.order_id,
            key_id: order.key_id,
            amount: Number(order.amount),
            currency: order.currency || 'INR',
          };
        } else {
          const amountInPaise = Math.round(amount * 100);
          if (amountInPaise < 100) {
            throw new Error('Minimum order amount must be at least ₹1.00');
          }

          const endpoint = createOrderEndpoint || '/payment/create-order';
          const defaultBody = {
            amount: amountInPaise,
            currency: 'INR',
            receipt: `mall_rcpt_${Date.now()}`,
            // Mall create-order records the cart so the webhook can fulfil it if the app dies.
            ...(createOrderEndpoint ? {} : mallSnapshot),
          };
          const bodyPayload = createOrderPayload
            ? { ...defaultBody, ...createOrderPayload, amount: amountInPaise }
            : defaultBody;

          let orderRes: any;
          try {
            orderRes = await apiRequest(endpoint, {
              method: 'POST',
              body: JSON.stringify(bodyPayload),
            });
          } catch (apiErr: any) {
            throw new Error(describePaymentError(apiErr, 'Could not start the payment. Please try again.'));
          }

          const keyId = orderRes?.key_id || process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '';
          if (!orderRes?.order_id || !keyId) {
            throw new Error(orderRes?.error || 'Could not start the payment. Please try again.');
          }
          effective = {
            order_id: orderRes.order_id,
            key_id: keyId,
            amount: Number(orderRes.amount) || amountInPaise,
            currency: orderRes.currency || 'INR',
          };
        }

        if (!isMounted) return;
        setOrderData(effective);
        setLoading(false);

        // Web browser direct Razorpay Standard Checkout launch
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          launchWebRazorpay({
            key_id: effective.key_id,
            order_id: effective.order_id,
            amount: effective.amount,
            currency: effective.currency,
            productName,
            description,
            userPhone,
            userName,
            userEmail,
            onPaid: (response) => finishPaymentRef.current(response),
            onFailure,
            onClose,
          });
        }
      } catch (err: any) {
        if (isMounted) {
          setLoading(false);
          const msg = err?.message || 'Failed to start payment';
          setErrorText(msg);
          onFailure(msg);
        }
      }
    };

    initOrder();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, amount, order?.order_id]);

  if (!visible) return null;

  const NativeWebViewComponent = getNativeWebView();

  // Web opens Checkout as an overlay; only show our modal while the payment is being confirmed.
  if (Platform.OS === 'web' && !verifying) return null;

  // Official Razorpay Standard Checkout (checkout.js) for the mobile WebView.
  // Options are serialised as JSON (and `<` escaped) so names/emails cannot break the script.
  const checkoutOptionsJson = orderData
    ? JSON.stringify({
        key: orderData.key_id,
        amount: Number(orderData.amount),
        currency: orderData.currency,
        name: productName,
        description,
        order_id: orderData.order_id,
        prefill: { contact: userPhone, name: userName, email: userEmail },
        theme: { color: '#7C3AED' },
      }).replace(/</g, '\\u003c')
    : '';

  const realRazorpayHtml = orderData
    ? `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
        <style>
          body {
            background-color: #0A0712;
            color: #FFFFFF;
            font-family: 'Inter', sans-serif;
            margin: 0;
            padding: 20px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            box-sizing: border-box;
          }
          .spinner {
            border: 3px solid rgba(255,255,255,0.1);
            border-left-color: #7C3AED;
            border-radius: 50%;
            width: 44px;
            height: 44px;
            animation: spin 1s linear infinite;
            margin-bottom: 16px;
          }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      </head>
      <body>
        <div id="loader-box">
          <div class="spinner"></div>
        </div>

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
      await finishPayment(data as CheckoutResponse);
    } else if (data.event === 'PAYMENT_CANCELLED') {
      onClose();
    } else if (data.event === 'PAYMENT_FAILED') {
      onFailure(data.error || 'Payment failed');
      onClose();
    }
  };

  const webViewMissing = Platform.OS !== 'web' && !NativeWebViewComponent;
  const shownError =
    errorText || (webViewMissing && !loading ? 'Secure payment screen is unavailable on this device.' : null);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={verifying ? () => {} : onClose}
    >
      <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
        {/* Loading Spinner (also shown while confirming the payment with the backend) */}
        {(loading || verifying) && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7C3AED" />
            {statusText ? <Text style={styles.loadingText}>{statusText}</Text> : null}
          </View>
        )}

        {/* Error Display */}
        {shownError && !loading && !verifying && (
          <View style={styles.errorContainer}>
            <CikkaIcon name="AlertCircle" color="#F87171" size={32} />
            <Text style={styles.errorText}>{shownError}</Text>
            <TouchableOpacity onPress={onClose} style={styles.retryBtn}>
              <Text style={styles.retryBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Official Native WebView Container for Razorpay checkout.js */}
        {!loading && !verifying && orderData && NativeWebViewComponent && (
          <NativeWebViewComponent
            originWhitelist={['*']}
            source={{ html: realRazorpayHtml }}
            onMessage={(e: any) => handleMessage(e.nativeEvent?.data)}
            style={styles.webView}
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
    </Modal>
  );
};

// Web Browser Direct Launcher helper: opens Checkout and hands the result back to the modal,
// which verifies it with the same endpoint and payload as on native.

function launchWebRazorpay(opts: {
  key_id: string;
  order_id: string;
  amount: number;
  currency: string;
  productName: string;
  description: string;
  userPhone: string;
  userName: string;
  userEmail: string;
  onPaid: (response: CheckoutResponse) => void;
  onFailure: (err: string) => void;
  onClose: () => void;
}) {
  const loadScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        resolve(true);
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
      key: opts.key_id,
      amount: opts.amount,
      currency: opts.currency,
      name: opts.productName,
      description: opts.description,
      order_id: opts.order_id,
      prefill: {
        contact: opts.userPhone,
        name: opts.userName,
        email: opts.userEmail,
      },
      theme: {
        color: '#7C3AED',
      },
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
  modalContainer: {
    flex: 1,
    backgroundColor: '#0A0712',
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
    backgroundColor: '#0A0712',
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
    backgroundColor: '#0A0712',
  },
});

export default RazorpayModal;
