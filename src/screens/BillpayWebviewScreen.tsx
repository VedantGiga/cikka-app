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
import { AlertCircle, ChevronLeft, ExternalLink, RefreshCw } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';
import { setAndroidNavBarDark } from '@/utils/navigationBar';
import { saveSelectedBiller } from '@/utils/selectedBillersStore';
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
 * Script generator injected into Setu's pre-built BillPay screens to:
 * 1. Shim bridge handlers (Android.unload, ios_observer) so Setu can close the WebView cleanly.
 * 2. Remove the bottom navigation buttons: "Pay bills", "Transactions", "Complaints", "Saved bills".
 * 3. Remove the inner back button (←) and category title text (e.g. "Electricity") located strictly above
 *    the search bar, because Cikka's top bar already provides native navigation and title.
 * 4. KEEP THE GOLD COINS IMAGE / ILLUSTRATION FULLY VISIBLE AND INTACT.
 * 5. Clean up excessive bottom padding so the biller lists fill the screen seamlessly.
 */
const getInjectedSetuScript = (category?: string) => `
(function () {
  window.__cikkaCategory = ${JSON.stringify(category || '')};

  // ── 1. BRIDGE SHIM ──
  if (!window.__cikkaBillpayBridge) {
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
  }

  // ── 2. CLEAN SETU UI ──
  var categoryList = [
    'electricity', 'mobile postpaid', 'mobile recharge', 'water', 'piped gas', 'gas',
    'lpg gas', 'book cylinder', 'book a cylinder', 'broadband postpaid', 'broadband',
    'dth', 'cable tv', 'credit card', 'loan repayment', 'loan', 'insurance',
    'life insurance', 'general insurance', 'health insurance', 'recurring deposit',
    'mutual funds', 'fastag', 'metro', 'metro card', 'ev charging', 'municipal taxes',
    'taxes', 'municipal services', 'housing society', 'traffic challan', 'challan',
    'education fees', 'education', 'school fees', 'clubs and associations',
    'hospital and pathology', 'hospital', 'subscription', 'subscriptions',
    'donation', 'national pension system', 'nps', 'pay bills'
  ];
  if (window.__cikkaCategory) {
    var catClean = String(window.__cikkaCategory).toLowerCase().trim();
    if (catClean && categoryList.indexOf(catClean) === -1) {
      categoryList.push(catClean);
    }
  }

  function isCategoryText(raw) {
    if (!raw) return false;
    var t = String(raw).replace(/[←\\u2190\\u2192\\u2039\\u27F5\\u25C0\\u25C4\\s\\-_>]+/g, ' ').trim().toLowerCase();
    if (!t) return false;
    for (var i = 0; i < categoryList.length; i++) {
      var c = categoryList[i];
      if (
        t === c ||
        t === c + ' bill' ||
        t === c + ' bills' ||
        t === c + ' payment' ||
        t === c + ' recharge' ||
        t === 'pay ' + c ||
        t === 'pay ' + c + ' bill'
      ) {
        return true;
      }
    }
    return false;
  }

  function isCoinsElement(el) {
    if (!el) return false;
    var src = (el.getAttribute && el.getAttribute('src') || '').toLowerCase();
    var alt = (el.getAttribute && el.getAttribute('alt') || '').toLowerCase();
    var cls = (el.className || '').toString().toLowerCase();
    if (src.indexOf('cikka') !== -1 || alt.indexOf('cikka') !== -1 || cls.indexOf('cikka') !== -1 || cls.indexOf('merchant') !== -1) {
      return false;
    }
    if (src.indexOf('bharat') !== -1 || src.indexOf('connect') !== -1 || src.indexOf('bbps') !== -1 ||
        alt.indexOf('bharat') !== -1 || alt.indexOf('connect') !== -1 || alt.indexOf('bbps') !== -1) {
      return false;
    }
    if (cls.indexOf('coin') !== -1 || cls.indexOf('illustration') !== -1 || src.indexOf('coin') !== -1 || alt.indexOf('coin') !== -1) {
      return true;
    }
    return false;
  }

  function cleanSetuUI() {
    try {
      // A. CSS Rules: Suppress bottom navs, footers, inner back buttons, and Cikka merchant logo
      var styleId = '__cikka_setu_clean_ui';
      if (!document.getElementById(styleId)) {
        var style = document.createElement('style');
        style.id = styleId;
        style.textContent = [
          'img[src*="cikka" i],',
          'img[alt*="cikka" i],',
          'img[title*="cikka" i],',
          '[class*="merchant" i][class*="logo" i],',
          '[data-testid*="merchant-logo" i],',
          '[id*="merchant-logo" i],',
          '[class*="merchant-logo" i],',
          '[class*="cikka" i],',
          'nav[class*="bottom" i],',
          'nav[class*="footer" i],',
          'nav[class*="tab" i],',
          'div[class*="bottom-nav" i],',
          'div[class*="bottomNav" i],',
          'div[class*="BottomNav" i],',
          'div[class*="footer-nav" i],',
          'div[class*="footerNav" i],',
          'div[class*="tab-bar" i],',
          'div[class*="tabBar" i],',
          'div[class*="navigation-bar" i],',
          'div[class*="bottom_navigation" i],',
          'div[class*="bottomBar" i],',
          'div[class*="bottom-bar" i],',
          'footer[class*="bottom" i],',
          'footer[class*="nav" i],',
          'button[aria-label*="back" i]:not(:has(img)),',
          'a[aria-label*="back" i]:not(:has(img)),',
          '[data-testid*="bottom-nav" i],',
          '[data-testid*="bottom_nav" i],',
          '[data-testid*="tab-bar" i],',
          '[aria-label*="bottom navigation" i],',
          '[role="navigation"][class*="bottom" i],',
          '[data-cikka-hidden="true"] {',
          '  display: none !important;',
          '  visibility: hidden !important;',
          '  height: 0 !important;',
          '  min-height: 0 !important;',
          '  max-height: 0 !important;',
          '  padding: 0 !important;',
          '  margin: 0 !important;',
          '  opacity: 0 !important;',
          '  pointer-events: none !important;',
          '  overflow: hidden !important;',
          '}',
          'body, #root, #__next, [class*="layout" i], [class*="container" i], [class*="content" i] {',
          '  padding-bottom: 8px !important;',
          '  margin-bottom: 0 !important;',
          '}'
        ].join('\\n');
        (document.head || document.documentElement).appendChild(style);
      }

      // B. DOM TreeWalker: Immediately clear any text nodes holding "Electricity", "← Electricity", "←", etc.
      try {
        var walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, null, false);
        var tNode;
        while ((tNode = walker.nextNode())) {
          var val = (tNode.nodeValue || '').trim();
          if (!val) continue;
          var norm = val.replace(/[←\\u2190\\u2192\\u2039\\u27F5\\u25C0\\u25C4\\s\\-_>]+/g, ' ').trim().toLowerCase();
          if (isCategoryText(norm) || val === '←' || val === '\\u2190' || val === '‹' || val === '\\u2039') {
            tNode.nodeValue = '';
            var pEl = tNode.parentElement;
            if (pEl && !isCoinsElement(pEl) && pEl.tagName !== 'BODY' && pEl.tagName !== 'HTML') {
              pEl.style.setProperty('display', 'none', 'important');
              pEl.style.setProperty('visibility', 'hidden', 'important');
              pEl.style.setProperty('height', '0px', 'important');
              pEl.setAttribute('data-cikka-hidden', 'true');
            }
          }
        }
      } catch (e) {}

      // C. Element-Level Scanning: Target back buttons & category banners strictly above search input
      var searchInput = document.querySelector('input');
      var searchTop = 320;
      if (searchInput) {
        var sRect = searchInput.getBoundingClientRect();
        if (sRect.top > 0) searchTop = sRect.top;
      }

      var topCandidates = document.querySelectorAll('h1, h2, h3, h4, div, span, p, button, a, [role="button"]');
      for (var i = 0; i < topCandidates.length; i++) {
        var el = topCandidates[i];
        if (isCoinsElement(el)) continue; // Always preserve coins image / illustration

        var r = el.getBoundingClientRect();
        if (r.top >= searchTop + 8) continue; // Below or at search bar -> do not hide

        // Left side elements (title and back button)
        if (r.left < window.innerWidth * 0.75) {
          var raw = (el.innerText || el.textContent || '').trim();
          var normEl = raw.replace(/[←\\u2190\\u2192\\u2039\\u27F5\\u25C0\\u25C4\\s\\-_>]+/g, ' ').trim().toLowerCase();

          // Category title match
          if (isCategoryText(normEl)) {
            el.style.setProperty('display', 'none', 'important');
            el.style.setProperty('visibility', 'hidden', 'important');
            el.style.setProperty('height', '0px', 'important');
            el.setAttribute('data-cikka-hidden', 'true');
          }

          // Back arrow glyph match
          if (raw === '←' || raw === '\\u2190' || raw === '‹' || raw === '\\u2039' || normEl === 'back') {
            el.style.setProperty('display', 'none', 'important');
            el.style.setProperty('visibility', 'hidden', 'important');
            el.style.setProperty('height', '0px', 'important');
            el.setAttribute('data-cikka-hidden', 'true');
          }

          // Back button with SVG arrow icon
          if ((el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button') && el.querySelector('svg')) {
            if (!normEl || normEl === 'back') {
              el.style.setProperty('display', 'none', 'important');
              el.style.setProperty('visibility', 'hidden', 'important');
              el.style.setProperty('height', '0px', 'important');
              el.setAttribute('data-cikka-hidden', 'true');
            }
          }
        }
      }

      // D0. Remove Cikka / Merchant logo and its black container box on top-left
      var merchantCandidates = document.querySelectorAll('img, svg, picture, [role="img"], [class*="logo" i], [class*="merchant" i], [class*="brand" i]');
      for (var mc = 0; mc < merchantCandidates.length; mc++) {
        var mEl = merchantCandidates[mc];
        var mSrc = (mEl.getAttribute && mEl.getAttribute('src') || '').toLowerCase();
        var mAlt = (mEl.getAttribute && mEl.getAttribute('alt') || '').toLowerCase();
        var mTitle = (mEl.getAttribute && mEl.getAttribute('title') || '').toLowerCase();
        var mCls = (mEl.className || '').toString().toLowerCase();

        // Always preserve Bharat Connect & BBPS logos
        if (mSrc.indexOf('bharat') !== -1 || mSrc.indexOf('connect') !== -1 || mSrc.indexOf('bbps') !== -1 ||
            mAlt.indexOf('bharat') !== -1 || mAlt.indexOf('connect') !== -1 || mAlt.indexOf('bbps') !== -1) {
          continue;
        }

        // Always preserve Coins
        if (mCls.indexOf('coin') !== -1 || mCls.indexOf('illustration') !== -1 || mSrc.indexOf('coin') !== -1 || mAlt.indexOf('coin') !== -1) {
          continue;
        }

        var mRect = mEl.getBoundingClientRect();
        if (mRect.top >= searchTop) continue; // Keep billers in list below search bar

        var isCikkaLogo = mSrc.indexOf('cikka') !== -1 ||
                          mAlt.indexOf('cikka') !== -1 ||
                          mTitle.indexOf('cikka') !== -1 ||
                          mCls.indexOf('cikka') !== -1 ||
                          mCls.indexOf('merchant') !== -1 ||
                          (mEl.parentElement && (mEl.parentElement.className || '').toString().toLowerCase().indexOf('merchant') !== -1);

        var isTopLeftHeaderLogo = mRect.top >= 0 && mRect.top < searchTop && mRect.left < window.innerWidth * 0.45 && mRect.width > 0 && mRect.width < 140;

        if (isCikkaLogo || isTopLeftHeaderLogo) {
          mEl.style.setProperty('display', 'none', 'important');
          mEl.style.setProperty('visibility', 'hidden', 'important');
          mEl.style.setProperty('height', '0px', 'important');
          mEl.style.setProperty('width', '0px', 'important');
          mEl.setAttribute('data-cikka-hidden', 'true');

          // Hide black square wrapper container
          var pBox = mEl.parentElement;
          while (pBox && pBox.tagName !== 'BODY' && pBox.tagName !== 'HTML') {
            var pr = pBox.getBoundingClientRect();
            if (pr.width > window.innerWidth * 0.65) break;
            pBox.style.setProperty('display', 'none', 'important');
            pBox.style.setProperty('visibility', 'hidden', 'important');
            pBox.style.setProperty('height', '0px', 'important');
            pBox.setAttribute('data-cikka-hidden', 'true');
            pBox = pBox.parentElement;
          }
        }
      }

      // D. Remove standalone SVG back icons on top-left
      var svgs = document.querySelectorAll('svg');
      for (var s = 0; s < svgs.length; s++) {
        var svgEl = svgs[s];
        var svgRect = svgEl.getBoundingClientRect();
        if (svgRect.top > 0 && svgRect.top < searchTop && svgRect.left < window.innerWidth * 0.35 && svgRect.width < 45 && svgRect.height < 45) {
          var pBtn = svgEl.closest('button, a, [role="button"]') || svgEl;
          if (!pBtn.querySelector('img')) {
            pBtn.style.setProperty('display', 'none', 'important');
            pBtn.style.setProperty('visibility', 'hidden', 'important');
            pBtn.style.setProperty('height', '0px', 'important');
            pBtn.setAttribute('data-cikka-hidden', 'true');
          }
        }
      }

      // E. EXPLICITLY PRESERVE AND SHOW THE COINS IMAGE / ILLUSTRATION & BHARAT CONNECT
      var images = document.querySelectorAll('img');
      for (var im = 0; im < images.length; im++) {
        var imgEl = images[im];
        if (imgEl.getAttribute('data-cikka-hidden') === 'true') continue;
        if (imgEl.parentElement && imgEl.parentElement.getAttribute('data-cikka-hidden') === 'true') continue;

        var iSrc = (imgEl.getAttribute('src') || '').toLowerCase();
        var iAlt = (imgEl.getAttribute('alt') || '').toLowerCase();
        var iCls = (imgEl.className || '').toString().toLowerCase();

        // Never restore Cikka logo
        if (iSrc.indexOf('cikka') !== -1 || iAlt.indexOf('cikka') !== -1 || iCls.indexOf('cikka') !== -1 || iCls.indexOf('merchant') !== -1) {
          continue;
        }
        var iRect = imgEl.getBoundingClientRect();
        if (iRect.top >= 0 && iRect.top < searchTop && iRect.left < window.innerWidth * 0.45 && iRect.width < 140) {
          continue;
        }

        imgEl.style.removeProperty('display');
        imgEl.style.setProperty('visibility', 'visible', 'important');
        imgEl.style.setProperty('opacity', '1', 'important');
        if (imgEl.parentElement && imgEl.parentElement.getAttribute('data-cikka-hidden') !== 'true' && imgEl.parentElement.style.display === 'none') {
          imgEl.parentElement.style.removeProperty('display');
          imgEl.parentElement.style.setProperty('visibility', 'visible', 'important');
          imgEl.parentElement.style.setProperty('opacity', '1', 'important');
        }
      }

      // F. Hide bottom navigation buttons (Pay bills, Transactions, Complaints, Saved bills)
      var targetBottomKeywords = ['pay bills', 'transactions', 'complaints', 'saved bills'];
      var navs = document.querySelectorAll('nav, footer, [role="navigation"], [class*="bottom" i], [class*="footer" i], [class*="tab" i]');
      for (var n = 0; n < navs.length; n++) {
        var nav = navs[n];
        var nText = (nav.innerText || nav.textContent || '').toLowerCase();
        var matches = 0;
        for (var k = 0; k < targetBottomKeywords.length; k++) {
          if (nText.indexOf(targetBottomKeywords[k]) !== -1) matches++;
        }
        if (matches >= 2) {
          nav.style.setProperty('display', 'none', 'important');
          nav.style.setProperty('visibility', 'hidden', 'important');
          nav.style.setProperty('height', '0px', 'important');
          nav.setAttribute('data-cikka-hidden', 'true');
        }
      }

      // G. Detect biller selection inside Setu BBPS webview
      if (!window.__cikka_biller_listener_attached) {
        window.__cikka_biller_listener_attached = true;
        document.addEventListener('click', function(e) {
          try {
            var target = e.target;
            var card = target.closest('[data-biller-id], [class*="biller" i], [class*="item" i], [class*="card" i], li, button, a');
            if (card) {
              var txt = (card.innerText || card.textContent || '').trim();
              var lines = txt.split('\\n').map(function(s){ return s.trim(); }).filter(Boolean);
              if (lines.length > 0) {
                var name = lines[0];
                if (lines.length > 1 && (name.length < 4 || name.toLowerCase() === 'saved' || name.toLowerCase() === 'popular')) {
                  name = lines[1];
                }
                var img = card.querySelector('img');
                var logoUrl = img ? img.src : '';
                if (name && name.length >= 3 && name.length <= 70 && !name.toLowerCase().includes('back') && !name.toLowerCase().includes('search')) {
                  var payload = {
                    type: 'cikka_biller_selected',
                    billerName: name,
                    logoUrl: logoUrl,
                    category: '${category || ''}'
                  };
                  if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
                    window.ReactNativeWebView.postMessage(JSON.stringify(payload));
                  }
                }
              }
            }
          } catch (err) {}
        }, true);
      }
    } catch (e) {}
  }

  // Run immediately
  cleanSetuUI();

  // Run on DOM ready & window load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cleanSetuUI);
  }
  window.addEventListener('load', cleanSetuUI);

  // Continuously apply on React DOM mutations
  try {
    var observer = new MutationObserver(function () {
      cleanSetuUI();
    });
    observer.observe(document.documentElement || document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  } catch (e) {}

  // Fast polling for initial 6 seconds
  var checks = 0;
  var timer = setInterval(function () {
    cleanSetuUI();
    checks++;
    if (checks > 60) clearInterval(timer);
  }, 100);
})();
true;
`;

