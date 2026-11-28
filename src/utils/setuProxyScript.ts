export interface SetuProxyScriptOptions {
  mode: 'fetch-only' | 'checkout-qr';
  targetBankName?: string;
  billerId?: string;
  mobileNumber?: string;
  last4?: string;
  autoPayAmount?: string;
}

/**
 * Builds the Setu WebView automation script used by both HeadlessSetuBillFetcher
 * (mode: 'fetch-only') and BillpayWebviewScreen checkout (mode: 'checkout-qr').
 * Uses String.raw to guarantee zero escaped-regex corruption.
 */
export function buildSetuProxyScript({
  mode,
  targetBankName = '',
  billerId = '',
  mobileNumber = '',
  last4 = '',
  autoPayAmount = '',
}: SetuProxyScriptOptions): string {
  const safeMode = mode === 'checkout-qr' ? 'checkout-qr' : 'fetch-only';
  const safeBankName = targetBankName.replace(/["\\]/g, '\\$&');
  const safeBillerId = billerId.replace(/["\\]/g, '\\$&');
  const safeMobile = mobileNumber.replace(/["\\]/g, '\\$&');
  const safeLast4 = last4.replace(/["\\]/g, '\\$&');
  const safeAmount = autoPayAmount.replace(/["\\]/g, '\\$&');

  return String.raw`
(function() {
  var bootUrl = window.location.href || '';
  if (window.__cikkaLoop && window.__cikkaLastBootUrl === bootUrl) {
    return;
  }
  window.__cikkaLastBootUrl = bootUrl;

  var MODE = "${safeMode}";
  var TARGET_BANK = "${safeBankName}";
  var TARGET_BILLER_ID = "${safeBillerId}";
  var MOBILE_NUMBER = "${safeMobile}";
  var LAST4 = "${safeLast4}";
  var AUTO_PAY_AMOUNT = "${safeAmount}";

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

  function notifyQrReady() {
    if (window.__cikkaResolved) return;
    window.__cikkaResolved = true;
    logCikka('Setu QR / UPI payment screen ready');
    try {
      msgQueue.push(JSON.stringify({ type: 'SETU_QR_READY' }));
      flushQueue();
    } catch (e) {}
  }

  function notifyAmountLocked(lockedAmount) {
    if (window.__cikkaAmountLockedSent) return;
    window.__cikkaAmountLockedSent = true;
    try {
      msgQueue.push(JSON.stringify({ type: 'SETU_AMOUNT_LOCKED', lockedAmount: String(lockedAmount || '') }));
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

  logCikka('Proxy script initialized (' + MODE + ') on ' + (window.location.href || ''));

  function syncCheckoutOrderBody(urlStr, rawBody) {
    if (MODE !== 'checkout-qr' || !AUTO_PAY_AMOUNT || typeof rawBody !== 'string') return rawBody;
    var u = (urlStr || '').toLowerCase();
    if (u.indexOf('order') === -1 && u.indexOf('pay') === -1 && u.indexOf('bill') === -1 && u.indexOf('checkout') === -1) {
      return rawBody;
    }
    try {
      var parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object') return rawBody;
      var targetRupees = parseFloat(AUTO_PAY_AMOUNT);
      if (isNaN(targetRupees) || targetRupees <= 0) return rawBody;
      var targetPaise = Math.round(targetRupees * 100);

      var patchAmountInObj = function(obj) {
        if (!obj || typeof obj !== 'object') return false;
        var patched = false;
        var keys = ['amount', 'payableAmount', 'paymentAmount', 'orderAmount', 'customAmount'];
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
            var cur = Number(obj[k]);
            if (!isNaN(cur) && cur > 0) {
              // Detect paise vs rupees: if cur is an integer >= 100 and differs from targetRupees
              // (or if billAmount/total is ~100x rupee value), send targetPaise; otherwise send targetRupees.
              var isPaise = Number.isInteger(cur) && cur >= 100 && Math.abs(cur - targetRupees) > 1 && Math.abs(cur - targetPaise) > 0;
              var newVal = isPaise ? targetPaise : targetRupees;
              if (typeof obj[k] === 'string') {
                obj[k] = String(newVal);
              } else {
                obj[k] = newVal;
              }
              patched = true;
            }
          }
        }
        return patched;
      };

      var didPatch = patchAmountInObj(parsed);
      if (!didPatch && parsed.data && typeof parsed.data === 'object') {
        didPatch = patchAmountInObj(parsed.data);
      }
      if (!didPatch && parsed.order && typeof parsed.order === 'object') {
        didPatch = patchAmountInObj(parsed.order);
      }
      if (didPatch) {
        logCikka('Synced Setu POST ' + urlStr + ' amount -> ₹' + targetRupees);
        return JSON.stringify(parsed);
      }
    } catch (e) {}
    return rawBody;
  }

  // 1. Intercept fetch() & XHR in fetch-only mode (and error/checkout amount sync in checkout-qr mode)
  try {
    if (!window.__cikkaFetchWrapped) {
      window.__cikkaFetchWrapped = true;
      var origFetch = window.fetch;
      window.fetch = async function(input, init) {
        try {
          var u = typeof input === 'string' ? input : (input && input.url ? input.url : '');
          if (MODE === 'checkout-qr' && init && init.method && init.method.toUpperCase() === 'POST' && typeof init.body === 'string') {
            if (u.indexOf('order') !== -1 || u.indexOf('pay') !== -1 || u.indexOf('bill') !== -1) {
              logCikka('Setu fetch POST ' + u + ' body: ' + init.body.slice(0, 300));
              var syncedBody = syncCheckoutOrderBody(u, init.body);
              if (syncedBody !== init.body) {
                init = Object.assign({}, init, { body: syncedBody });
              }
            }
          }
        } catch (le) {}
        var res = await origFetch.call(this, input, init);
        try {
          var status = res.status;
          var clone = res.clone();
          clone.json().then(function(data) { inspectPayload(data, status); }).catch(function() {});
        } catch (e) {}
        return res;
      };
    }
  } catch (e) {}

  try {
    if (!window.__cikkaXhrWrapped) {
      window.__cikkaXhrWrapped = true;
      var origXhrOpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function(method, url) {
        this.__cikkaMethod = method;
        this.__cikkaUrl = url;
        return origXhrOpen.apply(this, arguments);
      };
      var origXhrSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function(body) {
        var sendBody = body;
        try {
          if (MODE === 'checkout-qr' && this.__cikkaMethod && String(this.__cikkaMethod).toUpperCase() === 'POST' && typeof body === 'string') {
            var xu = String(this.__cikkaUrl || '');
            if (xu.indexOf('order') !== -1 || xu.indexOf('pay') !== -1 || xu.indexOf('bill') !== -1) {
              logCikka('Setu XHR POST ' + xu + ' body: ' + body.slice(0, 300));
              sendBody = syncCheckoutOrderBody(xu, body);
            }
          }
        } catch (xe) {}
        this.addEventListener('load', function() {
          try {
            var status = this.status;
            var text = this.responseText;
            if (text) {
              inspectPayload(JSON.parse(text), status);
            }
          } catch (e) {}
        });
        return origXhrSend.call(this, sendBody);
      };
    }
  } catch (e) {}

  function inspectPayload(data, status) {
    if (!data || typeof data !== 'object') return;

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
      var errStr = String(errMsg);
      var isOrderLock = errStr.toLowerCase().includes('previous order') || errStr.toLowerCase().includes('already in progress');
      logCikka('Network intercept detected error payload: ' + JSON.stringify(errStr));
      notifyError(isOrderLock ? 'ORDER_IN_PROGRESS' : 'CARD_NOT_FOUND', errStr);
      return;
    }

    if (MODE !== 'fetch-only') return;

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
    var rawAmt = b.billAmount !== undefined ? b.billAmount : (b.amount !== undefined ? b.amount : (b.totalDue !== undefined ? b.totalDue : b.totalAmount));
    if (rawAmt === undefined || rawAmt === null) return;

    var amtStr = String(rawAmt).replace(/₹/g, '').replace(/,/g, '').trim();
    var finalAmount = amtStr;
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
      var lastValue = element.value;
      var proto = window.HTMLInputElement.prototype;
      var descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(element, value);
      } else {
        element.value = value;
      }
      var tracker = element._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') {
        tracker.setValue(lastValue);
      }
      element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      element.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));

      // Also invoke React's synthetic onChange handler directly if attached on the fiber props
      try {
        var propKey = Object.keys(element).find(function(k) {
          return k.indexOf('__reactProps$') === 0 || k.indexOf('__reactEventHandlers$') === 0;
        });
        if (propKey && element[propKey] && typeof element[propKey].onChange === 'function') {
          element[propKey].onChange({
            target: element,
            currentTarget: element,
            type: 'change',
            bubbles: true,
            preventDefault: function() {},
            stopPropagation: function() {},
          });
        }
      } catch (re) {}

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

  function findAmountInput() {
    var allInputs = Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="search"])')).filter(function(inp) {
      if (inp.offsetParent === null && inp.getBoundingClientRect().width === 0) return false;
      var nm = (inp.name || '').toLowerCase();
      var id = (inp.id || '').toLowerCase();
      var ph = (inp.placeholder || '').toLowerCase();
      var al = (inp.getAttribute('aria-label') || '').toLowerCase();
      var meta = nm + ' ' + id + ' ' + ph + ' ' + al;
      if (meta.includes('mobile') || meta.includes('phone') || meta.includes('last 4') || meta.includes('last4') || meta.includes('card')) {
        return false;
      }
      if (parseInt(inp.maxLength, 10) === 4) {
        return false;
      }
      return true;
    });
    for (var i = 0; i < allInputs.length; i++) {
      var inp = allInputs[i];
      var t = (inp.type || '').toLowerCase();
      var im = (inp.getAttribute('inputmode') || '').toLowerCase();
      var nm = (inp.name || '').toLowerCase();
      var id = (inp.id || '').toLowerCase();
      var ph = (inp.placeholder || '').toLowerCase();
      var al = (inp.getAttribute('aria-label') || '').toLowerCase();
      if (t === 'number' || im === 'decimal' || im === 'numeric' || nm.includes('amount') || id.includes('amount') || ph.includes('amount') || ph.includes('enter') || al.includes('amount')) {
        return inp;
      }
      var ancestorTxt = (inp.parentElement && inp.parentElement.parentElement ? inp.parentElement.parentElement.innerText : (inp.parentElement ? inp.parentElement.innerText : '')).toLowerCase();
      if (ancestorTxt.includes('₹') || ancestorTxt.includes('amount') || ancestorTxt.includes('payable') || ancestorTxt.includes('custom')) {
        return inp;
      }
    }
    var numericInput = allInputs.find(function(inp) {
      var v = (inp.value || '').replace(/[^0-9.]/g, '');
      return v.length > 0 && parseFloat(v) > 0;
    });
    if (numericInput) return numericInput;
    // On bill-details, if there is a single visible text/tel input, it is the custom amount input
    if (allInputs.length === 1) return allInputs[0];
    return null;
  }

  function getBankSearchKey(rawBankName) {
    var lower = (rawBankName || '').toLowerCase();
    var knownBanks = [
      'hdfc', 'icici', 'axis', 'sbi', 'kotak', 'idfc', 'rbl', 'indusind',
      'bob', 'baroda', 'au', 'federal', 'yes', 'amex', 'american express',
      'hsbc', 'standard chartered', 'bandhan', 'dbs', 'citi', 'onecard', 'slice'
    ];
    for (var i = 0; i < knownBanks.length; i++) {
      if (lower.includes(knownBanks[i])) return knownBanks[i];
    }
    var stripped = lower.replace(/\s*(credit\s*card|bank|card|regalia|infinia|sapphiro|magnus|aurum|millennia|simplyclick|platinum).*$/i, '').trim();
    return stripped.split(/\s+/)[0] || '';
  }

  var submitAttempts = 0;
  var lastSubmitTime = 0;
  var paySubmitAttempts = 0;
  var lastPaySubmitTime = 0;
  var lastCategoryClickTime = 0;
  var categoryClickAttempts = 0;
  var lastBankClickTime = 0;
  var bankClickAttempts = 0;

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

      // A. Error detection
      var errorEls = Array.from(document.querySelectorAll('[role="alert"], [class*="error"], [class*="toast"], [class*="alert"], .text-red-500, p, span, div, h1, h2, h3'));
      for (var ei = 0; ei < errorEls.length; ei++) {
        var elText = (errorEls[ei].innerText || errorEls[ei].textContent || '').trim().toLowerCase();
        if (
          elText.includes('unexpected error while loading') ||
          elText.includes('starting afresh')
        ) {
          logCikka('DOM detected Setu 500 error page');
          notifyError('SETU_PAGE_ERROR', 'Bharat Connect encountered a temporary error loading this biller.');
          return;
        }
        if (
          elText.includes('previous order') ||
          elText.includes('already in progress')
        ) {
          logCikka('DOM detected active order lock: ' + elText);
          notifyError('ORDER_IN_PROGRESS', 'A payment order for this card is already in progress on Bharat Connect. Please wait 2–3 minutes before retrying, or continue manually.');
          return;
        }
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

      // B. Checkout-QR mode: detect when Setu QR / UPI payment screen is rendered
      if (MODE === 'checkout-qr') {
        var isQrUrl = /\/(pay|payment|qr|upi|checkout)/i.test(currentUrl) &&
                      !currentUrl.includes('biller-form') &&
                      !currentUrl.includes('bill-details');
        var hasQrVisual = Boolean(
          document.querySelector('canvas, img[src*="qr" i], img[alt*="qr" i], svg[class*="qr" i], [class*="qr-code" i], [class*="qrcode" i]')
        );
        var hasUpiApps = lowerBody.includes('scan') ||
                         lowerBody.includes('upi') ||
                         lowerBody.includes('gpay') ||
                         lowerBody.includes('google pay') ||
                         lowerBody.includes('phonepe') ||
                         lowerBody.includes('paytm');

        if ((isQrUrl && (hasQrVisual || hasUpiApps)) || (hasQrVisual && hasUpiApps && !lowerBody.includes('fetch bill'))) {
          notifyQrReady();
          return;
        }
      }

      // C. No bill due / already paid
      if (bodyText.includes('No bills due') || bodyText.includes('No outstanding') || bodyText.includes('already paid')) {
        if (MODE === 'fetch-only') {
          notifyCikka({
            billAmount: '0.00',
            minDue: '0.00',
            dueDate: new Date().toISOString(),
            customerName: 'CIKKA MEMBER',
          });
        } else {
          notifyError('NO_BILL_DUE', 'No bills due for this card.');
        }
        return;
      }

      // D. Bill Details screen (never match while still on biller-form!)
      var isStillOnBillerForm = currentUrl.includes('biller-form') || bodyText.includes('Fetch bill');
      var isBillDetailsScreen = !isStillOnBillerForm && (
                                currentUrl.includes('bill-details') ||
                                bodyText.includes('Bill Details') ||
                                bodyText.includes('Total Due Amount') ||
                                (bodyText.includes('Minimum Payable Amount') && bodyText.includes('Customer name'))
                              );

      if (isBillDetailsScreen) {
        if (MODE === 'checkout-qr') {
          if (!AUTO_PAY_AMOUNT) {
            // Direct-to-Setu-custom-amount mode: stop here and reveal Setu's bill-details screen
            // Wait one tick after URL lands on bill-details so Setu's amount UI is painted
            if (window.__cikkaBillDetailsUrl !== currentUrl) {
              window.__cikkaBillDetailsUrl = currentUrl;
              window.__cikkaBillDetailsSeenAt = Date.now();
              return;
            }
            if (Date.now() - (window.__cikkaBillDetailsSeenAt || 0) < 250) {
              return;
            }
            logCikka('Bill-details ready for user amount customization');
            clearInterval(window.__cikkaLoop);
            notifyQrReady();
            return;
          }

          if (window.__cikkaBillDetailsUrl !== currentUrl) {
            window.__cikkaBillDetailsUrl = currentUrl;
            window.__cikkaAmountSetAttempts = 0;
            window.__cikkaAmountSetAt = 0;
            window.__cikkaMissingAmtTicks = 0;
            window.__cikkaCustomToggleClicked = false;
          }
          var amtInput = findAmountInput();

          // Log bill-details controls once per URL (once inputs/buttons have rendered) for exact diagnostics
          if (!window.__cikkaLoggedBillDetails && amtInput) {
            window.__cikkaLoggedBillDetails = true;
            try {
              var dbgInputs = Array.from(document.querySelectorAll('input')).map(function(i) {
                return (i.type || 'text') + ':' + (i.name || i.placeholder || '') + '=' + (i.value || '') + (i.checked ? '(chk)' : '') + (i.disabled ? '(dis)' : '') + (i.readOnly ? '(ro)' : '');
              }).join(' | ');
              var dbgBtns = Array.from(document.querySelectorAll('button, [role="radio"], label')).map(function(b) {
                return (b.innerText || b.textContent || '').trim().replace(/\s+/g, ' ');
              }).filter(Boolean).slice(0, 10).join(' | ');
              logCikka('Bill-details inputs: ' + dbgInputs);
              logCikka('Bill-details controls: ' + dbgBtns);
              logCikka('Bill-details text: ' + bodyText.replace(/\s+/g, ' ').slice(0, 300));
            } catch (e) {}
          }

          // 1. Always select Custom / Other / Edit option (or unchecked radio near amtInput) before filling amtInput
          if (!window.__cikkaCustomToggleClicked) {
            var nearbyRadio = null;
            if (amtInput) {
              var container = amtInput.parentElement;
              for (var rDepth = 0; rDepth < 4 && container; rDepth++) {
                var r = container.querySelector('input[type="radio"], [role="radio"]');
                if (r && !r.checked && r.getAttribute('aria-checked') !== 'true') {
                  nearbyRadio = r;
                  break;
                }
                container = container.parentElement;
              }
            }
            var customToggle = nearbyRadio || Array.from(document.querySelectorAll('button, label, [role="radio"], [role="button"], input[type="radio"], span, div')).find(function(el) {
              var t = (el.innerText || el.textContent || el.getAttribute('aria-label') || '').trim().toLowerCase();
              var cls = (el.className && typeof el.className === 'string') ? el.className.toLowerCase() : '';
              return (
                t === 'custom' ||
                t === 'custom amount' ||
                t === 'other' ||
                t === 'other amount' ||
                t === 'pay other amount' ||
                t === 'pay another amount' ||
                t === 'enter custom amount' ||
                t === 'edit' ||
                t === 'change' ||
                cls.includes('edit')
              );
            });
            if (customToggle) {
              window.__cikkaCustomToggleClicked = true;
              logCikka('Clicking Setu custom/edit toggle: ' + (customToggle.innerText || customToggle.className || 'toggle'));
              try {
                var clickableToggle = customToggle.closest('button, label, [role="radio"], [role="button"]') || customToggle;
                clickableToggle.click();
              } catch (e) {}
              return;
            }
          }

          // 2. Prefill custom / chosen amount into Setu's amount input and wait for React state commit
          if (AUTO_PAY_AMOUNT) {
            if (!amtInput) {
              window.__cikkaMissingAmtTicks = (window.__cikkaMissingAmtTicks || 0) + 1;
              logCikka('Bill-details: amount input not found yet (tick ' + window.__cikkaMissingAmtTicks + ')');
              if (window.__cikkaMissingAmtTicks >= 6) {
                // Never silently pay the wrong amount if Setu has no editable amount input
                notifyAmountLocked('');
              }
              return;
            }

            var currentClean = (amtInput.value || '').replace(/₹/g, '').replace(/,/g, '').trim();
            var targetNum = parseFloat(AUTO_PAY_AMOUNT);
            var currentNum = parseFloat(currentClean);

            if (amtInput.disabled || amtInput.readOnly) {
              if (!isNaN(targetNum) && !isNaN(currentNum) && Math.abs(targetNum - currentNum) > 0.01) {
                notifyAmountLocked(currentClean);
                return;
              }
            } else if (isNaN(currentNum) || isNaN(targetNum) || Math.abs(targetNum - currentNum) > 0.01) {
              if ((window.__cikkaAmountSetAttempts || 0) < 6) {
                window.__cikkaAmountSetAttempts = (window.__cikkaAmountSetAttempts || 0) + 1;
                window.__cikkaAmountSetAt = Date.now();
                setNativeValue(amtInput, AUTO_PAY_AMOUNT);
                logCikka('Prefilled Setu custom amount: ' + AUTO_PAY_AMOUNT + ' (was ' + currentClean + ', attempt ' + window.__cikkaAmountSetAttempts + ')');
                return;
              } else {
                // Could not update Setu amount input — reveal Setu screen so user isn't charged wrong amount
                notifyAmountLocked(currentClean);
                return;
              }
            } else if (window.__cikkaAmountSetAt && (Date.now() - window.__cikkaAmountSetAt < 250)) {
              // Wait for React to commit the updated amount before clicking Pay
              return;
            }
          }

          // 3. Auto-click Proceed to Pay / Pay button only after amount is verified (and only ONCE per bill-details URL)
          if (window.__cikkaPayClickedForUrl === currentUrl) {
            return;
          }
          var payCandidates = Array.from(document.querySelectorAll('button, [role="button"]'));
          var payBtn = payCandidates.find(function(b) {
            var t = (b.innerText || b.textContent || '').trim().toLowerCase();
            if (!t || t.includes('fetch') || t.includes('back') || t.includes('cancel') || t.includes('pay bills') || t.includes('billpay') || t.includes('other details')) {
              return false;
            }
            return t === 'pay' || t.startsWith('pay ') || t.startsWith('pay₹') || t.includes('proceed');
          });
          var nowPay = Date.now();
          var isPayBtnDisabled = Boolean(payBtn && (payBtn.disabled || payBtn.getAttribute('aria-disabled') === 'true'));
          if (payBtn && !isPayBtnDisabled && (nowPay - lastPaySubmitTime > 800) && paySubmitAttempts < 3) {
            paySubmitAttempts++;
            lastPaySubmitTime = nowPay;
            window.__cikkaPayClickedForUrl = currentUrl;
            logCikka('Clicking Setu Pay button (attempt ' + paySubmitAttempts + '): ' + (payBtn.innerText || '').trim());
            try {
              payBtn.focus();
              payBtn.click();
            } catch (e) {}
          }
          return;
        }

        // fetch-only mode: extract bill details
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

        var allInputs = Array.from(document.querySelectorAll('input:not([type="hidden"])'));
        for (var ti = 0; ti < allInputs.length; ti++) {
          var val = allInputs[ti].value ? allInputs[ti].value.trim() : '';
          var cleaned = val.replace(/[^0-9.]/g, '');
          if (cleaned && parseFloat(cleaned) > 0) {
            billAmount = cleaned;
            break;
          }
        }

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

      // E1. Pay Bills categories home fallback: if Setu opened on categories grid, click "Credit Card"
      var isBillerFormPre = currentUrl.includes('biller-form') ||
                            bodyText.includes('Fetch bill') ||
                            bodyText.includes('Registered Mobile') ||
                            bodyText.includes('Last 4 digit');
      if (MODE === 'checkout-qr' && !isBillerFormPre && !isBillDetailsScreen) {
        var nowCat = Date.now();
        var looksLikeCategoriesHome = lowerBody.includes('electricity') && lowerBody.includes('credit card') && !lowerBody.includes('hdfc');
        if (looksLikeCategoriesHome && (nowCat - lastCategoryClickTime > 1500) && categoryClickAttempts < 4) {
          var catEls = Array.from(document.querySelectorAll('button, a, [role="button"], div, li, span'));
          var ccEl = catEls.find(function(el) {
            var txt = (el.innerText || el.textContent || '').trim().toLowerCase();
            return txt === 'credit card' || txt === 'credit cards';
          });
          if (ccEl) {
            categoryClickAttempts++;
            lastCategoryClickTime = nowCat;
            logCikka('Auto-clicking Credit Card category (attempt ' + categoryClickAttempts + ')');
            try {
              var clickableCat = ccEl.closest('button, a, [role="button"]') || ccEl;
              clickableCat.click();
            } catch (e) {}
            return;
          }
        }
      }

      // E2. Biller list fallback: auto-click matching bank card if Setu lands on biller list
      if (TARGET_BANK && !isBillerFormPre && !isBillDetailsScreen) {
        var searchKey = getBankSearchKey(TARGET_BANK);
        var nowBank = Date.now();
        if (searchKey.length >= 2) {
          // Filter via biller search box if present on /billers/ page
          var searchInput = Array.from(document.querySelectorAll('input[type="search"], input[placeholder*="search" i], input[placeholder*="biller" i]')).find(function(inp) {
            return inp.offsetParent !== null || inp.getBoundingClientRect().width > 0;
          });
          if (searchInput && !(searchInput.value || '').toLowerCase().includes(searchKey) && !window.__cikkaSearchFilled) {
            window.__cikkaSearchFilled = true;
            setNativeValue(searchInput, searchKey);
            logCikka('Filtered biller list with search: ' + searchKey);
            return;
          }

          if ((nowBank - lastBankClickTime > 1000) && bankClickAttempts < 5) {
            var isValidBillerMatch = function(el) {
              if (!el || (el.offsetParent === null && el.getBoundingClientRect().width === 0)) return false;
              if (el.closest && el.closest('header, nav')) return false;
              var txt = (el.innerText || el.textContent || '').trim().toLowerCase();
              if (!txt || txt.length > 80) return false;
              if (txt.includes('←') || txt.includes('cikka') || txt.includes('all biller') || txt.includes('search') || txt.includes('pay bills')) return false;
              return txt.includes(searchKey);
            };
            var primaryEls = Array.from(document.querySelectorAll('a, button, [role="button"], li'));
            var matchEl = primaryEls.find(isValidBillerMatch);
            if (!matchEl) {
              // Pick the innermost text element (reverse DOM order) so we don't hit an outer non-clickable wrapper div
              var fallbackEls = Array.from(document.querySelectorAll('span, p, div')).reverse();
              matchEl = fallbackEls.find(isValidBillerMatch);
            }
            if (matchEl) {
              bankClickAttempts++;
              lastBankClickTime = nowBank;
              var clickableBiller = matchEl.closest('a, button, li, [role="button"]') || matchEl;
              var walk = matchEl;
              while (clickableBiller === matchEl && walk && walk.parentElement && walk.parentElement !== document.body) {
                var pStyle = window.getComputedStyle ? window.getComputedStyle(walk.parentElement) : null;
                if (pStyle && pStyle.cursor === 'pointer') {
                  clickableBiller = walk.parentElement;
                  break;
                }
                walk = walk.parentElement;
              }
              logCikka('Auto-selecting bank biller: ' + searchKey + ' -> ' + clickableBiller.tagName + ' "' + (clickableBiller.innerText || '').trim().slice(0, 30) + '" (attempt ' + bankClickAttempts + ')');
              try {
                var dispatchClickSequence = function(target) {
                  if (!target) return;
                  var opts = { bubbles: true, cancelable: true, view: window };
                  try { target.dispatchEvent(new PointerEvent('pointerdown', opts)); } catch (pe) {}
                  try { target.dispatchEvent(new MouseEvent('mousedown', opts)); } catch (me) {}
                  try { target.dispatchEvent(new PointerEvent('pointerup', opts)); } catch (pe2) {}
                  try { target.dispatchEvent(new MouseEvent('mouseup', opts)); } catch (me2) {}
                  try { target.click(); } catch (ce) {}
                  try { target.dispatchEvent(new MouseEvent('click', opts)); } catch (me3) {}
                };
                dispatchClickSequence(matchEl);
                if (clickableBiller !== matchEl) dispatchClickSequence(clickableBiller);
              } catch (e) {}
              return;
            }
          }
        }
      }

      // F. Biller Form screen (Input Mobile & Last 4)
      var isBillerForm = currentUrl.includes('biller-form') ||
                         bodyText.includes('Fetch bill') ||
                         bodyText.includes('Registered Mobile') ||
                         bodyText.includes('Last 4 digit');

      if (isBillerForm) {
        var inputs = findFormInputs();
        var mobInput = inputs.mobInput;
        var cardInput = inputs.cardInput;

        if (mobInput && cardInput) {
          var didFillField = false;
          if (MOBILE_NUMBER && mobInput.value !== MOBILE_NUMBER) {
            setNativeValue(mobInput, MOBILE_NUMBER);
            logCikka('Filled mobile correctly: ' + MOBILE_NUMBER);
            didFillField = true;
          }
          if (LAST4 && cardInput.value !== LAST4) {
            setNativeValue(cardInput, LAST4);
            logCikka('Filled last4 correctly: ' + LAST4);
            didFillField = true;
          }
          if (didFillField) {
            window.__cikkaFormFilledAt = Date.now();
            return;
          }
          if (window.__cikkaFormFilledAt && (Date.now() - window.__cikkaFormFilledAt < 300)) {
            return;
          }

          var submitBtn = document.querySelector('button[type="submit"]') ||
                          document.querySelector('form button') ||
                          Array.from(document.querySelectorAll('button, [role="button"], a')).find(function(b) {
                            var t = (b.innerText || b.textContent || '').trim().toLowerCase();
                            return t.includes('fetch bill') || t.includes('fetch');
                          });

          var now = Date.now();
          var hasValidLengths = Boolean(mobInput.value && mobInput.value.length === 10 && cardInput.value && cardInput.value.length === 4);
          var isSubmitDisabled = Boolean(submitBtn && (submitBtn.disabled || submitBtn.getAttribute('aria-disabled') === 'true'));

          if (submitBtn && hasValidLengths && !isSubmitDisabled && (now - lastSubmitTime > 900) && submitAttempts < 6) {
            lastSubmitTime = now;
            submitAttempts++;
            logCikka('Submitting Fetch bill (attempt ' + submitAttempts + ')');
            try {
              submitBtn.focus();
              submitBtn.click();
            } catch (e) {
              logCikka('Submit error: ' + e);
            }
          }
        }
      }
    } catch (err) {
      logCikka('Loop error: ' + err);
    }
  }, 200);
})();
true;
`;
}

/**
 * Lightweight observer injected on ALL Setu BillPay screens (Credit Card, Electricity,
 * Loan Repayment, Insurance, etc.) to detect Setu's Payment Successful screen, scrape
 * real transaction details, and post `SETU_PAYMENT_SUCCESS` to React Native.
 */
export function buildSetuSuccessObserverScript(defaultCategory = 'Bill Payment'): string {
  const safeCategory = (defaultCategory || 'Bill Payment').replace(/["\\]/g, '\\$&');
  return String.raw`
(function() {
  if (window.__cikkaSuccessObserverBooted) return;
  window.__cikkaSuccessObserverBooted = true;

  var DEFAULT_CATEGORY = "${safeCategory}";

  function postSuccess(payload) {
    try {
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'SETU_PAYMENT_SUCCESS',
          payload: payload
        }));
      }
    } catch (e) {}
  }

  function extractByLabel(lines, labelRegex) {
    for (var i = 0; i < lines.length; i++) {
      if (labelRegex.test(lines[i])) {
        if (lines[i + 1]) return lines[i + 1].trim();
      }
    }
    return '';
  }

  if (window.__cikkaSuccessTimer) clearInterval(window.__cikkaSuccessTimer);
  window.__cikkaSuccessTimer = setInterval(function() {
    try {
      var bodyText = document.body ? (document.body.innerText || '') : '';
      if (!bodyText) return;
      var lower = bodyText.toLowerCase();

      var hasSuccessHeadline =
        lower.indexOf('payment successful') !== -1 ||
        lower.indexOf('bill payment successful') !== -1;
      var hasTxnDetails =
        lower.indexOf('b-connect transaction id') !== -1 ||
        lower.indexOf('transaction id') !== -1 ||
        lower.indexOf('payment details') !== -1;

      if (!hasSuccessHeadline || !hasTxnDetails) return;

      var lines = bodyText.split(/\r?\n/).map(function(s) { return s.trim(); }).filter(Boolean);

      var bConnectTxnId = extractByLabel(lines, /^b-?connect\s+transaction\s+id$/i) ||
                          extractByLabel(lines, /^transaction\s+id$/i);
      var billerName = extractByLabel(lines, /^biller$/i);
      var customerName = extractByLabel(lines, /^customer\s+name$/i);
      var paidVia = extractByLabel(lines, /^paid\s+via$/i) || 'UPI';

      var titleLine = lines.find(function(l) {
        return /payment\s+successful/i.test(l);
      }) || (DEFAULT_CATEGORY + ' payment successful!');

      var completedLine = lines.find(function(l) {
        return /^completed\s+on\s+/i.test(l);
      }) || '';
      var completedAt = completedLine.replace(/^completed\s+on\s+/i, '').trim();

      var amountStr = '';
      for (var li = 0; li < lines.length; li++) {
        var mAmt = lines[li].match(/^₹\s*([0-9,]+(?:\.[0-9]+)?)$/);
        if (mAmt && mAmt[1]) {
          amountStr = mAmt[1].replace(/,/g, '');
          break;
        }
      }
      if (!amountStr) {
        var mInline = bodyText.match(/₹\s*([0-9,]+(?:\.[0-9]+)?)/);
        if (mInline && mInline[1]) amountStr = mInline[1].replace(/,/g, '');
      }

      var dedupeKey = bConnectTxnId || (amountStr + '_' + billerName + '_' + completedAt);
      if (!dedupeKey || window.__cikkaSentSuccessKey === dedupeKey) return;
      window.__cikkaSentSuccessKey = dedupeKey;

      var inferredCategory = DEFAULT_CATEGORY;
      var tl = titleLine.toLowerCase();
      if (tl.indexOf('credit card') !== -1) inferredCategory = 'Credit Card';
      else if (tl.indexOf('electricity') !== -1) inferredCategory = 'Electricity';
      else if (tl.indexOf('loan') !== -1) inferredCategory = 'Loan Repayment';
      else if (tl.indexOf('insurance') !== -1) inferredCategory = 'Insurance';
      else if (tl.indexOf('dth') !== -1) inferredCategory = 'DTH';
      else if (tl.indexOf('mobile') !== -1) inferredCategory = 'Mobile Postpaid';
      else if (tl.indexOf('gas') !== -1) inferredCategory = 'Gas';
      else if (tl.indexOf('broadband') !== -1) inferredCategory = 'Broadband';
      else if (tl.indexOf('water') !== -1) inferredCategory = 'Water';

      clearInterval(window.__cikkaSuccessTimer);
      postSuccess({
        amount: amountStr || '0',
        title: titleLine,
        completedAt: completedAt,
        bConnectTxnId: bConnectTxnId,
        billerName: billerName,
        customerName: customerName,
        paidVia: paidVia,
        category: inferredCategory
      });
    } catch (e) {}
  }, 400);
})();
true;
`;
}

