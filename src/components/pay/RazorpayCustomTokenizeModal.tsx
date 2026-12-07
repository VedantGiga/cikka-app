import { apiRequest } from '@/api/client';
import React, { useEffect, useRef, useState } from 'react';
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

import { runTryAsync } from '@/utils/tryFlow';
import { runTry } from '@/utils/tryFlow';
export interface TokenizeCardPayload {
  number: string;
  expiryMonth: string;
  expiryYear: string;
  cvv: string;
  name: string;
}

export interface RazorpayCustomTokenizeModalProps {
  visible: boolean;
  cardData: TokenizeCardPayload | null;
  phone: string;
  email?: string;
  onSuccess: () => void;
  onCancel: () => void;
  onError: (message: string) => void;
}

const getNativeWebView = () => {
  if (Platform.OS === 'web') return null;
  try {
    const RNWV = require('react-native-webview');
    return RNWV.default || RNWV.WebView || RNWV;
  } catch {
    return null;
  }
};

export const RazorpayCustomTokenizeModal: React.FC<RazorpayCustomTokenizeModalProps> = ({
  visible,
  cardData,
  phone,
  email = 'customer@cikka.club',
  onSuccess,
  onCancel,
  onError,
}) => {
  const [initData, setInitData] = useState<{
    order_id: string;
    key_id: string;
    amount: number;
    currency: string;
    customer_id: string | null;
  } | null>(null);
  const [statusText, setStatusText] = useState('Preparing secure Razorpay verification...');
  const [errorText, setErrorText] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      startedRef.current = false;
      setInitData(null);
      setErrorText(null);
      setStatusText('Preparing secure Razorpay verification...');
      return;
    }

    if (!cardData || startedRef.current) return;
    startedRef.current = true;

    (async () => {
      return await runTryAsync(async () => {
        setStatusText('Initializing ₹1 refundable verification...');
        const res = await apiRequest<{
          success: boolean;
          order_id: string;
          key_id: string;
          amount: number;
          currency: string;
          customer_id: string | null;
        }>('/cards/tokenize-init', {
          method: 'POST',
          body: JSON.stringify({
            phone,
            email,
            name: cardData.name,
          }),
        });

        if (!res?.success || !res.order_id || !res.key_id) {
          throw new Error('Could not initialize Razorpay card verification.');
        }

        setInitData(res);
        setStatusText('Opening bank 3D Secure verification...');
      }, async (err: any) => {
        const msg = err?.message || 'Unable to start Razorpay card verification.';
        setErrorText(msg);
      }, null);
    })();
  }, [visible, cardData, phone, email]);

  const handleComplete = async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => {
    setStatusText('Saving card token & refunding ₹1...');
    return await runTryAsync(async () => {
      const res = await apiRequest<{ success: boolean; error?: string }>('/cards/tokenize-complete', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          phone,
          customer_name: cardData?.name,
          customer_email: email,
        }),
      });
      if (!res?.success) {
        throw new Error(res?.error || 'Could not save tokenized card.');
      }
      onSuccess();
    }, async (err: any) => {
      const msg = err?.message || 'Failed to save card token.';
      setErrorText(msg);
      onError(msg);
    }, null);
  };

  if (!visible) return null;

  const NativeWebView = getNativeWebView();

  const paymentConfig =
    initData && cardData
      ? JSON.stringify({
        key: initData.key_id,
        amount: initData.amount,
        currency: initData.currency || 'INR',
        order_id: initData.order_id,
        customer_id: initData.customer_id || undefined,
        contact: phone.replace(/\D/g, '').slice(-10),
        email,
        method: 'card',
        save: 1,
        card: {
          number: cardData.number.replace(/\D/g, ''),
          expiry_month: cardData.expiryMonth,
          expiry_year: cardData.expiryYear,
          cvv: cardData.cvv,
          name: cardData.name,
        },
      }).replace(/</g, '\\u003c')
      : '';

  const customCheckoutHtml = paymentConfig
    ? `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <script src="https://checkout.razorpay.com/v1/razorpay.js"></script>
        <style>
          body {
            background-color: #09090b;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif;
            margin: 0;
            padding: 24px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            box-sizing: border-box;
            text-align: center;
          }
          .spinner {
            border: 3px solid rgba(255,255,255,0.12);
            border-left-color: #8b5cf6;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 0.9s linear infinite;
            margin-bottom: 16px;
          }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          p { font-size: 14px; color: #cbd5e1; margin: 0; }
        </style>
      </head>
      <body>
        <div class="spinner"></div>
        <p>Connecting securely to your bank for OTP verification...</p>
        <script>
          (function() {
            var cfg = ${paymentConfig};
            function post(obj) {
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify(obj));
              }
            }
            try {
              var rzp = new Razorpay({ key: cfg.key });
              rzp.on('payment.success', function(resp) {
                post({ type: 'SUCCESS', data: resp });
              });
              rzp.on('payment.error', function(err) {
                var desc = (err && err.error && err.error.description) || (err && err.description) || 'Verification failed';
                post({ type: 'ERROR', error: desc });
              });
              rzp.createPayment({
                amount: cfg.amount,
                currency: cfg.currency,
                order_id: cfg.order_id,
                customer_id: cfg.customer_id,
                email: cfg.email,
                contact: cfg.contact,
                method: 'card',
                save: 1,
                card: cfg.card
              });
            } catch (e) {
              post({ type: 'ERROR', error: e && e.message ? e.message : 'Custom Checkout SDK error' });
            }
          })();
        </script>
      </body>
    </html>
  `
    : '';

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onCancel}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Save Card for Cikka Mall</Text>
          <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {errorText ? (
          <View style={styles.centerBox}>
            <Text style={styles.errorTitle}>Verification Could Not Complete</Text>
            <Text style={styles.errorSub}>{errorText}</Text>
            <TouchableOpacity style={styles.doneBtn} onPress={() => onError(errorText)}>
              <Text style={styles.doneBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        ) : !initData || !NativeWebView ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#8b5cf6" />
            <Text style={styles.statusText}>{statusText}</Text>
          </View>
        ) : (
          <NativeWebView
            style={{ flex: 1, backgroundColor: '#09090b' }}
            source={{ html: customCheckoutHtml, baseUrl: 'https://checkout.razorpay.com' }}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            onMessage={(event: any) => {
              return runTry(() => {
                const msg = JSON.parse(event.nativeEvent.data);
                if (msg.type === 'SUCCESS' && msg.data?.razorpay_payment_id) {
                  handleComplete(msg.data);
                } else if (msg.type === 'ERROR') {
                  const errMsg = msg.error || 'Card verification failed';
                  setErrorText(errMsg);
                }
              }, () => {
                // Ignore malformed messages
              }, null);
            }}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090b',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#e2e8f0',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 14,
  },
  statusText: {
    fontSize: 14,
    color: '#cbd5e1',
    textAlign: 'center',
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
  },
  errorSub: {
    fontSize: 13.5,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  doneBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#8b5cf6',
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