const INJECTED_SETU_SCRIPT = getInjectedSetuScript();
const BRIDGE_SHIM = INJECTED_SETU_SCRIPT;

/** Does a message from the page ask us to close the webview? */
const isUnloadMessage = (raw: string): boolean => {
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

const ReceiptIcon = ({ color, size = 18 }: { color: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
    <Path d="M8 7h8" />
    <Path d="M8 11h8" />
    <Path d="M8 15h5" />
  </Svg>
);

const TransactionsIcon = ({ color, size = 18 }: { color: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="10" />
    <Polyline points="12 6 12 12 16 14" />
  </Svg>
);

const ComplaintsIcon = ({ color, size = 18 }: { color: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <Line x1="12" y1="8" x2="12" y2="12" />
    <Line x1="12" y1="16" x2="12.01" y2="16" />
  </Svg>
);

export function BillpayWebviewScreen({
  title,
  setuCategory,
  billerId,
  redirectTo,
  transactionRef,
  onClose,
  onNavigate,
}: BillpayWebviewScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const router = useRouter();
  const { logout } = useAuth();
  const webviewRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);
  const closedRef = useRef(false);
  const [state, setState] = useState<ScreenState>({ kind: 'loading' });
  const [activeNavTab, setActiveNavTab] = useState<'bills' | 'transactions' | 'complaints'>('bills');
  const [canGoBackState, setCanGoBackState] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isWeb = Platform.OS === 'web';
  const injectedScript = useMemo(
    () => getInjectedSetuScript(setuCategory || title),
    [setuCategory, title]
  );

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

  const handleTabPress = useCallback(
    async (tab: 'bills' | 'transactions' | 'complaints') => {
      if (tab === activeNavTab) return;
      try {
        Vibration.vibrate(8);
      } catch { }
      setActiveNavTab(tab);
      setState({ kind: 'loading' });

      try {
        let res;
        if (tab === 'bills') {
          res = await createBillpaySession({
            categoryName: setuCategory,
            billerId,
            transactionRef,
          });
        } else if (tab === 'transactions') {
          res = await createBillpaySession({
            redirectTo: 'transactions',
          });
        } else if (tab === 'complaints') {
          res = await createBillpaySession({
            redirectTo: 'disputes',
            transactionRef,
          });
        }
        if (res?.link) {
          setState({ kind: 'ready', link: res.link });
          if (isWeb) {
            Linking.openURL(res.link).catch(() => { });
          }
        }
      } catch (err: unknown) {
        const code: BillpaySessionErrorCode =
          err instanceof BillpaySessionError ? err.code : 'UNKNOWN';
        const message = err instanceof Error ? err.message : '';
        setState({ kind: 'error', code, message });
      }
    },
    [activeNavTab, setuCategory, billerId, transactionRef, isWeb]
  );

  const displayTitle = useMemo(() => {
    if (activeNavTab === 'transactions') return 'Transactions';
    if (activeNavTab === 'complaints') return 'Disputes & Complaints';
    return title;
  }, [activeNavTab, title]);

  const isAndroid = Platform.OS === 'android';
  const isAndroid3Button = isAndroid && insets.bottom >= 28;

  // Responsive bottom offset for the floating dock:
  // - On Android 3-button nav: float cleanly above the 3 system buttons with 10dp clearance (insets.bottom + 10)
  // - On gesture nav: float 10dp above the gesture bar (Math.max(insets.bottom + 10, 26))
  // - On iOS: float cleanly above home indicator (Math.max(insets.bottom, 12) + 6)
  const navBottomOffset = useMemo(() => {
    if (isAndroid) {
      if (isAndroid3Button) {
        return insets.bottom + 10;
      }
      return Math.max(insets.bottom + 10, 26);
    }
    return Math.max(insets.bottom, 12) + 6;
  }, [isAndroid, isAndroid3Button, insets.bottom]);

  // Responsive container bottom padding:
  // Ensures clean white background behind Android 3-button bar or gesture bar
  const containerPaddingBottom = useMemo(() => {
    if (isAndroid) {
      return isAndroid3Button ? Math.max(insets.bottom, 48) : Math.max(insets.bottom, 24);
    }
    return Math.max(insets.bottom, 12);
  }, [isAndroid, isAndroid3Button, insets.bottom]);

  // Responsive dock width and tab label font size for 360px-440px screens:
  const dockWidth = useMemo(() => {
    if (screenWidth < 360) return screenWidth - 20;
    if (screenWidth < 400) return screenWidth - 28;
    return Math.min(screenWidth - 32, 420);
  }, [screenWidth]);

  const tabFontSize = useMemo(() => {
    if (screenWidth < 380) return 11.5;
    return 12.5;
  }, [screenWidth]);

  // Android hardware back: go back inside Setu's screens first, then close.
  const handleBack = useCallback(() => {
    if (activeNavTab !== 'bills') {
      handleTabPress('bills');
      return true;
    }
    if (state.kind === 'ready' && !isWeb && canGoBackRef.current && webviewRef.current) {
      webviewRef.current.goBack();
      return true;
    }
    close();
    return true;
  }, [activeNavTab, handleTabPress, state.kind, isWeb, close]);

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
    setCanGoBackState(nav.canGoBack);
    webviewRef.current?.injectJavaScript(injectedScript);
    setAndroidNavBarDark();
  }, [injectedScript]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      const data = event.nativeEvent.data;
      if (isUnloadMessage(data)) {
        close();
        return;
      }
      try {
        const parsed = JSON.parse(data);
        if (parsed && parsed.type === 'cikka_biller_selected' && parsed.billerName) {
          const cat = (parsed.category || setuCategory || title || '').toLowerCase();
          let serviceId = 'electricity';
          if (cat.includes('loan')) serviceId = 'loan-repayment';
          else if (cat.includes('insurance')) serviceId = 'insurance';
          else if (cat.includes('electric')) serviceId = 'electricity';
          saveSelectedBiller(serviceId, {
            name: parsed.billerName,
            logoUrl: parsed.logoUrl,
            category: parsed.category || setuCategory || title || 'Electricity',
          });
        }
      } catch { }
    },
    [close, setuCategory, title]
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
        injectedJavaScriptBeforeContentLoaded={injectedScript}
        injectedJavaScript={injectedScript}
        onLoadEnd={() => {
          webviewRef.current?.injectJavaScript(injectedScript);
          setAndroidNavBarDark();
        }}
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

  useEffect(() => {
    setAndroidNavBarDark();
  }, []);

  return (
      <View style={[styles.container, { paddingBottom: containerPaddingBottom }]}>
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
                {displayTitle}
              </Text>
            </View>

            <View style={styles.headerSpacer} />
          </View>
        </View>

        {Boolean(transactionRef?.trim()) && (
          <View style={styles.refBanner}>
            <Text style={styles.refBannerLabel}>Txn Ref</Text>
            <Text style={styles.refBannerValue} selectable numberOfLines={1}>
              {transactionRef?.trim()}
            </Text>
          </View>
        )}

        <View style={styles.body}>{renderBody()}</View>

        {/* Floating navigation dock placed on top of that bottom white space */}
        {!(activeNavTab === 'bills' && canGoBackState) && (
          <View
            style={[
              styles.floatingNavWrapper,
              { bottom: navBottomOffset },
            ]}
            pointerEvents="box-none"
          >
              <View style={[styles.dockPill, { width: dockWidth }]}>
                <View style={styles.tabsTrack}>
                  {/* Tab 1: Pay Bills */}
                  <TouchableOpacity
                    style={[
                      styles.tabButton,
                      activeNavTab === 'bills' ? styles.tabButtonActive : styles.tabButtonInactive,
                    ]}
                    activeOpacity={0.85}
                    onPress={() => handleTabPress('bills')}
                    accessibilityRole="tab"
                    accessibilityLabel="Pay Bills"
                  >
                    <ReceiptIcon
                      color={activeNavTab === 'bills' ? '#181524' : 'rgba(255, 255, 255, 0.72)'}
                      size={17}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        activeNavTab === 'bills' ? styles.tabLabelActive : styles.tabLabelInactive,
                        { fontSize: tabFontSize },
                      ]}
                      numberOfLines={1}
                    >
                      Pay Bills
                    </Text>
                  </TouchableOpacity>

                  {/* Tab 2: Transactions */}
                  <TouchableOpacity
                    style={[
                      styles.tabButton,
                      activeNavTab === 'transactions' ? styles.tabButtonActive : styles.tabButtonInactive,
                    ]}
                    activeOpacity={0.85}
                    onPress={() => handleTabPress('transactions')}
                    accessibilityRole="tab"
                    accessibilityLabel="Transactions"
                  >
                    <TransactionsIcon
                      color={activeNavTab === 'transactions' ? '#181524' : 'rgba(255, 255, 255, 0.72)'}
                      size={17}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        activeNavTab === 'transactions' ? styles.tabLabelActive : styles.tabLabelInactive,
                        { fontSize: tabFontSize },
                      ]}
                      numberOfLines={1}
                    >
                      Transactions
                    </Text>
                  </TouchableOpacity>

                  {/* Tab 3: Complaints */}
                  <TouchableOpacity
                    style={[
                      styles.tabButton,
                      activeNavTab === 'complaints' ? styles.tabButtonActive : styles.tabButtonInactive,
                    ]}
                    activeOpacity={0.85}
                    onPress={() => handleTabPress('complaints')}
                    accessibilityRole="tab"
                    accessibilityLabel="Complaints"
                  >
                    <ComplaintsIcon
                      color={activeNavTab === 'complaints' ? '#181524' : 'rgba(255, 255, 255, 0.72)'}
                      size={17}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        activeNavTab === 'complaints' ? styles.tabLabelActive : styles.tabLabelInactive,
                        { fontSize: tabFontSize },
                      ]}
                      numberOfLines={1}
                    >
                      Complaints
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
      )}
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
        headerSpacer: {
          width: 38,
        height: 38,
        marginLeft: 12,
  },
        headerTitleWrap: {
          flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
  },
        headerTitle: {
          fontSize: 20,
        fontWeight: '800',
        color: '#0F172A',
        letterSpacing: -0.4,
        textAlign: 'center',
  },
        refBanner: {
          flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: '#F8FAFC',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        gap: 8,
  },
        refBannerLabel: {
          fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
  },
        refBannerValue: {
          flexShrink: 1,
        fontSize: 12.5,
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

        /* Floating Bottom Navigation Bar (Placed on that bottom white space) */
        floatingNavWrapper: {
          position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 100,
  },
        dockPill: {
          flexDirection: 'row',
        alignItems: 'center',
        height: 64,
        borderRadius: 32,
        backgroundColor: '#343142',
        paddingHorizontal: 6,
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 10 },
        shadowOpacity: 0.32,
        shadowRadius: 24,
        elevation: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
  },
        tabsTrack: {
          flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        height: '100%',
        gap: 4,
  },
        tabButton: {
          flex: 1,
        height: 50,
        borderRadius: 25,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        gap: 5,
  },
        tabButtonActive: {
          backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 2 },
        shadowOpacity: 0.18,
        shadowRadius: 6,
        elevation: 4,
  },
        tabButtonInactive: {
          backgroundColor: 'transparent',
  },
        tabLabel: {
          fontSize: 12.5,
        fontWeight: '700',
        letterSpacing: -0.2,
  },
        tabLabelActive: {
          color: '#181524',
  },
        tabLabelInactive: {
          color: 'rgba(255, 255, 255, 0.72)',
        fontWeight: '600',
  },
});

        export default BillpayWebviewScreen;
