import {
  BillpayRedirectTo,
  BillpaySessionError,
  BillpaySessionErrorCode,
  createBillpaySession,
  createBillpayRewardHold, getBillpayStatusBySession,
  saveBillpayReceipt,
} from '@/api/billpay';
import SetuPaymentFailureView, { type SetuPaymentFailureData } from '@/components/pay/SetuPaymentFailureView';
import { SetuPaymentSuccessView, type SetuPaymentSuccessData } from '@/components/pay/SetuPaymentSuccessView';
import { RewardRevealView } from '@/components/rewards/RewardRevealView';
import { getCardBillParams } from '@/constants/bankBillerMap';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { useWallet } from '@/context/WalletContext';
import '@/utils/applyGlobalFont';
import { notifyBillpayClosed } from '@/utils/billpayEvents';
import { isAllowedExternalUrl, isTrustedSetuMessageOrigin, resolveExternalUrlCandidates, shouldOpenExternally } from '@/utils/billpayUrl';
import { setAndroidNavBarDark } from '@/utils/navigationBar';
import { saveSelectedBiller } from '@/utils/selectedBillersStore';
import {
  buildSetuBillerAutoSelectScript,
  buildSetuProxyScript,
  buildSetuSuccessObserverScript,
  buildSetuTransactionsScraperScript,
} from '@/utils/setuProxyScript';
import { useNavigation, useRouter } from 'expo-router';
import { AlertCircle, ExternalLink, RefreshCw } from 'lucide-react-native';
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
  Vibration,
  View,
  AppState,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import type {
  FileDownloadEvent,
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewNavigation,
} from 'react-native-webview/lib/WebViewTypes';

import { runTryAsync } from '@/utils/tryFlow';
export interface BillpayWebviewScreenProps {
  title: string;
  /** Setu categoryName (already mapped, see constants/billpayCategories.ts); undefined = all categories */
  setuCategory?: string;
  billerId?: string;
  redirectTo?: BillpayRedirectTo;
  /** Optional transaction / BBPS reference ID for Dispute Center */
  transactionRef?: string;
  /** Checkout proxy automation props for direct-to-QR credit card payment */
  cardId?: string;
  mobileNumber?: string;
  last4?: string;
  targetBankName?: string;
  autoPayAmount?: string;
  autoFetchToQR?: boolean;
  /** Close the screen (back button, Setu "unload", or no more webview history) */
  onClose: () => void;
  onNavigate?: (screen: string, data?: any) => void;
}

type ScreenState =
  | { kind: 'loading' }
  | { kind: 'ready'; link: string }
  | { kind: 'error'; code: BillpaySessionErrorCode | 'WEBVIEW'; message: string };

const SETU_CLEAN_CSS = `
/* ── Instantly suppress Cikka merchant logo before initial paint ── */
img[src*="cikka" i],
img[alt*="cikka" i],
img[title*="cikka" i],
img[src*="merchant" i],
img[src*="tenant" i],
img[src*="asset" i]:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([src*="coin" i]),
img[alt*="merchant" i],
img[alt*="tenant" i],
[class*="merchant" i] img,
[class*="tenant" i] img,
[class*="brand" i] img,
header img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([alt*="bharat" i]):not([alt*="connect" i]):not([alt*="bbps" i]):not([src*="coin" i]):not([alt*="coin" i]),
nav:not([class*="bottom" i]):not([class*="footer" i]) img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([alt*="bharat" i]):not([alt*="connect" i]):not([alt*="bbps" i]):not([src*="coin" i]):not([alt*="coin" i]),
[class*="header" i] img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([alt*="bharat" i]):not([alt*="connect" i]):not([alt*="bbps" i]):not([src*="coin" i]):not([alt*="coin" i]),
[class*="navbar" i] img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([alt*="bharat" i]):not([alt*="connect" i]):not([alt*="bbps" i]):not([src*="coin" i]):not([alt*="coin" i]),
[class*="topbar" i] img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([alt*="bharat" i]):not([alt*="connect" i]):not([alt*="bbps" i]):not([src*="coin" i]):not([alt*="coin" i]),
[class*="top-bar" i] img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([alt*="bharat" i]):not([alt*="connect" i]):not([alt*="bbps" i]):not([src*="coin" i]):not([alt*="coin" i]),
[role="banner"] img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]):not([alt*="bharat" i]):not([alt*="connect" i]):not([alt*="bbps" i]):not([src*="coin" i]):not([alt*="coin" i]),
div:has(> img[src*="bharat" i]) img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]),
div:has(> div > img[src*="bharat" i]) img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]),
div:has(> a > img[src*="bharat" i]) img:not([src*="bharat" i]):not([src*="connect" i]):not([src*="bbps" i]),
div:has(img[src*="bharat" i]) > :first-child img,
div:has(img[src*="connect" i]) > :first-child img,
div:has(img[src*="bbps" i]) > :first-child img,
nav[class*="bottom" i],
nav[class*="footer" i],
div[class*="bottom-nav" i],
div[class*="bottomNav" i],
div[class*="BottomNav" i],
div[class*="footer-nav" i],
div[class*="footerNav" i],
div[class*="bottom_navigation" i],
div[class*="bottom-navigation" i],
div[class*="bottom_navigation_bar" i],
div[class*="bottom-navigation-bar" i],
footer[class*="nav" i],
[data-testid*="bottom-nav" i],
[data-testid*="bottom_nav" i],
[aria-label*="bottom navigation" i],
[role="navigation"][class*="bottom" i],
[data-cikka-hidden="true"] {
  display: none !important;
  visibility: hidden !important;
  height: 0 !important;
  min-height: 0 !important;
  max-height: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  opacity: 0 !important;
  pointer-events: none !important;
  overflow: hidden !important;
  border: none !important;
}

body {
  padding-bottom: 90px !important;
  box-sizing: border-box !important;
}

/* ── STRICTLY PREVENT ALL PINCH-TO-ZOOM AND VIEWPORT SCALING ── */
html, body {
  touch-action: pan-x pan-y !important;
  -webkit-touch-action: pan-x pan-y !important;
  -webkit-text-size-adjust: 100% !important;
  text-size-adjust: 100% !important;
  overscroll-behavior: none !important;
  overscroll-behavior-y: none !important;
}

/* ── Biller discovery list: remove outer box frames and card borders (ONLY on biller-list page) ── */
html[data-cikka-page="biller-list"] ul,
html[data-cikka-page="biller-list"] ol,
html[data-cikka-page="biller-list"] [role="list"],
html[data-cikka-page="biller-list"] [role="listbox"],
body[data-cikka-page="biller-list"] ul,
body[data-cikka-page="biller-list"] ol,
body[data-cikka-page="biller-list"] [role="list"],
body[data-cikka-page="biller-list"] [role="listbox"] {
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
*:focus, *:focus-visible, button:focus, button:focus-visible, a:focus, [role="button"]:focus {
  outline: none !important;
  box-shadow: none !important;
  -webkit-tap-highlight-color: transparent !important;
  box-shadow: none !important;
  border-radius: 0px !important;
  background-color: transparent !important;
}

/* Eradicate all native duplicate divider lines, hr tags, and inner border separators */
html[data-cikka-page="biller-list"] hr,
body[data-cikka-page="biller-list"] hr,
html[data-cikka-page="biller-list"] [class*="divider" i],
body[data-cikka-page="biller-list"] [class*="divider" i],
html[data-cikka-page="biller-list"] [class*="separator" i],
body[data-cikka-page="biller-list"] [class*="separator" i] {
  display: none !important;
  height: 0px !important;
  border: none !important;
  opacity: 0 !important;
}

/* Strictly strip all borders from ALL children/descendants inside biller list items */
html[data-cikka-page="biller-list"] li *,
html[data-cikka-page="biller-list"] [role="listitem"] *,
html[data-cikka-page="biller-list"] [role="option"] *,
html[data-cikka-page="biller-list"] [data-biller-id] *,
body[data-cikka-page="biller-list"] li *,
body[data-cikka-page="biller-list"] [role="listitem"] *,
body[data-cikka-page="biller-list"] [role="option"] *,
body[data-cikka-page="biller-list"] [data-biller-id] * {
  border: none !important;
  border-bottom: none !important;
  border-top: none !important;
  border-left: none !important;
  border-right: none !important;
  outline: none !important;
  box-shadow: none !important;
}
*:focus, *:focus-visible, button:focus, button:focus-visible, a:focus, [role="button"]:focus {
  outline: none !important;
  box-shadow: none !important;
  -webkit-tap-highlight-color: transparent !important;
  box-shadow: none !important;
}

/* Clean single hairline bottom separator ONLY on the outermost biller list items */
html[data-cikka-page="biller-list"] ul > li,
html[data-cikka-page="biller-list"] ol > li,
html[data-cikka-page="biller-list"] [role="list"] > [role="listitem"],
html[data-cikka-page="biller-list"] [role="listbox"] > [role="option"],
body[data-cikka-page="biller-list"] ul > li,
body[data-cikka-page="biller-list"] ol > li,
body[data-cikka-page="biller-list"] [role="list"] > [role="listitem"],
body[data-cikka-page="biller-list"] [role="listbox"] > [role="option"],
html[data-cikka-page="biller-list"] li:not(li li),
body[data-cikka-page="biller-list"] li:not(li li) {
  border-left: none !important;
  border-right: none !important;
  border-top: none !important;
  border-bottom: 1px solid #F1F5F9 !important;
  outline: none !important;
  box-shadow: none !important;
}
*:focus, *:focus-visible, button:focus, button:focus-visible, a:focus, [role="button"]:focus {
  outline: none !important;
  box-shadow: none !important;
  -webkit-tap-highlight-color: transparent !important;
  box-shadow: none !important;
  border-radius: 0px !important;
  background-color: transparent !important;
}

/* Eradicate active/selected/focused blue box outlines and rings on billers */
html[data-cikka-page="biller-list"] [class*="border-blue" i],
html[data-cikka-page="biller-list"] [class*="border-primary" i],
html[data-cikka-page="biller-list"] [class*="ring-blue" i],
html[data-cikka-page="biller-list"] [class*="ring-" i],
body[data-cikka-page="biller-list"] [class*="border-blue" i],
body[data-cikka-page="biller-list"] [class*="border-primary" i],
body[data-cikka-page="biller-list"] [class*="ring-blue" i],
body[data-cikka-page="biller-list"] [class*="ring-" i],
html[data-cikka-page="biller-list"] li:focus,
html[data-cikka-page="biller-list"] li:active,
html[data-cikka-page="biller-list"] li:focus-within,
html[data-cikka-page="biller-list"] [role="listitem"]:focus,
html[data-cikka-page="biller-list"] [role="listitem"]:active,
html[data-cikka-page="biller-list"] [role="listitem"]:focus-within {
  border-left: none !important;
  border-right: none !important;
  border-top: none !important;
  outline: none !important;
  box-shadow: none !important;
}
*:focus, *:focus-visible, button:focus, button:focus-visible, a:focus, [role="button"]:focus {
  outline: none !important;
  box-shadow: none !important;
  -webkit-tap-highlight-color: transparent !important;
  box-shadow: none !important;
}

/* ── PRESERVE & RESTORE SEARCH BAR PILL & SEARCH ICON SHADOW (STRICTLY ON BILLER LIST ONLY) ── */
html[data-cikka-page="biller-list"] [class*="search" i]:not(input),
body[data-cikka-page="biller-list"] [class*="search" i]:not(input),
html[data-cikka-page="biller-list"] div:has(> input[type="search"]),
body[data-cikka-page="biller-list"] div:has(> input[type="search"]),
html[data-cikka-page="biller-list"] div:has(> div > input[type="search"]),
body[data-cikka-page="biller-list"] div:has(> div > input[type="search"]),
html[data-cikka-page="biller-list"] div:has(> input[placeholder*="search" i]),
body[data-cikka-page="biller-list"] div:has(> input[placeholder*="search" i]),
html[data-cikka-page="biller-list"] div:has(> div > input[placeholder*="search" i]),
body[data-cikka-page="biller-list"] div:has(> div > input[placeholder*="search" i]) {
  box-shadow: 0 4px 20px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04) !important;
  border-radius: 12px !important;
  background-color: #FFFFFF !important;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
*:focus, *:focus-visible, button:focus, button:focus-visible, a:focus, [role="button"]:focus {
  outline: none !important;
  box-shadow: none !important;
  -webkit-tap-highlight-color: transparent !important;
}

/* ── STRICTLY PRESERVE NATIVE DEFAULT SETU FORM AND FIELDS ON FETCH BILL / CONSUMER FORM ── */
/* Ensure no outer card boxes, shadows, or forced styling on form containers */
html[data-cikka-page="consumer-form"] form,
html[data-cikka-page="consumer-form"] form *,
html[data-cikka-page="consumer-form"] div:has(> input),
html[data-cikka-page="consumer-form"] div:has(> div > input),
html[data-cikka-page="consumer-form"] div:has(> select),
html[data-cikka-page="consumer-form"] div:has(> div > select),
html[data-cikka-page="consumer-form"] div:has(> [role="combobox"]),
html[data-cikka-page="consumer-form"] div:has(> div > [role="combobox"]),
body[data-cikka-page="consumer-form"] form,
body[data-cikka-page="consumer-form"] form *,
body[data-cikka-page="consumer-form"] div:has(> input),
body[data-cikka-page="consumer-form"] div:has(> div > input),
body[data-cikka-page="consumer-form"] div:has(> select),
body[data-cikka-page="consumer-form"] div:has(> div > select),
body[data-cikka-page="consumer-form"] div:has(> [role="combobox"]),
body[data-cikka-page="consumer-form"] div:has(> div > [role="combobox"]) {
  box-shadow: none !important;
}

/* ── TRANSACTIONS PAGE & FILTER POPUP: Lift dialogs/sheets/popups above Cikka bottom dock ── */
html[data-cikka-page="transactions"] [role="dialog"],
html[data-cikka-page="transactions"] [role="alertdialog"],
html[data-cikka-page="transactions"] div[class*="sheet" i],
html[data-cikka-page="transactions"] div[class*="drawer" i],
html[data-cikka-page="transactions"] div[class*="popup" i],
html[data-cikka-page="transactions"] div[class*="modal" i]:not(body),
html[data-cikka-page="transactions"] div[class*="bottom-sheet" i],
html[data-cikka-page="transactions"] div[class*="bottomsheet" i],
html[data-cikka-page="transactions"] div[class*="filter-modal" i],
html[data-cikka-page="transactions"] div[class*="filterModal" i],
html[data-cikka-page="transactions"] div[class*="filter-sheet" i],
html[data-cikka-page="transactions"] div[class*="filterSheet" i] {
  bottom: 105px !important;
  margin-bottom: 105px !important;
  max-height: calc(100vh - 180px) !important;
  border-radius: 16px !important;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.18) !important;
}

/* If the dialog/sheet on transactions has an inner bottom panel/sheet */
html[data-cikka-page="transactions"] [role="dialog"] > div:not([class*="backdrop" i]):not([class*="overlay" i]),
html[data-cikka-page="transactions"] [role="alertdialog"] > div:not([class*="backdrop" i]):not([class*="overlay" i]),
html[data-cikka-page="transactions"] div[class*="sheet" i] > div,
html[data-cikka-page="transactions"] div[class*="drawer" i] > div {
  margin-bottom: 105px !important;
  max-height: calc(100vh - 180px) !important;
  border-radius: 16px !important;
}

/* Any fixed or absolute bottom elements on the transactions screen */
html[data-cikka-page="transactions"] div[class*="fixed" i][class*="bottom" i]:not(nav):not(footer):not(body),
body[data-cikka-page="transactions"] div[class*="fixed" i][class*="bottom" i]:not(nav):not(footer):not(body) {
  bottom: 96px !important;
  border-radius: 16px !important;
}

/* Ensure transactions page body has generous bottom padding so all content and buttons can be scrolled fully above nav dock */
html[data-cikka-page="transactions"] body,
body[data-cikka-page="transactions"],
body {
  padding-bottom: 120px !important;
}
`;

