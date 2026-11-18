import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

export interface FetchedBillData {
  billAmount: string;
  dueDate?: string;
  minDue?: string;
  customerName?: string;
  billNumber?: string;
}

export interface HeadlessSetuBillFetcherProps {
  sessionUrl: string | null;
  onSuccess: (data: FetchedBillData) => void;
  onError: (errorMsg: string) => void;
  timeoutMs?: number;
}

/**
 * Injected script that intercepts network requests, postMessages, and DOM updates
 * inside the Setu session to capture bill details without showing any UI to the user.
 */
const INJECTED_INTERCEPTOR_SCRIPT = `
(function() {
  if (window.__cikkaBridgeActive) return;
  window.__cikkaBridgeActive = true;

  function notifyCikka(billData) {
    if (!billData) return;
    try {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(
        JSON.stringify({ type: 'SETU_BILL_RESOLVED', payload: billData })
      );
    } catch (e) {}
  }

  // ── 1. Intercept fetch() API ──
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const response = await originalFetch.apply(this, args);
    try {
      const clone = response.clone();
      clone.json().then(data => {
        inspectAndReport(data);
      }).catch(() => {});
    } catch (e) {}
    return response;
  };

  // ── 2. Intercept XMLHttpRequest ──
  const origXhrOpen = XMLHttpRequest.prototype.open;
  const origXhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(method, url) {
    this._url = url;
    return origXhrOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function() {
    this.addEventListener('load', function() {
      try {
        const text = this.responseText;
        if (text && (text.includes('billAmount') || text.includes('amount') || text.includes('dueDate'))) {
          const data = JSON.parse(text);
          inspectAndReport(data);
        }
      } catch (e) {}
    });
    return origXhrSend.apply(this, arguments);
  };

  // ── 3. Intercept postMessage ──
  window.addEventListener('message', function(ev) {
    if (ev && ev.data) {
      inspectAndReport(ev.data);
    }
  });

  // ── 4. Inspect Data Structure for Bill Details ──
  function inspectAndReport(data) {
    if (!data || typeof data !== 'object') return;

    // Check directly or recursively in payload/data
    const target = data.data || data.payload || data.bill || data;
    const rawAmount = target.billAmount || target.amount || target.totalDue || target.amountDue || target.totalAmount;
    const rawDueDate = target.dueDate || target.billDueDate || target.due_date;
    const rawMinDue = target.minDue || target.minimumAmount || target.minAmount;
    const rawName = target.customerName || target.name || target.consumerName;

    if (rawAmount !== undefined && rawAmount !== null) {
      notifyCikka({
        billAmount: String(rawAmount),
        dueDate: rawDueDate ? String(rawDueDate) : undefined,
        minDue: rawMinDue ? String(rawMinDue) : undefined,
        customerName: rawName ? String(rawName) : undefined,
      });
      return;
    }

    // Array of bills
    if (Array.isArray(target)) {
      for (const item of target) {
        if (item && (item.billAmount || item.amount)) {
          inspectAndReport(item);
          return;
        }
      }
    }
  }

  // ── 5. DOM Fallback Scraping (Checks for currency rendering) ──
  let scanCount = 0;
  const domInterval = setInterval(function() {
    scanCount++;
    if (scanCount > 25) {
      clearInterval(domInterval);
      return;
    }

    try {
      // Look for amount texts like ₹14,500 or 14500.00
      const bodyText = document.body ? document.body.innerText : '';
      if (!bodyText) return;

      const amtMatch = bodyText.match(/₹\s*([0-9,]+(?:\.[0-9]{2})?)/);
      const dateMatch = bodyText.match(/Due(?:\s*Date)?\s*[:\-]?\s*([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-][0-9]{1,2}[\/\-][0-9]{2,4})/i);

      if (amtMatch && amtMatch[1]) {
        notifyCikka({
          billAmount: amtMatch[1].replace(/,/g, ''),
          dueDate: dateMatch && dateMatch[1] ? dateMatch[1] : undefined,
        });
        clearInterval(domInterval);
      }
    } catch (e) {}
  }, 300);
})();
true;
`;

export const HeadlessSetuBillFetcher: React.FC<HeadlessSetuBillFetcherProps> = ({
  sessionUrl,
  onSuccess,
  onError,
  timeoutMs = 6500,
}) => {
  const isResolvedRef = useRef(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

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
        injectedJavaScriptBeforeContentLoaded={INJECTED_INTERCEPTOR_SCRIPT}
        injectedJavaScript={INJECTED_INTERCEPTOR_SCRIPT}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        cacheEnabled={true}
        originWhitelist={['*']}
        style={styles.zeroSize}
        containerStyle={styles.zeroSize}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  offscreenContainer: {
    position: 'absolute',
    top: -9999,
    left: -9999,
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
  zeroSize: {
    width: 1,
    height: 1,
    opacity: 0,
  },
});

export default HeadlessSetuBillFetcher;

