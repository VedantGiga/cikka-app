import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Image,
  Keyboard,
  AppState,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Reanimated, {
  interpolate,
  Easing as REasing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle as SvgCircle,
  ClipPath as SvgClipPath,
  Defs as SvgDefs,
  G as SvgG,
  LinearGradient as SvgLinearGradient,
  Polygon as SvgPolygon,
  Rect as SvgRect,
  Stop as SvgStop,
} from 'react-native-svg';
import { apiRequest, getActiveBaseUrl } from '../api/client';
import {
  CheckoutSuccessResponse,
  describePaymentError,
  PAYMENT_CONFIRMING_MESSAGE,
  RazorpayOrderInfo,
  verifyPaymentWithRetry,
} from '../services/razorpayCheckout';
import {
  buildCustomCreatePaymentData,
  buildRazorpayCustomBridgeHtml,
  CustomCheckoutPaymentPayload,
  RazorpayMethodsResponse,
  UpiAppId,
} from '../services/razorpayCustomCheckout';
import { CikkaIcon } from './CikkaComponents';
import { BankItem, CIKKA_BANKS } from './home/BankPickerModal';
import type { RazorpayCheckoutResult } from './RazorpayModal';
import { iinPrefixFor, isTestCardAllowed, testCardArtFor, type TestCardArt } from '@/utils/cardBin';
import { lookupCardIin, toAppNetwork, type CardIinInfo, type IinLookupResult } from '@/api/cardIin';
import { bankIdFromName } from '@/constants/cardArtLibrary';

import { hitSlopFor } from '@/constants/touch';
const HIDE_RAZORPAY_BRANDING_JS = `(function(){
  try {
    var root = document.head || document.documentElement;
    if (!window.__cikkaHookedUpiOpen) {
      window.__cikkaHookedUpiOpen = true;
      var upiRe = new RegExp('^(upi|tez|gpay|phonepe|paytmmp|bhim|credpay|intent)://', 'i');
      var origOpen = window.open;
      window.open = function(url) {
        if (typeof url === 'string' && upiRe.test(url)) {
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'OPEN_UPI_INTENT', url: url }));
          return null;
        }
        return origOpen ? origOpen.apply(window, arguments) : null;
      };
    }
    if (root && !document.getElementById('__cikka_hide_rzp_brand')) {
      var st = document.createElement('style');
      st.id = '__cikka_hide_rzp_brand';
      st.textContent = [
        'html, body { overflow: hidden !important; overscroll-behavior: none !important; touch-action: none !important; position: fixed !important; width: 100% !important; height: 100% !important; max-height: 100% !important; }',
        'img[alt*="razorpay" i], svg[aria-label*="razorpay" i] { display: none !important; }',
        'button, input[type="submit"], [type="submit"], [role="button"] { border-radius: 14px !important; }',
        'button[type="submit"], input[type="submit"], [class*="submit" i], [class*="btn-primary" i] { background: linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%) !important; background-color: #7C3AED !important; border-color: #7C3AED !important; color: #FFFFFF !important; border-radius: 14px !important; }'
      ].join('\\n');
      root.appendChild(st);
    }
    // Re-theme Razorpay/bank OTP pages: blue -> Cikka purple, page background -> white.
    if (!window.__cikkaRetheme) {
      window.__cikkaRetheme = true;
      var parseRgb = function(c) {
        var m = c && c.match(/rgba?\\(\\s*(\\d+)[,\\s]+(\\d+)[,\\s]+(\\d+)(?:[,\\s\\/]+([\\d.]+))?/i);
        if (!m) return null;
        return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
      };
      var isBlue = function(c) { return c && c.a > 0.05 && c.b > 120 && c.b - c.r > 50 && c.b >= c.g && c.g >= c.r - 10; };
      var hasBlueStop = function(img) {
        if (!img || !/gradient/i.test(img)) return false;
        var stops = img.match(/rgba?\\([^)]*\\)/gi) || [];
        for (var k = 0; k < stops.length; k++) { if (isBlue(parseRgb(stops[k]))) return true; }
        return false;
      };
      var rethemeDoc = function(doc) {
        var win = doc.defaultView || window;
        if (doc.body) doc.body.style.setProperty('background', '#FFFFFF', 'important');
        doc.documentElement.style.setProperty('background', '#FFFFFF', 'important');
        var all = doc.body ? doc.body.getElementsByTagName('*') : [];
        for (var i = 0; i < all.length; i++) {
          var el = all[i];
          var cs = win.getComputedStyle(el);
          if (isBlue(parseRgb(cs.backgroundColor))) el.style.setProperty('background-color', '#6D28D9', 'important');
          if (hasBlueStop(cs.backgroundImage)) {
            el.style.setProperty('background-image', 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)', 'important');
            el.style.setProperty('background-color', '#6D28D9', 'important');
          }
          if (isBlue(parseRgb(cs.color))) el.style.setProperty('color', '#6D28D9', 'important');
          if (isBlue(parseRgb(cs.borderTopColor)) || isBlue(parseRgb(cs.borderBottomColor))) el.style.setProperty('border-color', '#7C3AED', 'important');
          if (isBlue(parseRgb(cs.fill))) el.style.setProperty('fill', '#6D28D9', 'important');
          if (isBlue(parseRgb(cs.stroke))) el.style.setProperty('stroke', '#6D28D9', 'important');
          if (el.tagName === 'stop' && isBlue(parseRgb(cs.stopColor))) el.style.setProperty('stop-color', '#6D28D9', 'important');
          if (el.tagName === 'IFRAME') {
            try { if (el.contentDocument) rethemeDoc(el.contentDocument); } catch (e) {}
          }
        }
      };
      var retheme = function() {
        try { rethemeDoc(document); } catch (e) {}
      };
      var pending = false;
      var schedule = function() {
        if (pending) return;
        pending = true;
        setTimeout(function() { pending = false; retheme(); }, 120);
      };
      retheme();
      document.addEventListener('DOMContentLoaded', retheme);
      window.addEventListener('load', retheme);
      try {
        new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
      } catch (e) {}
    }
    // Keep the page pinned to the top when the OTP keyboard opens, so the header isn't cut.
    if (!window.__cikkaPinTop) {
      window.__cikkaPinTop = true;
      var pin = function() {
        try {
          window.scrollTo(0, 0);
          if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
          if (document.body) document.body.scrollTop = 0;
        } catch (e) {}
      };
      // Bank OTP pages are usually vertically centred in a 100%-height body, so when the
      // keyboard shrinks the WebView the top of the page overflows upward and gets cut.
      // Measure the page's natural height and zoom it down so everything fits.
      var fit = function() {
        try {
          var body = document.body;
          if (!body) return;
          body.style.zoom = '';
          var prevH = body.style.height, prevMin = body.style.minHeight;
          body.style.setProperty('height', 'auto', 'important');
          body.style.setProperty('min-height', '0', 'important');
          var natural = Math.max(body.scrollHeight, body.offsetHeight);
          body.style.height = prevH;
          body.style.minHeight = prevMin;
          var avail = window.innerHeight;
          if (natural > 0 && avail > 0 && natural > avail) {
            var ratio = Math.max(0.55, (avail - 4) / natural);
            body.style.setProperty('zoom', String(ratio), 'important');
            body.style.setProperty('height', (avail / ratio) + 'px', 'important');
            body.style.setProperty('min-height', '0', 'important');
          } else {
            body.style.removeProperty('height');
            body.style.removeProperty('min-height');
          }
          pin();
        } catch (e) {}
      };
      var refit = function() { setTimeout(fit, 60); setTimeout(fit, 320); setTimeout(fit, 650); };
      document.addEventListener('focusin', refit, true);
      document.addEventListener('focusout', refit, true);
      window.addEventListener('resize', refit);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', refit);
    }
    if (!window.__cikkaLockScroll) {
      window.__cikkaLockScroll = true;
      document.addEventListener('touchmove', function(e) { e.preventDefault(); }, { passive: false });
    }
  } catch (e) {}
  true;
})();`;

