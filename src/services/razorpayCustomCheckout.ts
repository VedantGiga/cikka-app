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
export type UpiAppId = 'gpay' | 'phonepe' | 'paytm' | 'bhim' | 'cred';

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
  upiFlow?: 'intent' | 'collect';
  upiApp?: UpiAppId;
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
  // Never invent a phone number: the payment must carry the buyer's real mobile.
  if (!/^[6-9]\d{9}$/.test(rawContact)) {
    const err: any = new Error('Please add a valid 10-digit mobile number to your profile or delivery address to continue.');
    err.code = 'PHONE_REQUIRED';
    throw err;
  }
  const validContact = rawContact;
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
        base.consent_to_save_card = 1;
      }
    }
  } else if (input.method === 'upi') {
    const vpa = (input.vpa || '').trim();
    if (input.upiFlow === 'intent' || !vpa) {
      base.upi = { flow: 'intent' };
      base['_[flow]'] = 'intent';
    } else {
      base.vpa = vpa;
      base.upi = { vpa, flow: 'collect' };
    }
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
export function buildRazorpayCustomBridgeHtml(keyId: string, logoUrl?: string, customerId?: string | null): string {
  const safeKey = JSON.stringify(keyId || '');
  const safeImage = JSON.stringify(logoUrl || '');
  const safeCustomerId = JSON.stringify(customerId && /^cust_/.test(customerId) ? customerId : '');

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <script type="text/javascript" src="https://checkout.razorpay.com/v1/razorpay.js" onerror="window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({event:'BRIDGE_ERROR',error:'Failed to load Razorpay SDK'}))"></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .loader { text-align: center; padding: 24px; display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .cikka-stage { position: relative; width: 112px; height: 112px; display: flex; align-items: center; justify-content: center; }
    .cikka-impact { position: absolute; width: 86px; height: 86px; border-radius: 50%; border: 2.5px solid #8b5cf6; background: radial-gradient(circle, rgba(139,92,246,0.22) 0%, rgba(139,92,246,0) 70%); opacity: 0; transform: scale(0.7); will-change: transform, opacity; animation: cikkaImpact 1.1s cubic-bezier(0.22, 1, 0.36, 1) infinite; pointer-events: none; }
    .cikka-logo-svg { position: relative; z-index: 2; width: 84px; height: 72px; }
    @keyframes cikkaImpact {
      0%, 50% { opacity: 0; transform: scale(0.7); }
      58% { opacity: 0.78; transform: scale(0.92); }
      100% { opacity: 0; transform: scale(1.7); }
    }
    p { font-size: 13px; font-weight: 600; color: #475569; margin: 0; letter-spacing: -0.1px; }
  </style>
</head>
<body>
  <div class="loader">
    <div class="cikka-stage">
      <div class="cikka-impact"></div>
      <svg class="cikka-logo-svg" viewBox="89 106 324 279" width="84" height="72" fill="none">
        <defs>
          <linearGradient id="cikkaFaviconGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#f3e8ff" />
            <stop offset="20%" stop-color="#d8b4fe" />
            <stop offset="50%" stop-color="#a855f7" />
            <stop offset="80%" stop-color="#7e22ce" />
            <stop offset="100%" stop-color="#581c87" />
          </linearGradient>
          <linearGradient id="cikkaDotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="40%" stop-color="#c084fc" />
            <stop offset="100%" stop-color="#7e22ce" />
          </linearGradient>
          <clipPath id="cikkaFillClip">
            <rect x="89" y="385" width="324" height="279">
              <animate attributeName="y" values="385;106;106;385" keyTimes="0;0.54;0.84;1" dur="1.1s" repeatCount="indefinite" calcMode="spline" keySplines="0.22 1 0.36 1; 0 0 1 1; 0.4 0 1 1" />
            </rect>
          </clipPath>
        </defs>
        <g>
          <polygon points="285,106 413,106 289,241 223,241 223,173" fill="#EDE9FE" />
          <polygon points="89,242 222,242 299,319 299,385 232,385" fill="#EDE9FE" />
          <circle cx="166" cy="192" r="30" fill="#EDE9FE" />
        </g>
        <g clip-path="url(#cikkaFillClip)">
          <polygon points="285,106 413,106 289,241 223,241 223,173" fill="url(#cikkaFaviconGrad)" />
          <polygon points="89,242 222,242 299,319 299,385 232,385" fill="url(#cikkaFaviconGrad)" />
          <circle cx="166" cy="192" r="30" fill="url(#cikkaDotGrad)" />
        </g>
      </svg>
    </div>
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

    (function hookUpiIntentLinks() {
      var upiRe = new RegExp('^(upi|tez|gpay|phonepe|paytmmp|bhim|credpay|intent)://', 'i');
      var origOpen = window.open;
      window.open = function(url) {
        if (typeof url === 'string' && upiRe.test(url)) {
          postMsg({ event: 'OPEN_UPI_INTENT', url: url });
          return null;
        }
        return origOpen ? origOpen.apply(window, arguments) : null;
      };
      document.addEventListener('click', function(e) {
        var el = e.target;
        while (el && el.tagName !== 'A') el = el.parentElement;
        if (el && el.href && upiRe.test(el.href)) {
          e.preventDefault();
          postMsg({ event: 'OPEN_UPI_INTENT', url: el.href });
        }
      }, true);
    })();

    function initCustomRazorpay(useRedirect, custIdOverride) {
      try {
        var nextCustId = custIdOverride || ${safeCustomerId};
        if (rzpInstance && rzpInstance._cikkaRedirect === Boolean(useRedirect) && (!nextCustId || rzpInstance._cikkaCustId === nextCustId)) return;
        if (typeof Razorpay === 'undefined') {
          postMsg({ event: 'BRIDGE_ERROR', error: 'Razorpay JS SDK failed to load' });
          return;
        }
        var opts = { key: ${safeKey}, redirect: Boolean(useRedirect) };
        var img = ${safeImage};
        if (img) opts.image = img;
        if (nextCustId) opts.customer_id = nextCustId;

        rzpInstance = new Razorpay(opts);
        rzpInstance._cikkaCustId = nextCustId || '';
        rzpInstance._cikkaRedirect = Boolean(useRedirect);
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
          initCustomRazorpay(true, data.customer_id || '');
        } else {
          initCustomRazorpay(false, data && data.customer_id ? data.customer_id : '');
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