const BRIDGE_SHIM = `
(function () {
  // Intercept UPI / external app deep links from window.open or <a target="_blank">
  try {
    var isExternalScheme = function (url) {
      if (!url || typeof url !== 'string') return false;
      var trimmed = url.trim().toLowerCase();
      return /^(upi|tez|gpay|phonepe|paytmmp|bhim|credpay|intent|tel|mailto):/.test(trimmed);
    };
    var notifyExternal = function (url) {
      try {
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'cikka_open_external', url: String(url) }));
          return true;
        }
      } catch (e) {}
      return false;
    };
    var origWindowOpen = window.open;
    window.open = function (url) {
      if (isExternalScheme(url) && notifyExternal(url)) {
        return null;
      }
      if (typeof origWindowOpen === 'function') {
        return origWindowOpen.apply(this, arguments);
      }
      return null;
    };
    document.addEventListener('click', function (ev) {
      try {
        var anchor = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
        if (!anchor) return;
        var href = anchor.getAttribute('href') || '';
        if (isExternalScheme(href) && notifyExternal(href)) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      } catch (e) {}
    }, true);
  } catch (e) {}

  try {
    var styleId = '__cikka_setu_clean_ui';
    var existingStyle = document.getElementById(styleId);
    if (!existingStyle) {
      var head = document.head || document.documentElement;
      if (head) {
        var style = document.createElement('style');
        style.id = styleId;
        style.textContent = ${JSON.stringify(SETU_CLEAN_CSS)};
        head.appendChild(style);
      }
    }
  } catch (e) {}

  // Early DOM Observer to immediately suppress merchant logo before initial paint
  try {
    var enforceNoZoom = function () {
      var vMeta = document.querySelector('meta[name="viewport"]');
      if (!vMeta) {
        vMeta = document.createElement('meta');
        vMeta.name = 'viewport';
        (document.head || document.documentElement).appendChild(vMeta);
      }
      vMeta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no, shrink-to-fit=no');
    };
    enforceNoZoom();
  } catch (e) {}

  // Early block for pinch-to-zoom gestures
  try {
    var blockMultiTouchZoom = function (e) {
      if (e.touches && e.touches.length > 1) {
        if (e.preventDefault) e.preventDefault();
      }
    };
    window.addEventListener('touchstart', blockMultiTouchZoom, { passive: false });
    document.addEventListener('touchstart', blockMultiTouchZoom, { passive: false });
    window.addEventListener('touchmove', blockMultiTouchZoom, { passive: false });
    document.addEventListener('touchmove', blockMultiTouchZoom, { passive: false });
    window.addEventListener('gesturestart', function (e) { if (e.preventDefault) e.preventDefault(); }, { passive: false });
    window.addEventListener('gesturechange', function (e) { if (e.preventDefault) e.preventDefault(); }, { passive: false });
    window.addEventListener('gestureend', function (e) { if (e.preventDefault) e.preventDefault(); }, { passive: false });
  } catch (e) {}

  try {
    var isEarlyLogo = function (el) {
      if (!el || el.tagName !== 'IMG') return false;
      var src = (el.getAttribute('src') || '').toLowerCase();
      var alt = (el.getAttribute('alt') || '').toLowerCase();
      var cls = (el.className || '').toString().toLowerCase();

      // Never suppress Bharat Connect or BBPS
      if (src.indexOf('bharat') !== -1 || src.indexOf('connect') !== -1 || src.indexOf('bbps') !== -1 ||
          alt.indexOf('bharat') !== -1 || alt.indexOf('connect') !== -1 || alt.indexOf('bbps') !== -1 ||
          cls.indexOf('bharat') !== -1 || cls.indexOf('connect') !== -1 || cls.indexOf('bbps') !== -1) {
        return false;
      }

      // Never suppress Coins
      if (cls.indexOf('coin') !== -1 || cls.indexOf('gold') !== -1 || cls.indexOf('money') !== -1 ||
          src.indexOf('coin') !== -1 || alt.indexOf('coin') !== -1 || src.indexOf('gold') !== -1 ||
          cls.indexOf('hero') !== -1 || src.indexOf('hero') !== -1 || cls.indexOf('illustration') !== -1) {
        return false;
      }

      // Never suppress biller list items
      if (el.closest && (el.closest('[data-biller-id]') || el.closest('li') || el.closest('[role="listitem"]'))) {
        return false;
      }

      // Explicit merchant/tenant markers
      if (src.indexOf('cikka') !== -1 || alt.indexOf('cikka') !== -1 ||
          src.indexOf('merchant') !== -1 || src.indexOf('tenant') !== -1 ||
          cls.indexOf('merchant') !== -1 || cls.indexOf('tenant') !== -1) {
        return true;
      }

      // Header or top bar container
      var inHeader = el.closest && el.closest('header, nav:not([class*="bottom" i]), [class*="header" i], [class*="navbar" i], [role="banner"]');
      if (inHeader) return true;

      // Sibling or same container as Bharat Connect
      var p = el.parentElement;
      if (p && p.querySelector && p.querySelector('img[src*="bharat" i], img[src*="connect" i], img[src*="bbps" i]')) {
        return true;
      }
      return false;
    };

    var hideEarly = function (img) {
      if (!img) return;
      img.style.setProperty('display', 'none', 'important');
      img.style.setProperty('visibility', 'hidden', 'important');
      img.style.setProperty('opacity', '0', 'important');
      img.style.setProperty('width', '0px', 'important');
      img.style.setProperty('height', '0px', 'important');
      img.style.setProperty('pointer-events', 'none', 'important');
      img.setAttribute('data-cikka-hidden', 'true');
    };

    var earlyObserver = new MutationObserver(function (mutations) {
      for (var m = 0; m < mutations.length; m++) {
        var added = mutations[m].addedNodes;
        for (var n = 0; n < added.length; n++) {
          var node = added[n];
          if (node.nodeType !== 1) continue;
          if (node.tagName === 'IMG' && isEarlyLogo(node)) {
            hideEarly(node);
          } else if (node.querySelectorAll) {
            var imgs = node.querySelectorAll('img');
            for (var i = 0; i < imgs.length; i++) {
              if (isEarlyLogo(imgs[i])) hideEarly(imgs[i]);
            }
          }
        }
      }
    });

    earlyObserver.observe(document.documentElement || document, { childList: true, subtree: true });
  } catch (e) {}

  try {
    if ((document.cookie || '').length > 2000000) {
      var cookies = (document.cookie || '').split(';');
      for (var ci = 0; ci < cookies.length; ci++) {
        var cname = cookies[ci].split('=')[0].trim();
        if (cname) {
          document.cookie = cname + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
          document.cookie = cname + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.setu.co';
        }
      }
    }
  } catch (e) {}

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
})();
true;
`;

/**
 * Script generator injected into Setu's pre-built BillPay screens to:
 * 1. Shim bridge handlers (Android.unload, ios_observer) so Setu can close the WebView cleanly.
 * 2. Remove Setu's bottom navigation buttons: "Pay bills", "Transactions", "Complaints", "Saved bills"
 *    so Cikka's permanent floating dock seamlessly controls the experience.
 * 3. Render static "Cikka Pay" text where the Cikka merchant logo was, with zero redirection on click.
 * 4. Intercept the back button on the left of the category title ("Electricity") to close the WebView.
 * 5. KEEP THE GOLD COINS IMAGE / ILLUSTRATION FULLY VISIBLE AND INTACT.
 * 6. Clean up excessive bottom padding so the biller lists fill the screen seamlessly.
 */