const LOADER_W = 84;
const LOADER_H = 72;
const AnimatedSvgRect = Reanimated.createAnimatedComponent(SvgRect);

const CikkaLogoFillLoader: React.FC = () => {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: 1050, easing: REasing.linear }),
      -1,
      false
    );
  }, [t]);

  const clipRectProps = useAnimatedProps(() => {
    const y = interpolate(t.value, [0, 0.54, 0.86, 1], [385, 106, 106, 385]);
    return { y };
  });

  const logoPopStyle = useAnimatedStyle(() => {
    const scale = interpolate(t.value, [0, 0.5, 0.62, 0.85, 1], [0.97, 1.0, 1.05, 1.0, 0.97]);
    return { transform: [{ scale }] };
  });

  const impactStyle = useAnimatedStyle(() => {
    const opacity = interpolate(t.value, [0, 0.48, 0.58, 1], [0, 0, 0.78, 0]);
    const scale = interpolate(t.value, [0, 0.48, 1], [0.7, 0.7, 1.72]);
    return { opacity, transform: [{ scale }] };
  });

  return (
    <View style={{ width: 112, height: 112, alignItems: 'center', justifyContent: 'center' }}>
      <Reanimated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            width: 86,
            height: 86,
            borderRadius: 43,
            borderWidth: 2.5,
            borderColor: '#8B5CF6',
            backgroundColor: 'rgba(139, 92, 246, 0.14)',
          },
          impactStyle,
        ]}
      />
      <Reanimated.View style={[{ width: LOADER_W, height: LOADER_H }, logoPopStyle]}>
        <Svg width={LOADER_W} height={LOADER_H} viewBox="89 106 324 279" fill="none">
          <SvgDefs>
            <SvgLinearGradient id="cikkaFaviconGrad" x1="100%" y1="0%" x2="0%" y2="100%">
              <SvgStop offset="0%" stopColor="#f3e8ff" />
              <SvgStop offset="20%" stopColor="#d8b4fe" />
              <SvgStop offset="50%" stopColor="#a855f7" />
              <SvgStop offset="80%" stopColor="#7e22ce" />
              <SvgStop offset="100%" stopColor="#581c87" />
            </SvgLinearGradient>
            <SvgLinearGradient id="cikkaDotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <SvgStop offset="0%" stopColor="#ffffff" />
              <SvgStop offset="40%" stopColor="#c084fc" />
              <SvgStop offset="100%" stopColor="#7e22ce" />
            </SvgLinearGradient>
            <SvgClipPath id="cikkaNativeClip">
              <AnimatedSvgRect x={89} width={324} height={279} animatedProps={clipRectProps} />
            </SvgClipPath>
          </SvgDefs>
          <SvgG>
            <SvgPolygon points="285,106 413,106 289,241 223,241 223,173" fill="#EDE9FE" />
            <SvgPolygon points="89,242 222,242 299,319 299,385 232,385" fill="#EDE9FE" />
            <SvgCircle cx={166} cy={192} r={30} fill="#EDE9FE" />
          </SvgG>
          <SvgG clipPath="url(#cikkaNativeClip)">
            <SvgPolygon points="285,106 413,106 289,241 223,241 223,173" fill="url(#cikkaFaviconGrad)" />
            <SvgPolygon points="89,242 222,242 299,319 299,385 232,385" fill="url(#cikkaFaviconGrad)" />
            <SvgCircle cx={166} cy={192} r={30} fill="url(#cikkaDotGrad)" />
          </SvgG>
        </Svg>
      </Reanimated.View>
    </View>
  );
};

const UPI_APP_SCHEMES: Record<UpiAppId, string> = {
  gpay: 'tez://upi/pay',
  phonepe: 'phonepe://pay',
  paytm: 'paytmmp://pay',
  bhim: 'bhim://upi/pay',
  cred: 'credpay://upi/pay',
};

const isUpiIntentScheme = (url: string) =>
  /^(upi|tez|gpay|phonepe|paytmmp|bhim|credpay|intent):\/\//i.test(url);

