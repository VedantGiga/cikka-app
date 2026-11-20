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

const BRIDGE_SHIM = `
(function () {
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
    var elements = document.querySelectorAll('h1, h2, h3, h4, [class*="title" i], [class*="category" i], span, p');
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      if (el.querySelector && el.querySelector('button, svg, input')) continue;
      var r = el.getBoundingClientRect();
      if (r.top >= 0 && r.top < (searchTop || 400) && r.height > 10 && r.height < 80 && r.left > 35) {
        var rawTxt = (el.innerText || el.textContent || '').trim().toLowerCase();
        var normTxt = rawTxt.replace(/[←\\u2190\\u2192\\u2039\\u27F5\\u25C0\\u25C4\\s\\-_>]+/g, ' ').trim();
        if (normTxt === catName || normTxt === catName + ' bill' || normTxt === catName + ' bills' || normTxt === 'pay ' + catName) {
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

      // A. CSS Rules: Suppress Setu bottom navs and Cikka merchant logo image
      var styleId = '__cikka_setu_clean_ui';
      if (!document.getElementById(styleId)) {
        var style = document.createElement('style');
        style.id = styleId;
        style.textContent = [
          'img[src*="cikka" i],',
          'img[alt*="cikka" i],',
          'img[title*="cikka" i],',
          'nav[class*="bottom" i],',
          'nav[class*="footer" i],',
          'div[class*="bottom-nav" i],',
          'div[class*="bottomNav" i],',
          'div[class*="BottomNav" i],',
          'div[class*="footer-nav" i],',
          'div[class*="footerNav" i],',
          'div[class*="bottom_navigation" i],',
          'div[class*="bottom-navigation" i],',
          'div[class*="bottom_navigation_bar" i],',
          'div[class*="bottom-navigation-bar" i],',
          'div[class*="bottomBar" i],',
          'div[class*="bottom-bar" i],',
          'footer[class*="bottom" i],',
          'footer[class*="nav" i],',
          '[data-testid*="bottom-nav" i],',
          '[data-testid*="bottom_nav" i],',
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
          '  border: none !important;',
          '}',
          'body {',
          '  padding-bottom: 90px !important;',
          '  box-sizing: border-box !important;',
          '}'
        ].join('\\n');
        (document.head || document.documentElement).appendChild(style);
      }

      // B. Create the "Cikka Pay" brand header text element (Title Case, slightly bigger, purely non-clickable)
      var brandTextId = 'setu-merchant-cikka-brand';
      var brandText = document.getElementById(brandTextId);
      if (!brandText) {
        brandText = document.createElement('div');
        brandText.id = brandTextId;
        brandText.textContent = 'Cikka Pay';
        brandText.style.setProperty('font-family', '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif', 'important');
        brandText.style.setProperty('font-size', '21px', 'important');
        brandText.style.setProperty('font-weight', '800', 'important');
        brandText.style.setProperty('color', '#0F172A', 'important');
        brandText.style.setProperty('letter-spacing', '-0.5px', 'important');
        brandText.style.setProperty('line-height', '1.2', 'important');
        brandText.style.setProperty('display', 'inline-block', 'important');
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
        brandText.style.setProperty('font-size', '21px', 'important');
        brandText.style.setProperty('pointer-events', 'none', 'important');
        brandText.style.setProperty('cursor', 'default', 'important');
      }

      // C. Hide Cikka merchant logo image and place "Cikka Pay" text EXACTLY where that logo was
      var searchBar = document.querySelector('input, [class*="search" i]');
      var searchTop = searchBar ? searchBar.getBoundingClientRect().top : 350;

      var logoCandidates = document.querySelectorAll(
        'img, svg, picture, [role="img"], [class*="merchant" i], [class*="logo" i], [class*="brand" i], [class*="tenant" i]'
      );
      var replacedLogo = false;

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
                              lRect.left >= 0 && lRect.left < window.innerWidth * 0.55 &&
                              lRect.width > 0 && lRect.width < 180 &&
                              lRect.height > 0 && lRect.height < 120;

        if (isCikka || isTopHeaderLogo) {
          // Hide the image
          lEl.style.setProperty('display', 'none', 'important');
          lEl.style.setProperty('visibility', 'hidden', 'important');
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

          // Place brandText inside the parent container where the Cikka logo was
          var lp = lEl.parentElement;
          if (lp && lp !== document.body && lp.id !== 'root' && lp.id !== '__next') {
            lp.style.removeProperty('display');
            lp.style.setProperty('visibility', 'visible', 'important');
            lp.style.setProperty('opacity', '1', 'important');
            lp.style.removeProperty('height');
            lp.style.removeProperty('max-height');
            if (!lp.contains(brandText)) {
              lp.insertBefore(brandText, lEl);
            }
            replacedLogo = true;
            break;
          }
        }
      }

      // If no Cikka logo container was found, insert directly above the Electricity header row
      var catTitleEl = findCategoryTitleElement(searchTop);
      if (!replacedLogo && !document.getElementById(brandTextId) && catTitleEl) {
        var rowContainer = catTitleEl;
        var parentP = catTitleEl.parentElement;
        while (parentP && parentP !== document.body && parentP.id !== 'root' && parentP.id !== '__next') {
          var pr = parentP.getBoundingClientRect();
          if (pr.width >= window.innerWidth * 0.7 && pr.height < 90) {
            rowContainer = parentP;
            break;
          }
          parentP = parentP.parentElement;
        }
        if (rowContainer && rowContainer.parentElement) {
          brandText.style.setProperty('padding-left', '16px', 'important');
          brandText.style.setProperty('padding-top', '8px', 'important');
          brandText.style.setProperty('padding-bottom', '4px', 'important');
          rowContainer.parentElement.insertBefore(brandText, rowContainer);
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
      var targetBottomKeywords = ['pay bills', 'transactions', 'complaints', 'saved bills'];
      var navs = document.querySelectorAll('nav, footer, [role="navigation"], [class*="bottom" i], [class*="footer" i], [class*="tab" i]');
      for (var n = 0; n < navs.length; n++) {
        var nav = navs[n];
        if (nav.getAttribute('data-cikka-hidden') === 'true') continue;
        var nText = (nav.innerText || nav.textContent || '').toLowerCase();
        var matches = 0;
        for (var k = 0; k < targetBottomKeywords.length; k++) {
          if (nText.indexOf(targetBottomKeywords[k]) !== -1) matches++;
        }
        if (matches >= 2) {
          collapseAndHide(nav);
        }
      }

      // Category title: prevent text selection / hold popup
      if (catTitleEl && catTitleEl.getAttribute('data-cikka-select-disabled') !== 'true') {
        catTitleEl.setAttribute('data-cikka-select-disabled', 'true');
        catTitleEl.style.setProperty('user-select', 'none', 'important');
        catTitleEl.style.setProperty('-webkit-user-select', 'none', 'important');
        catTitleEl.style.setProperty('-webkit-touch-callout', 'none', 'important');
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
          if (targetTxt.indexOf(catName) !== -1 || targetTxt.indexOf('bill') !== -1 || targetTxt.length > 4) {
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

      // H. Detect biller selection inside Setu BBPS webview
      if (!window.__cikka_biller_listener_attached) {
        window.__cikka_biller_listener_attached = true;
        document.addEventListener('click', function (e) {
          try {
            var target = e.target;
            var card = target.closest('[data-biller-id], [class*="biller" i], [class*="item" i], [class*="card" i], li, button, a');
            if (card) {
              var txt = (card.innerText || card.textContent || '').trim();
              var lines = txt.split('\\n').map(function (s) { return s.trim(); }).filter(Boolean);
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
  const [isSwitchingTab, setIsSwitchingTab] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sessionNonce, setSessionNonce] = useState(0);
  const tabSeqRef = useRef(0);
  const isWeb = Platform.OS === 'web';
  const injectedScript = useMemo(
    () => getInjectedSetuScript(setuCategory || title),
    [setuCategory, title]
  );

  const handleSessionRecovery = useCallback(() => {
    setSessionNonce((n) => n + 1);
    setAttempt((n) => n + 1);
  }, []);

  const close = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    try {
      webviewRef.current?.stopLoading();
    } catch {}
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
        return Math.max(insets.bottom - 4, 14);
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
    webviewRef.current?.injectJavaScript(injectedScript);
    setAndroidNavBarDark();
    if (!nav.loading) {
      setIsSwitchingTab(false);
    }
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
        if (parsed && (parsed.type === 'cikka_retry_session' || parsed.type === 'cikka_lambda_payload_error')) {
          handleSessionRecovery();
          return;
        }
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
        key={`billpay_wv_${sessionNonce}_${activeNavTab}`}
        ref={webviewRef}
        source={{ uri: state.link }}
        style={styles.webview}
        incognito={true}
        cacheEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically={false}
        injectedJavaScriptBeforeContentLoaded={BRIDGE_SHIM}
        injectedJavaScript={injectedScript}
        onHttpError={(syntheticEvent) => {
          const { statusCode } = syntheticEvent.nativeEvent;
          if (statusCode === 413 || statusCode >= 500) {
            handleSessionRecovery();
          }
        }}
        onLoadEnd={() => {
          webviewRef.current?.injectJavaScript(injectedScript);
          setAndroidNavBarDark();
          setIsSwitchingTab(false);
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

      <View style={styles.body}>
        {renderBody()}
        {isSwitchingTab && (
          <View style={[StyleSheet.absoluteFill, styles.centerState, { backgroundColor: '#FFFFFF', zIndex: 99 }]}>
            <ActivityIndicator size="large" color="#0F172A" />
          </View>
        )}
      </View>

      {/* Floating navigation dock */}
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
    </View>
  );
}

        const styles = StyleSheet.create({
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