const getInjectedSetuScript = (category?: string, activeTab?: string, displayTitle?: string) => `
(function () {
  window.__cikkaCategory = ${JSON.stringify(category || '')};
  window.__cikkaActiveTab = ${JSON.stringify(activeTab || 'bills')};
  window.__cikkaDisplayTitle = ${JSON.stringify(displayTitle || '')};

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

  // ── 1.5 AUTO-RECOVER FROM AWS LAMBDA 6MB PAYLOAD LIMIT ERROR ──
  function checkLambdaError() {
    try {
      var bodyRaw = (document.body && (document.body.innerText || document.body.textContent) || '').toLowerCase();
      if (
        bodyRaw.indexOf('6291456') !== -1 ||
        bodyRaw.indexOf('invokefunction') !== -1 ||
        bodyRaw.indexOf('request must be smaller') !== -1
      ) {
        try {
          var cookies = (document.cookie || '').split(';');
          for (var ci = 0; ci < cookies.length; ci++) {
            var cname = cookies[ci].split('=')[0].trim();
            if (cname) {
              document.cookie = cname + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
              document.cookie = cname + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=' + location.hostname;
              document.cookie = cname + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.setu.co';
              document.cookie = cname + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=setu.co';
            }
          }
          if (window.sessionStorage) window.sessionStorage.clear();
          if (window.localStorage) window.localStorage.clear();
        } catch (ce) {}

        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'cikka_lambda_payload_error' }));
        }
        return true;
      }
    } catch (e) {}
    return false;
  }

  if (checkLambdaError()) return;

  // ── 2. HELPER FUNCTIONS ──
  function detectSetuPageType() {
    try {
      var bodyRaw = (document.body && (document.body.innerText || document.body.textContent) || '').toLowerCase();
      // Payment outcome pages first: their text also contains 'bill amount', 'consumer number',
      // 'transactions' etc., which would otherwise classify them as consumer-form/transactions.
      // Check for Payment Failed screen (hide bottom nav)
      var curHref = (window.location.href || '').toLowerCase();
      var onListTab = window.__cikkaActiveTab === 'transactions' || window.__cikkaActiveTab === 'complaints';
      try {
        if (!window.__cikkaSawPayment && sessionStorage.getItem('cikkaSawPayment') === '1') window.__cikkaSawPayment = true;
        if (!onListTab && (curHref.indexOf('/payment') !== -1 || bodyRaw.indexOf('make payment') !== -1 ||
            bodyRaw.indexOf('waiting for payment') !== -1 || bodyRaw.indexOf('pay using upi') !== -1 ||
            bodyRaw.indexOf('choose payment') !== -1)) {
          window.__cikkaSawPayment = true;
          sessionStorage.setItem('cikkaSawPayment', '1');
        }
      } catch (spErr) {}
      if (!onListTab && window.__cikkaSawPayment && (
        curHref.indexOf('/failed') !== -1 ||
        curHref.indexOf('/failure') !== -1 ||
        bodyRaw.indexOf('payment failed') !== -1 ||
        bodyRaw.indexOf('transaction failed') !== -1 ||
        bodyRaw.indexOf('payment unsuccessful') !== -1 ||
        bodyRaw.indexOf('payment declined') !== -1 ||
        bodyRaw.indexOf('payment cancelled') !== -1 ||
        bodyRaw.indexOf('payment canceled') !== -1 ||
        bodyRaw.indexOf('transaction cancelled') !== -1 ||
        bodyRaw.indexOf('payment not completed') !== -1 ||
        bodyRaw.indexOf('payment was not completed') !== -1 ||
        bodyRaw.indexOf('payment could not be completed') !== -1 ||
        bodyRaw.indexOf('payment expired') !== -1 ||
        bodyRaw.indexOf('payment timed out') !== -1
      )) {
        try { sessionStorage.removeItem('cikkaSawPayment'); } catch (rmErr) {}
        return 'payment-failed';
      }

      // Check for Waiting for Payment / UPI / QR / Verifying screen (hide bottom nav)
      if (!onListTab && (
        bodyRaw.indexOf('waiting for payment') !== -1 ||
        bodyRaw.indexOf('waiting for confirmation') !== -1 ||
        bodyRaw.indexOf('awaiting payment') !== -1 ||
        bodyRaw.indexOf('complete your payment') !== -1 ||
        bodyRaw.indexOf('checking payment status') !== -1 ||
        bodyRaw.indexOf('verifying payment') !== -1 ||
        bodyRaw.indexOf('payment in progress') !== -1 ||
        bodyRaw.indexOf('payment pending') !== -1 ||
        bodyRaw.indexOf('scan qr') !== -1 ||
        bodyRaw.indexOf('scan & pay') !== -1 ||
        bodyRaw.indexOf('pay using upi') !== -1
      )) {
        window.__cikkaSawPayment = true;
        return 'payment-waiting';
      }

      // Check for Consumer ID / Fetch Bill form screen (must remain 100% native with all input borders)
      if (
        bodyRaw.indexOf('fetch bill') !== -1 ||
        bodyRaw.indexOf('choose plan') !== -1 ||
        bodyRaw.indexOf('select plan') !== -1 ||
        bodyRaw.indexOf('enter mobile') !== -1 ||
        bodyRaw.indexOf('mobile number') !== -1 ||
        bodyRaw.indexOf('subscriber') !== -1 ||
        bodyRaw.indexOf('subscription') !== -1 ||
        bodyRaw.indexOf('view sample bill') !== -1 ||
        bodyRaw.indexOf('sample bill') !== -1 ||
        bodyRaw.indexOf('consumer id') !== -1 ||
        bodyRaw.indexOf('consumer number') !== -1 ||
        bodyRaw.indexOf('ca number') !== -1 ||
        bodyRaw.indexOf('account number') !== -1 ||
        bodyRaw.indexOf('service number') !== -1 ||
        bodyRaw.indexOf('k number') !== -1 ||
        bodyRaw.indexOf('bp number') !== -1 ||
        bodyRaw.indexOf('bill details') !== -1 ||
        bodyRaw.indexOf('bill amount') !== -1 ||
        bodyRaw.indexOf('due date') !== -1 ||
        bodyRaw.indexOf('enter details') !== -1 ||
        Boolean(document.querySelector('button[type="submit"], [type="submit"]'))
      ) {
        return 'consumer-form';
      }

      // Check for Transactions screen (must keep filter chips & dropdown styling)
      if (
        window.__cikkaActiveTab === 'transactions' ||
        bodyRaw.indexOf('all transactions') !== -1 ||
        bodyRaw.indexOf('filter by') !== -1 ||
        bodyRaw.indexOf('no transactions') !== -1 ||
        bodyRaw.indexOf('transaction history') !== -1 ||
        (bodyRaw.indexOf('transactions') !== -1 && bodyRaw.indexOf('bbps') !== -1)
      ) {
        return 'transactions';
      }

      // Check for Payment / Choose Payment Mode / QR screen (must preserve Make payment button styling!)
      if (
        curHref.indexOf('/payment') !== -1 ||
        bodyRaw.indexOf('make payment') !== -1 ||
        bodyRaw.indexOf('choose payment') !== -1 ||
        bodyRaw.indexOf('payment mode') !== -1
      ) {
        window.__cikkaSawPayment = true;
        return 'payment';
      }

      // Check for Complaints screen
      if (
        bodyRaw.indexOf('register complaint') !== -1 ||
        bodyRaw.indexOf('complaint status') !== -1 ||
        bodyRaw.indexOf('raise complaint') !== -1
      ) {
        return 'complaints';
      }

      return 'biller-list';
    } catch (e) {
      return 'biller-list';
    }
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
    if (cls.indexOf('coin') !== -1 || cls.indexOf('illustration') !== -1 || src.indexOf('coin') !== -1 || alt.indexOf('coin') !== -1 ||
        src.indexOf('gold') !== -1 || alt.indexOf('gold') !== -1 || cls.indexOf('gold') !== -1 ||
        cls.indexOf('hero') !== -1 || src.indexOf('hero') !== -1 || alt.indexOf('hero') !== -1 ||
        src.indexOf('money') !== -1 || alt.indexOf('money') !== -1 || cls.indexOf('money') !== -1) {
      return true;
    }
    try {
      if (el.tagName === 'IMG' || el.tagName === 'SVG' || el.tagName === 'PICTURE') {
        var r = el.getBoundingClientRect();
        if (r && r.width >= 20 && r.left > window.innerWidth * 0.35 && r.top < 380) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function collapseAndHide(element) {
    if (!element) return;
    element.style.setProperty('display', 'none', 'important');
    element.style.setProperty('visibility', 'hidden', 'important');
    element.style.setProperty('height', '0px', 'important');
    element.style.setProperty('min-height', '0px', 'important');
    element.style.setProperty('max-height', '0px', 'important');
    element.style.setProperty('padding', '0px', 'important');
    element.style.setProperty('margin', '0px', 'important');
    element.style.setProperty('opacity', '0', 'important');
    element.style.setProperty('pointer-events', 'none', 'important');
    element.style.setProperty('overflow', 'hidden', 'important');
    element.style.setProperty('border', 'none', 'important');
    element.setAttribute('data-cikka-hidden', 'true');
  }

  function findCategoryTitleElement(searchTop) {
    var catName = (window.__cikkaCategory || 'electricity').toLowerCase();
    var dispTitle = (window.__cikkaDisplayTitle || '').toLowerCase();
    var elements = document.querySelectorAll('h1, h2, h3, h4, [class*="title" i], [class*="category" i], span, p');
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      if (el.querySelector && el.querySelector('button, svg, input')) continue;
      var r = el.getBoundingClientRect();
      if (r.top >= 0 && r.top < (searchTop || 400) && r.height > 10 && r.height < 80 && r.left > 35) {
        var rawTxt = (el.innerText || el.textContent || '').trim().toLowerCase();
        var normTxt = rawTxt.replace(/[←\\u2190\\u2192\\u2039\\u27F5\\u25C0\\u25C4\\s\\-_>]+/g, ' ').trim();
        if (
          normTxt === catName ||
          normTxt === catName + ' bill' ||
          normTxt === catName + ' bills' ||
          normTxt === 'pay ' + catName ||
          (dispTitle && (normTxt === dispTitle || normTxt === dispTitle + ' bill' || normTxt === 'pay ' + dispTitle))
        ) {
          return el;
        }
      }
    }
    return null;
  }

  // ── 3. MAIN UI CLEANER ──
  function cleanSetuUI() {
    try {
      if (checkLambdaError()) return;

      // Detect screen type so styling NEVER affects Consumer ID inputs or Transactions filters
      var pageType = detectSetuPageType();
      if (document.documentElement) document.documentElement.setAttribute('data-cikka-page', pageType);
      if (document.body) document.body.setAttribute('data-cikka-page', pageType);

      try {
        var bodyTxtIR = (document.body && document.body.innerText || '').toLowerCase();
        var issueOpen = bodyTxtIR.indexOf('issue reported') !== -1;
        if (issueOpen !== Boolean(window.__cikkaIssueOpen)) {
          window.__cikkaIssueOpen = issueOpen;
          var irMsg = '';
          if (issueOpen) {
            var mIR = (document.body.innerText || '').match(/issue reported!?\\s*([^\\n]*\\n?[^\\n]*)/i);
            irMsg = mIR ? mIR[1].replace(/\\s+/g, ' ').replace(/\\bdone\\b.*$/i, '').trim() : '';
          }
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SETU_ISSUE_REPORTED', open: issueOpen, message: irMsg }));
          }
        }
      } catch (irErr) {}
      var hasOverlay = false;
      if (pageType !== 'transactions' && window.__cikkaActiveTab !== 'transactions') {
        try {
          var OV_SEL = '[role="dialog"], [role="alertdialog"], [aria-modal="true"], [class*="sheet" i], [class*="modal" i], [class*="drawer" i], [class*="popup" i], [class*="dialog" i]';
          var cand = [];
          var sm = document.querySelectorAll(OV_SEL);
          for (var si = 0; si < sm.length; si++) { sm[si].__cikkaSel = true; cand.push(sm[si]); }
          // Portals usually mount near <body>; catch fixed/absolute layers whatever their class names
          var shallow = document.querySelectorAll('body > *, body > * > *, body > * > * > *');
          for (var hi = 0; hi < shallow.length; hi++) {
            var pos = window.getComputedStyle(shallow[hi]).position;
            if (pos === 'fixed' || pos === 'sticky') cand.push(shallow[hi]);
          }
          var roots = [];
          for (var oi = 0; oi < cand.length; oi++) {
            var ov = cand[oi];
            if (ov === document.body || ov.id === 'root' || ov.id === '__next') continue;
            if (ov.getAttribute('data-cikka-dup') === '1') continue;
            var orc = ov.getBoundingClientRect();
            var ost = window.getComputedStyle(ov);
            if (orc.width < 40 || orc.height < 40 || ost.display === 'none' || ost.visibility === 'hidden' || ost.opacity === '0') continue;
            // Ignore full-page layout wrappers
            if (orc.height >= window.innerHeight * 0.98 && ((ov.innerText || '').length > 600)) continue;
            var txt = (ov.innerText || '').replace(/\\s+/g, ' ').trim();
            if (!txt) continue;
            ov.style.removeProperty('bottom');
            ov.style.removeProperty('margin-bottom');
            roots.push({ el: ov, top: orc.top, key: txt.slice(0, 40).toLowerCase() });
            if (ov.__cikkaSel) hasOverlay = true;
          }
          // Group identical popups; keep the top-most copy, hide every other copy
          var byKey = {};
          for (var ri = 0; ri < roots.length; ri++) {
            var r = roots[ri];
            (byKey[r.key] = byKey[r.key] || []).push(r);
          }
          for (var k in byKey) {
            var grp = byKey[k];
            if (grp.length < 2) continue;
            hasOverlay = true;
            grp.sort(function (a, b) { return a.top - b.top; });
            var keep = grp[0].el;
            for (var gi = 1; gi < grp.length; gi++) {
              var g = grp[gi].el;
              if (g.contains(keep) || keep.contains(g)) continue;
              g.setAttribute('data-cikka-dup', '1');
              g.style.setProperty('display', 'none', 'important');
            }
          }
        } catch (ovErr) {}
      }
      var _bodyTxt = (document.body && document.body.innerText ? document.body.innerText : '').toLowerCase();
      var _hasIssueReported = _bodyTxt.indexOf('issue reported') !== -1;
      var isReportingIssue = _hasIssueReported || _bodyTxt.indexOf('what went wrong') !== -1 || _bodyTxt.indexOf('report issue') !== -1;
      var shouldHideNav = pageType === 'payment-waiting' || pageType === 'payment-failed' || pageType === 'payment' || hasOverlay || isReportingIssue;
      if (_hasIssueReported) {
        try {
          var _issueNodes = document.querySelectorAll('[role="dialog"], [class*="modal" i], [class*="sheet" i], [class*="drawer" i]');
          var _issueBoxes = [];
          for (var _in = 0; _in < _issueNodes.length; _in++) {
            var _el = _issueNodes[_in];
            if (_el && _el.innerText && _el.innerText.toLowerCase().indexOf('issue reported') !== -1) {
              _issueBoxes.push(_el);
            }
          }
          if (_issueBoxes.length > 1) {
            for (var _ib = 0; _ib < _issueBoxes.length - 1; _ib++) {
              _issueBoxes[_ib].style.setProperty('display', 'none', 'important');
            }
          }
        } catch (e) {}
      }
      if (window.__cikkaLastHideNav !== shouldHideNav || window.__cikkaLastPageType !== pageType) {
        window.__cikkaLastHideNav = shouldHideNav;
        window.__cikkaLastPageType = pageType;
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'SETU_PAGE_STATE',
            pageType: pageType,
            hideBottomNav: shouldHideNav
          }));
        }
      }

      // Enforce non-scalable viewport meta tag
      try {
        var vMeta = document.querySelector('meta[name="viewport"]');
        if (!vMeta) {
          vMeta = document.createElement('meta');
          vMeta.name = 'viewport';
          (document.head || document.documentElement).appendChild(vMeta);
        }
        vMeta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no, shrink-to-fit=no');
      } catch (e) {}

      // Block multi-touch pinch zoom
      try {
        if (!window.__cikka_zoom_blocked) {
          window.__cikka_zoom_blocked = true;
          var blockPinch = function (e) {
            if (e.touches && e.touches.length > 1) {
              if (e.preventDefault) e.preventDefault();
            }
          };
          window.addEventListener('touchstart', blockPinch, { passive: false });
          document.addEventListener('touchstart', blockPinch, { passive: false });
          window.addEventListener('touchmove', blockPinch, { passive: false });
          document.addEventListener('touchmove', blockPinch, { passive: false });
          window.addEventListener('gesturestart', function (e) { if (e.preventDefault) e.preventDefault(); }, { passive: false });
          window.addEventListener('gesturechange', function (e) { if (e.preventDefault) e.preventDefault(); }, { passive: false });
          window.addEventListener('gestureend', function (e) { if (e.preventDefault) e.preventDefault(); }, { passive: false });
        }
      } catch (e) {}

      // A. CSS Rules: Suppress Setu bottom navs and remove ugly frames
      var styleId = '__cikka_setu_clean_ui';
      var existingStyle = document.getElementById(styleId);
      if (!existingStyle) {
        var style = document.createElement('style');
        style.id = styleId;
        style.textContent = ${JSON.stringify(SETU_CLEAN_CSS)};
        (document.head || document.documentElement).appendChild(style);
      } else {
        existingStyle.textContent = ${JSON.stringify(SETU_CLEAN_CSS)};
      }

      // B. Create the "Cikka Pay" brand header text element (Title Case, slightly bigger, purely non-clickable)
      var brandTextId = 'setu-merchant-cikka-brand';
      var brandText = document.getElementById(brandTextId);
      if (!brandText) {
        brandText = document.createElement('div');
        brandText.id = brandTextId;
        brandText.textContent = 'Cikka Pay';
        brandText.style.setProperty('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif', 'important');
        brandText.style.setProperty('font-size', '28px', 'important');
        brandText.style.setProperty('font-weight', '800', 'important');
        brandText.style.setProperty('color', '#0F172A', 'important');
        brandText.style.setProperty('letter-spacing', '-0.5px', 'important');
        brandText.style.setProperty('line-height', '1', 'important');
        brandText.style.setProperty('display', 'inline-flex', 'important');
        brandText.style.setProperty('align-items', 'center', 'important');
        brandText.style.setProperty('visibility', 'visible', 'important');
        brandText.style.setProperty('opacity', '1', 'important');
        brandText.style.setProperty('pointer-events', 'none', 'important');
        brandText.style.setProperty('user-select', 'none', 'important');
        brandText.style.setProperty('-webkit-user-select', 'none', 'important');
        brandText.style.setProperty('cursor', 'default', 'important');
        brandText.style.setProperty('box-sizing', 'border-box', 'important');
        brandText.style.setProperty('margin', '0px', 'important');
        brandText.style.setProperty('padding', '0px', 'important');
        brandText.onclick = function (e) {
          e.preventDefault();
          e.stopPropagation();
          return false;
        };
      } else {
        brandText.textContent = 'Cikka Pay';
        brandText.style.setProperty('font-size', '28px', 'important');
        brandText.style.setProperty('font-weight', '800', 'important');
        brandText.style.setProperty('color', '#0F172A', 'important');
        brandText.style.setProperty('line-height', '1', 'important');
        brandText.style.setProperty('display', 'inline-flex', 'important');
        brandText.style.setProperty('align-items', 'center', 'important');
        brandText.style.setProperty('visibility', 'visible', 'important');
        brandText.style.setProperty('opacity', '1', 'important');
        brandText.style.setProperty('pointer-events', 'none', 'important');
        brandText.style.setProperty('cursor', 'default', 'important');
      }

      // C. Position "Cikka Pay" at the very top in the exact same row as the Bharat Connect logo
      var replacedLogo = false;

      // 1. Locate Bharat Connect logo
      var bcImg = document.querySelector(
        'img[src*="bharat" i], img[src*="connect" i], img[src*="bbps" i], img[alt*="bharat" i], img[alt*="connect" i], img[alt*="bbps" i]'
      );

      if (bcImg) {
        var headerRow = null;
        var p = bcImg.parentElement;
        while (p && p !== document.body && p.id !== 'root' && p.id !== '__next') {
          var pr = p.getBoundingClientRect();
          if (pr.width >= window.innerWidth * 0.7 && pr.top < 120 && pr.height > 15 && pr.height < 120) {
            headerRow = p;
            break;
          }
          p = p.parentElement;
        }

        if (headerRow) {
          headerRow.style.setProperty('display', 'flex', 'important');
          headerRow.style.setProperty('justify-content', 'space-between', 'important');
          headerRow.style.setProperty('align-items', 'center', 'important');
          headerRow.style.setProperty('flex-direction', 'row', 'important');

          var firstEl = headerRow.firstElementChild;
          if (firstEl && !firstEl.contains(bcImg) && firstEl !== bcImg) {
            firstEl.style.removeProperty('display');
            firstEl.style.setProperty('visibility', 'visible', 'important');
            firstEl.style.setProperty('opacity', '1', 'important');
            firstEl.style.setProperty('display', 'flex', 'important');
            firstEl.style.setProperty('align-items', 'center', 'important');

            // Strip links
            var links = firstEl.tagName === 'A' ? [firstEl] : firstEl.querySelectorAll('a, button');
            for (var li = 0; li < links.length; li++) {
              var lk = links[li];
              lk.removeAttribute('href');
              lk.removeAttribute('target');
              lk.onclick = function (e) { e.preventDefault(); e.stopPropagation(); return false; };
              lk.style.setProperty('cursor', 'default', 'important');
              lk.style.setProperty('pointer-events', 'none', 'important');
            }

            // Hide any merchant image inside firstEl
            var mImgs = firstEl.querySelectorAll('img, svg, picture');
            for (var mi = 0; mi < mImgs.length; mi++) {
              var mImg = mImgs[mi];
              if (mImg !== bcImg) {
                mImg.style.setProperty('display', 'none', 'important');
                mImg.style.setProperty('visibility', 'hidden', 'important');
                mImg.style.setProperty('opacity', '0', 'important');
                mImg.style.setProperty('width', '0px', 'important');
                mImg.style.setProperty('height', '0px', 'important');
                mImg.setAttribute('data-cikka-hidden', 'true');
              }
            }

            if (!firstEl.contains(brandText)) {
              firstEl.insertBefore(brandText, firstEl.firstChild);
            }
            replacedLogo = true;
          } else {
            // Bharat Connect is the first element, insert brandText before it
            brandText.style.setProperty('padding-left', '16px', 'important');
            if (firstEl) {
              headerRow.insertBefore(brandText, firstEl);
            } else {
              headerRow.appendChild(brandText);
            }
            replacedLogo = true;
          }
        }
      }

      // 2. Hide any remaining Cikka merchant logo candidates in the top area
      var searchBar = document.querySelector('input, [class*="search" i]');
      var searchTop = searchBar ? searchBar.getBoundingClientRect().top : 350;

      var logoCandidates = document.querySelectorAll(
        'img, svg, picture, [role="img"], [class*="merchant" i], [class*="logo" i], [class*="brand" i], [class*="tenant" i]'
      );

      for (var lc = 0; lc < logoCandidates.length; lc++) {
        var lEl = logoCandidates[lc];
        if (lEl.id === brandTextId || lEl.contains(brandText)) continue;

        var lSrc = (lEl.getAttribute && lEl.getAttribute('src') || '').toLowerCase();
        var lAlt = (lEl.getAttribute && lEl.getAttribute('alt') || '').toLowerCase();
        var lCls = (lEl.className || '').toString().toLowerCase();

        // Always preserve Bharat Connect & BBPS logos
        if (lSrc.indexOf('bharat') !== -1 || lSrc.indexOf('connect') !== -1 || lSrc.indexOf('bbps') !== -1 ||
            lAlt.indexOf('bharat') !== -1 || lAlt.indexOf('connect') !== -1 || lAlt.indexOf('bbps') !== -1 ||
            lCls.indexOf('bharat') !== -1 || lCls.indexOf('connect') !== -1 || lCls.indexOf('bbps') !== -1) {
          continue;
        }

        // Always preserve Coins
        if (isCoinsElement(lEl)) continue;

        var lRect = lEl.getBoundingClientRect();
        if (lRect && lRect.top >= searchTop) continue;

        // Skip back button
        if (lCls.indexOf('back') !== -1 || (lEl.getAttribute('aria-label') || '').toLowerCase().indexOf('back') !== -1) {
          continue;
        }

        var isCikka = lSrc.indexOf('cikka') !== -1 ||
                      lAlt.indexOf('cikka') !== -1 ||
                      lCls.indexOf('merchant') !== -1 ||
                      lCls.indexOf('tenant') !== -1;

        var isTopHeaderLogo = (lEl.tagName === 'IMG' || lEl.tagName === 'PICTURE') &&
                              lRect.top >= 0 && lRect.top < searchTop &&
                              lRect.left >= 0 && lRect.left < window.innerWidth * 0.55;

        if (isCikka || isTopHeaderLogo) {
          // Hide the image
          lEl.style.setProperty('display', 'none', 'important');
          lEl.style.setProperty('visibility', 'hidden', 'important');
          lEl.style.setProperty('opacity', '0', 'important');
          lEl.style.setProperty('width', '0px', 'important');
          lEl.style.setProperty('height', '0px', 'important');
          lEl.setAttribute('data-cikka-hidden', 'true');

          // Strip any parent link so clicking Cikka Pay NEVER redirects anywhere
          var aLink = lEl.closest ? lEl.closest('a, button, [role="button"]') : null;
          if (aLink) {
            aLink.removeAttribute('href');
            aLink.removeAttribute('target');
            aLink.onclick = function (e) { e.preventDefault(); e.stopPropagation(); return false; };
            aLink.style.setProperty('cursor', 'default', 'important');
            aLink.style.setProperty('pointer-events', 'none', 'important');
          }

          // If not yet mounted in headerRow, place brandText inside the parent container where the Cikka logo was
          if (!replacedLogo) {
            var lp = lEl.parentElement;
            if (lp && lp !== document.body && lp.id !== 'root' && lp.id !== '__next') {
              lp.style.removeProperty('display');
              lp.style.setProperty('visibility', 'visible', 'important');
              lp.style.setProperty('opacity', '1', 'important');
              lp.style.removeProperty('height');
              lp.style.removeProperty('max-height');
              if (lp.tagName === 'A') {
                lp.removeAttribute('href');
                lp.removeAttribute('target');
                lp.onclick = function (e) { e.preventDefault(); e.stopPropagation(); return false; };
                lp.style.setProperty('cursor', 'default', 'important');
                lp.style.setProperty('pointer-events', 'none', 'important');
              }
              if (!lp.contains(brandText)) {
                lp.insertBefore(brandText, lEl);
              }
              replacedLogo = true;
            }
          }
        }
      }

      if (document.getElementById(brandTextId)) {
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'cikka_ui_cleaned' }));
        }
      }

      // Explicitly preserve and show Coins illustration
      var allImgs = document.querySelectorAll('img, svg, picture');
      for (var ci = 0; ci < allImgs.length; ci++) {
        if (isCoinsElement(allImgs[ci])) {
          var cEl = allImgs[ci];
          if (cEl.getAttribute('data-cikka-coins-shown') === 'true') break;
          cEl.setAttribute('data-cikka-coins-shown', 'true');
          cEl.style.removeProperty('display');
          cEl.style.setProperty('visibility', 'visible', 'important');
          cEl.style.setProperty('opacity', '1', 'important');
          var cp = cEl.parentElement;
          while (cp && cp !== document.body && cp.id !== 'root' && cp.id !== '__next') {
            cp.style.removeProperty('display');
            cp.style.setProperty('visibility', 'visible', 'important');
            cp.style.setProperty('opacity', '1', 'important');
            cp = cp.parentElement;
          }
          break;
        }
      }

      // Hide bottom navigation buttons (Pay bills, Transactions, Complaints, Saved bills)
      // NEVER hide a container that holds a payment CTA ("Make payment", "Pay ₹", "Proceed")
      var targetBottomKeywords = ['pay bills', 'transactions', 'complaints', 'saved bills'];
      var navs = document.querySelectorAll('nav, footer, [role="navigation"], [class*="bottom" i], [class*="footer" i], [class*="tab" i]');
      for (var n = 0; n < navs.length; n++) {
        var nav = navs[n];
        if (nav.getAttribute('data-cikka-hidden') === 'true') continue;
        var nText = (nav.innerText || nav.textContent || '').toLowerCase();
        if (nText.indexOf('make payment') !== -1 || nText.indexOf('proceed') !== -1) continue;
        var matches = 0;
        for (var k = 0; k < targetBottomKeywords.length; k++) {
          if (nText.indexOf(targetBottomKeywords[k]) !== -1) matches++;
        }
        if (matches >= 2) {
          collapseAndHide(nav);
        }
      }

      // Explicitly unhide "Make payment" button & its wrapper if any CSS rule hid it
      try {
        var allBtns = document.querySelectorAll('button, [role="button"], a');
        for (var bi = 0; bi < allBtns.length; bi++) {
          var bEl = allBtns[bi];
          var bTxt = (bEl.innerText || bEl.textContent || '').trim().toLowerCase();
          if (bTxt.indexOf('make payment') !== -1) {
            var cur = bEl;
            while (cur && cur !== document.body) {
              if (cur.getAttribute && cur.getAttribute('data-cikka-hidden') === 'true') {
                cur.removeAttribute('data-cikka-hidden');
              }
              if (cur.style) {
                if (cur.style.display === 'none') cur.style.removeProperty('display');
                if (cur.style.visibility === 'hidden') cur.style.removeProperty('visibility');
                if (cur.style.opacity === '0') cur.style.removeProperty('opacity');
              }
              cur = cur.parentElement;
            }
          }
        }
      } catch (e) {}

      // D. Clean only biller discovery list items and strip outer box frame & active blue outline
      if (pageType === 'biller-list') {
        try {
          var sInputs = document.querySelectorAll('input, [class*="search" i]');
          var sBottom = 160;
          for (var si = 0; si < sInputs.length; si++) {
            var sr = sInputs[si].getBoundingClientRect();
            if (sr.bottom > sBottom) sBottom = sr.bottom;
          }

          // 1. Remove outer container box borders, rounded corners, and shadows around the billers
          var listContainers = document.querySelectorAll('ul, ol, [role="list"], [role="listbox"], [role="radiogroup"], fieldset, div');
          for (var ci = 0; ci < listContainers.length; ci++) {
            var cEl = listContainers[ci];
            if (cEl === brandText || (brandText && cEl.contains(brandText))) continue;
            var cRect = cEl.getBoundingClientRect();
            if (cRect.top >= sBottom - 30 && cRect.width >= window.innerWidth * 0.75 && cRect.height > 60) {
              var rows = cEl.querySelectorAll('li, [role="listitem"], [role="option"], a, button, div > div');
              if (rows.length >= 2 || cEl.tagName === 'UL' || cEl.tagName === 'OL' || cEl.getAttribute('role') === 'list') {
                cEl.style.setProperty('border', 'none', 'important');
                cEl.style.setProperty('outline', 'none', 'important');
                cEl.style.setProperty('box-shadow', 'none', 'important');
                cEl.style.setProperty('border-radius', '0px', 'important');
                cEl.style.setProperty('background-color', 'transparent', 'important');
              }
            }
          }

          // 2. Identify ONLY the topmost row element for each biller item (no nested duplicate borders)
          // Hide all native <hr> and divider elements first
          var dividers = document.querySelectorAll('hr, [class*="divider" i], [class*="separator" i]');
          for (var di = 0; di < dividers.length; di++) {
            dividers[di].style.setProperty('display', 'none', 'important');
            dividers[di].style.setProperty('height', '0px', 'important');
            dividers[di].style.setProperty('border', 'none', 'important');
            dividers[di].style.setProperty('opacity', '0', 'important');
          }

          // Gather candidate biller row elements
          var rowCandidates = [];
          var lis = document.querySelectorAll('li, [role="listitem"], [role="option"]');
          if (lis.length >= 2) {
            for (var liIdx = 0; liIdx < lis.length; liIdx++) {
              rowCandidates.push(lis[liIdx]);
            }
          } else {
            // Fallback for div-based lists: gather elements below search bar
            var divs = document.querySelectorAll('[class*="biller" i], [class*="item" i], [data-biller-id], a, button');
            for (var dIdx = 0; dIdx < divs.length; dIdx++) {
              var dEl = divs[dIdx];
              var dRect = dEl.getBoundingClientRect();
              if (dRect.top >= sBottom && dRect.height >= 34 && dRect.height <= 110 && dRect.width >= window.innerWidth * 0.7) {
                rowCandidates.push(dEl);
              }
            }
          }

          // Filter rowCandidates: retain ONLY outermost elements (if candidateA contains candidateB, discard candidateB)
          var topLevelRows = [];
          for (var aIdx = 0; aIdx < rowCandidates.length; aIdx++) {
            var cand = rowCandidates[aIdx];
            var isNested = false;
            for (var bIdx = 0; bIdx < rowCandidates.length; bIdx++) {
              if (aIdx !== bIdx && rowCandidates[bIdx].contains(cand)) {
                isNested = true;
                break;
              }
            }
            if (!isNested) {
              topLevelRows.push(cand);
            }
          }

          // Now format each biller row: EXACTLY ONE single bottom hairline separator, zero inner borders
          for (var ri = 0; ri < topLevelRows.length; ri++) {
            var rowEl = topLevelRows[ri];
            if (rowEl === brandText || (brandText && rowEl.contains(brandText))) continue;

            rowEl.style.setProperty('border-left', 'none', 'important');
            rowEl.style.setProperty('border-right', 'none', 'important');
            rowEl.style.setProperty('border-top', 'none', 'important');
            rowEl.style.setProperty('border-bottom', '1px solid #F1F5F9', 'important');
            rowEl.style.setProperty('outline', 'none', 'important');
            rowEl.style.setProperty('box-shadow', 'none', 'important');
            rowEl.style.setProperty('border-radius', '0px', 'important');
            rowEl.style.setProperty('background-color', 'transparent', 'important');

            // Strictly strip all borders, dividers and outlines from EVERY child element inside this row
            var rowChildren = rowEl.querySelectorAll('*');
            for (var chIdx = 0; chIdx < rowChildren.length; chIdx++) {
              var ch = rowChildren[chIdx];
              if (ch.tagName === 'IMG' || isCoinsElement(ch)) continue;
              ch.style.setProperty('border', 'none', 'important');
              ch.style.setProperty('border-bottom', 'none', 'important');
              ch.style.setProperty('border-top', 'none', 'important');
              ch.style.setProperty('border-left', 'none', 'important');
              ch.style.setProperty('border-right', 'none', 'important');
              ch.style.setProperty('outline', 'none', 'important');
              ch.style.setProperty('box-shadow', 'none', 'important');
              ch.style.setProperty('border-radius', '0px', 'important');
            }
          }
        } catch (err) {}
      }

      // E. Restore soft floating drop shadow behind search bar ONLY on biller-list page
      if (pageType === 'biller-list') {
        try {
          var sInputs = document.querySelectorAll('input[type="search"], [class*="search" i] input, input[placeholder*="search" i]');
          if (sInputs.length === 0) {
            var allInps = document.querySelectorAll('input');
            var sArr = [];
            for (var ai = 0; ai < allInps.length; ai++) {
              var aType = (allInps[ai].getAttribute('type') || '').toLowerCase();
              var aPh = (allInps[ai].getAttribute('placeholder') || '').toLowerCase();
              if (aType === 'search' || aPh.indexOf('search') !== -1 || (allInps[ai].className || '').toLowerCase().indexOf('search') !== -1) {
                sArr.push(allInps[ai]);
              }
            }
            sInputs = sArr;
          }
          for (var sIdx = 0; sIdx < sInputs.length; sIdx++) {
            var sInp = sInputs[sIdx];
            var sWrapper = sInp.tagName === 'INPUT' ? sInp.parentElement : sInp;
            while (sWrapper && sWrapper !== document.body && sWrapper.id !== 'root' && sWrapper.id !== '__next') {
              var swRect = sWrapper.getBoundingClientRect();
              if (swRect.width >= window.innerWidth * 0.6 && swRect.height > 25 && swRect.height < 90) {
                sWrapper.style.setProperty('box-shadow', '0 4px 20px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04)', 'important');
                sWrapper.style.setProperty('border-radius', '12px', 'important');
                sWrapper.style.setProperty('background-color', '#FFFFFF', 'important');
                sWrapper.style.setProperty('border', 'none', 'important');
                break;
              }
              sWrapper = sWrapper.parentElement;
            }
          }
        } catch (sErr) {}
      } else if (pageType === 'consumer-form') {
        // Consumer / Fetch Bill page: Strictly preserve 100% default native Setu form & fields
        try {
          var fInputs = document.querySelectorAll('input, select, textarea, [role="combobox"], [class*="select" i]');
          for (var fi = 0; fi < fInputs.length; fi++) {
            var fInp = fInputs[fi];
            var fParent = fInp.parentElement;
            var depth = 0;
            while (fParent && fParent !== document.body && fParent.id !== 'root' && fParent.id !== '__next' && depth < 4) {
              if (fParent.style.boxShadow || fParent.style.borderRadius === '12px') {
                fParent.style.removeProperty('box-shadow');
                fParent.style.removeProperty('border-radius');
                fParent.style.removeProperty('background-color');
                fParent.style.removeProperty('border');
              }
              fParent = fParent.parentElement;
              depth++;
            }
          }
        } catch (cfErr) {}
      }

      // F. Lift transaction filter popup / bottom sheet / category button upward above Cikka bottom dock
      try {
        var isTxOrFilter = (window.__cikkaActiveTab === 'transactions') || (pageType === 'transactions');

        if (isTxOrFilter) {
          // 1. Find all dialogs, sheets, drawers, modals, and popups
          var popups = document.querySelectorAll(
            '[role="dialog"], [role="alertdialog"], [class*="sheet" i], [class*="drawer" i], [class*="popup" i], [class*="modal" i], [class*="bottom-sheet" i], [class*="bottomsheet" i]'
          );

          for (var pi = 0; pi < popups.length; pi++) {
            var pEl = popups[pi];
            if (pEl === document.body || pEl.id === 'root' || pEl.id === '__next') continue;
            var pr = pEl.getBoundingClientRect();

            // If it's a full-screen overlay backdrop, lift its inner bottom sheet panel
            if (pr.height >= window.innerHeight * 0.85 && pr.width >= window.innerWidth * 0.85) {
              var panels = pEl.querySelectorAll('div, section');
              for (var pj = 0; pj < panels.length; pj++) {
                var pnl = panels[pj];
                var pnlRect = pnl.getBoundingClientRect();
                if (pnlRect.bottom >= window.innerHeight - 40 && pnlRect.height >= 40 && pnlRect.height < window.innerHeight * 0.92) {
                  pnl.style.setProperty('margin-bottom', '105px', 'important');
                  pnl.style.setProperty('max-height', 'calc(100vh - 180px)', 'important');
                  pnl.style.setProperty('border-radius', '16px', 'important');
                  pnl.style.setProperty('overflow-y', 'auto', 'important');
                  pnl.style.setProperty('box-shadow', '0 10px 30px rgba(15, 23, 42, 0.2)', 'important');
                }
              }
            } else {
              // Direct bottom sheet / popup panel
              if (pr.bottom >= window.innerHeight - 40 && pr.height >= 40) {
                pEl.style.setProperty('bottom', '105px', 'important');
                pEl.style.setProperty('margin-bottom', '105px', 'important');
                pEl.style.setProperty('max-height', 'calc(100vh - 180px)', 'important');
                pEl.style.setProperty('border-radius', '16px', 'important');
                pEl.style.setProperty('overflow-y', 'auto', 'important');
                pEl.style.setProperty('box-shadow', '0 10px 30px rgba(15, 23, 42, 0.2)', 'important');
              }
            }
          }

          // 2. Specifically find any "Category" button or filter button in the bottom 115px danger zone
          var allBtns = document.querySelectorAll('button, a, div[role="button"], span, [class*="category" i], [class*="filter" i]');
          for (var bi = 0; bi < allBtns.length; bi++) {
            var bEl = allBtns[bi];
            var bTxt = (bEl.innerText || bEl.textContent || '').trim().toLowerCase();
            if (bTxt === 'category' || bTxt.indexOf('category') !== -1 || bTxt === 'filter' || bTxt.indexOf('filter by') !== -1) {
              var bRect = bEl.getBoundingClientRect();
              if (bRect.bottom > window.innerHeight - 115 && bRect.top > 0) {
                var pBox = bEl.parentElement;
                while (pBox && pBox !== document.body && pBox.id !== 'root' && pBox.id !== '__next') {
                  var pbr = pBox.getBoundingClientRect();
                  if (pbr.height >= 40 && pbr.height < window.innerHeight * 0.92) {
                    pBox.style.setProperty('margin-bottom', '105px', 'important');
                    pBox.style.setProperty('bottom', '105px', 'important');
                    pBox.style.setProperty('border-radius', '16px', 'important');
                    pBox.style.setProperty('box-shadow', '0 10px 30px rgba(15, 23, 42, 0.2)', 'important');
                    break;
                  }
                  pBox = pBox.parentElement;
                }
              }
            }
          }
        }
      } catch (fErr) {}

      // Category title: prevent text selection / hold popup
      var catTitleEl = findCategoryTitleElement(searchTop);
      if (catTitleEl) {
        if (catTitleEl.getAttribute('data-cikka-select-disabled') !== 'true') {
          catTitleEl.setAttribute('data-cikka-select-disabled', 'true');
          catTitleEl.style.setProperty('user-select', 'none', 'important');
          catTitleEl.style.setProperty('-webkit-user-select', 'none', 'important');
          catTitleEl.style.setProperty('-webkit-touch-callout', 'none', 'important');
        }
        if (
          window.__cikkaDisplayTitle &&
          window.__cikkaDisplayTitle !== 'Pay bills' &&
          window.__cikkaDisplayTitle.toLowerCase() !== window.__cikkaCategory.toLowerCase() &&
          catTitleEl.textContent !== window.__cikkaDisplayTitle
        ) {
          catTitleEl.textContent = window.__cikkaDisplayTitle;
        }
      }

      // Direct back button attachment (the button just to the left of the electricity text)
      if (catTitleEl) {
        var pBox = catTitleEl.parentElement;
        var backBtn = null;
        if (pBox) {
          backBtn = pBox.querySelector('button, [class*="back" i], [aria-label*="back" i], svg, a');
          if (!backBtn && pBox.parentElement) {
            backBtn = pBox.parentElement.querySelector('button, [class*="back" i], [aria-label*="back" i], svg, a');
          }
        }
        if (backBtn && !backBtn.hasAttribute('data-cikka-back-attached')) {
          backBtn.setAttribute('data-cikka-back-attached', 'true');
          var fireUnload = function (e) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'unload' }));
            }
            return false;
          };
          backBtn.addEventListener('click', fireUnload, true);
          backBtn.addEventListener('touchend', fireUnload, true);
        }
      }

      // Global event-delegated capture listener for back button (covers SVG, path, touch area on the left of electricity)
      if (!window.__cikka_back_listener_attached) {
        window.__cikka_back_listener_attached = true;

        var isSetuBackElement = function (target, clickX, clickY) {
          if (!target) return false;

          // If clicked beyond 75px horizontally or below 130px vertically, NOT the back button
          if (typeof clickX === 'number' && (clickX > 75 || clickY > 130)) {
            return false;
          }

          // Never match category title or long text
          var targetTxt = (target.innerText || target.textContent || '').trim().toLowerCase();
          var catName = (window.__cikkaCategory || 'electricity').toLowerCase();
          var dispTitle = (window.__cikkaDisplayTitle || '').toLowerCase();
          if (
            targetTxt.indexOf(catName) !== -1 ||
            (dispTitle && targetTxt.indexOf(dispTitle) !== -1) ||
            targetTxt.indexOf('bill') !== -1 ||
            targetTxt.length > 4
          ) {
            return false;
          }

          // 1. Direct SVG / path / arrow icon
          var tag = (target.tagName || '').toLowerCase();
          if (tag === 'svg' || tag === 'path' || tag === 'polyline' || tag === 'line' || tag === 'polygon' || tag === 'g') {
            var sRect = target.getBoundingClientRect();
            if (sRect && sRect.left < 75 && sRect.top < 130) {
              return true;
            }
          }

          // 2. Direct arrow glyphs
          if (targetTxt === '←' || targetTxt === '\\u2190' || targetTxt === '‹' || targetTxt === '\\u2039' || targetTxt === '<') {
            return true;
          }

          // 3. Closest button / anchor / back element
          var b = target.closest ? target.closest('button, a, [role="button"], [class*="back" i], [aria-label*="back" i]') : null;
          if (b) {
            var bRect = b.getBoundingClientRect();
            if (bRect.left < 75 && bRect.top < 130 && bRect.width < 80) {
              var bTxt = (b.innerText || b.textContent || '').trim().toLowerCase();
              if (bTxt.indexOf(catName) === -1 && bTxt.indexOf('bill') === -1) {
                return true;
              }
            }
          }

          // 4. Any clickable element in the top-left touch zone (x < 65, y < 110)
          var r = target.getBoundingClientRect ? target.getBoundingClientRect() : null;
          if (r && r.left < 65 && r.top < 110 && r.width < 75 && r.height < 75 && targetTxt.length <= 3) {
            return true;
          }

          return false;
        };

        var handleBackEvent = function (e) {
          try {
            var target = e.target;
            var x = typeof e.clientX === 'number' ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : null);
            var y = typeof e.clientY === 'number' ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : null);
            if (isSetuBackElement(target, x, y)) {
              // Only close the screen if the user is on the category billers list screen (Electricity).
              // If the user has navigated into consumer ID form / fetch bill, let Setu handle back navigation!
              var hasCategoryHeader = findCategoryTitleElement(350);
              if (!hasCategoryHeader) {
                return;
              }
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
              if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'unload' }));
              }
              return false;
            }
          } catch (err) {}
        };

        window.addEventListener('click', handleBackEvent, true);
        document.addEventListener('click', handleBackEvent, true);
        window.addEventListener('touchend', handleBackEvent, true);
        document.addEventListener('touchend', handleBackEvent, true);
      }

      // H. Detect biller selection inside Setu BBPS webview (and index real Setu billerId from network/URL)
      if (!window.__cikkaBillerMap) window.__cikkaBillerMap = {};
      if (!window.__cikkaBillerFetchHooked && typeof window.fetch === 'function') {
        window.__cikkaBillerFetchHooked = true;
        var origFetchBiller = window.fetch;
        window.fetch = async function () {
          var reqUrl = '';
          try {
            reqUrl = typeof arguments[0] === 'string' ? arguments[0] : (arguments[0] && arguments[0].url) || '';
          } catch (e) {}
          if (reqUrl) {
            var mReqId = reqUrl.match(/\b([A-Z]{4}[0-9A-Z]{10})\b/);
            if (mReqId && mReqId[1]) window.__cikkaLastClickedBillerId = mReqId[1];
          }
          var res = await origFetchBiller.apply(this, arguments);
          try {
            var clone = res.clone();
            var ct = (clone.headers && clone.headers.get && clone.headers.get('content-type')) || '';
            if (ct.indexOf('json') !== -1) {
              clone.json().then(function (json) {
                var stack = [json];
                var seen = 0;
                while (stack.length > 0 && seen < 3000) {
                  var node = stack.pop();
                  seen++;
                  if (!node || typeof node !== 'object') continue;
                  if (Array.isArray(node)) {
                    for (var ai = 0; ai < node.length; ai++) stack.push(node[ai]);
                    continue;
                  }
                  var bId = node.billerId || node.biller_id || (typeof node.id === 'string' && /^[A-Z]{4}[0-9A-Z]{10}$/.test(node.id) ? node.id : '');
                  var bName = node.billerName || node.biller_name || node.name || '';
                  if (bId && bName && typeof bName === 'string') {
                    var key = bName.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                    window.__cikkaBillerMap[key] = {
                      billerId: String(bId),
                      logoUrl: node.billerLogo || node.logoUrl || node.logo || ''
                    };
                  }
                  var ks = Object.keys(node);
                  for (var ki = 0; ki < ks.length; ki++) {
                    if (typeof node[ks[ki]] === 'object') stack.push(node[ks[ki]]);
                  }
                }
              }).catch(function () {});
            }
          } catch (e) {}
          return res;
        };
      }

      if (!window.__cikka_biller_listener_attached) {
        window.__cikka_biller_listener_attached = true;
        document.addEventListener('click', function (e) {
          try {
            // Only capture biller selection when on the biller discovery list page
            var pageKind = document.documentElement.getAttribute('data-cikka-page') || '';
            if (pageKind !== 'biller-list') return;

            var target = e.target;
            var card = target.closest('[data-biller-id], li, [role="listitem"], [role="option"], [class*="biller" i], [class*="item" i], [class*="card" i], button, a');
            if (!card) return;

            var txt = (card.innerText || card.textContent || '').trim();
            var lines = txt.split('\\n').map(function (s) { return s.trim(); }).filter(Boolean);
            if (lines.length === 0) return;

            var name = lines[0];
            if (lines.length > 1 && (name.length < 4 || /^(saved|popular|recommended|recent|all)$/i.test(name))) {
              name = lines[1];
            }
            var lowerName = (name || '').toLowerCase();
            if (
              !name ||
              name.length < 3 ||
              name.length > 70 ||
              /^(back|search|clear|cancel|close|proceed|continue|submit|fetch bill|pay now|pay|view all|see all|all billers|filter|sort|help)$/i.test(lowerName) ||
              lowerName.indexOf('search') !== -1 ||
              lowerName.indexOf('fetch bill') !== -1 ||
              /report|issue|complaint|dispute|grievance|support|feedback/i.test(lowerName)
            ) {
              return;
            }

            var isBlockedLogo = function (u, alt) {
              var s = ((u || '') + ' ' + (alt || '')).toLowerCase();
              return /bharat[-_ ]?connect|bharat[-_ ]?billpay|bbps|npci/.test(s);
            };
            var rowScope = card.closest('[data-biller-id], li, [role="listitem"], [role="option"]') || card;
            var imgs = card.querySelectorAll('img');
            if (!imgs || imgs.length === 0) imgs = rowScope.querySelectorAll('img');
            var logoUrl = '';
            for (var ii = 0; ii < imgs.length; ii++) {
              var im = imgs[ii];
              var cand = im.currentSrc || im.src || im.getAttribute('data-src') || im.getAttribute('src') || '';
              if (cand && !isBlockedLogo(cand, im.alt || im.className || '')) {
                logoUrl = cand;
                break;
              }
            }
            if (!logoUrl) {
              var bgEl = card.querySelector('[style*="background-image" i]') || rowScope.querySelector('[style*="background-image" i]');
              if (bgEl && bgEl.style && bgEl.style.backgroundImage) {
                var bgMatch = bgEl.style.backgroundImage.match(/url\\(["']?([^"')]+)["']?\\)/i);
                if (bgMatch && bgMatch[1] && !isBlockedLogo(bgMatch[1], '')) logoUrl = bgMatch[1];
              }
            }

            var normName = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            var mappedBiller = (window.__cikkaBillerMap && window.__cikkaBillerMap[normName]) || null;
            if (!logoUrl && mappedBiller && mappedBiller.logoUrl && !isBlockedLogo(mappedBiller.logoUrl, '')) {
              logoUrl = mappedBiller.logoUrl;
            }

            var billerIdAttr =
              (rowScope && rowScope.getAttribute && rowScope.getAttribute('data-biller-id')) ||
              (card && card.getAttribute && card.getAttribute('data-biller-id')) ||
              (mappedBiller && mappedBiller.billerId) ||
              '';

            window.__cikkaLastClickedBillerId = '';
            var sendSelected = function (resolvedId) {
              var payload = {
                type: 'cikka_biller_selected',
                billerName: name,
                billerId: resolvedId || '',
                logoUrl: logoUrl,
                category: window.__cikkaCategory || ''
              };
              if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
                window.ReactNativeWebView.postMessage(JSON.stringify(payload));
              }
            };
            sendSelected(billerIdAttr);
            if (!billerIdAttr) {
              setTimeout(function () {
                var urlMatch = (window.location.href || '').match(/\b([A-Z]{4}[0-9A-Z]{10})\b/);
                var lateId = (urlMatch && urlMatch[1]) || window.__cikkaLastClickedBillerId || '';
                if (lateId) sendSelected(lateId);
              }, 600);
            }
          } catch (err) {}
        }, true);
      }
    } catch (e) {}
  }

  // Throttled UI cleaning schedule using requestAnimationFrame (prevents layout thrashing & CPU freeze)
  var isCleaningScheduled = false;
  function scheduleClean() {
    if (isCleaningScheduled) return;
    isCleaningScheduled = true;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () {
        isCleaningScheduled = false;
        cleanSetuUI();
      });
    } else {
      setTimeout(function () {
        isCleaningScheduled = false;
        cleanSetuUI();
      }, 50);
    }
  }

  // Initial runs
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleClean);
  } else {
    scheduleClean();
  }
  window.addEventListener('load', scheduleClean);

  // MutationObserver with throttled schedule
  try {
    var observer = new MutationObserver(function () {
      scheduleClean();
    });
    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });
  } catch (e) {}

  // Fast initial checks for 3 seconds then stop
  var checks = 0;
  var timer = setInterval(function () {
    scheduleClean();
    checks++;
    if (checks > 20) clearInterval(timer);
  }, 150);
})();
true;
`;