const launchUpiAppUrl = async (rawUrl: string, preferredApp: UpiAppId | null): Promise<boolean> => {
  try {
    const qIdx = rawUrl.indexOf('?');
    const query = qIdx >= 0 ? rawUrl.slice(qIdx + 1).replace(/#Intent;.*$/i, '') : '';
    const candidates: string[] = [];
    if (preferredApp && UPI_APP_SCHEMES[preferredApp] && query) {
      candidates.push(`${UPI_APP_SCHEMES[preferredApp]}?${query}`);
    }
    if (rawUrl.startsWith('intent://') && query) {
      candidates.push(`upi://pay?${query}`);
    } else {
      candidates.push(rawUrl);
    }
    if (query && !candidates.includes(`upi://pay?${query}`)) {
      candidates.push(`upi://pay?${query}`);
    }
    for (const candidate of candidates) {
      try {
        await Linking.openURL(candidate);
        return true;
      } catch {
        // Try next candidate
      }
    }
  } catch { }
  return false;
};

const getNativeWebView = () => {
  if (Platform.OS === 'web') return null;
  try {
    const RNWV = require('react-native-webview');
    return RNWV.default || RNWV.WebView || RNWV;
  } catch {
    return null;
  }
};

/** Finds the Cikka bank entry for a fixed bank name (e.g. "HDFC" -> "HDFC Bank"). */
function resolveLockedBank(locked?: { name: string }): BankItem | null {
  if (!locked?.name) return null;
  const want = locked.name.toLowerCase().replace(/[^a-z]/g, '');
  const hit = CIKKA_BANKS.find((b) => {
    const name = b.name.toLowerCase().replace(/[^a-z]/g, '');
    const aliases = (b.aliases || '').toLowerCase();
    return name === want || name.startsWith(want) || want.startsWith(name) || aliases.split(/[,\s]+/).includes(locked.name.toLowerCase());
  });
  return hit || { ...CIKKA_BANKS[0], id: 'locked', name: locked.name, logoSource: undefined };
}

export interface CardFormOptions {
  amountRupees: number;
  email: string;
  contact: string;
  defaultName?: string;
  onRequestOrder: () => Promise<RazorpayOrderInfo>;
  verifyExtra?: Record<string, any>;
  /** Button text instead of "Pay ₹X" (e.g. "Save card"). */
  submitLabel?: string;
  /** Always save the card (hides the "save this card" checkbox). */
  forceSaveCard?: boolean;
  /** Sheet title instead of "Pay with Card". */
  title?: string;
  /** Shows this bank as a fixed row instead of the bank selector. */
  lockedBank?: { name: string; last4?: string };
  onCardSaved?: (
    card: { last4: string; expiry_month: string; expiry_year: string; name: string; bankName?: string; network?: 'visa' | 'mastercard' | 'rupay' | 'amex'; cardType?: 'credit' | 'debit' | 'prepaid' | 'unknown' },
    rawResponse?: any
  ) => void;
  /**
   * Card Art mode. When set: the first 6 digits (IIN) are looked up (credit-only, issuer must match
   * lockedBank), and a Card Art test card (non-production builds only, src/utils/cardBin.ts) closes the
   * form without tokenising and calls this instead. `iin` is null when the lookup was unavailable.
   */
  onTestCard?: (card: TestCardArt, iin: CardIinInfo | null) => void;
  /** Card Art mode, real card: called just before the Rs1 tokenisation starts with the IIN result (null = unavailable). */
  onIinInfo?: (iin: CardIinInfo | null) => void;
}

export interface RazorpayCustomBridgeHandle {
  submitPayment: (payload: CustomCheckoutPaymentPayload, verifyExtra?: Record<string, any>) => void;
  openCardForm: (options: CardFormOptions) => void;
}

export interface RazorpayCustomBridgeProps {
  keyId: string;
  customerId?: string | null;
  verifyEndpoint?: string;
  onMethodsReady?: (methods: RazorpayMethodsResponse) => void;
  onSuccess: (result: RazorpayCheckoutResult) => void;
  onFailure: (errorMessage: string, error?: unknown) => void;
  onCancel?: () => void;
  /** Fires when the sheet/overlay opens or closes (e.g. so a screen can hide its floating nav). */
  onVisibleChange?: (visible: boolean) => void;
}

/**
 * Invisible-until-3DS Razorpay Custom Checkout (`razorpay.js`) bridge.
 * - On mount, loads `razorpay.js` and emits `onMethodsReady(methods)` via `razorpay.once('ready')`.
 * - When `submitPayment(payload)` is called from Cikka's native Mall Checkout UI,
 *   executes `razorpay.createPayment(data)` and opens the modal only for 3DS / bank auth
 *   and backend signature verification (`/api/payment/verify-payment`).
 */
export const RazorpayCustomBridge = React.forwardRef<
  RazorpayCustomBridgeHandle,
  RazorpayCustomBridgeProps
>(({ keyId, customerId, verifyEndpoint = '/payment/verify-payment', onMethodsReady, onSuccess, onFailure, onCancel, onVisibleChange }, ref) => {
  const NativeWebViewComponent = getNativeWebView();
  const webViewRef = useRef<any>(null);
  const bridgeReadyRef = useRef(false);
  // URL of the page currently shown in the payment WebView (main frame only). A 5xx from anything else on the page
  // (analytics beacon, font, image) must not abort a payment.
  const mainFrameUrlRef = useRef('');
  const pendingCreateDataRef = useRef<Record<string, any> | null>(null);
  const webRzpRef = useRef<any>(null);
  const verifyExtraRef = useRef<Record<string, any>>({});
  const orderIdRef = useRef<string>('');
  const preferredUpiAppRef = useRef<UpiAppId | null>(null);
  const upiAwaitingReturnRef = useRef(false);
  const finishedOrderRef = useRef<string>('');
  const finishPaymentRef = useRef<(resp: CheckoutSuccessResponse) => Promise<void>>(async () => {});
  const upiTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const webInFlightRef = useRef(false);
  const callbacksRef = useRef({ onMethodsReady, onSuccess, onFailure });
  callbacksRef.current = { onMethodsReady, onSuccess, onFailure };

  const [challengeVisible, setChallengeVisible] = useState(false);
  const onVisibleChangeRef = useRef(onVisibleChange);
  onVisibleChangeRef.current = onVisibleChange;
  useEffect(() => {
    onVisibleChangeRef.current?.(challengeVisible);
  }, [challengeVisible]);
  const [verifying, setVerifying] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [bridgeKey, setBridgeKey] = useState(0);
  const [cardFormMode, setCardFormMode] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [saveCard, setSaveCard] = useState(false);
  const [cardFormError, setCardFormError] = useState('');
  const [cardSubmitting, setCardSubmitting] = useState(false);
  const cardFormOptsRef = useRef<CardFormOptions | null>(null);
  const pendingSavedCardRef = useRef<{ last4: string; expiry_month: string; expiry_year: string; name: string; bankName?: string; network?: 'visa' | 'mastercard' | 'rupay' | 'amex'; cardType?: 'credit' | 'debit' | 'prepaid' | 'unknown' } | null>(null);
  // ── Card Art: IIN lookup (first 6 digits only; one call per distinct prefix per session) ──
  const [iinMap, setIinMap] = useState<Record<string, IinLookupResult>>({});
  const iinInflightRef = useRef<Set<string>>(new Set());
  // Normal 'pay with a new card' mode (no lockedBank): same lookup, used only to display/save the detected bank.
  const detectMode = cardFormMode && !!cardFormOptsRef.current && !cardFormOptsRef.current.lockedBank && !cardFormOptsRef.current.onTestCard;
  const [bankManual, setBankManual] = useState(false);
  const iinPrefix = cardFormMode && (cardFormOptsRef.current?.onTestCard || detectMode) ? iinPrefixFor(cardNumber) : null;
  const detResult = detectMode && iinPrefix ? iinMap[iinPrefix] : undefined;
  const detInfo = detResult && detResult.status === 'ok' ? detResult.info : null;
  const detBank = detInfo?.bankId ? CIKKA_BANKS.find((b) => b.id === detInfo.bankId) : undefined;
  const detLoading = detectMode && !!iinPrefix && !detResult;
  const showDetectedRow = detectMode && !bankManual && !!detInfo && (!!detBank || !!detInfo.issuerName);
  const detFade = useRef(new Animated.Value(0)).current;
  const detKey = showDetectedRow ? (detBank?.id || detInfo?.issuerName || '') : '';
  useEffect(() => {
    detFade.setValue(0);
    if (detKey) Animated.timing(detFade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [detKey, detFade]);
  useEffect(() => {
    if (!iinPrefix || iinMap[iinPrefix] || iinInflightRef.current.has(iinPrefix)) return;
    const timer = setTimeout(() => {
      iinInflightRef.current.add(iinPrefix);
      lookupCardIin(iinPrefix).then((r) => {
        iinInflightRef.current.delete(iinPrefix);
        // Stored by prefix, so a stale response can never be shown for a different number.
        setIinMap((m) => ({ ...m, [iinPrefix]: r }));
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [iinPrefix, iinMap]);

  type IinGate =
    | { state: 'off' | 'idle' | 'unavailable' }
    | { state: 'loading' }
    | { state: 'ok'; info: CardIinInfo; text: string }
    | { state: 'blocked'; message: string };
  const getIinGate = (digits: string): IinGate => {
    const o = cardFormOptsRef.current;
    if (!o?.onTestCard) return { state: 'off' };
    const prefix = iinPrefixFor(digits);
    if (!prefix) return { state: 'idle' };
    const r = iinMap[prefix];
    if (!r) return { state: 'loading' };
    if (r.status === 'unavailable') return { state: 'unavailable' };
    if (r.status === 'not_found') {
      // Dev/staging test numbers (8-digit prefix) are allowed even when the lookup does not know them.
      if (isTestCardAllowed() && prefix.length === 8) return { state: 'unavailable' };
      return { state: 'blocked', message: 'We could not recognise this card number.' };
    }
    const info = r.info;
    if (info.type === 'debit' || info.type === 'prepaid') {
      return { state: 'blocked', message: 'Cikka Pay supports credit cards only' };
    }
    const expectedId = bankIdFromName(o.lockedBank?.name);
    if (info.bankId && expectedId && info.bankId !== expectedId) {
      const last4 = String(o.lockedBank?.last4 || '').replace(/\D/g, '').slice(-4);
      return {
        state: 'blocked',
        message: `This looks like a ${info.issuerName || 'different bank'} card, but you selected ${o.lockedBank?.name}.${last4 ? ` Enter the card ending in ${last4}.` : ''}`,
      };
    }
    const typeLabel = info.type === 'credit' ? 'Credit card' : '';
    return { state: 'ok', info, text: [info.issuerName, typeLabel].filter(Boolean).join(' · ') };
  };

  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const [kbHeight, setKbHeight] = useState(0);
  const vpScaleRef = useViewportScaleRef();
  const [overlayHeight, setOverlayHeight] = useState(0);
  const slideAnim = useRef(new Animated.Value(screenHeight || 844)).current;
  const cardScrollRef = useRef<ScrollView>(null);
  const cardExpiryRef = useRef<TextInput>(null);
  const cardCvvRef = useRef<TextInput>(null);
  const cardNameRef = useRef<TextInput>(null);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvt, (e) => {
      setKbHeight((e?.endCoordinates?.height || 0) / vpScaleRef.current);
      setTimeout(() => cardScrollRef.current?.scrollToEnd({ animated: true }), 120);
    });
    const subHide = Keyboard.addListener(hideEvt, () => {
      setKbHeight(0);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  useEffect(() => {
    if (challengeVisible) {
      slideAnim.setValue(screenHeight || 844);
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 26,
        mass: 0.85,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [challengeVisible, cardFormMode, slideAnim]);

  const dismissCardForm = () => {
    if (cardSubmitting || verifying) return;
    cardFormOptsRef.current = null;
    pendingSavedCardRef.current = null;
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setCardName('');
    setSaveCard(false);
    setChallengeVisible(false);
    setVerifying(false);
    setCardFormMode(false);
    bridgeReadyRef.current = false;
    setBridgeKey((k) => k + 1);
    onCancel?.();
  };
  const dismissCardFormRef = useRef(dismissCardForm);
  dismissCardFormRef.current = dismissCardForm;

  useEffect(() => {
    if (!challengeVisible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismissCardFormRef.current();
      return true;
    });
    return () => sub.remove();
  }, [challengeVisible]);

  const bridgeHtml = useMemo(
    () => (keyId ? buildRazorpayCustomBridgeHtml(keyId, undefined, customerId) : ''),
    [keyId, customerId]
  );

  // Web platform: load https://checkout.razorpay.com/v1/razorpay.js directly
  useEffect(() => {
    if (Platform.OS !== 'web' || !keyId) return;
    let active = true;
    const w = window as any;

    const initWebRzp = () => {
      if (!active || typeof w.Razorpay === 'undefined') return;
      try {
        const rzp = new w.Razorpay({
          key: keyId,
          ...(customerId && /^cust_/.test(customerId) ? { customer_id: customerId } : {}),
        });
        webRzpRef.current = rzp;
        rzp.once('ready', (resp: any) => {
          if (active && resp?.methods) {
            callbacksRef.current.onMethodsReady?.(resp.methods);
          }
        });
        rzp.on('payment.success', (resp: CheckoutSuccessResponse) => {
          if (!active || !webInFlightRef.current) return;
          webInFlightRef.current = false;
          finishPayment(resp);
        });
        rzp.on('payment.error', (resp: any) => {
          if (!active || !webInFlightRef.current) return;
          webInFlightRef.current = false;
          setChallengeVisible(false);
          const desc = resp?.error?.description || resp?.error?.reason || 'Payment failed';
          callbacksRef.current.onFailure(desc, resp?.error);
        });
      } catch { }
    };

    if (typeof w.Razorpay !== 'undefined') {
      initWebRzp();
    } else {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/razorpay.js';
      script.async = true;
      script.onload = initWebRzp;
      document.head.appendChild(script);
    }

    return () => {
      active = false;
    };
  }, [keyId]);

  const finishPayment = async (resp: CheckoutSuccessResponse) => {
    const finishKey = orderIdRef.current || resp.razorpay_order_id;
    if (finishKey && finishedOrderRef.current === finishKey) return;
    finishedOrderRef.current = finishKey;
    setVerifying(true);
    setStatusText(PAYMENT_CONFIRMING_MESSAGE);
    try {
      const serverOrderId = orderIdRef.current || resp.razorpay_order_id;
      const result = await verifyPaymentWithRetry(
        verifyEndpoint,
        {
          razorpay_order_id: serverOrderId,
          razorpay_payment_id: resp.razorpay_payment_id,
          razorpay_signature: resp.razorpay_signature,
          // verifyExtra (last4, amount_paise, save_card, checkout payload...) belongs in the request BODY.
          // It used to be passed as the 3rd argument (retry options), so the server never received it.
          ...(verifyExtraRef.current || {}),
        },
        { onProcessing: () => setStatusText(PAYMENT_CONFIRMING_MESSAGE) }
      );
      setChallengeVisible(false);
      setVerifying(false);
      setCardFormMode(false);
      if (pendingSavedCardRef.current) {
        const saved = pendingSavedCardRef.current;
        pendingSavedCardRef.current = null;
        cardFormOptsRef.current?.onCardSaved?.(saved, result);
      }
      cardFormOptsRef.current = null;
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCardName('');
      setSaveCard(false);
      onSuccess({
        payment_id: result.payment_id || resp.razorpay_payment_id,
        order_id: result.order_id || serverOrderId,
        message: result.message || 'Payment verified successfully',
        rawResponse: result,
      });
    } catch (err) {
      pendingSavedCardRef.current = null;
      setChallengeVisible(false);
      setVerifying(false);
      setCardFormMode(false);
      onFailure(describePaymentError(err), err);
    }
  };

  const dispatchCustomPayment = (payload: CustomCheckoutPaymentPayload, verifyExtra: Record<string, any> = {}) => {
    // The server decides persistence: it saves a token only when this explicit flag is true (and by the real card type).
    verifyExtraRef.current = { ...verifyExtra, save_card: payload.method === 'card' && Boolean(payload.saveCard) };
    orderIdRef.current = payload.order.order_id;
    preferredUpiAppRef.current = payload.method === 'upi' ? (payload.upiApp || null) : null;
    const baseApi = getActiveBaseUrl();
    const publicCallback = /^https:\/\//i.test(baseApi)
      ? `${baseApi}/payment/custom-callback`
      : 'https://api.cikka.club/api/payment/custom-callback';
    // All methods (incl. UPI intent) redirect to the deployed /payment/custom-callback,
    // which posts PAYMENT_SUCCESS / PAYMENT_ERROR back to the app.
    upiAwaitingReturnRef.current = false;
    const effectivePayload: CustomCheckoutPaymentPayload =
      Platform.OS !== 'web' && !payload.callbackUrl
        ? { ...payload, callbackUrl: publicCallback }
        : payload;
    let createData: Record<string, any>;
    try {
      createData = buildCustomCreatePaymentData(effectivePayload);
    } catch (err: any) {
      // e.g. PHONE_REQUIRED: tell the buyer instead of paying with an invented number.
      onFailure(err?.message || 'Could not start the payment.', err);
      return;
    }
    console.log('[RazorpayCustomBridge Submit]', {
      order_id: createData.order_id,
      amount: createData.amount,
      method: createData.method,
      customer_id: createData.customer_id || null,
      hasCard: Boolean(createData.card),
      hasToken: Boolean(createData.token),
      save: createData.save,
      consent_to_save_card: createData.consent_to_save_card,
      callback_url: createData.callback_url,
    });

    if (Platform.OS === 'web') {
      const rzp = webRzpRef.current;
      if (!rzp) {
        onFailure('Razorpay Custom Checkout is still loading. Please try again.');
        return;
      }
      setCardFormMode(false);
      setChallengeVisible(true);
      setVerifying(false);
      setStatusText('Complete verification in the bank window...');
      webInFlightRef.current = true;
      rzp.createPayment(createData);
      return;
    }

    setCardFormMode(false);
    setChallengeVisible(true);
    setVerifying(false);
    setStatusText('Connecting to bank...');
    if (!webViewRef.current || !bridgeReadyRef.current) {
      pendingCreateDataRef.current = createData;
      return;
    }
    const js = `window.__cikkaSubmitCustomPayment && window.__cikkaSubmitCustomPayment(${JSON.stringify(createData)}); true;`;
    webViewRef.current.injectJavaScript(js);
  };

  const handleCardFormSubmit = async () => {
    const opts = cardFormOptsRef.current;
    if (!opts || cardSubmitting) return;
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 16) {
      setCardFormError('Please enter a valid card number.');
      return;
    }
    const iinGate = getIinGate(digits);
    if (iinGate.state === 'loading') return;
    if (iinGate.state === 'blocked') {
      setCardFormError(iinGate.message);
      return;
    }
    const iinInfo = iinGate.state === 'ok' ? iinGate.info : null;
    // Card Art test cards (non-production builds only): a test card skips Razorpay tokenisation entirely.
    // The number is only matched on the device; it is never sent anywhere.
    const testCard = opts.onTestCard ? testCardArtFor(digits) : undefined;
    if (testCard) {
      // Test cards are accepted only with expiry 12/28 and CVV 123.
      if (cardExpiry.trim() !== '12/28' || cardCvv.replace(/\D/g, '') !== '123') {
        setCardFormError('Test cards use expiry 12/28 and CVV 123.');
        return;
      }
      // The card art must be unlocked by the card the user tapped: the typed number's last 4 digits
      // have to match the Cikka Pay card (same rule the backend enforces for real cards).
      const expectedLast4 = String(opts.lockedBank?.last4 || '').replace(/\D/g, '').slice(-4);
      const typedLast4 = digits.slice(-4);
      if (expectedLast4.length === 4 && typedLast4 !== expectedLast4) {
        setCardFormError(`That card ends in ${typedLast4}, not ${expectedLast4}. Please enter the card ending in ${expectedLast4}.`);
        return;
      }
      const onTestCard = opts.onTestCard!;
      cardFormOptsRef.current = null;
      pendingSavedCardRef.current = null;
      setCardFormError('');
      setChallengeVisible(false);
      setCardFormMode(false);
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCardName('');
      setSaveCard(false);
      onTestCard(testCard, iinInfo);
      return;
    }
    const exp =cardExpiry.trim().match(/^(\d{2})\/(\d{2})$/);
    if (!exp) {
      setCardFormError('Please enter a valid expiry date (MM/YY).');
      return;
    }
    const expMonth = Number(exp[1]);
    const expYear = 2000 + Number(exp[2]);
    const now = new Date();
    if (
      expMonth < 1 ||
      expMonth > 12 ||
      expYear < now.getFullYear() ||
      (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
    ) {
      setCardFormError('Please enter an unexpired MM/YY date.');
      return;
    }
    const isAmex = /^3[47]/.test(digits);
    const cvvDigits = cardCvv.replace(/\D/g, '');
    const expectedCvvLen = isAmex ? 4 : 3;
    if (cvvDigits.length !== expectedCvvLen) {
      setCardFormError(`Please enter a valid ${expectedCvvLen}-digit CVV.`);
      return;
    }
    const holderName = (cardName || opts.defaultName || 'Cikka Member').trim();
    if (holderName.length < 2) {
      setCardFormError('Please enter the cardholder name.');
      return;
    }

    setCardFormError('');
    setCardSubmitting(true);
    try {
      opts.onIinInfo?.(iinInfo);
      const orderInfo = await opts.onRequestOrder();
      pendingSavedCardRef.current = saveCard
        ? {
            last4: digits.slice(-4),
            expiry_month: exp[1],
            expiry_year: exp[2],
            name: holderName.toUpperCase(),
            bankName:
              (bankManual ? selectedBank?.name : detBank?.name || detInfo?.issuerName) || 'Card',
            // IIN type is only an early hint; after payment the server's saved_card.cardType is authoritative.
            cardType: detInfo?.type,
            network: detectMode && !bankManual ? toAppNetwork(detInfo?.network) : detectMode ? toAppNetwork(detInfo?.network) : undefined,
          }
        : null;
      dispatchCustomPayment(
        {
          order: orderInfo,
          method: 'card',
          saveCard,
          card: {
            number: digits,
            name: holderName,
            expiry_month: exp[1],
            expiry_year: exp[2],
            cvv: cvvDigits,
          },
          email: opts.email,
          contact: opts.contact,
        },
        { ...(opts.verifyExtra || {}), amount_paise: orderInfo.amount }
      );
      // PCI: wipe PAN / expiry / CVV from state once handed to Razorpay (success or failure).
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
    } catch (err: any) {
      setCardFormError(describePaymentError(err) || 'Failed to initiate payment.');
    } finally {
      setCardSubmitting(false);
    }
  };

  useImperativeHandle(ref, () => ({
    submitPayment(payload: CustomCheckoutPaymentPayload, verifyExtra: Record<string, any> = {}) {
      cardFormOptsRef.current = null;
      pendingSavedCardRef.current = null;
      dispatchCustomPayment(payload, verifyExtra);
    },
    openCardForm(options: CardFormOptions) {
      cardFormOptsRef.current = options;
      pendingSavedCardRef.current = null;
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCardName(options.defaultName || '');
      setSelectedBank(resolveLockedBank(options.lockedBank) || CIKKA_BANKS[0]);
      setBankManual(false);
      setSaveCard(Boolean(options.forceSaveCard));
      setCardFormError('');
      setCardSubmitting(false);
      setVerifying(false);
      setCardFormMode(true);
      setChallengeVisible(true);
    },
  }));

  finishPaymentRef.current = finishPayment;

  const clearUpiWait = () => {
    upiAwaitingReturnRef.current = false;
    if (upiTimeoutRef.current) {
      clearTimeout(upiTimeoutRef.current);
      upiTimeoutRef.current = null;
    }
  };

  const markUpiLaunched = () => {
    upiAwaitingReturnRef.current = true;
    setStatusText('Complete the payment in your UPI app...');
  };

  // When the user comes back from the UPI app, razorpay.js resumes polling and
  // emits PAYMENT_SUCCESS / PAYMENT_ERROR. If nothing arrives, treat it as not completed.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !upiAwaitingReturnRef.current) return;
      setStatusText('Confirming your payment...');
      // razorpay.js often can't report back (its own success page takes over the
      // WebView), so ask the backend directly whether this order has been paid.
      const orderId = orderIdRef.current;
      const poll = async (attempt: number) => {
        if (!upiAwaitingReturnRef.current || orderIdRef.current !== orderId) return;
        try {
          const res: any = await apiRequest(`/payment/order-status/${encodeURIComponent(orderId)}`, { method: 'GET' });
          if (!upiAwaitingReturnRef.current) return;
          if (res?.status === 'paid') {
            clearUpiWait();
            await finishPaymentRef.current({
              razorpay_order_id: res.razorpay_order_id,
              razorpay_payment_id: res.razorpay_payment_id,
              razorpay_signature: res.razorpay_signature,
            } as CheckoutSuccessResponse);
            return;
          }
          if (res?.status === 'failed') {
            clearUpiWait();
            setChallengeVisible(false);
            setVerifying(false);
            bridgeReadyRef.current = false;
            setBridgeKey((k) => k + 1);
            callbacksRef.current.onFailure('UPI payment failed. Any amount debited will be refunded.');
            return;
          }
        } catch { }
        if (attempt < 15) setTimeout(() => poll(attempt + 1), 3000);
      };
      if (orderId) setTimeout(() => poll(1), 1500);
      if (upiTimeoutRef.current) clearTimeout(upiTimeoutRef.current);
      upiTimeoutRef.current = setTimeout(() => {
        if (!upiAwaitingReturnRef.current) return;
        clearUpiWait();
        setChallengeVisible(false);
        setVerifying(false);
        bridgeReadyRef.current = false;
        setBridgeKey((k) => k + 1);
        callbacksRef.current.onFailure("Payment wasn't completed in your UPI app.");
      }, 50000);
    });
    return () => {
      sub.remove();
      if (upiTimeoutRef.current) clearTimeout(upiTimeoutRef.current);
    };
  }, []);

  const handleBridgeMessage = async (raw: string) => {
    let data: any;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }

    if (data.event === 'METHODS_READY') {
      onMethodsReady?.(data.methods || {});
    } else if (data.event === 'OPEN_UPI_INTENT' && data.url) {
      launchUpiAppUrl(String(data.url), preferredUpiAppRef.current).then((opened) => {
        if (opened) markUpiLaunched();
        if (!opened) {
          onFailure('Could not open the selected UPI app. Please ensure it is installed on your device.');
        }
      });
    } else if (data.event === 'PAYMENT_SUCCESS') {
      clearUpiWait();
      await finishPayment(data as CheckoutSuccessResponse);
    } else if (data.event === 'PAYMENT_ERROR' || data.event === 'BRIDGE_ERROR') {
      console.warn('[RazorpayCustomBridge Error]', data);
      clearUpiWait();
      setChallengeVisible(false);
      setVerifying(false);
      bridgeReadyRef.current = false;
      setBridgeKey((k) => k + 1);
      const detail = data?.raw?.error?.description || data?.raw?.description || data?.error || 'Payment failed';
      setCardFormMode(false);
      onFailure(detail, data.raw);
    }
  };

  if (!keyId || Platform.OS === 'web' || !NativeWebViewComponent) {
    return (
      <Modal visible={challengeVisible} transparent animationType="none" onRequestClose={() => {}}>
        <View style={styles.webOverlay}>
          <View style={styles.webCard}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.webText}>{statusText || 'Processing payment...'}</Text>
          </View>
        </View>
      </Modal>
    );
  }

  // If Android already shrank the window for the keyboard (adjustResize), don't
  // subtract the keyboard a second time — that pushed the sheet's top off-screen.
  const windowResized = kbHeight > 0 && overlayHeight > 0 && overlayHeight < screenHeight - kbHeight / 2;
  const kbPad = kbHeight > 0 && !windowResized ? kbHeight : 0;
  const usableHeight = (overlayHeight > 0 ? overlayHeight : screenHeight) - kbPad - Math.max(insets.top, 24) - 12;

  const cardFormModalVisible = challengeVisible && cardFormMode && !verifying;
  const webOverlayVisible = challengeVisible && (!cardFormMode || verifying);

  const renderCardFormContent = () => (
    <ScrollView
      ref={cardScrollRef}
      onContentSizeChange={() => {
        if (kbHeight > 0) cardScrollRef.current?.scrollToEnd({ animated: true });
      }}
      contentContainerStyle={[
        styles.cardFormScroll,
        { paddingBottom: kbHeight > 0 ? 18 + Math.max(insets.bottom, 28) : Math.max(insets.bottom, 24) },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      <View style={styles.sheetHeaderRow}>
        <Text style={styles.sheetTitle}>{cardFormOptsRef.current?.title || 'Pay with Card'}</Text>
        <TouchableOpacity
          onPress={() => {
            if (cardSubmitting) return;
            cardFormOptsRef.current = null;
            pendingSavedCardRef.current = null;
            setCardNumber('');
            setCardExpiry('');
            setCardCvv('');
            setCardName('');
            setSaveCard(false);
            setChallengeVisible(false);
            setVerifying(false);
            setCardFormMode(false);
            bridgeReadyRef.current = false;
            setBridgeKey((k) => k + 1);
            onCancel?.();
          }}
          activeOpacity={0.7}
          disabled={cardSubmitting}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sheetForm}>
              {cardFormOptsRef.current?.lockedBank ? (
                <>
                  <Text style={styles.fieldLabel}>CARD</Text>
                  <View style={styles.lockedBankRow}>
                    {selectedBank?.logoSource ? (
                      <Image source={selectedBank.logoSource} style={styles.lockedBankLogo} resizeMode="contain" />
                    ) : null}
                    <Text style={styles.lockedBankName} numberOfLines={1}>
                      {cardFormOptsRef.current.lockedBank.name}
                    </Text>
                    {cardFormOptsRef.current.lockedBank.last4 ? (
                      <Text style={styles.lockedBankLast4}>•••• {cardFormOptsRef.current.lockedBank.last4}</Text>
                    ) : null}
                  </View>
                </>
              ) : null}

              <Text style={styles.fieldLabel}>
                {/^3[47]/.test(cardNumber.replace(/\D/g, '')) ? '15-DIGIT CARD NUMBER' : '16-DIGIT CARD NUMBER'}
              </Text>
              <View style={styles.cardNumberRow}>
                <TextInput
                  style={styles.cardNumberInput}
                  placeholder="0000 0000 0000 0000"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  autoComplete="off"
                  autoCorrect={false}
                  textContentType="none"
                  importantForAutofill="no"
                  maxLength={19}
                  value={cardNumber}
                  onChangeText={(txt) => {
                    const raw = txt.replace(/\D/g, '');
                    const isAmex = /^3[47]/.test(raw);
                    const maxDigits = isAmex ? 15 : 16;
                    const digits = raw.slice(0, maxDigits);
                    const formatted = isAmex
                      ? [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)].filter(Boolean).join(' ')
                      : digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                    setCardNumber(formatted);
                    if (!isAmex && cardCvv.length > 3) {
                      setCardCvv(cardCvv.slice(0, 3));
                    }
                    if (cardFormError) setCardFormError('');
                    if (digits.length === maxDigits) {
                      cardExpiryRef.current?.focus();
                    }
                  }}
                  returnKeyType="next"
                  onSubmitEditing={() => cardExpiryRef.current?.focus()}
                />
                {detectMode && detLoading ? (
                  <ActivityIndicator size="small" color="#94a3b8" />
                ) : detectMode && detBank?.logoSource ? (
                  <Animated.View style={{ opacity: detFade }}>
                    <Image source={detBank.logoSource} style={{ width: 34, height: 26 }} resizeMode="contain" />
                  </Animated.View>
                ) : null}
              </View>

              {(() => {
                const g = getIinGate(cardNumber.replace(/\D/g, ''));
                if (g.state === 'loading') return <Text style={styles.iinStatus}>Checking card...</Text>;
                if (g.state === 'ok') return g.text ? <Text style={styles.iinStatus}>{g.text}</Text> : null;
                if (g.state === 'blocked') return <Text style={styles.errorText}>{g.message}</Text>;
                return null;
              })()}

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>EXPIRY</Text>
                  <TextInput
                    ref={cardExpiryRef}
                    style={[styles.fieldInput, { marginTop: 6 }]}
                    placeholder="MM/YY"
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="noExcludeDescendants"
                    maxLength={5}
                    value={cardExpiry}
                    onChangeText={(txt) => {
                      const digits = txt.replace(/\D/g, '').slice(0, 4);
                      setCardExpiry(digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
                      if (cardFormError) setCardFormError('');
                      if (digits.length === 4) {
                        cardCvvRef.current?.focus();
                      }
                    }}
                    returnKeyType="next"
                    onSubmitEditing={() => cardCvvRef.current?.focus()}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>CVV</Text>
                  {(() => {
                    const isAmexCard = /^3[47]/.test(cardNumber.replace(/\D/g, ''));
                    const cvvMax = isAmexCard ? 4 : 3;
                    return (
                      <TextInput
                        ref={cardCvvRef}
                        style={[styles.fieldInput, { marginTop: 6 }]}
                        placeholder={isAmexCard ? '••••' : '•••'}
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        autoComplete="off"
                        textContentType="none"
                        importantForAutofill="noExcludeDescendants"
                        secureTextEntry
                        maxLength={cvvMax}
                        value={cardCvv}
                        onChangeText={(txt) => {
                          const digits = txt.replace(/\D/g, '').slice(0, cvvMax);
                          setCardCvv(digits);
                          if (cardFormError) setCardFormError('');
                          if (digits.length === cvvMax) {
                            cardNameRef.current?.focus();
                          }
                        }}
                        returnKeyType="next"
                        onSubmitEditing={() => cardNameRef.current?.focus()}
                      />
                    );
                  })()}
                </View>
              </View>

              <View>
                <Text style={styles.fieldLabel}>CARDHOLDER NAME</Text>
                <TextInput
                  ref={cardNameRef}
                  style={[styles.fieldInput, { marginTop: 6 }]}
                  placeholder="CIKKA MEMBER"
                  placeholderTextColor="#94a3b8"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  spellCheck={false}
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="no"
                  value={cardName}
                  onChangeText={(txt) => {
                    setCardName(txt.toUpperCase());
                    if (cardFormError) setCardFormError('');
                  }}
                  returnKeyType="done"
                  onSubmitEditing={handleCardFormSubmit}
                />
              </View>

              {!cardFormOptsRef.current?.forceSaveCard ? (
              <TouchableOpacity
                style={styles.saveRow}
                onPress={() => setSaveCard((v) => !v)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, saveCard && styles.checkboxActive]}>
                  {saveCard ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <Text style={styles.saveLabel}>
                  Save this card for future bill payments, reminders and 1-tap secure transactions
                </Text>
              </TouchableOpacity>
              ) : null}
              {!cardFormOptsRef.current?.forceSaveCard && (detInfo?.type === 'debit' || detInfo?.type === 'prepaid') ? (
                <Text style={styles.debitSaveNote}>Debit cards are saved for Mall checkout only, not in Cikka Pay.</Text>
              ) : null}

              {cardFormError ? <Text style={styles.errorText}>{cardFormError}</Text> : null}

              {(() => {
                const digits = cardNumber.replace(/\D/g, '');
                const isAmex = /^3[47]/.test(digits);
                const hasValidCardLen = isAmex
                  ? digits.length === 15
                  : digits.length >= 13 && digits.length <= 16;
                const hasExpiry = /^\d{2}\/\d{2}$/.test(cardExpiry.trim());
                const hasCvv = cardCvv.replace(/\D/g, '').length === (isAmex ? 4 : 3);
                const hasName = (cardName || cardFormOptsRef.current?.defaultName || '').trim().length >= 2;
                const isFormComplete = hasValidCardLen && hasExpiry && hasCvv && hasName;
                const iinState = getIinGate(digits).state;
                const isDisabled = cardSubmitting || !isFormComplete || iinState === 'loading' || iinState === 'blocked';
                return (
                  <TouchableOpacity
                    style={[styles.payBtn, isDisabled && styles.payBtnDisabled]}
                    onPress={handleCardFormSubmit}
                    disabled={isDisabled}
                    activeOpacity={0.88}
                  >
                    {cardSubmitting ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text style={[styles.payBtnText, !isFormComplete && styles.payBtnTextDisabled]}>
                        {cardFormOptsRef.current?.submitLabel || `Pay ₹${Number(cardFormOptsRef.current?.amountRupees || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })()}
      </View>
    </ScrollView>
  );

  return (
    <>
      <Modal
        visible={cardFormModalVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => {
          if (cardSubmitting) return;
          cardFormOptsRef.current = null;
          pendingSavedCardRef.current = null;
          setCardNumber('');
          setCardExpiry('');
          setCardCvv('');
          setCardName('');
          setSaveCard(false);
          setChallengeVisible(false);
          setVerifying(false);
          setCardFormMode(false);
          bridgeReadyRef.current = false;
          setBridgeKey((k) => k + 1);
          onCancel?.();
        }}
      >
        <View
          onLayout={(e) => setOverlayHeight(e.nativeEvent.layout.height)}
          style={[
            styles.fullscreenOverlay,
            { backgroundColor: 'rgba(9, 9, 15, 0.48)' },
            kbPad > 0 ? { paddingBottom: kbPad } : null,
          ]}
        >
          <Animated.View
            style={[
              styles.modalContainer,
              {
                height: undefined,
                maxHeight: kbHeight > 0 ? Math.max(260, usableHeight) : '88%',
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.cardVerifyHandleWrap}>
              <View style={styles.dragHandle} />
            </View>
            {renderCardFormContent()}
          </Animated.View>
        </View>
      </Modal>

      <View
        pointerEvents={webOverlayVisible ? 'auto' : 'none'}
        style={[
          webOverlayVisible ? styles.fullscreenOverlay : styles.hiddenBridge,
          webOverlayVisible && kbPad > 0 ? { paddingBottom: kbPad } : null,
          webOverlayVisible ? { backgroundColor: 'rgba(9, 9, 15, 0.48)' } : null,
        ]}
      >
        <Animated.View
          style={[
            styles.modalContainer,
            kbHeight > 0 ? { height: Math.max(260, usableHeight) } : null,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          <View style={styles.sheetTopBar}>
            <View style={styles.dragHandle} />
            {!verifying && (
              <TouchableOpacity hitSlop={hitSlopFor(34)}
                onPress={() => {
                  pendingCreateDataRef.current = null;
                  bridgeReadyRef.current = false;
                  setBridgeKey((k) => k + 1);
                  setVerifying(false);
                  if (cardFormOptsRef.current && cardNumber.trim().length > 0) {
                    setCardFormError('');
                    setCardSubmitting(false);
                    setCardFormMode(true);
                    setChallengeVisible(true);
                    return;
                  }
                  setChallengeVisible(false);
                  setCardFormMode(false);
                  onCancel?.();
                }}
                style={styles.closeBtn}
              >
                <CikkaIcon name="X" size={19} color="#475569" />
              </TouchableOpacity>
            )}
          </View>

          {verifying ? (
            <View style={styles.loadingWrap}>
              <CikkaLogoFillLoader />
              <Text style={styles.loadingText}>{statusText}</Text>
            </View>
          ) : null}

          {!verifying && (
          <NativeWebViewComponent
            key={bridgeKey}
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: bridgeHtml, baseUrl: 'https://checkout.razorpay.com' }}
            injectedJavaScript={HIDE_RAZORPAY_BRANDING_JS}
            injectedJavaScriptBeforeContentLoaded={HIDE_RAZORPAY_BRANDING_JS}
            injectedJavaScriptForMainFrameOnly={false}
            onMessage={(e: any) => handleBridgeMessage(e.nativeEvent.data)}
            onShouldStartLoadWithRequest={(req: any) => {
              const url = String(req?.url || '');
              if (req?.isTopFrame !== false && /^https?:/i.test(url)) mainFrameUrlRef.current = url.split('#')[0];
              if (isUpiIntentScheme(url)) {
                launchUpiAppUrl(url, preferredUpiAppRef.current).then((opened) => {
                  if (opened) markUpiLaunched();
                  if (!opened) {
                    onFailure('Could not open the selected UPI app. Please ensure it is installed on your device.');
                  }
                });
                return false;
              }
              return true;
            }}
            onLoadEnd={() => {
              bridgeReadyRef.current = true;
              if (!cardFormMode && webViewRef.current) {
                webViewRef.current.injectJavaScript(HIDE_RAZORPAY_BRANDING_JS);
              }
              if (pendingCreateDataRef.current && webViewRef.current) {
                const pending = pendingCreateDataRef.current;
                pendingCreateDataRef.current = null;
                const js = `window.__cikkaSubmitCustomPayment && window.__cikkaSubmitCustomPayment(${JSON.stringify(pending)}); true;`;
                webViewRef.current.injectJavaScript(js);
              }
            }}
            onError={(e: any) => {
              setChallengeVisible(false);
              setVerifying(false);
              setCardFormMode(false);
              onFailure(e?.nativeEvent?.description || 'Failed to load bank verification page.');
            }}
            onHttpError={(e: any) => {
              const code = e?.nativeEvent?.statusCode;
              const failedUrl = String(e?.nativeEvent?.url || '').split('#')[0];
              if (code && code >= 500) {
                // Only the page the buyer is looking at can fail the payment; ignore 5xx from background requests.
                if (mainFrameUrlRef.current && failedUrl && failedUrl !== mainFrameUrlRef.current) {
                  console.warn('[RazorpayCustomModal] ignoring HTTP', code, 'from sub-resource', failedUrl.slice(0, 120));
                  return;
                }
                console.warn('[RazorpayCustomModal] bank page HTTP', code, failedUrl.slice(0, 160));
                setChallengeVisible(false);
                setVerifying(false);
                setCardFormMode(false);
                onFailure(`Bank verification error (HTTP ${code}).`);
              }
            }}
            javaScriptEnabled
            javaScriptCanOpenWindowsAutomatically
            setSupportMultipleWindows={false}
            domStorageEnabled
            thirdPartyCookiesEnabled
            sharedCookiesEnabled
            mixedContentMode="always"
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled={false}
            style={cardFormMode ? { width: 0, height: 0, opacity: 0 } : styles.webview}
          />
          )}
        </Animated.View>
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  hiddenBridge: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    top: -100,
    left: -100,
  },
  fullscreenOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    width: '100%',
    height: '58%',
    maxHeight: 480,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 20,
  },
  sheetTopBar: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  closeBtn: {
    position: 'absolute',
    right: 12,
    top: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webview: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: '#FFFFFF' },
  loadingText: { color: '#475569', fontSize: 14, fontWeight: '500' },
  cardVerifyHandleWrap: {
    paddingTop: 14,
    paddingBottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  cardFormScroll: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 24,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 17,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090b',
  },
  cancelText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#64748b',
  },
  sheetForm: {
    gap: 8,
  },
  lockedBankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 243, 255, 0.9)',
    marginBottom: 6,
  },
  lockedBankLogo: {
    width: 22,
    height: 22,
    borderRadius: 5,
  },
  lockedBankName: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: 'Inter_700Bold',
    color: '#0f172a',
  },
  lockedBankLast4: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#64748b',
    letterSpacing: 1,
  },
  bankChipsScroll: {
    gap: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  bankChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  bankChipActive: {
    borderColor: 'transparent',
    backgroundColor: 'rgba(245, 243, 255, 0.9)',
  },
  bankChipLogo: {
    width: 18,
    height: 18,
    borderRadius: 4,
  },
  bankChipText: {
    fontSize: 11.5,
    fontFamily: 'Inter_600SemiBold',
    color: '#64748b',
  },
  bankChipTextActive: {
    color: '#7c3aed',
    fontFamily: 'Inter_700Bold',
  },
  fieldLabel: {
    fontSize: 10.5,
    fontFamily: 'Inter_700Bold',
    color: '#64748b',
    letterSpacing: 0.6,
  },
  cardNumberRow: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardNumberInput: {
    flex: 1,
    height: 46,
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#09090b',
    letterSpacing: 1.2,
    backgroundColor: 'transparent',
    borderWidth: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
  },
  networkPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    backgroundColor: '#1e1b4b',
  },
  networkPillText: {
    fontSize: 9.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  fieldInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 14,
    fontSize: 13.5,
    fontFamily: 'Inter_500Medium',
    color: '#09090b',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as any) : {}),
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  saveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  checkboxActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  checkMark: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  saveLabel: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#334155',
    flex: 1,
    lineHeight: 16,
  },
  debitSaveNote: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: '#64748b',
    lineHeight: 15,
    marginTop: -4,
    marginBottom: 8,
  },
  iinStatus: {
    color: '#64748b',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2,
  },
  payBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: '#09090b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  payBtnDisabled: {
    backgroundColor: '#d4d4d8',
    shadowOpacity: 0,
    elevation: 0,
  },
  payBtnTextDisabled: {
    color: '#71717a',
  },
  payBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontFamily: 'Inter_700Bold',
  },
  webOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webCard: {
    backgroundColor: '#18181b',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    gap: 12,
  },
  webText: { color: '#f8fafc', fontSize: 14, fontWeight: '600' },
});
