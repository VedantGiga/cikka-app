export interface SetuProxyScriptOptions {
  mode: 'fetch-only' | 'checkout-qr';
  targetBankName?: string;
  billerId?: string;
  mobileNumber?: string;
  last4?: string;
  autoPayAmount?: string;
}

/**
 * Builds the Setu WebView automation script used by the Pay Now checkout (BillpayWebviewScreen)
 * and the headless receipt/transactions sync (modes: 'fetch-only', 'checkout-qr').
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
          var reqUrl = typeof input === 'string' ? input : (input && input.url ? input.url : '');
          var clone = res.clone();
          clone.text().then(function(txt) {
            if (!txt) return;
            if (MODE === 'fetch-only' && reqUrl.indexOf('/api/bills/fetch') !== -1) {
              logCikka('Setu fetch API (' + status + ') ' + reqUrl + ': ' + txt.slice(0, 400));
            }
            try {
              inspectPayload(JSON.parse(txt), status);
              return;
            } catch (je) {}
            if (MODE === 'fetch-only' && (txt.indexOf('billAmount') !== -1 || txt.indexOf('totalDue') !== -1 || txt.indexOf('minimumAmount') !== -1)) {
              var rscAmt = (txt.match(/"(?:billAmount|totalDue|totalAmount|amount)"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?/) || [])[1];
              var rscMin = (txt.match(/"(?:minDue|minimumAmount|minimumPayableAmount)"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?/) || [])[1];
              var rscDue = (txt.match(/"(?:dueDate|billDueDate|paymentDueDate)"\s*:\s*"([^"]+)"/) || [])[1];
              var rscName = (txt.match(/"customerName"\s*:\s*"([^"]+)"/) || [])[1];
              if (rscAmt !== undefined) {
                logCikka('Extracted bill from RSC/text stream: amount=' + rscAmt);
                extractFromBillObj({
                  billAmount: rscAmt,
                  minDue: rscMin,
                  dueDate: rscDue,
                  customerName: rscName,
                }, null);
              }
            }
          }).catch(function() {});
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
                   data.status === 'Failure' ||
                   data.status === 'ERROR' ||
                   Boolean(data.error) ||
                   Boolean(data.errors) ||
                   Boolean(data.errorCode) ||
                   Boolean(data.failureReason);

    if (isFailed) {
      var errMsg = (data.failureReason && (data.failureReason.message || data.failureReason.code)) ||
                   (data.error && (data.error.message || data.error.title || data.error.code)) ||
                   data.message ||
                   (Array.isArray(data.errors) && data.errors[0] && (data.errors[0].message || data.errors[0])) ||
                   'CARD_NOT_FOUND';
      var errStr = String(errMsg);
      var errLow = errStr.toLowerCase();
      var isNoDueConfirmed = errLow.includes('no bill due') ||
                             errLow.includes('no bills due') ||
                             errLow.includes('payment received') ||
                             errLow.includes('already paid') ||
                             errLow.includes('no outstanding') ||
                             errLow.includes('no amount due') ||
                             errLow.includes('zero due');
      if (MODE === 'fetch-only' && isNoDueConfirmed) {
        logCikka('Bank confirmed card exists with no bill due: ' + errStr);
        notifyCikka({
          billAmount: '0.00',
          minDue: '0.00',
          dueDate: '',
          customerName: (data && (data.customerName || (data.data && data.data.customerName))) || '',
        });
        return;
      }
      var isOrderLock = errLow.includes('previous order') || errLow.includes('already in progress');
      logCikka('Network intercept detected error payload: ' + JSON.stringify(errStr));
      notifyError(isOrderLock ? 'ORDER_IN_PROGRESS' : 'CARD_NOT_FOUND', errStr);
      return;
    }

    if (MODE !== 'fetch-only') return;

    var rawTarget = data.data || data.payload || data.bill || data.billDetails || data.billerResponse || data.result || data;
    var target = (rawTarget && (rawTarget.billDetails || rawTarget.billerResponse || rawTarget.bill)) || rawTarget;
    if (target && (target.success === false || target.status === 'FAILED' || target.status === 'Failure' || target.error || target.failureReason)) {
      var tErr = String((target.failureReason && (target.failureReason.message || target.failureReason.code)) || target.message || target.error || 'CARD_NOT_FOUND');
      var tLow = tErr.toLowerCase();
      if (
        tLow.includes('no bill due') ||
        tLow.includes('no bills due') ||
        tLow.includes('payment received') ||
        tLow.includes('already paid') ||
        tLow.includes('no outstanding') ||
        tLow.includes('no amount due') ||
        tLow.includes('zero due')
      ) {
        logCikka('Bank confirmed card exists with no bill due: ' + tErr);
        notifyCikka({
          billAmount: '0.00',
          minDue: '0.00',
          dueDate: '',
          customerName: target.customerName || '',
        });
        return;
      }
      notifyError('CARD_NOT_FOUND', tErr);
      return;
    }

    var bills = Array.isArray(target && target.bills) ? target.bills : (Array.isArray(target) ? target : null);
    if (bills && bills.length > 0) {
      for (var i = 0; i < bills.length; i++) {
        var b = bills[i];
        if (b && (b.billAmount !== undefined || b.amount !== undefined || b.totalDue !== undefined || b.totalAmount !== undefined)) {
          extractFromBillObj(b, target);
          return;
        }
      }
    }
    if (target && (target.billAmount !== undefined || target.amount !== undefined || target.totalDue !== undefined || target.totalAmount !== undefined)) {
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
    var extractedDueDate = b.dueDate || b.billDueDate || b.due_date || b.paymentDueDate || (parent && (parent.dueDate || parent.billDueDate || parent.due_date));
    var addl = b.additionalInfo || (parent && parent.additionalInfo);
    if (Array.isArray(addl)) {
      for (var j = 0; j < addl.length; j++) {
        var entry = addl[j];
        var n = (entry.name || entry.paramName || '').toLowerCase();
        if (n.includes('minimum') && entry.value) {
          minDue = entry.value;
        }
        if (!extractedDueDate && n.includes('due') && n.includes('date') && entry.value) {
          extractedDueDate = entry.value;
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
      dueDate: extractedDueDate,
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
      var bodyText = document.body ? (document.body.innerText || document.body.textContent || '') : '';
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

      // C. No bill due / already paid / no bill data available
      // Wait briefly on /bill-details/ before accepting "no bill data available" in case Next.js
      // is still hydrating the real bill response.
      var hasExplicitNoDue =
        lowerBody.includes('no bills due') ||
        lowerBody.includes('no bill due') ||
        lowerBody.includes('no outstanding') ||
        lowerBody.includes('already paid');
      var hasNoBillData =
        lowerBody.includes('no bill data available') ||
        lowerBody.includes('no bill available') ||
        lowerBody.includes('no data available');

      var extractCustomerName = function() {
        var nameNodes = Array.from(document.querySelectorAll('div, span, p, td, th, dt, dd, label'));
        for (var nni = 0; nni < nameNodes.length; nni++) {
          var nt = (nameNodes[nni].innerText || '').trim();
          if (/^Customer\s*name$/i.test(nt)) {
            var nNext = nameNodes[nni].nextElementSibling;
            if (nNext && nNext.innerText) return nNext.innerText.trim();
          }
        }
        var cleanBodyForName = bodyText.replace(/[\r\n\t]+/g, ' ');
        var mName = cleanBodyForName.match(/Customer\s*name\s*[:\s]+([A-Za-z.\s]+?)(?:Bill\s*number|Due\s*date|Bill\s*date|Other\s*details|No\s*bill|Total\s*Due|$)/i);
        return (mName && mName[1]) ? mName[1].trim() : '';
      };

      if (hasNoBillData && !hasExplicitNoDue) {
        if (window.__cikkaNoDataSeenUrl !== currentUrl) {
          window.__cikkaNoDataSeenUrl = currentUrl;
          window.__cikkaNoDataSeenAt = Date.now();
        }
        if (Date.now() - (window.__cikkaNoDataSeenAt || 0) < 2500) {
          // Give Setu up to 2.5s to replace placeholder with real bill data
        } else if (MODE === 'fetch-only') {
          logCikka('Bill-details confirmed: No bill data available after 2.5s');
          notifyCikka({
            billAmount: '0.00',
            minDue: '0.00',
            dueDate: '',
            customerName: extractCustomerName(),
          });
          return;
        }
      }

      if (hasExplicitNoDue) {
        if (MODE === 'fetch-only') {
          notifyCikka({
            billAmount: '0.00',
            minDue: '0.00',
            dueDate: '',
            customerName: extractCustomerName(),
          });
        } else {
          notifyError('NO_BILL_DUE', 'No bills due for this card.');
        }
        return;
      }

      // D. Bill Details screen (never match while biller-form DOM is still rendered, even if URL already changed via pushState!)
      var isStillOnBillerForm = currentUrl.includes('biller-form') ||
                                bodyText.includes('Fetch bill') ||
                                bodyText.includes('Enter Mobile Number');
      var isBillDetailsScreen = !isStillOnBillerForm && (
                                currentUrl.includes('bill-details') ||
                                bodyText.includes('Bill Details') ||
                                bodyText.includes('Total Due Amount') ||
                                bodyText.includes('Total Amount Due') ||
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
        if (window.__cikkaFetchDetailsDbgUrl !== currentUrl && bodyText.trim().length > 0) {
          window.__cikkaFetchDetailsDbgUrl = currentUrl;
          try {
            var dbgFetchInputs = Array.from(document.querySelectorAll('input:not([type="hidden"])')).map(function(inp) {
              return (inp.type || 'text') + '(val="' + (inp.value || '') + '",ph="' + (inp.placeholder || '') + '")';
            }).join(' | ');
            logCikka('Bill-details (fetch-only) inputs: ' + dbgFetchInputs);
            logCikka('Bill-details (fetch-only) text: ' + bodyText.replace(/\s+/g, ' ').slice(0, 350));
          } catch (e) {}
        }

        var hasDetailsToggle = false;
        try {
          var detailsToggle = Array.from(document.querySelectorAll('button, a, [role="button"]')).find(function(el) {
            var t = (el.innerText || el.textContent || '').trim().toLowerCase();
            return t.includes('other details') && (t.includes('show') || !t.includes('hide'));
          });
          if (detailsToggle) {
            hasDetailsToggle = true;
            if (window.__cikkaDetailsClickedUrl !== currentUrl) {
              window.__cikkaDetailsClickedUrl = currentUrl;
              detailsToggle.click();
            }
          }
        } catch (e) {}

        var billAmount = null;
        var minDue = null;
        var dueDate = null;
        var customerName = null;
        var billNumber = null;
        var billDate = null;

        var allInputs = Array.from(document.querySelectorAll('input:not([type="hidden"])'));
        for (var ti = 0; ti < allInputs.length; ti++) {
          var inpMeta = ((allInputs[ti].placeholder || '') + ' ' + (allInputs[ti].name || '') + ' ' + (allInputs[ti].getAttribute('aria-label') || '')).toLowerCase();
          if (inpMeta.includes('mobile') || inpMeta.includes('phone') || inpMeta.includes('digit') || inpMeta.includes('card')) {
            continue;
          }
          var val = allInputs[ti].value ? allInputs[ti].value.trim() : '';
          var cleaned = val.replace(/[^0-9.]/g, '');
          if (cleaned && cleaned !== LAST4 && cleaned !== MOBILE_NUMBER && !isNaN(parseFloat(cleaned)) && parseFloat(cleaned) >= 0) {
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
          if (/^(?:Total\s*(?:Due\s*Amount|Amount\s*Due|Due)|Bill\s*Amount|Payable\s*Amount)$/i.test(t)) {
            var nxt = allNodes[ni].nextElementSibling;
            if (nxt && nxt.innerText) {
              var m = nxt.innerText.match(/[0-9,]+(?:\.[0-9]+)?/);
              if (m) billAmount = m[0].replace(/,/g, '');
            }
          }
          if (/^Minimum\s*(?:Payable\s*Amount|Amount\s*Due|Due|Amount)$/i.test(t)) {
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
          var mD = cleanText.match(/Due\s*date\s*[:\s]+([A-Za-z0-9,\s\/\-]+?)(?:Other\s*details|Total\s*(?:Due|Amount)|$)/i);
          if (mD && mD[1]) dueDate = mD[1].trim();
        }
        if (!billAmount) {
          var mT = cleanText.match(/(?:Total\s*(?:Due\s*Amount|Amount\s*Due|Due)|Bill\s*Amount|Payable\s*Amount)\s*[:\s]*₹?\s*([0-9,]+(?:\.[0-9]+)?)/i);
          if (mT && mT[1]) billAmount = mT[1].replace(/,/g, '').trim();
        }
        if (!billAmount) {
          var mRupee = cleanText.match(/(?:₹|Rs\.?|INR)\s*([0-9,]+(?:\.[0-9]+)?)/i);
          if (mRupee && mRupee[1]) billAmount = mRupee[1].replace(/,/g, '').trim();
        }
        if (!minDue) {
          var mM = cleanText.match(/Minimum\s*(?:Payable\s*Amount|Amount\s*Due|Due|Amount)\s*[:\s]*₹?\s*([0-9,]+(?:\.[0-9]+)?)/i);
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
          // Wait briefly if "Show other details" was just clicked so dueDate renders in DOM
          if (!dueDate && hasDetailsToggle) {
            window.__cikkaDueWaitTicks = (window.__cikkaDueWaitTicks || 0) + 1;
            if (window.__cikkaDueWaitTicks <= 3) {
              return;
            }
          }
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

          if (submitBtn && hasValidLengths && !isSubmitDisabled && (now - lastSubmitTime > 2500) && submitAttempts < 4) {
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

/**
 * Auto-selects a specific biller (e.g. "AEML SEEPZ Limited", "Tata Power", "Bajaj Finance")
 * when Setu opens on the category's all-billers list page without a direct billerId.
 */
