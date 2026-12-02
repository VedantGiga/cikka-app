import React, { useEffect, useRef } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { buildSetuProxyScript } from '@/utils/setuProxyScript';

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
 * Uses String.raw to guarantee ZERO syntax errors or escaped regex corruption.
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

  return String.raw`
(function() {
  var TARGET_BANK = "${safeBankName}";
  var TARGET_BILLER_ID = "${safeBillerId}";
  var MOBILE_NUMBER = "${safeMobile}";
  var LAST4 = "${safeLast4}";

  var msgQueue = [];
  function flushQueue() {
    try {
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        while (msgQueue.length > 0) {
          window.ReactNativeWebView.postMessage(msgQueue.shift());
        }
      }
    } catch (e) {}
  }

  function logCikka(msg) {
    try {
      var raw = JSON.stringify({ type: 'SETU_DEBUG', log: String(msg) });
      msgQueue.push(raw);
      flushQueue();
    } catch (e) {}
  }

  function notifyCikka(billData) {
    if (!billData || window.__cikkaResolved) return;
    window.__cikkaResolved = true;
    logCikka('Resolving bill: ' + JSON.stringify(billData));
    try {
      var payload = JSON.stringify({ type: 'SETU_BILL_RESOLVED', payload: billData });
      msgQueue.push(payload);
      flushQueue();
    } catch (e) {}
  }

  function notifyError(code, message) {
    if (window.__cikkaResolved) return;
    window.__cikkaResolved = true;
    logCikka('Fetch failed: ' + code + ' - ' + message);
    try {
      var payload = JSON.stringify({ type: 'SETU_FETCH_FAILED', error: code || 'CARD_NOT_FOUND', message: message || '' });
      msgQueue.push(payload);
      flushQueue();
    } catch (e) {}
  }

  logCikka('Proxy script initialized on ' + (window.location.href || ''));

  // 1. Intercept fetch() API
  try {
    if (!window.__cikkaFetchWrapped) {
      window.__cikkaFetchWrapped = true;
      var origFetch = window.fetch;
      window.fetch = async function() {
        var res = await origFetch.apply(this, arguments);
        try {
          var status = res.status;
          var clone = res.clone();
          clone.json().then(function(data) { inspectPayload(data, status); }).catch(function() {});
        } catch (e) {}
        return res;
      };
    }
  } catch (e) {}

  // 2. Intercept XMLHttpRequest
  try {
    if (!window.__cikkaXhrWrapped) {
      window.__cikkaXhrWrapped = true;
      var origXhrSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function() {
        this.addEventListener('load', function() {
          try {
            var status = this.status;
            var text = this.responseText;
            if (text) {
              inspectPayload(JSON.parse(text), status);
            }
          } catch (e) {}
        });
        return origXhrSend.apply(this, arguments);
      };
    }
  } catch (e) {}

  function inspectPayload(data, status) {
    if (!data || typeof data !== 'object') return;

    // Check for Setu API errors or biller failure responses
    var isFailed = (status && status >= 400) ||
                   data.success === false ||
                   data.status === 'FAILED' ||
                   data.status === 'ERROR' ||
                   Boolean(data.error) ||
                   Boolean(data.errors) ||
                   Boolean(data.errorCode);

    if (isFailed) {
      var errMsg = (data.error && (data.error.message || data.error.title || data.error.code)) ||
                   data.message ||
                   (Array.isArray(data.errors) && data.errors[0] && (data.errors[0].message || data.errors[0])) ||
                   'CARD_NOT_FOUND';
      logCikka('Network intercept detected error payload: ' + JSON.stringify(errMsg));
      notifyError('CARD_NOT_FOUND', String(errMsg));
      return;
    }

    var target = data.data || data.payload || data.bill || data;
    if (target && (target.success === false || target.status === 'FAILED' || target.error)) {
      notifyError('CARD_NOT_FOUND', String(target.message || target.error || 'CARD_NOT_FOUND'));
      return;
    }

    var bills = Array.isArray(target && target.bills) ? target.bills : (Array.isArray(target) ? target : null);
    if (bills && bills.length > 0) {
      for (var i = 0; i < bills.length; i++) {
        var b = bills[i];
        if (b && (b.billAmount || b.amount || b.totalDue)) {
          logCikka('Network intercept found bill in array');
          extractFromBillObj(b, target);
          return;
        }
      }
    }
    if (target && (target.billAmount !== undefined || target.amount !== undefined || target.totalDue !== undefined)) {
      logCikka('Network intercept found bill target object');
      extractFromBillObj(target, target);
      return;
    }
  }

  function extractFromBillObj(b, parent) {
    var rawAmt = b.billAmount !== undefined ? b.billAmount : (b.amount !== undefined ? b.amount : (b.totalDue !== undefined ? b.totalDue : b.totalAmount));
    if (rawAmt === undefined || rawAmt === null) return;

    var amtStr = String(rawAmt).replace(/₹/g, '').replace(/,/g, '').trim();
    var finalAmount = amtStr;
    // Setu BBPS API sends billAmount as an integer in paise (e.g. 2659876 paise = ₹26,598.76)
    // If there is no decimal point in the numeric string, convert paise to rupees by dividing by 100
    if (/^[0-9]+$/.test(amtStr) && parseFloat(amtStr) > 0) {
      finalAmount = (parseFloat(amtStr) / 100).toFixed(2);
    }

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

    var finalMinDue = undefined;
    if (minDue !== undefined && minDue !== null) {
      var minStr = String(minDue).replace(/₹/g, '').replace(/,/g, '').trim();
      var numMin = parseFloat(minStr);
      var numTotal = parseFloat(finalAmount);
      // If minDue is an integer and exceeds total due, it was also sent in paise
      if (/^[0-9]+$/.test(minStr) && !isNaN(numMin) && !isNaN(numTotal) && numMin > numTotal) {
        finalMinDue = (numMin / 100).toFixed(2);
      } else {
        finalMinDue = minStr;
      }
    }

    notifyCikka({
      billAmount: finalAmount,
      minDue: finalMinDue,
      dueDate: b.dueDate || b.billDueDate,
      customerName: b.customerName || (parent && parent.customerName),
      billNumber: b.billNumber || b.billerRefId,
      billDate: b.billDate,
    });
  }

  function setNativeValue(element, value) {
    if (!element) return;
    try {
      element.focus();
      var tracker = element._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') {
        tracker.setValue('');
      }
      var proto = window.HTMLInputElement.prototype;
      var descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(element, value);
      } else {
        element.value = value;
      }
      element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      element.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
      try {
        element.dispatchEvent(new InputEvent('input', { bubbles: true, data: value, inputType: 'insertText' }));
      } catch (ie) {}
      element.dispatchEvent(new Event('blur', { bubbles: true }));
    } catch (e) {
      element.value = value;
    }
  }

  function findFormInputs() {
    var allInputs = Array.from(document.querySelectorAll('input:not([type="hidden"])'));
    var mobInput = null;
    var cardInput = null;

    for (var i = 0; i < allInputs.length; i++) {
      var inp = allInputs[i];
      var ph = (inp.placeholder || '').toLowerCase();
      var name = (inp.name || '').toLowerCase();
      var id = (inp.id || '').toLowerCase();
      var ariaLabel = (inp.getAttribute('aria-label') || '').toLowerCase();

      var labelText = '';
      var labelledBy = inp.getAttribute('aria-labelledby');
      if (labelledBy) {
        var lblEl = document.getElementById(labelledBy);
        if (lblEl) labelText = (lblEl.innerText || lblEl.textContent || '').toLowerCase();
      }
      if (!labelText && inp.labels && inp.labels.length > 0) {
        labelText = (inp.labels[0].innerText || inp.labels[0].textContent || '').toLowerCase();
      }
      var combined = ph + ' ' + name + ' ' + id + ' ' + ariaLabel + ' ' + labelText;

      if (combined.includes('mobile') || combined.includes('phone') || combined.includes('registered')) {
        mobInput = inp;
      } else if (combined.includes('card') || combined.includes('last 4') || combined.includes('last4') || combined.includes('primary') || combined.includes('digit')) {
        cardInput = inp;
      }
    }

    if (!mobInput || !cardInput) {
      for (var i = 0; i < allInputs.length; i++) {
        var inp = allInputs[i];
        if (inp === mobInput || inp === cardInput) continue;
        var maxL = parseInt(inp.maxLength, 10);
        if (!cardInput && maxL === 4) {
          cardInput = inp;
        } else if (!mobInput && (maxL === 10 || isNaN(maxL) || maxL > 4)) {
          mobInput = inp;
        }
      }
    }

    return { mobInput: mobInput, cardInput: cardInput };
  }

  var submitAttempts = 0;
  var lastSubmitTime = 0;
  var bankSelected = false;

  if (window.__cikkaLoop) clearInterval(window.__cikkaLoop);

  window.__cikkaLoop = setInterval(function() {
    flushQueue();

    if (window.__cikkaResolved) {
      clearInterval(window.__cikkaLoop);
      return;
    }

    try {
      var currentUrl = window.location.href || '';
      var bodyText = document.body ? (document.body.innerText || '') : '';
      var lowerBody = bodyText.toLowerCase();

      // A. Check for No bill due / already paid FIRST (verified card with ₹0.00 due and no due date)
      if (
        lowerBody.includes('no bills due') ||
        lowerBody.includes('no bill due') ||
        lowerBody.includes('no outstanding') ||
        lowerBody.includes('already paid') ||
        lowerBody.includes('no amount due') ||
        lowerBody.includes('zero due') ||
        lowerBody.includes('no pending bill') ||
        lowerBody.includes('no bill data available')
      ) {
        var noDueCustomerName = '';
        var nameNodes = Array.from(document.querySelectorAll('div, span, p, td, th, dt, dd, label'));
        for (var nni = 0; nni < nameNodes.length; nni++) {
          var nt = (nameNodes[nni].innerText || '').trim();
          if (/^Customer\s*name$/i.test(nt)) {
            var nNext = nameNodes[nni].nextElementSibling;
            if (nNext && nNext.innerText) {
              noDueCustomerName = nNext.innerText.trim();
              break;
            }
          }
        }
        if (!noDueCustomerName) {
          var cleanBodyForName = bodyText.replace(/[\r\n\t]+/g, ' ');
          var mName = cleanBodyForName.match(/Customer\s*name\s*[:\s]+([A-Za-z.\s]+?)(?:Bill\s*number|Due\s*date|Bill\s*date|Other\s*details|No\s*bill|Total\s*Due|$)/i);
          if (mName && mName[1]) noDueCustomerName = mName[1].trim();
        }
        logCikka('Detected No Bill Due / Already Paid, customerName=' + (noDueCustomerName || '(none)'));
        notifyCikka({
          billAmount: '0.00',
          minDue: '0.00',
          dueDate: '',
          customerName: noDueCustomerName || '',
        });
        return;
      }

      // B. Check for error messages / alerts anywhere in DOM (invalid card, not found, etc.)
      var errorEls = Array.from(document.querySelectorAll('[role="alert"], [class*="error"], [class*="toast"], [class*="alert"], .text-red-500, p, span, div, h1, h2, h3'));
      for (var ei = 0; ei < errorEls.length; ei++) {
        var elText = (errorEls[ei].innerText || errorEls[ei].textContent || '').trim().toLowerCase();
        if (
          elText.includes('bill not found') ||
          elText.includes('no bill found') ||
          elText.includes('invalid card') ||
          elText.includes('invalid mobile') ||
          elText.includes('invalid detail') ||
          elText.includes('could not find') ||
          elText.includes('unable to fetch') ||
          elText.includes('account not found') ||
          elText.includes('customer not found') ||
          elText.includes('failed to fetch') ||
          elText.includes('no records found') ||
          elText.includes('check the detail') ||
          elText.includes('card does not exist') ||
          elText.includes('biller is currently unavailable')
        ) {
          logCikka('DOM detected error: ' + elText);
          notifyError('CARD_NOT_FOUND', elText);
          return;
        }
      }

      // B. Check for Bill Details screen
      var isBillDetailsScreen = currentUrl.includes('bill-details') ||
                                bodyText.includes('Bill Details') ||
                                bodyText.includes('Total Due Amount') ||
                                (bodyText.includes('Minimum Payable Amount') && bodyText.includes('Customer name'));

      if (isBillDetailsScreen) {
        logCikka('Detected Bill Details screen, extracting fields...');

        // Auto click Other details toggle if available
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

        // 1. Text input for amount (e.g. 26598.76 in screenshot)
        var allInputs = Array.from(document.querySelectorAll('input:not([type="hidden"])'));
        for (var ti = 0; ti < allInputs.length; ti++) {
          var val = allInputs[ti].value ? allInputs[ti].value.trim() : '';
          var cleaned = val.replace(/[^0-9.]/g, '');
          if (cleaned && parseFloat(cleaned) > 0) {
            billAmount = cleaned;
            logCikka('Found amount from input: ' + billAmount);
            break;
          }
        }

        // 2. DOM sibling extraction
        var allNodes = Array.from(document.querySelectorAll('div, p, span, h1, h2, h3, h4, td, th, label'));
        for (var ni = 0; ni < allNodes.length; ni++) {
          var t = (allNodes[ni].innerText || '').trim();
          if (/^Customer\s*name$/i.test(t)) {
            var nxt = allNodes[ni].nextElementSibling;
            if (nxt && nxt.innerText) customerName = nxt.innerText.trim();
          }
          if (/^Due\s*date$/i.test(t)) {
            var nxt = allNodes[ni].nextElementSibling;
            if (nxt && nxt.innerText) dueDate = nxt.innerText.trim();
          }
          if (/^Bill\s*number$/i.test(t)) {
            var nxt = allNodes[ni].nextElementSibling;
            if (nxt && nxt.innerText) billNumber = nxt.innerText.trim();
          }
          if (/^Bill\s*date$/i.test(t)) {
            var nxt = allNodes[ni].nextElementSibling;
            if (nxt && nxt.innerText) billDate = nxt.innerText.trim();
          }
          if (/^Total\s*Due\s*Amount$/i.test(t)) {
            var nxt = allNodes[ni].nextElementSibling;
            if (nxt && nxt.innerText) {
              var m = nxt.innerText.match(/[0-9,]+(?:\.[0-9]+)?/);
              if (m) billAmount = m[0].replace(/,/g, '');
            }
          }
          if (/^Minimum\s*(?:Payable\s*Amount|Amount)$/i.test(t)) {
            var nxt = allNodes[ni].nextElementSibling;
            if (nxt && nxt.innerText) {
              var m = nxt.innerText.match(/[0-9,]+(?:\.[0-9]+)?/);
              if (m) minDue = m[0].replace(/,/g, '');
            }
          }
        }

        // 3. Safe Clean Text Regex
        var cleanText = bodyText.replace(/[\r\n\t]+/g, ' ');
        if (!customerName) {
          var mC = cleanText.match(/Customer\s*name\s*[:\s]+([A-Za-z\s]+?)(?:Bill\s*number|Due\s*date|Bill\s*date|Other\s*details|$)/i);
          if (mC && mC[1]) customerName = mC[1].trim();
        }
        if (!dueDate) {
          var mD = cleanText.match(/Due\s*date\s*[:\s]+([A-Za-z0-9,\s\/\-]+?)(?:Other\s*details|Total\s*Due|$)/i);
          if (mD && mD[1]) dueDate = mD[1].trim();
        }
        if (!billAmount) {
          var mT = cleanText.match(/Total\s*Due\s*Amount\s*[:\s]*₹?\s*([0-9,]+(?:\.[0-9]+)?)/i);
          if (mT && mT[1]) billAmount = mT[1].replace(/,/g, '').trim();
        }
        if (!minDue) {
          var mM = cleanText.match(/Minimum\s*Payable\s*Amount\s*[:\s]*₹?\s*([0-9,]+(?:\.[0-9]+)?)/i);
          if (mM && mM[1]) minDue = mM[1].replace(/,/g, '').trim();
        }

        // 4. NEXT_DATA
        try {
          if (window.__NEXT_DATA__ && window.__NEXT_DATA__.props && window.__NEXT_DATA__.props.pageProps) {
            var pp = window.__NEXT_DATA__.props.pageProps;
            var bObj = pp.billDetails || pp.bill || (pp.bills && pp.bills[0]) || pp;
            if (bObj) {
              if (!billAmount && (bObj.billAmount || bObj.amount || bObj.totalDue)) billAmount = String(bObj.billAmount || bObj.amount || bObj.totalDue);
              if (!minDue && (bObj.minDue || bObj.minimumAmount)) minDue = String(bObj.minDue || bObj.minimumAmount);
              if (!dueDate && (bObj.dueDate || bObj.billDueDate)) dueDate = bObj.dueDate || bObj.billDueDate;
              if (!customerName && bObj.customerName) customerName = bObj.customerName;
            }
          }
        } catch (e) {}

        logCikka('Extraction result: amount=' + billAmount + ', minDue=' + minDue + ', dueDate=' + dueDate + ', name=' + customerName);

        if (billAmount) {
          clearInterval(window.__cikkaLoop);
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

      // C. Biller Form screen (Input Mobile & Last 4)
      var isBillerForm = currentUrl.includes('biller-form') ||
                         bodyText.includes('Fetch bill') ||
                         bodyText.includes('Registered Mobile') ||
                         bodyText.includes('Last 4 digit');

      if (isBillerForm) {
        var inputs = findFormInputs();
        var mobInput = inputs.mobInput;
        var cardInput = inputs.cardInput;

        if (mobInput && cardInput) {
          if (MOBILE_NUMBER && mobInput.value !== MOBILE_NUMBER) {
            setNativeValue(mobInput, MOBILE_NUMBER);
            logCikka('Filled mobile correctly: ' + MOBILE_NUMBER);
          }
          if (LAST4 && cardInput.value !== LAST4) {
            setNativeValue(cardInput, LAST4);
            logCikka('Filled last4 correctly: ' + LAST4);
          }

          var submitBtn = document.querySelector('button[type="submit"]') ||
                          document.querySelector('form button') ||
                          Array.from(document.querySelectorAll('button, [role="button"], a')).find(function(b) {
                            var t = (b.innerText || b.textContent || '').trim().toLowerCase();
                            return t.includes('fetch bill') || t.includes('fetch');
                          });

          var now = Date.now();
          var hasValidLengths = Boolean(mobInput.value && mobInput.value.length === 10 && cardInput.value && cardInput.value.length === 4);

          if (submitBtn && hasValidLengths && (now - lastSubmitTime > 1200) && submitAttempts < 5) {
            submitAttempts++;
            lastSubmitTime = now;
            logCikka('Submitting Fetch bill (attempt ' + submitAttempts + '), btn disabled=' + submitBtn.disabled);
            try {
              if (submitBtn.disabled) {
                submitBtn.disabled = false;
                submitBtn.removeAttribute('disabled');
                submitBtn.setAttribute('aria-disabled', 'false');
              }
              submitBtn.focus();
              submitBtn.click();
              var form = submitBtn.form || document.querySelector('form');
              if (form) {
                if (typeof form.requestSubmit === 'function') {
                  form.requestSubmit(submitBtn);
                } else if (typeof form.submit === 'function') {
                  form.submit();
                }
              }
            } catch (e) {
              logCikka('Submit error: ' + e);
            }
          }

          // Check for error messages / alerts in DOM after submission
          if (submitAttempts > 0) {
            var errorEls = Array.from(document.querySelectorAll('[role="alert"], [class*="error"], [class*="toast"], [class*="alert"], .text-red-500, p, span'));
            for (var ei = 0; ei < errorEls.length; ei++) {
              var elText = (errorEls[ei].innerText || errorEls[ei].textContent || '').trim().toLowerCase();
              if (
                elText.includes('bill not found') ||
                elText.includes('no bill found') ||
                elText.includes('invalid card') ||
                elText.includes('invalid mobile') ||
                elText.includes('invalid detail') ||
                elText.includes('could not find') ||
                elText.includes('unable to fetch') ||
                elText.includes('account not found') ||
                elText.includes('customer not found') ||
                elText.includes('failed to fetch') ||
                elText.includes('no records found') ||
                elText.includes('check the detail') ||
                elText.includes('card does not exist') ||
                elText.includes('biller is currently unavailable')
              ) {
                logCikka('DOM detected error: ' + elText);
                notifyError('CARD_NOT_FOUND', elText);
                return;
              }
            }
          }
        }
      }
    } catch (err) {
      logCikka('Loop error: ' + err);
    }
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
  const webViewRef = useRef<WebView>(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  useEffect(() => {
    if (!sessionUrl) return;

    console.log(`[HeadlessSetu] Initializing headless fetcher with URL: ${sessionUrl}, Bank: ${targetBankName}, Biller: ${billerId}`);
    isResolvedRef.current = false;
    timeoutRef.current = setTimeout(() => {
      if (!isResolvedRef.current) {
        isResolvedRef.current = true;
        console.warn('[HeadlessSetu] BBPS Fetch timeout after', timeoutMs, 'ms');
        onErrorRef.current('BBPS_FETCH_TIMEOUT');
      }
    }, timeoutMs);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [sessionUrl, timeoutMs, targetBankName, billerId]);

  const injectedCode = buildSetuProxyScript({
    mode: 'fetch-only',
    targetBankName,
    billerId,
    mobileNumber,
    last4,
  });

  // Heartbeat re-injection every 2 seconds to guarantee client-side SPA route changes never miss the script
  useEffect(() => {
    if (!sessionUrl) return;

    const heartbeat = setInterval(() => {
      if (!isResolvedRef.current && webViewRef.current) {
        webViewRef.current.injectJavaScript(injectedCode);
      }
    }, 2000);

    return () => clearInterval(heartbeat);
  }, [sessionUrl, injectedCode]);

  if (!sessionUrl) return null;

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'SETU_DEBUG') {
        console.log('[HeadlessSetuProxy]', msg.log);
        return;
      }
      if (msg.type === 'SETU_FETCH_FAILED' && !isResolvedRef.current) {
        console.warn('[HeadlessSetuProxy] Bill fetch failed / card not found:', msg.error, msg.message);
        isResolvedRef.current = true;
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        onErrorRef.current(msg.message || msg.error || 'CARD_NOT_FOUND');
        return;
      }
      if (msg.type === 'SETU_BILL_RESOLVED' && msg.payload?.billAmount && !isResolvedRef.current) {
        console.log('[HeadlessSetuProxy] Bill resolved successfully:', msg.payload);
        isResolvedRef.current = true;
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        onSuccessRef.current(msg.payload);
      }
    } catch (e) {
      // Ignore non-json messages
    }
  };

  return (
    <View style={styles.offscreenContainer} pointerEvents="none">
      <WebView
        ref={webViewRef}
        source={{ uri: sessionUrl }}
        injectedJavaScriptBeforeContentLoaded={injectedCode}
        injectedJavaScript={injectedCode}
        onLoadStart={(nav) => {
          console.log('[HeadlessSetu] Load start:', nav.nativeEvent.url);
        }}
        onLoadEnd={(nav) => {
          console.log('[HeadlessSetu] Load end:', nav.nativeEvent.url);
          webViewRef.current?.injectJavaScript(injectedCode);
        }}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.warn('[HeadlessSetu] WebView error:', nativeEvent.description, nativeEvent.code);
        }}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.warn('[HeadlessSetu] HTTP error:', nativeEvent.statusCode, nativeEvent.url, nativeEvent.description);
        }}
        onNavigationStateChange={(nav) => {
          console.log('[HeadlessSetu] Navigation:', nav.url, 'loading:', nav.loading);
          if (nav.url.includes('bill-details') || nav.url.includes('biller-form')) {
            webViewRef.current?.injectJavaScript(injectedCode);
          }
        }}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        thirdPartyCookiesEnabled={true}
        sharedCookiesEnabled={true}
        mixedContentMode="always"
        androidLayerType="software"
        userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"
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
    top: -10000,
    left: -10000,
    width: SCREEN_WIDTH || 390,
    height: SCREEN_HEIGHT || 844,
    opacity: 0,
    zIndex: -999,
  },
  webview: {
    width: SCREEN_WIDTH || 390,
    height: SCREEN_HEIGHT || 844,
    backgroundColor: 'transparent',
  },
});

export default HeadlessSetuBillFetcher;
