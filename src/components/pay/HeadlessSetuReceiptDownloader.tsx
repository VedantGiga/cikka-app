import React, { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { BillpayHistoryItem, createBillpaySession, createReceiptPdfDownloadUrl, saveBillpayReceipt } from '@/api/billpay';
import { buildSetuPdfReceiptDownloadScript } from '@/utils/setuProxyScript';

import { runTryAsync } from '@/utils/tryFlow';
import { runTry } from '@/utils/tryFlow';
interface HeadlessSetuReceiptDownloaderProps {
  targetItem: BillpayHistoryItem | null;
  onSuccess: (pdfUrl: string, item: BillpayHistoryItem) => void;
  onFallback: (item: BillpayHistoryItem) => void;
}

/**
 * Headlessly opens Setu's Transactions page, opens the matching paid transaction,
 * clicks Setu's "Download receipt" button, and captures the real Setu PDF URL.
 */
export function HeadlessSetuReceiptDownloader({
  targetItem,
  onSuccess,
  onFallback,
}: HeadlessSetuReceiptDownloaderProps) {
  const [sessionUrl, setSessionUrl] = useState<string | null>(null);
  const webviewRef = useRef<WebView>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resolvedRef = useRef(false);

  useEffect(() => {
    if (!targetItem) {
      setSessionUrl(null);
      return;
    }
    resolvedRef.current = false;

    if (targetItem.receiptUrl && /^https?:\/\//i.test(targetItem.receiptUrl)) {
      resolvedRef.current = true;
      Linking.openURL(targetItem.receiptUrl).catch(() => {});
      onSuccess(targetItem.receiptUrl, targetItem);
      return;
    }

    let cancelled = false;
    createBillpaySession({ redirectTo: 'transactions' })
      .then((res) => {
        if (cancelled || !res?.link) {
          if (!cancelled && !resolvedRef.current) {
            resolvedRef.current = true;
            onFallback(targetItem);
          }
          return;
        }
        setSessionUrl(res.link);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          if (!resolvedRef.current) {
            resolvedRef.current = true;
            setSessionUrl(null);
            onFallback(targetItem);
          }
        }, 16000);
      })
      .catch(() => {
        if (!cancelled && !resolvedRef.current) {
          resolvedRef.current = true;
          onFallback(targetItem);
        }
      });

    return () => {
      cancelled = true;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [targetItem?.id]);

  const handleCapturedPdfUrl = async (url: string) => {
    if (!targetItem || resolvedRef.current || !url || /^blob:/i.test(url)) return;
    resolvedRef.current = true;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setSessionUrl(null);

    const amt = parseFloat(String(targetItem.amountPaid ?? targetItem.billAmount ?? '0'));
    if (Number.isFinite(amt) && amt > 0) {
      saveBillpayReceipt({
        bbpsTxnId: targetItem.bbpsTxnId || undefined,
        billerId: targetItem.billerId || undefined,
        billerName: targetItem.billerName || undefined,
        category: targetItem.category || undefined,
        amountPaid: amt,
        status: 'SUCCESS',
        paidOn: targetItem.paidOn || undefined,
        receiptUrl: url,
      }).catch(() => {});
    }

    Linking.openURL(url).catch(() => {});
    onSuccess(url, targetItem);
  };

  const handleMessage = async (event: WebViewMessageEvent) => {
    return await runTryAsync(async () => {
      const parsed = JSON.parse(event.nativeEvent.data);
      if (parsed?.type === 'SETU_DEBUG' && parsed.log) {
        console.log('[SetuPdf]', parsed.log);
        return;
      }
      if (parsed?.type === 'SETU_RECEIPT_PDF_URL' && typeof parsed.url === 'string') {
        handleCapturedPdfUrl(parsed.url);
        return;
      }
      if (parsed?.type === 'SETU_RECEIPT_PDF_BASE64' && typeof parsed.base64 === 'string' && targetItem && !resolvedRef.current) {
        try {
          const downloadUrl = await createReceiptPdfDownloadUrl(parsed.base64, parsed.filename);
          await handleCapturedPdfUrl(downloadUrl);
        } catch (err) {
          console.warn('[SetuPdf] Relay failed, falling back:', err);
          if (!resolvedRef.current && targetItem) {
            resolvedRef.current = true;
            setSessionUrl(null);
            onFallback(targetItem);
          }
        }
      }
    }, async () => {}, null);
  };

  if (!targetItem || !sessionUrl) return null;

  const amtNum = parseFloat(String(targetItem.amountPaid ?? targetItem.billAmount ?? '0'));
  const script = buildSetuPdfReceiptDownloadScript({
    billerName: targetItem.billerName,
    amountPaid: Number.isFinite(amtNum) ? amtNum : 0,
    bbpsTxnId: targetItem.bbpsTxnId,
  });

  return (
    <View style={styles.hiddenContainer} pointerEvents="none">
      <WebView
        ref={webviewRef}
        source={{ uri: sessionUrl }}
        javaScriptEnabled
        domStorageEnabled
        injectedJavaScriptBeforeContentLoaded={script}
        injectedJavaScript={script}
        onLoadEnd={() => {
          return runTry(() => {
            webviewRef.current?.injectJavaScript(script);
          }, () => {}, null);
        }}
        onFileDownload={(e) => {
          const url = e?.nativeEvent?.downloadUrl;
          if (url) handleCapturedPdfUrl(url);
        }}
        onShouldStartLoadWithRequest={(req) => {
          const u = req?.url || '';
          if (/\.pdf(\?|$)/i.test(u) || (/receipt/i.test(u) && /download|s3|storage\.googleapis/i.test(u))) {
            handleCapturedPdfUrl(u);
            return false;
          }
          return true;
        }}
        onMessage={handleMessage}
        style={styles.hiddenWebView}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hiddenContainer: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
    left: -9999,
    top: -9999,
  },
  hiddenWebView: {
    width: 390,
    height: 844,
  },
});

