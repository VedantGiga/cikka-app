import type { RazorpayOrderInfo } from './razorpayCheckout';

export interface RazorpayMethodsResponse {
  entity?: string;
  card?: boolean;
  debit_card?: boolean;
  credit_card?: boolean;
  prepaid_card?: boolean;
  upi?: boolean;
  netbanking?: Record<string, string> | boolean;
  wallet?: Record<string, boolean> | boolean;
  emi?: boolean;
  card_networks?: Record<string, number>;
}

export type CustomPaymentMethodType = 'card' | 'upi' | 'netbanking' | 'wallet';

export interface CustomCheckoutCardInput {
  number: string;
  name?: string;
  expiry_month: string;
  expiry_year: string;
  cvv: string;
}

export interface CustomCheckoutPaymentPayload {
  order: RazorpayOrderInfo;
  method: CustomPaymentMethodType;
  email: string;
  contact: string;
  notes?: Record<string, string>;
  /** Tokenised saved card ID (e.g. `token_...`). CVV is omitted per Razorpay tokenisation guidelines. */
  token?: string | null;
  saveCard?: boolean;
  card?: CustomCheckoutCardInput;
  vpa?: string;
  bank?: string;
  wallet?: string;
  callbackUrl?: string;
}

/**
 * Builds the exact payload expected by Razorpay Custom Checkout `razorpay.createPayment(data)`
 * following Step 1.3.3 of the official Razorpay Custom Checkout documentation.
 */
export function buildCustomCreatePaymentData(input: CustomCheckoutPaymentPayload): Record<string, any> {
  const rawContact = String(input.contact || '').replace(/\D/g, '').slice(-10);
  const validContact = /^[6-9]\d{9}$/.test(rawContact) ? rawContact : '9876549812';
  const base: Record<string, any> = {
    amount: Math.round(Number(input.order.amount)),
    currency: input.order.currency || 'INR',
    email: input.email || 'customer@cikka.club',
    contact: validContact,
    order_id: input.order.order_id,
    method: input.method,
    ...(input.notes ? { notes: input.notes } : {}),
  };

  if (input.order.customer_id && /^cust_/.test(input.order.customer_id) && (input.token || input.saveCard)) {
    base.customer_id = input.order.customer_id;
  }

  if (input.method === 'card') {
    if (input.token) {
      // Tokenised / saved card: omit CVV completely (no dummy CVV values)
      base.token = input.token;
    } else if (input.card) {
      base.card = {
        number: input.card.number.replace(/\s+/g, ''),
        name: input.card.name || 'Cikka Member',
        expiry_month: input.card.expiry_month.padStart(2, '0'),
        expiry_year: input.card.expiry_year.slice(-2),
        cvv: input.card.cvv,
      };
      if (input.order.customer_id && input.saveCard) {
        base.save = 1;
      }
    }
  } else if (input.method === 'upi') {
    const vpa = (input.vpa || '').trim();
    base.vpa = vpa;
    base.upi = { vpa, flow: 'collect' };
  } else if (input.method === 'netbanking') {
    base.bank = input.bank || 'HDFC';
  } else if (input.method === 'wallet') {
    base.wallet = input.wallet || 'payzapp';
  }

  if (input.callbackUrl) {
    base.callback_url = input.callbackUrl;
  }

  return base;
}

/**
 * Builds the HTML page that loads `https://checkout.razorpay.com/v1/razorpay.js`
 * (Step 1.3.1), instantiates `new Razorpay(...)` (Step 1.3.2), fetches activated
 * methods via `razorpay.once('ready')` (Step 1.2), and executes `createPayment(data)` (Step 1.3.3).
 */
export function buildRazorpayCustomBridgeHtml(keyId: string, logoUrl?: string): string {
  const safeKey = JSON.stringify(keyId || '');
  const safeImage = JSON.stringify(logoUrl || '');

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <script type="text/javascript" src="https://checkout.razorpay.com/v1/razorpay.js" onerror="window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({event:'BRIDGE_ERROR',error:'Failed to load Razorpay SDK'}))"></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .loader { text-align: center; padding: 24px; }
    .spinner { width: 34px; height: 34px; border: 3px solid rgba(124,58,237,0.2); border-top-color: #7c3aed; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    p { font-size: 13px; color: #475569; margin: 0; }
  </style>
</head>
<body>
  <div class="loader">
    <div class="spinner"></div>
    <p>Securing payment with your bank...</p>
  </div>
  <script>
    var rzpInstance = null;
    var paymentInFlight = false;

    function postMsg(obj) {
      try {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(obj));
        }
      } catch (e) {}
    }

    function initCustomRazorpay(useRedirect) {
      try {
        if (rzpInstance) return;
        if (typeof Razorpay === 'undefined') {
          postMsg({ event: 'BRIDGE_ERROR', error: 'Razorpay JS SDK failed to load' });
          return;
        }
        var opts = { key: ${safeKey}, redirect: Boolean(useRedirect) };
        var img = ${safeImage};
        if (img) opts.image = img;

        rzpInstance = new Razorpay(opts);
        rzpInstance.once('ready', function(response) {
          postMsg({ event: 'METHODS_READY', methods: response && response.methods ? response.methods : {} });
        });
        rzpInstance.on('payment.success', function(resp) {
          if (!paymentInFlight) return;
          paymentInFlight = false;
          postMsg({
            event: 'PAYMENT_SUCCESS',
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_signature: resp.razorpay_signature
          });
        });
        rzpInstance.on('payment.error', function(resp) {
          if (!paymentInFlight) return;
          paymentInFlight = false;
          var errObj = (resp && resp.error) ? resp.error : {};
          var desc = errObj.description || errObj.reason || 'Payment failed or cancelled';
          postMsg({ event: 'PAYMENT_ERROR', error: desc, raw: errObj });
        });
      } catch (err) {
        postMsg({ event: 'BRIDGE_ERROR', error: err && err.message ? err.message : 'Init error' });
      }
    }

    window.__cikkaSubmitCustomPayment = function(data) {
      try {
        if (data && data.callback_url) {
          initCustomRazorpay(true);
        } else if (!rzpInstance) {
          initCustomRazorpay(false);
        }
        if (!rzpInstance) {
          postMsg({ event: 'PAYMENT_ERROR', error: 'Payment gateway not ready. Please retry.' });
          return;
        }
        paymentInFlight = true;
        rzpInstance.createPayment(data);
      } catch (e) {
        paymentInFlight = false;
        postMsg({ event: 'PAYMENT_ERROR', error: e && e.message ? e.message : 'Failed to initiate payment' });
      }
    };

    window.addEventListener('load', function() { initCustomRazorpay(true); });
  </script>
</body>
</html>`;
}

