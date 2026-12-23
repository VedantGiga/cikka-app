import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { createBillpaySession, removeConflictingLocalSuccess, saveBillpayReceipt } from '@/api/billpay';
import { notifyBillpayClosed } from '@/utils/billpayEvents';
import { buildSetuTransactionsScraperScript } from '@/utils/setuProxyScript';

import { runTryAsync } from '@/utils/tryFlow';
import { runTry } from '@/utils/tryFlow';
interface HeadlessSetuTransactionsSyncProps {
  /** Increment or toggle true to trigger a background sync from Setu's transactions page */
  triggerKey: number;
  onSyncStart?: () => void;
  onSyncComplete?: (syncedCount: number) => void;
}

/**
 * Headlessly opens Setu's Transactions page (`redirectTo: 'transactions'`),
 * scrapes verified transactions, and persists them via `saveBillpayReceipt`
 * so Payment History & Profile Statements show real Setu receipts.
 */
export function HeadlessSetuTransactionsSync({
  triggerKey,
  onSyncStart,
  onSyncComplete,
}: HeadlessSetuTransactionsSyncProps) {
  const [sessionUrl, setSessionUrl] = useState<string | null>(null);
  const webviewRef = useRef<WebView>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncedCountRef = useRef(0);

  useEffect(() => {
    if (!triggerKey) return;
    let cancelled = false;
    syncedCountRef.current = 0;
    onSyncStart?.();

    createBillpaySession({ redirectTo: 'transactions' })
      .then((res) => {
        if (cancelled || !res?.link) {
          if (!cancelled) onSyncComplete?.(0);
          return;
        }
        setSessionUrl(res.link);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          setSessionUrl(null);
          onSyncComplete?.(syncedCountRef.current);
        }, 20000);
      })
      .catch(() => {
        if (!cancelled) onSyncComplete?.(0);
      });

    return () => {
      cancelled = true;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [triggerKey]);

  const handleMessage = async (event: WebViewMessageEvent) => {
    return await runTryAsync(async () => {
      const parsed = JSON.parse(event.nativeEvent.data);
      if (parsed?.type === 'SETU_DEBUG' && parsed.log) {
        console.log('[SetuTxSync]', parsed.log);
        return;
      }
      if (parsed?.type === 'SETU_TRANSACTIONS_SYNC' && Array.isArray(parsed.transactions)) {
        console.log('[SetuTxSync] Received', parsed.transactions.length, 'transactions');
        let added = 0;
        for (const tx of parsed.transactions) {
          if (tx?.status && tx.status !== 'SUCCESS' && tx.status !== 'FAILED') continue;
          const amt = Number(tx?.amountPaid || 0);
          if (!Number.isFinite(amt) || amt <= 0) continue;
          if (tx.status === 'FAILED') {
            await removeConflictingLocalSuccess(tx.billerName || 'Bill Payment', amt, tx.paidOn || undefined);
          }
          await saveBillpayReceipt({
            bbpsTxnId: tx.bbpsTxnId || undefined,
            billerName: tx.billerName || 'Bill Payment',
            category: tx.category || 'Bill Payment',
            amountPaid: amt,
            billAmount: amt,
            status: tx.status || 'PENDING',
            verified: tx.status === 'SUCCESS' && !!tx.bbpsTxnId,
            errorCode: tx.errorCode || undefined,
            errorMessage: tx.errorMessage || undefined,
            paidOn: tx.paidOn || undefined,
            customerName: tx.customerName || undefined,
            paidVia: tx.paidVia || 'UPI',
            receiptUrl: tx.receiptUrl || undefined,
          });
          added++;
        }
        if (added > 0) {
          syncedCountRef.current += added;
          notifyBillpayClosed();
          onSyncComplete?.(syncedCountRef.current);
        }
      }
    }, async () => {}, null);
  };

  if (!sessionUrl) return null;

  return (
    <View style={styles.hiddenContainer} pointerEvents="none">
      <WebView
        ref={webviewRef}
        source={{ uri: sessionUrl }}
        javaScriptEnabled
        domStorageEnabled
        injectedJavaScriptBeforeContentLoaded={buildSetuTransactionsScraperScript()}
        injectedJavaScript={buildSetuTransactionsScraperScript()}
        onLoadEnd={() => {
          return runTry(() => {
            webviewRef.current?.injectJavaScript(buildSetuTransactionsScraperScript());
          }, () => {}, null);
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

