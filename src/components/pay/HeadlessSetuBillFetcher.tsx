import React, { useEffect, useRef } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface FetchedBillData {
  billAmount: string;
  dueDate?: string;
  minDue?: string;
  customerName?: string;
  billNumber?: string;
  billDate?: string;
}

export interface HeadlessSetuBillFetcherProps {
  sessionUrl: string | null;
  targetBankName?: string;
  billerId?: string;
  mobileNumber?: string;
  last4?: string;
  onSuccess: (data: FetchedBillData) => void;
  onError: (errorMsg: string) => void;
  timeoutMs?: number;
}

/**
 * Builds the intelligent automation script that proxies Setu's WebView flow:
 * 1. Selects bank if on billers search/list screen.
 * 2. Fills in registered mobile number & last 4 digits if on biller form screen.
 * 3. Scrapes the live bill details (Amount, Customer Name, Due Date, Minimum Payable Amount)
 *    directly from the "Bill Details" page and network requests.
 * 4. Posts the real data back to React Native dynamically without hardcoding.
 */
function buildInjectedProxyScript(
  targetBankName: string = '',
  billerId: string = '',
  mobileNumber: string = '',
  last4: string = ''
): string {
  const safeBankName = targetBankName.replace(/["\\]/g, '\\$&');
  const safeBillerId = billerId.replace(/["\\]/g, '\\$&');
  const safeMobile = mobileNumber.replace(/["\\]/g, '\\$&');
  const safeLast4 = last4.replace(/["\\]/g, '\\$&');

  return `
(function() {
  if (window.__cikkaProxyActive) return;
  window.__cikkaProxyActive = true;

  var TARGET_BANK = "${safeBankName}";
  var TARGET_BILLER_ID = "${safeBillerId}";
  var MOBILE_NUMBER = "${safeMobile}";
  var LAST4 = "${safeLast4}";

  function notifyCikka(billData) {
    if (!billData || window.__cikkaResolved) return;
    window.__cikkaResolved = true;
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(
          JSON.stringify({ type: 'SETU_BILL_RESOLVED', payload: billData })
        );
      }
    } catch (e) {}
  }

  // ── 1. Intercept fetch() API ──
  try {
    var origFetch = window.fetch;
    window.fetch = async function() {
      var res = await origFetch.apply(this, arguments);
      try {
        var clone = res.clone();
        clone.json().then(function(data) { inspectPayload(data); }).catch(function() {});
      } catch (e) {}
      return res;
    };
  } catch (e) {}

  // ── 2. Intercept XMLHttpRequest ──
  try {
    var origXhrSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function() {
      this.addEventListener('load', function() {
        try {
          var text = this.responseText;
          if (text && (text.includes('bill') || text.includes('amount') || text.includes('dueDate') || text.includes('refId') || text.includes('customerName'))) {
            inspectPayload(JSON.parse(text));
          }
        } catch (e) {}
      });
      return origXhrSend.apply(this, arguments);
    };
  } catch (e) {}

  function inspectPayload(data) {
    if (!data || typeof data !== 'object') return;
    var target = data.data || data.payload || data.bill || data;
    
    var bills = Array.isArray(target && target.bills) ? target.bills : (Array.isArray(target) ? target : null);
    if (bills && bills.length > 0) {
      for (var i = 0; i < bills.length; i++) {
        var b = bills[i];
        if (b && (b.billAmount || b.amount || b.totalDue)) {
          extractFromBillObj(b, target);
          return;
        }
      }
    }

    if (target && (target.billAmount !== undefined || target.amount !== undefined || target.totalDue !== undefined)) {
      extractFromBillObj(target, target);
      return;
    }
  }

  function extractFromBillObj(b, parent) {
    var amt = b.billAmount || b.amount || b.totalDue || b.totalAmount;
    if (amt === undefined || amt === null) return;

    var minDue = b.minDue || b.minimumAmount || b.minAmount || b.minimumPayableAmount;
    var addl = b.additionalInfo || (parent && parent.additionalInfo);
    if (Array.isArray(addl)) {
      for (var j = 0; j < addl.length; j++) {
        var entry = addl[j];
        var n = (entry.name || entry.paramName || '').toLowerCase();
        if (n.includes('minimum') && entry.value) {
          minDue = entry.value;
        }
      }
    }

    notifyCikka({
      billAmount: String(amt),
      minDue: minDue ? String(minDue) : undefined,
      dueDate: b.dueDate || b.billDueDate,
      customerName: b.customerName || (parent && parent.customerName),
      billNumber: b.billNumber || b.billerRefId,
      billDate: b.billDate,
    });
  }

  // ── 3. Helper to dispatch React synthetic events ──
  function setNativeValue(element, value) {
    if (!element) return;
    try {
      var proto = window.HTMLInputElement.prototype;
      var descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(element, value);
      } else {
        element.value = value;
      }
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.dispatchEvent(new Event('blur', { bubbles: true }));
      try {
        element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
        element.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
      } catch (e) {}
    } catch (e) {
      element.value = value;
    }
  }

  // ── 4. Intelligent Automation & Scraping Loop ──
  var formFilled = false;
  var bankSelected = false;

  var interval = setInterval(function() {
    if (window.__cikkaResolved) {
      clearInterval(interval);
      return;
    }

    try {
      var currentUrl = window.location.href || '';
      var bodyText = document.body ? (document.body.innerText || '') : '';

      // ── A. ON BILL DETAILS SCREEN (Matches user's screenshot) ──
      var isBillDetailsScreen = bodyText.includes('Bill Details') ||
                                bodyText.includes('Total Due Amount') ||
                                bodyText.includes('Minimum Payable Amount') ||
                                bodyText.includes('Customer name') ||
                                currentUrl.includes('bill-details');

      if (isBillDetailsScreen) {
        // Expand "Other details" if collapsed
        try {
          var detailsToggle = Array.from(document.querySelectorAll('button, a, span, div')).find(function(el) {
            var t = (el.innerText || '').trim().toLowerCase();
            return t.includes('other details') && (t.includes('show') || !t.includes('hide'));
          });
          if (detailsToggle) detailsToggle.click();
        } catch (e) {}

        var billAmount = null;
        var minDue = null;
        var dueDate = null;
        var customerName = null;
        var billNumber = null;
        var billDate = null;

        // 1. Amount from input box (e.g. ₹ 26598.76 in screenshot)
        var textInputs = Array.from(document.querySelectorAll('input[type="text"], input[type="number"], input:not([type="hidden"])'));
        for (var ti = 0; ti < textInputs.length; ti++) {
          var val = textInputs[ti].value ? textInputs[ti].value.trim() : '';
          var cleaned = val.replace(/₹/g, '').replace(/,/g, '').trim();
          if (/^[0-9]+(\.[0-9]+)?$/.test(cleaned) && parseFloat(cleaned) > 0) {
            billAmount = cleaned;
            break;
          }
        }

        // 2. Parse from body text using exact NPCI labels shown in screenshot
        var custMatch = bodyText.match(/Customer\s*name\s*[:\n\r\t]+\s*([A-Za-z\s]+)/i);
        if (custMatch && custMatch[1]) customerName = custMatch[1].trim();

        var billNoMatch = bodyText.match(/Bill\s*number\s*[:\n\r\t]+\s*([0-9A-Za-z]+)/i);
        if (billNoMatch && billNoMatch[1]) billNumber = billNoMatch[1].trim();

        var dueDateMatch = bodyText.match(/Due\s*date\s*[:\n\r\t]+\s*([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[A-Za-z]{3,9}\s+[0-9]{1,2},?\s+[0-9]{4}|[0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i);
        if (dueDateMatch && dueDateMatch[1]) dueDate = dueDateMatch[1].trim();

        var billDateMatch = bodyText.match(/Bill\s*date\s*[:\n\r\t]+\s*([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[A-Za-z]{3,9}\s+[0-9]{1,2},?\s+[0-9]{4}|[0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i);
        if (billDateMatch && billDateMatch[1]) billDate = billDateMatch[1].trim();

        var totalDueMatch = bodyText.match(/Total\s*Due\s*Amount\s*[:\n\r\t]*₹?\s*([0-9,]+(?:\.[0-9]{2})?)/i) ||
                            bodyText.match(/Amount\s*[:\n\r\t]*₹?\s*([0-9,]+(?:\.[0-9]{2})?)/i);
        if (!billAmount && totalDueMatch && totalDueMatch[1]) {
          billAmount = totalDueMatch[1].trim().replace(/,/g, '');
        }

        var minDueMatch = bodyText.match(/Minimum\s*(?:Payable\s*Amount|Amount\s*Due|Payable)\s*[:\n\r\t]*₹?\s*([0-9,]+(?:\.[0-9]{2})?)/i);
        if (minDueMatch && minDueMatch[1]) {
          minDue = minDueMatch[1].trim().replace(/,/g, '');
        }

        // 3. Check window.__NEXT_DATA__
        try {
          if (window.__NEXT_DATA__ && window.__NEXT_DATA__.props && window.__NEXT_DATA__.props.pageProps) {
            var pp = window.__NEXT_DATA__.props.pageProps;
            var bObj = pp.billDetails || pp.bill || (pp.bills && pp.bills[0]);
            if (bObj) {
              if (!billAmount && (bObj.billAmount || bObj.amount)) billAmount = String(bObj.billAmount || bObj.amount);
              if (!minDue && (bObj.minDue || bObj.minimumAmount)) minDue = String(bObj.minDue || bObj.minimumAmount);
              if (!dueDate && (bObj.dueDate || bObj.billDueDate)) dueDate = bObj.dueDate || bObj.billDueDate;
              if (!customerName && bObj.customerName) customerName = bObj.customerName;
              if (!billNumber && (bObj.billNumber || bObj.billerRefId)) billNumber = bObj.billNumber || bObj.billerRefId;
              if (!billDate && bObj.billDate) billDate = bObj.billDate;
            }
          }
        } catch (e) {}

        if (billAmount) {
          clearInterval(interval);
          notifyCikka({
            billAmount: billAmount,
            minDue: minDue,
            dueDate: dueDate,
            customerName: customerName,
            billNumber: billNumber,
            billDate: billDate,
          });
          return;
        }
      }

      // ── B. ON BILLER FORM SCREEN (Input Mobile & Last 4) ──
      var isBillerForm = currentUrl.includes('biller-form') ||
                         bodyText.includes('Fetch Bill') ||
                         bodyText.includes('Mobile Number') ||
                         bodyText.includes('Last 4 digits') ||
                         bodyText.includes('Credit Card');

      if (!formFilled && isBillerForm) {
        var allInputs = Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])'));
        if (allInputs.length >= 2) {
          var mobInput = null;
          var cardInput = null;

          for (var k = 0; k < allInputs.length; k++) {
            var inp = allInputs[k];
            var container = inp.closest('div, label, fieldset') || inp.parentElement;
            var contextText = ((inp.name || '') + ' ' + (inp.id || '') + ' ' + (inp.placeholder || '') + ' ' + (inp.getAttribute('aria-label') || '') + ' ' + (container ? container.innerText : '')).toLowerCase();
            var ml = inp.getAttribute('maxlength');

            if (contextText.includes('mobile') || contextText.includes('phone') || contextText.includes('registered') || ml === '10') {
              if (!mobInput) mobInput = inp;
            } else if (contextText.includes('last 4') || contextText.includes('card') || contextText.includes('digit') || ml === '4') {
              if (!cardInput) cardInput = inp;
            }
          }

          if (!mobInput && allInputs[0]) mobInput = allInputs[0];
          if (!cardInput && allInputs[1]) cardInput = allInputs[1];

          if (mobInput && cardInput) {
            if (MOBILE_NUMBER && (!mobInput.value || mobInput.value.length < 10)) {
              setNativeValue(mobInput, MOBILE_NUMBER);
            }
            if (LAST4 && (!cardInput.value || cardInput.value.length < 4)) {
              setNativeValue(cardInput, LAST4);
            }

            // Click Fetch Bill or Proceed button
            var buttons = Array.from(document.querySelectorAll('button, [role="button"], input[type="submit"]'));
            var submitBtn = null;
            for (var bi = 0; bi < buttons.length; bi++) {
              var btn = buttons[bi];
              var btnText = (btn.innerText || btn.textContent || btn.value || '').toLowerCase();
              if (btnText.includes('fetch') || btnText.includes('proceed') || btnText.includes('continue') || btn.type === 'submit') {
                submitBtn = btn;
                break;
              }
            }

            if (submitBtn && !submitBtn.disabled && submitBtn.getAttribute('aria-disabled') !== 'true') {
              formFilled = true;
              setTimeout(function() {
                try { submitBtn.click(); } catch (e) {}
              }, 400);
            }
          }
        }
      }

      // ── C. ON BILLER LIST SCREEN (Select Bank) ──
      var isBillerList = currentUrl.includes('billers') ||
                         bodyText.includes('Select Biller') ||
                         bodyText.includes('All Billers') ||
                         bodyText.includes('Search');

      if (!bankSelected && isBillerList) {
        var cleanTarget = TARGET_BANK.toLowerCase().replace(/bank|credit|card/g, '').trim();
        var allCards = Array.from(document.querySelectorAll('li, div[role="button"], a, button, div, span'));
        var bankCard = null;

        for (var ci = 0; ci < allCards.length; ci++) {
          var elText = (allCards[ci].innerText || allCards[ci].textContent || '').toLowerCase();
          if (cleanTarget && elText.includes(cleanTarget) && elText.includes('credit')) {
            bankCard = allCards[ci];
            break;
          }
        }

        if (bankCard) {
          bankSelected = true;
          try { bankCard.click(); } catch (e) {}
        } else {
          var searchInp = document.querySelector('input[type="search"], input[placeholder*="search" i], input[type="text"]');
          if (searchInp && !searchInp.value && cleanTarget) {
            setNativeValue(searchInp, cleanTarget);
          }
        }
      }
    } catch (err) {}
  }, 350);
})();
true;
`;
}

export const HeadlessSetuBillFetcher: React.FC<HeadlessSetuBillFetcherProps> = ({
  sessionUrl,
  targetBankName = '',
  billerId = '',
  mobileNumber = '',
  last4 = '',
  onSuccess,
  onError,
  timeoutMs = 25000,
}) => {
  const isResolvedRef = useRef(false);
  const timeoutRef = useRef<any>(null);

  useEffect(() => {
    if (!sessionUrl) return;

    isResolvedRef.current = false;
    timeoutRef.current = setTimeout(() => {
      if (!isResolvedRef.current) {
        isResolvedRef.current = true;
        onError('BBPS_FETCH_TIMEOUT');
      }
    }, timeoutMs);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [sessionUrl, timeoutMs, onError]);

  if (!sessionUrl) return null;

  const injectedCode = buildInjectedProxyScript(targetBankName, billerId, mobileNumber, last4);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'SETU_BILL_RESOLVED' && msg.payload?.billAmount && !isResolvedRef.current) {
        isResolvedRef.current = true;
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        onSuccess(msg.payload);
      }
    } catch (e) {
      // Ignore non-json messages
    }
  };

  return (
    <View style={styles.offscreenContainer} pointerEvents="none">
      <WebView
        source={{ uri: sessionUrl }}
        injectedJavaScriptBeforeContentLoaded={injectedCode}
        injectedJavaScript={injectedCode}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        cacheEnabled={true}
        originWhitelist={['*']}
        style={styles.webview}
        containerStyle={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  offscreenContainer: {
    position: 'absolute',
    top: -9999,
    left: -9999,
    width: SCREEN_WIDTH || 390,
    height: SCREEN_HEIGHT || 844,
    opacity: 0,
    overflow: 'hidden',
    zIndex: -9999,
    pointerEvents: 'none',
  },
  webview: {
    width: SCREEN_WIDTH || 390,
    height: SCREEN_HEIGHT || 844,
  },
});

export default HeadlessSetuBillFetcher;