export function buildSetuBillerAutoSelectScript(targetBillerName: string): string {
  const safeName = (targetBillerName || '').replace(/["\\]/g, '\\$&').trim();
  if (!safeName) return 'true;';

  return String.raw`
(function() {
  var TARGET_NAME = "${safeName}";
  if (!TARGET_NAME || window.__cikkaBillerAutoSelected) return;

  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\b(limited|ltd|private|pvt|india)\b/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  var targetNorm = norm(TARGET_NAME);
  if (!targetNorm) return;
  var targetWords = targetNorm.split(' ').filter(function(w) { return w.length >= 2; });
  var searchQuery = TARGET_NAME.split(/\s+/).slice(0, 2).join(' ');

  function isMatch(text) {
    var n = norm(text);
    if (!n || n.length > 90) return false;
    if (n === targetNorm || n.indexOf(targetNorm) !== -1 || targetNorm.indexOf(n) !== -1) {
      return n.length >= 3;
    }
    if (targetWords.length >= 2) {
      var hits = 0;
      for (var i = 0; i < targetWords.length; i++) {
        if (n.indexOf(targetWords[i]) !== -1) hits++;
      }
      return hits >= Math.min(2, targetWords.length);
    }
    return false;
  }

  function setInputVal(el, val) {
    try {
      el.focus && el.focus();
      var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      if (setter) setter.call(el, val);
      else el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) {}
  }

  function triggerClick(el) {
    if (!el) return;
    try {
      var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      var cx = rect ? rect.left + rect.width / 2 : 0;
      var cy = rect ? rect.top + rect.height / 2 : 0;
      var opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy };
      if (typeof PointerEvent !== 'undefined') {
        el.dispatchEvent(new PointerEvent('pointerdown', opts));
        el.dispatchEvent(new PointerEvent('pointerup', opts));
      }
      el.dispatchEvent(new MouseEvent('mousedown', opts));
      el.dispatchEvent(new MouseEvent('mouseup', opts));
      el.dispatchEvent(new MouseEvent('click', opts));
      if (typeof el.click === 'function') el.click();
    } catch (e) {}
  }

  var attempts = 0;
  var lastClickAt = 0;
  var searchedAt = 0;
  if (window.__cikkaBillerSelectTimer) clearInterval(window.__cikkaBillerSelectTimer);
  window.__cikkaBillerSelectTimer = setInterval(function() {
    if (window.__cikkaBillerAutoSelected || ++attempts > 60) {
      clearInterval(window.__cikkaBillerSelectTimer);
      return;
    }
    try {
      // 0. Check if we already know the exact Setu billerId from __NEXT_DATA__ or fetch/XHR catalog
      if (window.__cikkaBillerMap) {
        var mapKeys = Object.keys(window.__cikkaBillerMap);
        for (var mk = 0; mk < mapKeys.length; mk++) {
          var entry = window.__cikkaBillerMap[mapKeys[mk]];
          if (entry && entry.billerId && isMatch(entry.rawName || mapKeys[mk])) {
            window.__cikkaBillerAutoSelected = true;
            clearInterval(window.__cikkaBillerSelectTimer);
            if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'cikka_biller_id_resolved',
                billerName: entry.rawName || TARGET_NAME,
                billerId: entry.billerId,
                logoUrl: entry.logoUrl || ''
              }));
            }
            return;
          }
        }
      }

      var pageKind = document.documentElement.getAttribute('data-cikka-page') || '';
      if (pageKind && pageKind !== 'biller-list') {
        window.__cikkaBillerAutoSelected = true;
        clearInterval(window.__cikkaBillerSelectTimer);
        return;
      }

      // If search input exists and hasn't been filled yet, fill it first and wait 350ms for results
      var searchInput = document.querySelector('input[type="search"], input[placeholder*="search" i], input[aria-label*="search" i]');
      if (searchInput && !window.__cikkaBillerSearched) {
        window.__cikkaBillerSearched = true;
        searchedAt = Date.now();
        setInputVal(searchInput, searchQuery);
        return;
      }
      if (searchedAt && Date.now() - searchedAt < 350) {
        return;
      }
      if (Date.now() - lastClickAt < 700) {
        return;
      }

      // Find the smallest/most specific matching element below the header & search box, then resolve its clickable row/button
      var minTop = searchInput && searchInput.getBoundingClientRect ? Math.max(120, searchInput.getBoundingClientRect().bottom - 2) : 120;
      var allEls = document.querySelectorAll('li, [role="listitem"], [role="option"], [role="button"], [data-biller-id], button, a, div, span, p');
      var bestEl = null;
      var bestLen = 9999;
      for (var i = 0; i < allEls.length; i++) {
        var el = allEls[i];
        var tag = (el.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'HEADER' || tag === 'NAV') continue;
        if (el.closest && el.closest('header, nav')) continue;
        var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!rect || rect.width < 20 || rect.height < 14 || rect.top < minTop) continue;
        var txt = (el.innerText || el.textContent || '').trim();
        if (!txt || txt.length > 90) continue;
        var firstLine = txt.split('\n').map(function(s) { return s.trim(); }).filter(Boolean)[0] || '';
        if ((isMatch(firstLine) || isMatch(txt)) && txt.length < bestLen) {
          bestLen = txt.length;
          bestEl = el;
        }
      }

      if (bestEl) {
        if (searchInput && searchInput.blur) searchInput.blur();
        var clickable = bestEl.closest ? bestEl.closest('[data-biller-id], [role="button"], [role="listitem"], [role="option"], li, button, a') : null;
        if (!clickable) {
          var cur = bestEl;
          for (var depth = 0; depth < 5 && cur && cur !== document.body; depth++) {
            try {
              if (window.getComputedStyle(cur).cursor === 'pointer') {
                clickable = cur;
                break;
              }
            } catch (e) {}
            cur = cur.parentElement;
          }
        }
        clickable = clickable || bestEl;
        lastClickAt = Date.now();
        triggerClick(clickable);
        if (clickable !== bestEl) triggerClick(bestEl);
        if (clickable.parentElement && clickable.parentElement !== document.body) triggerClick(clickable.parentElement);
      }
    } catch (e) {}
  }, 250);
})();
true;
`;
}

/**
 * Scrapes transactions (SUCCESS, FAILED, PENDING, REFUNDED) from Setu's Transactions page
 * (`redirectTo: 'transactions'`) via __NEXT_DATA__, fetch/XHR interception, and DOM parsing,
 * posting SETU_TRANSACTIONS_SYNC.
 */
export function buildSetuTransactionsScraperScript(): string {
  return String.raw`
(function() {
  if (!window.__cikkaTxEmitted) window.__cikkaTxEmitted = {};
  var emitted = window.__cikkaTxEmitted;

  function logTx(msg) {
    try {
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SETU_DEBUG', log: String(msg) }));
      }
    } catch (e) {}
  }

  function normalizeStatus(raw) {
    var s = String(raw || '').toUpperCase().trim();
    if (!s) return null;
    if (
      s.indexOf('FAIL') !== -1 ||
      s.indexOf('CANCEL') !== -1 ||
      s.indexOf('ABORT') !== -1 ||
      s.indexOf('EXPIRE') !== -1 ||
      s.indexOf('DECLIN') !== -1 ||
      s.indexOf('ERR') !== -1
    ) {
      return 'FAILED';
    }
    if (
      s.indexOf('PEND') !== -1 ||
      s.indexOf('PROCESS') !== -1 ||
      s.indexOf('INIT') !== -1 ||
      s === 'CREATED'
    ) {
      return 'PENDING';
    }
    if (s.indexOf('REFUND') !== -1 || s.indexOf('REVERS') !== -1) {
      return 'REFUNDED';
    }
    if (s.indexOf('SUCC') !== -1 || s === 'PAID' || s === 'BILL_PAID' || s === 'COMPLETED') {
      return 'SUCCESS';
    }
    return null;
  }

  function extractNumericAmount(raw, node) {
    if (raw === null || raw === undefined) return NaN;
    if (typeof raw === 'object') {
      raw = raw.value ?? raw.amount ?? raw.paise ?? raw.rupees ?? raw.displayValue;
    }
    var rawStr = String(raw || '').replace(/[^0-9.]/g, '');
    var num = parseFloat(rawStr);
    if (isNaN(num) || num <= 0) return NaN;
    if (node && (node.amountInPaise || node.isPaise) && /^[0-9]+$/.test(rawStr) && num >= 100) {
      num = num / 100;
    }
    return num;
  }

  function postTxList(list, sourceTag) {
    if (!Array.isArray(list) || list.length === 0) return;
    var fresh = [];
    var batchCounts = {};
    for (var i = 0; i < list.length; i++) {
      var tx = list[i];
      if (!tx || !tx.amountPaid || Number(tx.amountPaid) <= 0) continue;
      var st = tx.status || 'SUCCESS';
      var baseKey = (tx.bbpsTxnId || (tx.billerName + '_' + tx.amountPaid + '_' + (tx.paidOn || ''))) + '_' + st;
      batchCounts[baseKey] = (batchCounts[baseKey] || 0) + 1;
      var key = tx.bbpsTxnId ? baseKey : (baseKey + '#' + batchCounts[baseKey]);
      if (emitted[key]) continue;
      emitted[key] = true;
      fresh.push(tx);
    }
    if (fresh.length > 0 && window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
      logTx('Synced ' + fresh.length + ' tx from ' + (sourceTag || 'setu'));
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'SETU_TRANSACTIONS_SYNC',
        transactions: fresh
      }));
    }
  }

  function extractFromJson(obj, sourceTag) {
    var found = [];
    function walk(node, depth) {
      if (!node || typeof node !== 'object' || depth > 14) return;
      if (Array.isArray(node)) {
        for (var i = 0; i < node.length; i++) walk(node[i], depth + 1);
        return;
      }
      var amt =
        node.amountPaid ??
        node.amount_paid ??
        node.amount ??
        node.billAmount ??
        node.bill_amount ??
        node.txnAmount ??
        node.transactionAmount ??
        node.paymentAmount ??
        node.totalAmount ??
        node.displayAmount;
      var rawStatus = node.status || node.txnStatus || node.paymentStatus || node.state || node.transactionStatus || '';
      var mappedStatus = normalizeStatus(rawStatus);
      var biller =
        node.billerName ||
        (node.biller && (node.biller.name || node.biller.billerName)) ||
        (node.billerDetails && (node.billerDetails.name || node.billerDetails.billerName)) ||
        node.biller_name ||
        node.merchantName ||
        node.billerId ||
        '';
      var txnId =
        node.bbpsTxnId ||
        node.bbpsTransactionId ||
        node.bConnectTxnId ||
        node.bConnectId ||
        node.bConnectTransactionId ||
        node.billerReferenceNumber ||
        node.transactionId ||
        node.txnId ||
        node.refId ||
        node.referenceId ||
        node.orderId ||
        '';
      var paidAt =
        node.paidOn ||
        node.paymentDate ||
        node.transactionDate ||
        node.completedAt ||
        node.createdAt ||
        node.created_at ||
        node.txnDate ||
        node.updatedAt ||
        node.updated_at ||
        undefined;
      if (amt !== undefined && (biller || txnId) && mappedStatus) {
        var num = extractNumericAmount(amt, node);
        if (!isNaN(num) && num > 0) {
          found.push({
            bbpsTxnId: txnId ? String(txnId) : undefined,
            billerName: String(biller || node.category || 'Bill Payment'),
            category: String(node.category || node.categoryName || (node.biller && node.biller.category) || 'Bill Payment'),
            amountPaid: num,
            status: mappedStatus,
            errorCode: node.errorCode ? String(node.errorCode) : undefined,
            errorMessage: (node.errorMessage || node.failureReason || node.reason || undefined) ? String(node.errorMessage || node.failureReason || node.reason) : undefined,
            paidOn: paidAt,
            customerName: node.customerName || undefined,
            paidVia: node.paidVia || node.paymentMode || 'UPI',
            receiptUrl: node.receiptUrl || node.receiptPdfUrl || node.downloadUrl || undefined
          });
        }
      }
      var keys = Object.keys(node);
      for (var k = 0; k < keys.length; k++) {
        if (typeof node[keys[k]] === 'object') walk(node[keys[k]], depth + 1);
      }
    }
    walk(obj, 0);
    postTxList(found, sourceTag || 'json');
  }

  function scanNextData() {
    try {
      if (window.__NEXT_DATA__) extractFromJson(window.__NEXT_DATA__, 'NEXT_DATA');
      var nd = document.getElementById('__NEXT_DATA__');
      if (nd && nd.textContent) extractFromJson(JSON.parse(nd.textContent), 'NEXT_DATA_DOM');
    } catch (e) {}
  }
  scanNextData();

  try {
    if (!window.__cikkaTxFetchWrapped && typeof window.fetch === 'function') {
      window.__cikkaTxFetchWrapped = true;
      var origFetch = window.fetch;
      window.fetch = async function() {
        var reqUrl = '';
        try { reqUrl = typeof arguments[0] === 'string' ? arguments[0] : (arguments[0] && arguments[0].url) || ''; } catch (e) {}
        var res = await origFetch.apply(this, arguments);
        try {
          var clone = res.clone();
          var ct = (clone.headers && clone.headers.get && clone.headers.get('content-type')) || '';
          if (ct.indexOf('json') !== -1) {
            clone.json().then(function(j) { extractFromJson(j, 'fetch:' + reqUrl); }).catch(function() {});
          }
        } catch (e) {}
        return res;
      };
    }
  } catch (e) {}

  try {
    if (!window.__cikkaTxXhrWrapped && typeof XMLHttpRequest !== 'undefined') {
      window.__cikkaTxXhrWrapped = true;
      var origOpen = XMLHttpRequest.prototype.open;
      var origSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function(m, u) {
        this.__cikkaTxUrl = u ? String(u) : '';
        return origOpen.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function() {
        var self = this;
        this.addEventListener('load', function() {
          try {
            if ((this.responseType === '' || this.responseType === 'text') && this.responseText && (this.responseText[0] === '{' || this.responseText[0] === '[')) {
              extractFromJson(JSON.parse(this.responseText), 'xhr:' + (self.__cikkaTxUrl || ''));
            } else if (this.responseType === 'json' && this.response) {
              extractFromJson(this.response, 'xhr:' + (self.__cikkaTxUrl || ''));
            }
          } catch (e) {}
        });
        return origSend.apply(this, arguments);
      };
    }
  } catch (e) {}

  function scrapeDomTransactions() {
    try {
      scanNextData();
      if (!document.body) return;
      if (!window.__cikkaTxLoggedUrl) {
        var bodySample = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
        if (bodySample.length > 20) {
          window.__cikkaTxLoggedUrl = true;
          logTx('URL=' + (window.location.href || '') + ' BODY=' + bodySample.slice(0, 260));
        }
      }
      var candidates = document.querySelectorAll('li, [role="listitem"], [class*="card" i], [class*="item" i], [class*="row" i], [class*="transaction" i], div, a, button');
      var results = [];
      var seenRowEls = [];
      var dateRe = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}\b|\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}\b/i;
      for (var i = 0; i < candidates.length; i++) {
        var el = candidates[i];
        var rawTxt = (el.innerText || '').trim();
        if (!rawTxt || rawTxt.length < 8 || rawTxt.length > 320) continue;
        if (/recent transactions|reset filters/i.test(rawTxt)) continue;
        if (!/(₹|rs\.?|inr)\s*[0-9]/i.test(rawTxt)) continue;
        var rawRupees = rawTxt.match(/₹/g);
        if (rawRupees && rawRupees.length > 1) continue;

        // Walk up to the outermost single-transaction row container so sibling status badges (e.g. CANCELLED) are never missed!
        var rowEl = el;
        var cur = el.parentElement;
        for (var up = 0; up < 5 && cur && cur !== document.body; up++) {
          var pTxt = (cur.innerText || '').trim();
          if (!pTxt || pTxt.length > 360 || /recent transactions|reset filters/i.test(pTxt)) break;
          var pRupees = pTxt.match(/₹/g);
          if (pRupees && pRupees.length === 1) {
            rowEl = cur;
            cur = cur.parentElement;
          } else {
            break;
          }
        }
        if (seenRowEls.indexOf(rowEl) !== -1) continue;
        seenRowEls.push(rowEl);

        var txt = (rowEl.innerText || '').trim();
        if (!dateRe.test(txt) && !/\b(success|successful|completed|paid|failed|failure|cancelled|canceled|declined|pending|processing|initiated|refunded)\b/i.test(txt)) continue;

        var lines = txt.split('\n').map(function(s) { return s.trim(); }).filter(Boolean);
        if (lines.length < 2 || lines.length > 14) continue;
        var rupeeMatches = txt.match(/₹/g);
        if (rupeeMatches && rupeeMatches.length > 1) continue;

        var mAmt = txt.match(/(?:₹|rs\.?|inr)\s*([0-9,]+(?:\.[0-9]+)?)/i);
        if (!mAmt || !mAmt[1]) continue;
        var numAmt = parseFloat(mAmt[1].replace(/,/g, ''));
        if (isNaN(numAmt) || numAmt <= 0) continue;

        var domStatus = 'SUCCESS';
        if (/\b(cancelled|canceled|aborted|expired|failed|failure|declined|error)\b/i.test(txt)) domStatus = 'FAILED';
        else if (/\b(pending|processing|initiated|created)\b/i.test(txt)) domStatus = 'PENDING';
        else if (/\b(refunded|reversed)\b/i.test(txt)) domStatus = 'REFUNDED';

        var billerName = '';
        var accountSuffix = '';
        var paidOn = '';
        var txnId = '';
        var errMsg = '';
        for (var j = 0; j < lines.length; j++) {
          var line = lines[j];
          if (/^(₹|rs\.?|inr)/i.test(line) || /^(success|successful|completed|paid|failed|failure|cancelled|canceled|declined|pending|processing|initiated|refunded)$/i.test(line)) continue;
          if (!txnId && /^[A-Z0-9]{10,32}$/.test(line)) {
            txnId = line;
            continue;
          }
          if (!paidOn && (dateRe.test(line) || /\d{1,2}:\d{2}\s*(AM|PM)/i.test(line))) {
            paidOn = line;
            continue;
          }
          if (!accountSuffix && /^\d{4}$/.test(line)) {
            accountSuffix = line;
            continue;
          }
          if (domStatus === 'FAILED' && !errMsg && /(fail|declin|insufficient|timeout|reject|bank|unable|cancel)/i.test(line)) {
            errMsg = line;
            continue;
          }
          if (!billerName && line.length >= 3 && !/^(b-connect|transaction|paid via|upi|status|amount)/i.test(line)) {
            billerName = line;
          }
        }
        if (billerName) {
          var displayBiller = accountSuffix ? (billerName + ' ••' + accountSuffix) : billerName;
          var cat = 'Bill Payment';
          if (/card|sbi|hdfc|icici|axis|kotak|amex/i.test(displayBiller + ' ' + txt)) cat = 'Credit Card';
          else if (/electric|power|aeml|tata power|torrent|bescom|adani/i.test(displayBiller + ' ' + txt)) cat = 'Electricity';
          else if (/loan|finance|bajaj|emi|nidhi/i.test(displayBiller + ' ' + txt)) cat = 'Loan Repayment';
          else if (/insurance|lic|policy/i.test(displayBiller + ' ' + txt)) cat = 'Insurance';
          else if (/fastag|toll/i.test(displayBiller + ' ' + txt)) cat = 'FASTag';
          results.push({
            bbpsTxnId: txnId || undefined,
            billerName: displayBiller,
            category: cat,
            amountPaid: numAmt,
            status: domStatus,
            errorMessage: errMsg || undefined,
            paidOn: paidOn || undefined,
            paidVia: 'UPI'
          });
        }
      }
      postTxList(results, 'dom');
    } catch (e) {}
  }

  if (!window.__cikkaTxDomTimer) {
    var ticks = 0;
    window.__cikkaTxDomTimer = setInterval(function() {
      if (++ticks > 45) {
        clearInterval(window.__cikkaTxDomTimer);
        window.__cikkaTxDomTimer = null;
        return;
      }
      scrapeDomTransactions();
    }, 450);
  } else {
    scrapeDomTransactions();
  }
})();
true;
`;
}

/**
 * Automates Setu's Transactions page to open a specific paid transaction,
 * click Setu's "Download receipt" button, and capture the actual PDF URL.
 */
export function buildSetuPdfReceiptDownloadScript(opts: {
  billerName?: string | null;
  amountPaid: number;
  bbpsTxnId?: string | null;
}): string {
  const safeBiller = String(opts.billerName || '')
    .replace(/••\d{4}/g, '')
    .replace(/["\\]/g, '\\$&')
    .trim();
  const safeTxnId = String(opts.bbpsTxnId || '').replace(/["\\]/g, '\\$&').trim();
  const targetAmt = Number(opts.amountPaid || 0);

  return String.raw`
(function() {
  var TARGET_BILLER = "${safeBiller}".toLowerCase();
  var TARGET_TXN_ID = "${safeTxnId}";
  var TARGET_AMT = ${Number.isFinite(targetAmt) ? targetAmt : 0};

  function postMsg(type, extra) {
    try {
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({ type: type }, extra || {})));
      }
    } catch (e) {}
  }

  function logPdf(msg) {
    postMsg('SETU_DEBUG', { log: String(msg) });
  }

  function emitBlobAsBase64(blob, filename) {
    try {
      if (!blob || typeof FileReader === 'undefined') return;
      var reader = new FileReader();
      reader.onloadend = function() {
        var res = typeof reader.result === 'string' ? reader.result : '';
        if (res && res.indexOf('base64,') !== -1) {
          var b64 = res.split('base64,')[1] || '';
          if (b64.indexOf('JVBERi0') === 0 || (blob.type && blob.type.toLowerCase().indexOf('pdf') !== -1)) {
            logPdf('Captured PDF blob (' + b64.length + ' chars)');
            postMsg('SETU_RECEIPT_PDF_BASE64', { base64: b64, filename: filename || 'CikkaPay-Receipt.pdf' });
          }
        }
      };
      reader.readAsDataURL(blob);
    } catch (e) {}
  }

  function clickEl(el) {
    if (!el) return;
    try {
      var opts = { bubbles: true, cancelable: true, view: window };
      el.dispatchEvent(new MouseEvent('mousedown', opts));
      el.dispatchEvent(new MouseEvent('mouseup', opts));
      el.dispatchEvent(new MouseEvent('click', opts));
      if (typeof el.click === 'function') el.click();
    } catch (e) {}
  }

  function isPdfLikeUrl(u) {
    if (!u || typeof u !== 'string') return false;
    var l = u.toLowerCase();
    if (l.indexOf('blob:') === 0) return false;
    return (
      l.indexOf('.pdf') !== -1 ||
      l.indexOf('application/pdf') !== -1 ||
      (l.indexOf('receipt') !== -1 && (l.indexOf('download') !== -1 || l.indexOf('s3') !== -1 || l.indexOf('storage.googleapis') !== -1 || l.indexOf('cloudfront') !== -1))
    );
  }

  if (!window.__cikkaPdfHooksInstalled) {
    window.__cikkaPdfHooksInstalled = true;
    window.__cikkaBlobRegistry = {};

    try {
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        var origCreateObjUrl = URL.createObjectURL;
        URL.createObjectURL = function(obj) {
          var u = origCreateObjUrl.apply(this, arguments);
          try {
            if (u && obj && typeof obj.size === 'number' && obj.size > 100) {
              window.__cikkaBlobRegistry[u] = obj;
              if (obj.type && obj.type.toLowerCase().indexOf('pdf') !== -1) {
                emitBlobAsBase64(obj, 'CikkaPay-Receipt.pdf');
              }
            }
          } catch (e) {}
          return u;
        };
      }
    } catch (e) {}

    try {
      var origOpen = window.open;
      window.open = function(u) {
        if (u && typeof u === 'string') {
          if (/^blob:/i.test(u) && window.__cikkaBlobRegistry[u]) {
            emitBlobAsBase64(window.__cikkaBlobRegistry[u], 'CikkaPay-Receipt.pdf');
          } else if (!/^blob:/i.test(u)) {
            postMsg('SETU_RECEIPT_PDF_URL', { url: u });
          }
        }
        return origOpen ? origOpen.apply(this, arguments) : null;
      };
    } catch (e) {}

    try {
      var origAClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function() {
        try {
          var href = this.getAttribute('href') || this.href || '';
          var dlName = this.getAttribute('download') || 'CikkaPay-Receipt.pdf';
          if (href && /^blob:/i.test(href)) {
            if (window.__cikkaBlobRegistry[href]) {
              emitBlobAsBase64(window.__cikkaBlobRegistry[href], dlName);
            } else if (typeof window.fetch === 'function') {
              window.fetch(href).then(function(r) { return r.blob(); }).then(function(b) {
                emitBlobAsBase64(b, dlName);
              }).catch(function() {});
            }
          } else if (href && (this.hasAttribute('download') || isPdfLikeUrl(href))) {
            postMsg('SETU_RECEIPT_PDF_URL', { url: href });
          }
        } catch (e) {}
        return origAClick.apply(this, arguments);
      };
    } catch (e) {}

    try {
      if (typeof window.fetch === 'function') {
        var origFetch = window.fetch;
        window.fetch = async function() {
          var res = await origFetch.apply(this, arguments);
          try {
            var ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
            var rUrl = res.url || '';
            if (ct.toLowerCase().indexOf('pdf') !== -1) {
              if (rUrl && !/^blob:/i.test(rUrl)) {
                postMsg('SETU_RECEIPT_PDF_URL', { url: rUrl });
              } else {
                res.clone().blob().then(function(b) { emitBlobAsBase64(b, 'CikkaPay-Receipt.pdf'); }).catch(function() {});
              }
            } else if (ct.indexOf('json') !== -1) {
              res.clone().json().then(function(j) {
                var s = JSON.stringify(j || {});
                var m = s.match(/https?:\/\/[^"'\s\\]+\.pdf(?:\?[^"'\s\\]*)?/i);
                if (m && m[0]) postMsg('SETU_RECEIPT_PDF_URL', { url: m[0] });
              }).catch(function() {});
            }
          } catch (e) {}
          return res;
        };
      }
    } catch (e) {}
  }

  if (window.__cikkaPdfTimer) clearInterval(window.__cikkaPdfTimer);
  var ticks = 0;
  window.__cikkaPdfTimer = setInterval(function() {
    if (++ticks > 55) {
      clearInterval(window.__cikkaPdfTimer);
      return;
    }
    try {
      if (!document.body) return;
      var bodyTxt = document.body.innerText || '';

      // 1. If we are on the transaction receipt/detail page, click "Download receipt"
      if (/download receipt/i.test(bodyTxt)) {
        var btns = document.querySelectorAll('a, button, [role="button"], div, span');
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          var bt = (b.innerText || b.textContent || '').trim();
          if (/^download receipt$/i.test(bt)) {
            var clickableBtn = (b.closest && b.closest('a, button, [role="button"]')) || b;
            var href = clickableBtn.getAttribute('href') || clickableBtn.href || '';
            if (href && !/^blob:/i.test(href)) {
              postMsg('SETU_RECEIPT_PDF_URL', { url: href });
              clearInterval(window.__cikkaPdfTimer);
              return;
            }
            if (!window.__cikkaClickedDownloadReceipt) {
              window.__cikkaClickedDownloadReceipt = true;
              logPdf('Clicking Download receipt');
              clickEl(clickableBtn);
              if (clickableBtn !== b) clickEl(b);
            }
            return;
          }
        }
      }

      // 2. On the Transactions list page, click the matching SUCCESS row (never CANCELLED/FAILED)
      if (!window.__cikkaClickedTxRow) {
        var rows = document.querySelectorAll('li, [role="listitem"], [class*="card" i], [class*="item" i], [class*="row" i], div, a, button');
        var bestRow = null;
        var bestLen = 9999;
        for (var r = 0; r < rows.length; r++) {
          var el = rows[r];
          var txt = (el.innerText || '').trim();
          if (!txt || txt.length < 8 || txt.length > 340) continue;
          if (/recent transactions|reset filters/i.test(txt)) continue;
          if (/\b(cancelled|canceled|failed|failure|declined|pending|initiated)\b/i.test(txt)) continue;
          var rupeeCount = (txt.match(/₹/g) || []).length;
          if (rupeeCount !== 1) continue;

          var mAmt = txt.match(/₹\s*([0-9,]+(?:\.[0-9]+)?)/);
          if (!mAmt || !mAmt[1]) continue;
          var amtVal = parseFloat(mAmt[1].replace(/,/g, ''));
          if (TARGET_AMT > 0 && Math.abs(amtVal - TARGET_AMT) > 0.01) continue;
          if (TARGET_BILLER && txt.toLowerCase().indexOf(TARGET_BILLER.split(' ')[0]) === -1) continue;
          if (TARGET_TXN_ID && txt.indexOf(TARGET_TXN_ID) === -1 && txt.length > 260) continue;

          if (txt.length < bestLen) {
            bestLen = txt.length;
            bestRow = el;
          }
        }
        if (bestRow) {
          window.__cikkaClickedTxRow = true;
          logPdf('Clicking matching tx row for amt ' + TARGET_AMT);
          clickEl(bestRow);
        }
      }
    } catch (e) {}
  }, 300);
})();
true;
`;
}