const INJECTED_SETU_SCRIPT = getInjectedSetuScript();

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
    // Only hand allowlisted schemes (UPI apps, https, tel, mailto, market) to the OS.
    if (!isAllowedExternalUrl(candidate)) {
      console.warn('[Billpay] Blocked external URL scheme', candidate.split(':')[0]);
      continue;
    }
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
        body: fallback || 'Our bill payment partner is not responding right now. Please try again in a moment.',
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
  cardId,
  mobileNumber,
  last4,
  targetBankName,
  autoPayAmount,
  autoFetchToQR,
  onClose,
  onNavigate,
}: BillpayWebviewScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const router = useRouter();
  const { logout, user } = useAuth();
  const { deductCardBalance } = useCards();
  const { refreshWallet } = useWallet();
  const webviewRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);
  const closedRef = useRef(false);
  // Set the moment the user closes: the native WebView surface is unmounted first so the
  // exit transition shows white instead of a black flash.
  const [closing, setClosing] = useState(false);
  const autoRecoveryCountRef = useRef(0);
  const handledSuccessTxnRef = useRef<string | null>(null);
  // Webhook fast-path: Setu session of the current link, and whether this payment's success was handled.
  const sessionIdRef = useRef<string>('');
  const paymentHandledRef = useRef(false);
  const [webhookSuccess, setWebhookSuccess] = useState<SetuPaymentSuccessData | null>(null);
  const [paymentFailure, setPaymentFailure] = useState<SetuPaymentFailureData | null>(null);
  const [issueReported, setIssueReported] = useState<string | null>(null);
  const lastPageTypeRef = useRef<string>('');
  const leftForUpiRef = useRef(false);
  const abandonTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // User backs out of the UPI app: Setu just keeps spinning on "Waiting for payment".
  // Detect the round-trip ourselves; if nothing confirms the payment shortly after the
  // user returns, show our failure screen (a late SUCCESS still replaces it).
  useEffect(() => {
    const clearAbandonTimer = () => {
      if (abandonTimerRef.current) {
        clearTimeout(abandonTimerRef.current);
        abandonTimerRef.current = null;
      }
    };
    const sub = AppState.addEventListener('change', (next) => {
      const pt = lastPageTypeRef.current;
      const onPaymentStep = pt === 'payment' || pt === 'payment-waiting';
      if (next === 'background' || next === 'inactive') {
        if (onPaymentStep && !paymentHandledRef.current) leftForUpiRef.current = true;
        clearAbandonTimer();
        return;
      }
      if (next !== 'active' || !leftForUpiRef.current) return;
      leftForUpiRef.current = false;
      clearAbandonTimer();
      abandonTimerRef.current = setTimeout(() => {
        abandonTimerRef.current = null;
        if (paymentHandledRef.current) return;
        if (lastPageTypeRef.current !== 'payment-waiting') return;
        setPaymentFailure((prev) => prev || {
          billerName: targetBankName || title || '',
          reason: "Payment wasn't completed in your UPI app",
          failedAt: new Date().toISOString(),
        });
      }, 6000);
    });
    return () => {
      sub.remove();
      clearAbandonTimer();
    };
  }, [targetBankName, title]);
  const dismissIssueReported = useCallback(() => {
    setIssueReported(null);
    webviewRef.current?.injectJavaScript(`(function(){try{
      var b=document.querySelectorAll('button, [role="button"], a');
      for(var i=0;i<b.length;i++){var t=(b[i].innerText||'').trim().toLowerCase(); if(t==='done'||t==='okay'||t==='ok'){b[i].click();}}
      window.__cikkaIssueOpen=false;
    }catch(e){}})();true;`);
  }, []);
  const [state, setState] = useState<ScreenState>({ kind: 'loading' });
  const [activeNavTab, setActiveNavTab] = useState<'bills' | 'transactions' | 'complaints'>(
    redirectTo === 'transactions' ? 'transactions' : redirectTo === 'disputes' ? 'complaints' : 'bills'
  );
  const [isSwitchingTab, setIsSwitchingTab] = useState(false);
  const [isPreparingQR, setIsPreparingQR] = useState(Boolean(autoFetchToQR));
  const [qrProxyError, setQrProxyError] = useState<{ code?: string; message: string } | null>(null);
  const [fallbackNoBillerId, setFallbackNoBillerId] = useState(false);
  const [resolvedBillerId, setResolvedBillerId] = useState<string | undefined>(billerId);
  useEffect(() => {
    setResolvedBillerId(billerId);
    setFallbackNoBillerId(false);
  }, [billerId]);
  const [manualMode, setManualMode] = useState(false);
  const [pendingBillReward, setPendingBillReward] = useState<{
    cashbackAmount: number;
    ciPoints: number;
    billerName: string;
    amountPaid: number;
  } | null>(null);
  const [showRewardReveal, setShowRewardReveal] = useState(false);
  const [rewardChecking, setRewardChecking] = useState(false);
  const [hideBottomNavForSetuState, setHideBottomNavForSetuState] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sessionNonce, setSessionNonce] = useState(0);
  const tabSeqRef = useRef(0);
  const isWeb = Platform.OS === 'web';
  const beforeContentLoadedScript = useMemo(() => {
    const earlyBillerIndexer = `
(function() {
  if (window.__cikkaEarlyBillerIndexer) return;
  window.__cikkaEarlyBillerIndexer = true;
  if (!window.__cikkaBillerMap) window.__cikkaBillerMap = {};

  function indexJson(json) {
    try {
      var stack = [json];
      var seen = 0;
      while (stack.length > 0 && seen < 5000) {
        var node = stack.pop();
        seen++;
        if (!node || typeof node !== 'object') continue;
        if (Array.isArray(node)) {
          for (var ai = 0; ai < node.length; ai++) stack.push(node[ai]);
          continue;
        }
        var bId = node.billerId || node.biller_id || (typeof node.id === 'string' && /^[A-Z]{4}[0-9A-Z]{10}$/.test(node.id) ? node.id : '');
        var bName = node.billerName || node.biller_name || node.name || '';
        if (bId && bName && typeof bName === 'string') {
          var key = bName.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
          window.__cikkaBillerMap[key] = {
            billerId: String(bId),
            rawName: String(bName),
            logoUrl: node.billerLogo || node.logoUrl || node.logo || ''
          };
        }
        var ks = Object.keys(node);
        for (var ki = 0; ki < ks.length; ki++) {
          if (typeof node[ks[ki]] === 'object') stack.push(node[ks[ki]]);
        }
      }
    } catch (e) {}
  }

  function scanNextData() {
    try {
      if (window.__NEXT_DATA__) indexJson(window.__NEXT_DATA__);
      var nd = document.getElementById('__NEXT_DATA__');
      if (nd && nd.textContent) indexJson(JSON.parse(nd.textContent));
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scanNextData);
  } else {
    scanNextData();
  }

  try {
    if (typeof window.fetch === 'function') {
      var origF = window.fetch;
      window.fetch = async function() {
        var reqUrl = '';
        try { reqUrl = typeof arguments[0] === 'string' ? arguments[0] : (arguments[0] && arguments[0].url) || ''; } catch (e) {}
        if (reqUrl) {
          var mId = reqUrl.match(/\\b([A-Z]{4}[0-9A-Z]{10})\\b/);
          if (mId && mId[1]) window.__cikkaLastClickedBillerId = mId[1];
        }
        var res = await origF.apply(this, arguments);
        try {
          var clone = res.clone();
          var ct = (clone.headers && clone.headers.get && clone.headers.get('content-type')) || '';
          if (ct.indexOf('json') !== -1) {
            clone.json().then(indexJson).catch(function() {});
          }
        } catch (e) {}
        return res;
      };
    }
  } catch (e) {}

  try {
    if (typeof XMLHttpRequest !== 'undefined') {
      var origOpen = XMLHttpRequest.prototype.open;
      var origSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function(m, url) {
        this.__cikkaUrl = url ? String(url) : '';
        var mId = this.__cikkaUrl.match(/\\b([A-Z]{4}[0-9A-Z]{10})\\b/);
        if (mId && mId[1]) window.__cikkaLastClickedBillerId = mId[1];
        return origOpen.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function() {
        this.addEventListener('load', function() {
          try {
            if (this.responseType === '' || this.responseType === 'text') {
              if (this.responseText && this.responseText[0] === '{' || this.responseText[0] === '[') {
                indexJson(JSON.parse(this.responseText));
              }
            } else if (this.responseType === 'json' && this.response) {
              indexJson(this.response);
            }
          } catch (e) {}
        });
        return origSend.apply(this, arguments);
      };
    }
  } catch (e) {}
})();
`;
    if (!autoFetchToQR || manualMode || !autoPayAmount) {
      const txEarly =
        activeNavTab === 'transactions' || redirectTo === 'transactions'
          ? buildSetuTransactionsScraperScript()
          : '';
      return [BRIDGE_SHIM, earlyBillerIndexer, txEarly].filter(Boolean).join('\n');
    }
    const safeAmt = autoPayAmount.replace(/["\\]/g, '\\$&');
    const earlySync = `
(function() {
  var TARGET_AMT_STR = "${safeAmt}";
  var TARGET_RUPEES = parseFloat(TARGET_AMT_STR);
  if (isNaN(TARGET_RUPEES) || TARGET_RUPEES <= 0) return;
  var TARGET_PAISE = Math.round(TARGET_RUPEES * 100);

  function logEarly(msg) {
    try {
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SETU_DEBUG', log: String(msg) }));
      }
    } catch (e) {}
  }

  function patchAmountBody(url, rawBody) {
    if (typeof rawBody !== 'string') return rawBody;
    var u = (url || '').toLowerCase();
    // Skip bill fetch requests; only patch order / payment / checkout creation requests
    if (u.indexOf('fetch') !== -1 || u.indexOf('biller') !== -1) return rawBody;
    try {
      var parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== 'object') return rawBody;
      var patched = false;
      var keys = ['amount', 'billAmount', 'payableAmount', 'paymentAmount', 'orderAmount', 'customAmount', 'txnAmount', 'paidAmount', 'totalAmount'];
      var walkPatch = function(obj, depth) {
        if (!obj || typeof obj !== 'object' || depth > 5) return;
        if (Array.isArray(obj)) {
          for (var ai = 0; ai < obj.length; ai++) {
            walkPatch(obj[ai], depth + 1);
          }
          return;
        }
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
            var cur = Number(obj[k]);
            if (!isNaN(cur) && cur > 0) {
              var isPaise = Number.isInteger(cur) && cur >= 100 && Math.abs(cur - TARGET_RUPEES) > 1 && Math.abs(cur - TARGET_PAISE) > 0;
              var nextVal = isPaise ? TARGET_PAISE : TARGET_RUPEES;
              obj[k] = typeof obj[k] === 'string' ? String(nextVal) : nextVal;
              patched = true;
            }
          }
        }
        var objKeys = Object.keys(obj);
        for (var ok = 0; ok < objKeys.length; ok++) {
          var sub = obj[objKeys[ok]];
          if (sub && typeof sub === 'object') {
            walkPatch(sub, depth + 1);
          }
        }
      };
      walkPatch(parsed, 0);
      if (patched) {
        logEarly('Early-synced POST ' + url + ' amount -> ₹' + TARGET_RUPEES);
        return JSON.stringify(parsed);
      }
    } catch (e) {}
    return rawBody;
  }

  try {
    if (!window.__cikkaEarlyFetchWrapped && typeof window.fetch === 'function') {
      window.__cikkaEarlyFetchWrapped = true;
      var origFetch = window.fetch;
      window.fetch = function(input, init) {
        try {
          var u = typeof input === 'string' ? input : (input && input.url ? input.url : '');
          var m = (init && init.method) || (input && input.method) || 'GET';
          if (String(m).toUpperCase() === 'POST') {
            if (init && typeof init.body === 'string') {
              logEarly('Early fetch POST ' + u + ' body: ' + init.body.slice(0, 300));
              var nextBody = patchAmountBody(u, init.body);
              if (nextBody !== init.body) {
                init = Object.assign({}, init, { body: nextBody });
              }
            } else {
              logEarly('Early fetch POST (non-string body) ' + u);
            }
          }
        } catch (e) {}
        return origFetch.call(this, input, init);
      };
    }
  } catch (e) {}

  try {
    if (!window.__cikkaEarlyXhrWrapped) {
      window.__cikkaEarlyXhrWrapped = true;
      var origOpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function(method, url) {
        this.__cikkaEarlyMethod = method;
        this.__cikkaEarlyUrl = url;
        return origOpen.apply(this, arguments);
      };
      var origSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function(body) {
        var nextBody = body;
        try {
          if (this.__cikkaEarlyMethod && String(this.__cikkaEarlyMethod).toUpperCase() === 'POST' && typeof body === 'string') {
            logEarly('Early XHR POST ' + this.__cikkaEarlyUrl + ' body: ' + body.slice(0, 260));
            nextBody = patchAmountBody(String(this.__cikkaEarlyUrl || ''), body);
          }
        } catch (e) {}
        return origSend.call(this, nextBody);
      };
    }
  } catch (e) {}
})();
`;
    return `${BRIDGE_SHIM}\n${earlySync}`;
  }, [autoFetchToQR, manualMode, autoPayAmount]);
  const injectedScript = useMemo(() => {
    const baseScript = getInjectedSetuScript(setuCategory || title, activeNavTab, title);
    const successObserver =
      activeNavTab === 'bills'
        ? buildSetuSuccessObserverScript(setuCategory || title || 'Bill Payment')
        : '';
    const billerAutoSelect =
      !autoFetchToQR && activeNavTab === 'bills' && targetBankName && !resolvedBillerId
        ? buildSetuBillerAutoSelectScript(targetBankName)
        : '';
    const txScraper =
      activeNavTab === 'transactions' || redirectTo === 'transactions'
        ? buildSetuTransactionsScraperScript()
        : '';
    if (!autoFetchToQR || manualMode || activeNavTab !== 'bills') {
      return [baseScript, billerAutoSelect, successObserver, txScraper].filter(Boolean).join('\n');
    }
    const checkoutProxy = buildSetuProxyScript({
      mode: 'checkout-qr',
      targetBankName: targetBankName || title,
      billerId,
      mobileNumber,
      last4,
      autoPayAmount,
    });
    return `${baseScript}\n${checkoutProxy}\n${successObserver}`;
  }, [setuCategory, title, activeNavTab, autoFetchToQR, manualMode, targetBankName, billerId, mobileNumber, last4, autoPayAmount]);

  const handleSessionRecovery = useCallback(() => {
    setSessionNonce((n) => n + 1);
    setAttempt((n) => n + 1);
  }, []);

  const close = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    try {
      webviewRef.current?.stopLoading();
    } catch { }
    setClosing(true);
    requestAnimationFrame(() => onClose());
  }, [onClose]);

  const handleSignInAgain = useCallback(async () => {
    return await runTryAsync(async () => {
      await logout();
    }, null, async () => {
      closedRef.current = true;
      router.replace('/(auth)/mobile' as any);
    });
  }, [logout, router]);

  // The Setu link is single-use: request a new one on every open and on every retry.
  useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });
    canGoBackRef.current = false;

    const billParams =
      autoFetchToQR && billerId && (mobileNumber || last4)
        ? getCardBillParams(billerId, mobileNumber || '', last4 || '')
        : undefined;

    const loadSession = async () => {
      return await createBillpaySession({
        categoryName: setuCategory,
        billerId: fallbackNoBillerId ? undefined : resolvedBillerId,
        redirectTo,
        transactionRef,
      });
    };

    loadSession()
      .then(({ link, sessionId }) => {
        if (cancelled) return;
        sessionIdRef.current = sessionId || '';
        paymentHandledRef.current = false;
        setState({ kind: 'ready', link });
        if (isWeb) {
          // react-native-webview has no web implementation: continue in a new tab.
          Linking.openURL(link).catch(() => { });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (billerId && !fallbackNoBillerId) {
          setFallbackNoBillerId(true);
          return;
        }
        console.warn('[Billpay] createBillpaySession error:', err);
        const code: BillpaySessionErrorCode = err instanceof BillpaySessionError ? err.code : 'UNKNOWN';
        const message = err instanceof Error ? err.message : '';
        setState({ kind: 'error', code, message });
      });

    return () => {
      cancelled = true;
    };
  }, [setuCategory, resolvedBillerId, fallbackNoBillerId, redirectTo, transactionRef, attempt, isWeb, autoFetchToQR, mobileNumber, last4]);

  // Safety timeout + heartbeat re-injection for direct-to-QR checkout mode
  useEffect(() => {
    if (!isPreparingQR || state.kind !== 'ready') return;
    const heartbeat = setInterval(() => {
      webviewRef.current?.injectJavaScript(injectedScript);
    }, 1500);
    const timer = setTimeout(() => {
      setIsPreparingQR(false);
    }, 15000);
    return () => {
      clearInterval(heartbeat);
      clearTimeout(timer);
    };
  }, [isPreparingQR, state.kind, injectedScript]);

  const retry = useCallback(() => {
    handleSessionRecovery();
  }, [handleSessionRecovery]);

  const handleTabPress = useCallback(
    async (tab: 'bills' | 'transactions' | 'complaints') => {
      if (tab === activeNavTab || isSwitchingTab) return;
      try {
        Vibration.vibrate(8);
      } catch { }

      const prevTab = activeNavTab;
      setActiveNavTab(tab);
      setIsSwitchingTab(true);
      setSessionNonce((n) => n + 1);
      const currentSeq = ++tabSeqRef.current;

      try {
        let res;
        if (tab === 'bills') {
          if (!setuCategory) {
            setIsSwitchingTab(false);
            close();
            return;
          }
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

        if (currentSeq !== tabSeqRef.current) return;

        if (res?.link) {
          sessionIdRef.current = res.sessionId || '';
          paymentHandledRef.current = false;
          setState({ kind: 'ready', link: res.link });
          if (isWeb) {
            setIsSwitchingTab(false);
            Linking.openURL(res.link).catch(() => { });
          } else {
            // Safety timeout to dismiss spinner if WebView fails to trigger onLoadEnd within 12s
            setTimeout(() => {
              if (currentSeq === tabSeqRef.current) {
                setIsSwitchingTab(false);
              }
            }, 12000);
          }
        } else {
          setIsSwitchingTab(false);
        }
      } catch (err: unknown) {
        if (currentSeq !== tabSeqRef.current) return;
        const code: BillpaySessionErrorCode =
          err instanceof BillpaySessionError ? err.code : 'UNKNOWN';
        const message = err instanceof Error ? err.message : '';
        if (state.kind === 'ready') {
          setActiveNavTab(prevTab);
        } else {
          setState({ kind: 'error', code, message });
        }
        setIsSwitchingTab(false);
      }
    },
    [activeNavTab, isSwitchingTab, setuCategory, billerId, transactionRef, isWeb, state.kind]
  );

  const isAndroid = Platform.OS === 'android';
  const isAndroid3Button = isAndroid && insets.bottom >= 28;
  const topInset = Math.max(insets.top, Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0);

  // Responsive bottom offset for the floating dock:
  // - On Android 3-button nav: sit cleanly right at the top edge of the 3 system buttons (insets.bottom - 4, minimum 14)
  // - On gesture nav: float cleanly above the gesture bar (Math.max(insets.bottom + 6, 20))
  // - On iOS: float cleanly above home indicator (Math.max(insets.bottom, 12) + 4)
  const navBottomOffset = useMemo(() => {
    if (isAndroid) {
      if (isAndroid3Button) {
        return Math.max(insets.bottom + 8, 32);
      }
      return Math.max(insets.bottom + 6, 20);
    }
    return Math.max(insets.bottom, 12) + 4;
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

  // Once the payment succeeded there is no way back into Setu's pages: the user can only collect rewards
  // (when they earned any) and then lands on Cikka Pay.
  const paymentDone = webhookSuccess != null;
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !paymentDone } as any);
  }, [navigation, paymentDone]);

  const finishToCikkaPay = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    notifyBillpayClosed();
    refreshWallet().catch(() => { });
    if (onNavigate) onNavigate('pay');
    else onClose();
  }, [onNavigate, onClose, refreshWallet]);

  // Android hardware back: go back inside Setu's screens first, then close.
  const handleBack = useCallback(() => {
    if (paymentDone) return true; // payment is final: back is disabled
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
  }, [paymentDone, activeNavTab, handleTabPress, state.kind, isWeb, close]);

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
    webviewRef.current?.injectJavaScript(injectedScript);
    setAndroidNavBarDark();
    // Do not dismiss isSwitchingTab here: nav.loading flickers false before SPA finishes rendering.
  }, [injectedScript]);

  /** Shared success handling for both Setu's success page and the webhook fast-path (runs once). */
  const processPaymentSuccess = (p: SetuPaymentSuccessData) => {
    if (paymentHandledRef.current) return;
    const dedupeKey = p.bConnectTxnId || `${p.amount}_${p.billerName}_${p.completedAt}`;
    if (handledSuccessTxnRef.current === dedupeKey) return;
    handledSuccessTxnRef.current = dedupeKey;
    paymentHandledRef.current = true;

    setIsPreparingQR(false);
    setQrProxyError(null);
    // Replace Setu's own success page with ours (minimal receipt + Collect Rewards).
    setPaymentFailure(null);
    setWebhookSuccess(p);

    const paidNum = parseFloat(String(p.amount || '0').replace(/,/g, '')) || 0;
    const catStr = String(p.category || setuCategory || 'Bill Payment');
    const catLower = catStr.toLowerCase();
    const isCreditCardPayment = catLower.includes('credit') || Boolean(cardId || last4);
    // Rewards come only from the backend's decision (anti-splitting rules: 1st full, 2nd/3rd Tier-1,
    // 4th+ nothing, ≤ ₹50 limit). No decision or nothing earned → receipt only, no rewards popup.
    const rewardSessionId = sessionIdRef.current;
    const rewardBillerName = p.billerName || targetBankName || title;
    if (rewardSessionId && paidNum > 0) {
      setRewardChecking(true);
      (async () => {
        let popupShown = false;
        const showRewardPopup = (cashback: number, ciPoints: number) => {
          if (popupShown) return;
          popupShown = true;
          setPendingBillReward({ cashbackAmount: cashback, ciPoints, billerName: rewardBillerName, amountPaid: paidNum });
        };

        // Instant: rewards appear in the wallet total straight away, held until Setu confirms.
        try {
          const hold = await createBillpayRewardHold({
            sessionId: rewardSessionId,
            amount: paidNum,
            billerName: rewardBillerName,
            category: catStr,
            billerId: billerId || undefined,
            mobileNumber: mobileNumber || undefined,
          });
          if (hold && hold.status !== 'NONE' && hold.showPopup) showRewardPopup(hold.cashback, hold.ciPoints);
          refreshWallet().catch(() => { });
          if (hold?.status === 'CONFIRMED') return;
        } catch { }

        // Setu's webhook decides: success unlocks the hold, failure/refund removes it.
        const startedAt = Date.now();
        while (Date.now() - startedAt < 90000) {
          try {
            const pay = await getBillpayStatusBySession(rewardSessionId);
            if (pay && pay.status !== 'PENDING') {
              if (pay.reward?.showPopup) showRewardPopup(pay.reward.cashback, pay.reward.ciPoints);
              refreshWallet().catch(() => { });
              return;
            }
          } catch { }
          await new Promise((r) => setTimeout(r, 1000));
        }
        refreshWallet().catch(() => { });
      })().finally(() => setRewardChecking(false));
    }
    if (paidNum > 0 && isCreditCardPayment) {
      deductCardBalance(
        {
          cardId,
          last4,
          bankName: targetBankName || p.billerName || title,
        },
        paidNum
      ).catch(() => { });
    }

    if (paidNum > 0) {
      saveBillpayReceipt({
        bbpsTxnId: p.bConnectTxnId || undefined,
        billerId: billerId || undefined,
        billerName: p.billerName || targetBankName || title,
        category: catStr,
        amountPaid: paidNum,
        billAmount: paidNum,
        paidOn: p.completedAt || new Date().toISOString(),
        customerName: p.customerName || undefined,
        paidVia: p.paidVia || 'UPI',
        mobileNumber: mobileNumber || user?.phone || undefined,
      })
        .then(() => {
          refreshWallet().catch(() => { });
          notifyBillpayClosed();
        })
        .catch(() => { });
    }
  };
  const processPaymentSuccessRef = useRef(processPaymentSuccess);
  processPaymentSuccessRef.current = processPaymentSuccess;

  // Webhook fast-path: while Setu shows its payment / "Waiting for payment" pages, ask our backend
  // (fed by Setu's bill_payment_success webhook) every 500ms and finish the moment it's SUCCESS,
  // instead of waiting for Setu's page to poll its own servers.
  useEffect(() => {
    if (!hideBottomNavForSetuState || state.kind !== 'ready' || !sessionIdRef.current) return;
    let stopped = false;
    let inFlight = false;
    const startedAt = Date.now();
    const sid = sessionIdRef.current;
    const tick = async () => {
      if (stopped || inFlight || paymentHandledRef.current) return;
      if (Date.now() - startedAt > 5 * 60 * 1000) return;
      inFlight = true;
      try {
        const pay = await getBillpayStatusBySession(sid);
        if (stopped || paymentHandledRef.current || sid !== sessionIdRef.current) return;
        if (pay && pay.status === 'SUCCESS') {
          const amt = Number(pay.amountPaid || pay.billAmount || 0);
          const data: SetuPaymentSuccessData = {
            amount: amt > 0 ? amt.toFixed(2) : '0',
            title: title || pay.billerName || 'Bill Payment',
            completedAt: pay.paidOn || pay.updatedAt || new Date().toISOString(),
            bConnectTxnId: pay.bbpsTxnId || pay.setuOrderId || pay.id,
            billerName: pay.billerName || targetBankName || title || '',
            customerName: pay.customerName || '',
            paidVia: pay.paidVia || 'UPI',
            category: pay.category || setuCategory || 'Bill Payment',
          };
          processPaymentSuccessRef.current(data);
          setPaymentFailure(null);
          setWebhookSuccess(data);
        } else if (pay && pay.status === 'FAILED') {
          const amt = Number(pay.amountPaid || pay.billAmount || 0);
          setPaymentFailure({
            amount: amt > 0 ? amt.toFixed(2) : undefined,
            billerName: pay.billerName || targetBankName || title || '',
            reason: pay.errorMessage || undefined,
            failedAt: pay.updatedAt || new Date().toISOString(),
            refId: pay.bbpsTxnId || pay.setuOrderId || undefined,
          });
        }
      } catch {
        // network hiccup — next tick retries; Setu's own page remains the fallback
      } finally {
        inFlight = false;
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [hideBottomNavForSetuState, state.kind, title, targetBankName, setuCategory]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      // Trust boundary: only accept messages posted by Setu pages.
      if (!isTrustedSetuMessageOrigin(event.nativeEvent.url)) {
        console.warn('[Billpay] Ignored WebView message from untrusted origin');
        return;
      }
      const data = event.nativeEvent.data;
      if (isUnloadMessage(data)) {
        close();
        return;
      }
      try {
        const parsed = JSON.parse(data);
        if (parsed && (parsed.type === 'cikka_retry_session' || parsed.type === 'cikka_lambda_payload_error')) {
          if (autoRecoveryCountRef.current < 1) {
            autoRecoveryCountRef.current += 1;
            handleSessionRecovery();
          }
          return;
        }
        if (parsed && parsed.type === 'cikka_open_external' && parsed.url) {
          openExternally(String(parsed.url));
          return;
        }
        if (parsed && parsed.type === 'SETU_ISSUE_REPORTED') {
          setIssueReported(parsed.open ? (String(parsed.message || '') || 'In case of any extra amount debited from your account, it will be refunded in 5 working days.') : null);
          return;
        }
        if (parsed && parsed.type === 'SETU_PAGE_STATE') {
          setHideBottomNavForSetuState(Boolean(parsed.hideBottomNav));
          lastPageTypeRef.current = String(parsed.pageType || '');
          if (parsed.pageType === 'payment-failed' && !paymentHandledRef.current) {
            setPaymentFailure((prev) => prev || {
              billerName: targetBankName || title || '',
              failedAt: new Date().toISOString(),
            });
          }
          return;
        }
        if (parsed && parsed.type === 'SETU_DEBUG') {
          console.log('[SetuCheckoutProxy]', parsed.log);
          return;
        }
        if (parsed && parsed.type === 'SETU_QR_READY') {
          setIsPreparingQR(false);
          setQrProxyError(null);
          return;
        }
        if (parsed && parsed.type === 'SETU_AMOUNT_LOCKED') {
          setIsPreparingQR(false);
          return;
        }
        if (parsed && parsed.type === 'SETU_PAYMENT_SUCCESS' && parsed.payload) {
          processPaymentSuccessRef.current(parsed.payload as SetuPaymentSuccessData);
          return;
        }
        if (parsed && parsed.type === 'SETU_TRANSACTIONS_SYNC' && Array.isArray(parsed.transactions)) {
          Promise.all(
            parsed.transactions
              .filter(
                (tx: any) =>
                  (!tx?.status || tx.status === 'SUCCESS' || tx.status === 'FAILED') &&
                  Number(tx?.amountPaid || 0) > 0
              )
              .map((tx: any) =>
                saveBillpayReceipt({
                  bbpsTxnId: tx.bbpsTxnId || undefined,
                  billerName: tx.billerName || 'Bill Payment',
                  category: tx.category || 'Bill Payment',
                  amountPaid: Number(tx.amountPaid),
                  billAmount: Number(tx.amountPaid),
                  status: tx.status || 'PENDING',
                  errorCode: tx.errorCode || undefined,
                  errorMessage: tx.errorMessage || undefined,
                  paidOn: tx.paidOn || undefined,
                  customerName: tx.customerName || undefined,
                  paidVia: tx.paidVia || 'UPI',
                })
              )
          )
            .then(() => notifyBillpayClosed())
            .catch(() => { });
          return;
        }
        if (parsed && parsed.type === 'SETU_FETCH_FAILED') {
          setIsPreparingQR(false);
          setQrProxyError({
            code: parsed.error || 'CARD_NOT_FOUND',
            message: parsed.message || 'Could not fetch bill automatically.',
          });
          return;
        }
        if (parsed && parsed.type === 'cikka_ui_cleaned') {
          setIsSwitchingTab(false);
          return;
        }
        if (parsed && parsed.type === 'cikka_biller_id_resolved' && parsed.billerId) {
          const cat = (setuCategory || title || '').toLowerCase();
          let serviceId: string | null = null;
          if (cat.includes('loan')) serviceId = 'loan-repayment';
          else if (cat.includes('insurance')) serviceId = 'insurance';
          else if (cat.includes('electric')) serviceId = 'electricity';
          else if (cat.includes('fastag')) serviceId = 'fastag';
          if (serviceId && parsed.billerName) {
            saveSelectedBiller(serviceId, {
              billerId: parsed.billerId,
              name: parsed.billerName,
              logoUrl: parsed.logoUrl || undefined,
              category: setuCategory || title || 'Electricity',
            });
          }
          if (!resolvedBillerId) {
            setFallbackNoBillerId(false);
            setResolvedBillerId(parsed.billerId);
          }
          return;
        }
        if (parsed && parsed.type === 'cikka_biller_selected' && parsed.billerName) {
          const cat = (parsed.category || setuCategory || title || '').toLowerCase();
          let serviceId: string | null = null;
          if (cat.includes('loan')) serviceId = 'loan-repayment';
          else if (cat.includes('insurance')) serviceId = 'insurance';
          else if (cat.includes('electric')) serviceId = 'electricity';
          else if (cat.includes('fastag')) serviceId = 'fastag';
          if (serviceId) {
            saveSelectedBiller(serviceId, {
              billerId: parsed.billerId || undefined,
              name: parsed.billerName,
              logoUrl: parsed.logoUrl || undefined,
              category: parsed.category || setuCategory || title || 'Electricity',
            });
          }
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

    if (closing) return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;

    return (
      <WebView
        key={`billpay_wv_${sessionNonce}_${activeNavTab}`}
        ref={webviewRef}
        source={{ uri: state.link }}
        style={styles.webview}
        incognito={true}
        cacheEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        thirdPartyCookiesEnabled={true}
        sharedCookiesEnabled={true}
        mixedContentMode="always"
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically={true}
        onOpenWindow={(syntheticEvent) => {
          const targetUrl = syntheticEvent?.nativeEvent?.targetUrl;
          if (targetUrl && shouldOpenExternally(targetUrl)) {
            openExternally(targetUrl);
          }
        }}
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        scalesPageToFit={false}
        bounces={false}
        overScrollMode="never"
        textZoom={100}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        injectedJavaScriptBeforeContentLoaded={beforeContentLoadedScript}
        injectedJavaScript={injectedScript}
        onHttpError={(syntheticEvent) => {
          const { statusCode } = syntheticEvent.nativeEvent;
          if (statusCode >= 500 && autoFetchToQR) {
            setIsPreparingQR(false);
            setQrProxyError({
              code: 'SETU_PAGE_ERROR',
              message: 'Bharat Connect could not fetch the bill for this card right now. Please try again or continue manually.',
            });
            return;
          }
          if ((statusCode === 413 || statusCode >= 500) && autoRecoveryCountRef.current < 1) {
            autoRecoveryCountRef.current += 1;
            handleSessionRecovery();
          }
        }}
        onLoadEnd={() => {
          webviewRef.current?.injectJavaScript(injectedScript);
          setAndroidNavBarDark();
          setTimeout(() => {
            setIsSwitchingTab(false);
          }, 250);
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
        onError={(e) => {
          setIsSwitchingTab(false);
          setState({ kind: 'error', code: 'WEBVIEW', message: e.nativeEvent.description || '' });
        }}
      />
    );
  };

  useEffect(() => {
    setAndroidNavBarDark();
  }, []);

  // Ensure latest injected script runs immediately in live webview even on hot reload
  useEffect(() => {
    if (state.kind === 'ready' && webviewRef.current) {
      webviewRef.current.injectJavaScript(injectedScript);
    }
  }, [injectedScript, state.kind]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Safe-area status bar spacer */}
      <View style={{ height: topInset, backgroundColor: '#FFFFFF' }} />

      {Boolean(transactionRef?.trim()) && (
        <View style={styles.refBanner}>
          <Text style={styles.refBannerLabel}>Txn Ref</Text>
          <Text style={styles.refBannerValue} selectable numberOfLines={1}>
            {transactionRef?.trim()}
          </Text>
        </View>
      )}

      <View style={[styles.body, autoFetchToQR && { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {renderBody()}
        {isPreparingQR && state.kind === 'ready' && !isWeb && (
          <View style={[StyleSheet.absoluteFill, styles.centerState, { backgroundColor: '#FFFFFF', zIndex: 98 }]}>
            <ActivityIndicator size="large" color="#0F172A" />
            <Text style={[styles.stateTitle, { marginTop: 16 }]}>
              {autoPayAmount ? `Preparing ₹${autoPayAmount} UPI QR…` : 'Fetching your bill…'}
            </Text>
            <Text style={styles.stateBody}>
              {autoPayAmount
                ? `Fetching your ${targetBankName || title} bill and loading payment options.`
                : `Loading your ${targetBankName || title} card details on Bharat Connect.`}
            </Text>
          </View>
        )}
        {qrProxyError && !isPreparingQR && (
          <View style={[StyleSheet.absoluteFill, styles.centerState, { backgroundColor: '#FFFFFF', zIndex: 98 }]}>
            <View style={styles.stateIcon}>
              <AlertCircle size={28} color="#DC2626" />
            </View>
            <Text style={styles.stateTitle}>
              {qrProxyError.code === 'ORDER_IN_PROGRESS'
                ? 'Payment already in progress'
                : qrProxyError.code === 'SETU_PAGE_ERROR'
                  ? 'Bharat Connect unavailable'
                  : 'Unable to auto-fetch bill'}
            </Text>
            <Text style={styles.stateBody}>
              {qrProxyError.code === 'ORDER_IN_PROGRESS'
                ? 'Bharat Connect has an active pending order for this card. Open Transactions to resume or wait a few minutes for it to expire.'
                : qrProxyError.message}
            </Text>
            {qrProxyError.code === 'ORDER_IN_PROGRESS' ? (
              <TouchableOpacity
                style={styles.primaryBtn}
                activeOpacity={0.85}
                onPress={() => {
                  setQrProxyError(null);
                  handleTabPress('transactions');
                }}
              >
                <Text style={styles.primaryBtnText}>View Pending Order</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.primaryBtn}
                activeOpacity={0.85}
                onPress={() => {
                  setQrProxyError(null);
                  setIsPreparingQR(true);
                  handleSessionRecovery();
                }}
              >
                <RefreshCw size={16} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Retry</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.secondaryBtn}
              activeOpacity={0.85}
              onPress={() => {
                const isDeadPage = qrProxyError.code === 'SETU_PAGE_ERROR';
                setQrProxyError(null);
                if (isDeadPage) {
                  setManualMode(true);
                  handleSessionRecovery();
                }
              }}
            >
              <Text style={styles.secondaryBtnText}>Continue manually in Setu</Text>
            </TouchableOpacity>
          </View>
        )}
        {isSwitchingTab && (
          <View style={[StyleSheet.absoluteFill, styles.centerState, { backgroundColor: '#FFFFFF', zIndex: 99 }]}>
            <ActivityIndicator size="large" color="#0F172A" />
          </View>
        )}
      </View>

      {/* Floating navigation dock (hidden during direct Credit Card QR checkout, payment/waiting/failed screens, or payment success) */}
      {!autoFetchToQR && !pendingBillReward && !hideBottomNavForSetuState && !issueReported && (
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


      {paymentFailure && !webhookSuccess && !paymentHandledRef.current && (
        <View style={StyleSheet.absoluteFill}>
          <SetuPaymentFailureView
            data={paymentFailure}
            onRetry={() => {
              setPaymentFailure(null);
              setHideBottomNavForSetuState(false);
              handleSessionRecovery();
            }}
            onClose={close}
          />
        </View>
      )}
      {webhookSuccess && !showRewardReveal && (
        <View style={StyleSheet.absoluteFill}>
          <SetuPaymentSuccessView
            data={webhookSuccess}
            onDone={finishToCikkaPay}
            reward={pendingBillReward ? { cashback: pendingBillReward.cashbackAmount, ciPoints: pendingBillReward.ciPoints } : null}
            rewardChecking={rewardChecking && !pendingBillReward}
            onCollectRewards={() => setShowRewardReveal(true)}
          />
        </View>
      )}
      {pendingBillReward && !showRewardReveal && !webhookSuccess && (
        <View
          style={[
            styles.exploreRewardsBar,
            { paddingBottom: Math.max(insets.bottom + 12, 20) },
          ]}
        >
          <TouchableOpacity
            style={styles.exploreRewardsBtn}
            activeOpacity={0.88}
            onPress={() => setShowRewardReveal(true)}
          >
            <Text style={styles.exploreRewardsBtnText}>Explore Rewards →</Text>
          </TouchableOpacity>
        </View>
      )}
      {showRewardReveal && pendingBillReward && (
        <View style={StyleSheet.absoluteFill}>
          <RewardRevealView
            cashbackAmount={pendingBillReward.cashbackAmount}
            ciPoints={pendingBillReward.ciPoints}
            ctaLabel="Back to Cikka Pay →"
            statusLabel="Payment successful"
            onContinue={finishToCikkaPay}
            onOpenRewardStore={() => {
              if (closedRef.current) return;
              closedRef.current = true;
              notifyBillpayClosed();
              refreshWallet().catch(() => { });
              if (onNavigate) {
                onNavigate('rewards', {
                  unlockedCashback: pendingBillReward.cashbackAmount,
                  unlockedCiPoints: pendingBillReward.ciPoints,
                  source: 'setu-bbps-reward',
                });
              } else {
                onClose();
              }
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  irBackdrop: { backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, zIndex: 130 },
  irCard: { width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 20, alignItems: 'center' },
  irIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center' },
  irTitle: { marginTop: 14, fontSize: 18, fontWeight: '700', color: '#0F172A' },
  irBody: { marginTop: 8, fontSize: 14, lineHeight: 20, color: '#475569', textAlign: 'center' },
  irBtn: { marginTop: 20, alignSelf: 'stretch', height: 50, borderRadius: 14, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  irBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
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
    shadowOffset: { width: 0, height: 10 },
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
    shadowOffset: { width: 0, height: 2 },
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
  exploreRewardsBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    zIndex: 120,
  },
  exploreRewardsBtn: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  exploreRewardsBtnText: {
    fontSize: 15.5,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  devSimulateBtn: {
    position: 'absolute',
    right: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(124, 58, 237, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    zIndex: 130,
  },
  devSimulateBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});

export default BillpayWebviewScreen;
