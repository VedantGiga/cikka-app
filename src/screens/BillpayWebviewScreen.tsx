import {
  BillpayRedirectTo,
  BillpaySessionError,
  BillpaySessionErrorCode,
  createBillpaySession,
} from '@/api/billpay';
import { useAuth } from '@/context/AuthContext';
import '@/utils/applyGlobalFont';
import { resolveExternalUrlCandidates, shouldOpenExternally } from '@/utils/billpayUrl';
import { useRouter } from 'expo-router';
import { AlertCircle, Check, ChevronLeft, Copy, ExternalLink, RefreshCw, ShieldCheck, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Clipboard,
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type {
  FileDownloadEvent,
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewNavigation,
} from 'react-native-webview/lib/WebViewTypes';

export interface BillpayWebviewScreenProps {
  title: string;
  /** Setu categoryName (already mapped, see constants/billpayCategories.ts); undefined = all categories */
  setuCategory?: string;
  billerId?: string;
  redirectTo?: BillpayRedirectTo;
  /** Optional transaction / BBPS reference ID for Dispute Center */
  transactionRef?: string;
  /** Close the screen (back button, Setu "unload", or no more webview history) */
  onClose: () => void;
  onNavigate?: (screen: string, data?: any) => void;
}

type ScreenState =
  | { kind: 'loading' }
  | { kind: 'ready'; link: string }
  | { kind: 'error'; code: BillpaySessionErrorCode | 'WEBVIEW'; message: string };

/**
 * Setu's pre-built screens close themselves by calling `window.Android.unload()` (Android)
 * or `window.webkit.messageHandlers.ios_observer.postMessage(...)` (iOS). Both are shimmed
 * to forward to ReactNativeWebView.postMessage. Idempotent, so it is injected both before
 * and after content load (Android may not support document-start injection everywhere).
 */
const BRIDGE_SHIM = `
(function () {
  if (window.__cikkaBillpayBridge) { return; }
  window.__cikkaBillpayBridge = true;
  var send = function (msg) {
    try {
      if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
    } catch (e) {}
  };
  try {
    window.Android = window.Android || {};
    window.Android.unload = function () { send({ type: 'unload' }); };
  } catch (e) {}
  try {
    window.webkit = window.webkit || {};
    window.webkit.messageHandlers = window.webkit.messageHandlers || {};
    var handlers = window.webkit.messageHandlers;
    if (!handlers.ios_observer || typeof handlers.ios_observer.postMessage !== 'function') {
      var observer = { postMessage: function (payload) { send({ type: 'ios_observer', payload: payload }); } };
      try { handlers.ios_observer = observer; } catch (e) {}
      if (handlers.ios_observer !== observer) {
        try { Object.defineProperty(handlers, 'ios_observer', { value: observer, configurable: true }); } catch (e) {}
      }
    }
  } catch (e) {}
})();
true;
`;

/** Does a message from the page ask us to close the webview? */
export const isUnloadMessage = (raw: string): boolean => {
  if (raw === 'unload') return true;
  let msg: any;
  try {
    msg = JSON.parse(raw);
  } catch {
    return false;
  }
  if (!msg || typeof msg !== 'object') return msg === 'unload';
  if (msg.type === 'unload' || msg.function === 'unload') return true;
  if (msg.type === 'ios_observer') {
    let payload = msg.payload;
    if (typeof payload === 'string') {
      if (payload === 'unload') return true;
      try {
        payload = JSON.parse(payload);
      } catch {
        return false;
      }
    }
    return payload === 'unload' || (!!payload && typeof payload === 'object' && payload.function === 'unload');
  }
  return false;
};

/** Open a non-Setu URL with the OS (UPI apps, dialer, mail, browser). */
const openExternally = async (url: string) => {
  // Android intent:// URLs are rebuilt into their real scheme (e.g. upi://), then the
  // S.browser_fallback_url; the first one the OS accepts wins.
  for (const candidate of resolveExternalUrlCandidates(url)) {
    try {
      await Linking.openURL(candidate);
      return;
    } catch {
      // try the next candidate
    }
  }
  console.warn('[Billpay] No app can open', url);
};

const errorCopy = (code: BillpaySessionErrorCode | 'WEBVIEW', fallback: string) => {
  switch (code) {
    case 'PHONE_NOT_VERIFIED':
      return {
        title: 'Verify your mobile number',
        body: 'Bill payments need a verified mobile number on your Cikka account. Please contact support to verify it.',
      };
    case 'INVALID_PHONE':
      return {
        title: 'Mobile number not supported',
        body: 'The mobile number on your account can’t be used for bill payments. Please contact support to update it.',
      };
    case 'USER_NOT_FOUND':
    case 'UNAUTHORIZED':
      return { title: 'Please sign in again', body: 'Your session has expired. Sign in again to pay bills.' };
    case 'SETU_UNAVAILABLE':
      return {
        title: 'Bill payments are unavailable',
        body: 'Our bill payment partner is not responding right now. Please try again in a moment.',
      };
    case 'WEBVIEW':
      return { title: 'Page didn’t load', body: fallback || 'Check your connection and try again.' };
    default:
      return { title: 'Something went wrong', body: fallback || 'Could not open bill payments. Please try again.' };
  }
};

export default function BillpayWebviewScreen({
  title,
  setuCategory,
  billerId,
  redirectTo,
  transactionRef,
  onClose,
  onNavigate,
}: BillpayWebviewScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { logout } = useAuth();
  const webviewRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);
  const closedRef = useRef(false);
  const [state, setState] = useState<ScreenState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [copiedRef, setCopiedRef] = useState(false);
  const isWeb = Platform.OS === 'web';

  const handleCopyRef = useCallback(async () => {
    const cleanRef = transactionRef?.trim();
    if (!cleanRef) return;
    try {
      if (Clipboard && typeof Clipboard.setString === 'function') {
        Clipboard.setString(cleanRef);
      } else if (typeof navigator !== 'undefined' && (navigator as any).clipboard?.writeText) {
        await (navigator as any).clipboard.writeText(cleanRef);
      }
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {}
  }, [transactionRef]);

  const close = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose();
  }, [onClose]);

  const handleSignInAgain = useCallback(async () => {
    try {
      await logout();
    } finally {
      closedRef.current = true;
      router.replace('/(auth)/mobile' as any);
    }
  }, [logout, router]);

  // The Setu link is single-use: request a new one on every open and on every retry.
  useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });
    canGoBackRef.current = false;

    createBillpaySession({
      categoryName: setuCategory,
      billerId,
      redirectTo,
      transactionRef,
    })
      .then(({ link }) => {
        if (cancelled) return;
        setState({ kind: 'ready', link });
        if (isWeb) {
          // react-native-webview has no web implementation: continue in a new tab.
          Linking.openURL(link).catch(() => { });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const code: BillpaySessionErrorCode = err instanceof BillpaySessionError ? err.code : 'UNKNOWN';
        const message = err instanceof Error ? err.message : '';
        setState({ kind: 'error', code, message });
      });

    return () => {
      cancelled = true;
    };
  }, [setuCategory, billerId, redirectTo, transactionRef, attempt, isWeb]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Android hardware back: go back inside Setu's screens first, then close.
  const handleBack = useCallback(() => {
    if (state.kind === 'ready' && !isWeb && canGoBackRef.current && webviewRef.current) {
      webviewRef.current.goBack();
      return true;
    }
    close();
    return true;
  }, [state.kind, isWeb, close]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [handleBack]);

  const onShouldStartLoadWithRequest = useCallback((request: ShouldStartLoadRequest) => {
    const { url } = request;
    // Sub-frame http(s) loads (analytics, captcha, 3-DS frames) stay inside the page.
    if (request.isTopFrame === false && /^https?:/i.test(url)) return true;
    if (shouldOpenExternally(url)) {
      openExternally(url);
      return false;
    }
    return true;
  }, []);

  const onNavigationStateChange = useCallback((nav: WebViewNavigation) => {
    canGoBackRef.current = nav.canGoBack;
  }, []);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      if (isUnloadMessage(event.nativeEvent.data)) close();
    },
    [close]
  );

  // iOS: downloads (e.g. the payment receipt) open in the system browser / viewer.
  const onFileDownload = useCallback((event: FileDownloadEvent) => {
    const url = event.nativeEvent.downloadUrl;
    if (url) Linking.openURL(url).catch(() => { });
  }, []);

  const renderBody = () => {
    if (state.kind === 'loading') {
      return (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#0F172A" />
          <Text style={styles.stateBody}>Opening secure bill payments…</Text>
        </View>
      );
    }

    if (state.kind === 'error') {
      const copy = errorCopy(state.code, state.message);
      const needsSupport = state.code === 'PHONE_NOT_VERIFIED' || state.code === 'INVALID_PHONE';
      const needsSignIn = state.code === 'UNAUTHORIZED' || state.code === 'USER_NOT_FOUND';
      return (
        <View style={styles.centerState}>
          <View style={styles.stateIcon}>
            <AlertCircle size={28} color="#DC2626" />
          </View>
          <Text style={styles.stateTitle}>{copy.title}</Text>
          <Text style={styles.stateBody}>{copy.body}</Text>
          {needsSupport ? (
            // No in-app phone verification flow exists for signed-in users; support verifies it.
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              onPress={() => onNavigate?.('help-support')}
            >
              <Text style={styles.primaryBtnText}>Contact support</Text>
            </TouchableOpacity>
          ) : needsSignIn ? (
            <>
              <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.85} onPress={handleSignInAgain}>
                <Text style={styles.primaryBtnText}>Sign in again</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.85} onPress={close}>
                <Text style={styles.secondaryBtnText}>Go back</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.85} onPress={retry}>
              <RefreshCw size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Try again</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    if (isWeb) {
      const link = state.link;
      return (
        <View style={styles.centerState}>
          <View style={[styles.stateIcon, styles.stateIconNeutral]}>
            <ExternalLink size={26} color="#0F172A" />
          </View>
          <Text style={styles.stateTitle}>Continue in the new tab</Text>
          <Text style={styles.stateBody}>
            Bill payments opened in a new browser tab. If nothing opened, your browser may have blocked the pop-up.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={() => Linking.openURL(link).catch(() => { })}
          >
            <ExternalLink size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Open bill payments</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.85} onPress={retry}>
            <Text style={styles.secondaryBtnText}>Get a new link</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <WebView
        ref={webviewRef}
        source={{ uri: state.link }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically={false}
        injectedJavaScriptBeforeContentLoaded={BRIDGE_SHIM}
        injectedJavaScript={BRIDGE_SHIM}
        onMessage={onMessage}
        onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
        onNavigationStateChange={onNavigationStateChange}
        onFileDownload={onFileDownload}
        originWhitelist={['*']}
        startInLoadingState
        renderLoading={() => (
          <View style={[StyleSheet.absoluteFill, styles.centerState]}>
            <ActivityIndicator size="large" color="#0F172A" />
          </View>
        )}
        onError={(e) =>
          setState({ kind: 'error', code: 'WEBVIEW', message: e.nativeEvent.description || '' })
        }
      />
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) }]}>
        <View style={styles.headerInner}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={handleBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={22} color="#0F172A" strokeWidth={2.4} />
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
          </View>

          {/* TODO: BBPS branding rule — show the BBPS (Bharat BillPay) logo top-right on bill
              screens. No BBPS logo asset exists in assets/ yet; add it and render it here. */}
          <View style={styles.trustBadge}>
            <ShieldCheck size={14} color="#334155" />
            <Text style={styles.trustBadgeText}>BBPS</Text>
          </View>

          <TouchableOpacity
            style={styles.closeButton}
            activeOpacity={0.7}
            onPress={close}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Close"
          >
            <X size={20} color="#0F172A" strokeWidth={2.4} />
          </TouchableOpacity>
        </View>
      </View>

      {Boolean(transactionRef?.trim()) && (
        <View style={styles.refBanner}>
          <View style={styles.refBannerLeft}>
            <Text style={styles.refBannerLabel}>Txn Ref</Text>
            <Text style={styles.refBannerValue} selectable numberOfLines={1}>
              {transactionRef?.trim()}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.refCopyBtn}
            activeOpacity={0.8}
            onPress={handleCopyRef}
          >
            {copiedRef ? (
              <Check size={13} color="#09090B" strokeWidth={2.4} />
            ) : (
              <Copy size={13} color="#09090B" strokeWidth={2} />
            )}
            <Text style={styles.refCopyBtnText}>{copiedRef ? 'Copied' : 'Copy'}</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.body}>{renderBody()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
    zIndex: 10,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trustBadgeText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
  },
  refBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  refBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refBannerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  refBannerValue: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#09090B',
  },
  refCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  refCopyBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#09090B',
  },
  body: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  webview: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: '#F8FAFC',
  },
  stateIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  stateIconNeutral: {
    backgroundColor: '#F1F5F9',
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  stateBody: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 12,
  },
  primaryBtn: {
    marginTop: 24,
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 14,
    backgroundColor: '#09090B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minWidth: 200,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    marginTop: 12,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090B',
  },
});
