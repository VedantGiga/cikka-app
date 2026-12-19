import { apiRequest } from '@/api/client';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

export interface ReferralSummary {
  code?: string;
  totalReferrals?: number;
  successful?: number;
  pendingHold?: { refereeMasked?: string; points?: number; status?: string; triggerType?: string }[];
  /** PENDING_HOLD / RELEASED / REVERSED rows (VOID is hidden by the server). */
  referrals?: { refereeMasked?: string; points?: number; status?: string; triggerType?: string; createdAt?: string }[];
  nextSlotPoints?: number;
  tiers?: { slot: number; points: number }[];
  minBillAmount?: number;
}

const DEFAULT_TIERS = [
  { slot: 1, points: 300 },
  { slot: 2, points: 200 },
  { slot: 3, points: 50 },
];

const escapeHtml = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

function buildSummaryHtml(summary?: ReferralSummary | null): string {
  const tiers = summary?.tiers?.length ? summary.tiers : DEFAULT_TIERS;
  const minBill = Number(summary?.minBillAmount) || 250;
  const label = (t: { slot: number; points: number }, idx: number) =>
    idx === tiers.length - 1 && t.slot >= 3
      ? `${t.slot}rd+ referral`
      : `${t.slot}${t.slot === 1 ? 'st' : t.slot === 2 ? 'nd' : 'rd'} referral`;
  const ladder = tiers
    .map((t, i) => `<div class="tier"><span>${label(t, i)}</span><strong>${Number(t.points)} pts${i === tiers.length - 1 ? ' each' : ''}</strong></div>`)
    .join('');
  const list = (summary?.referrals || summary?.pendingHold || [])
    .filter((r) => String(r.status || '').toUpperCase() !== 'VOID')
    .map((r) => {
      const st = String(r.status || 'HOLD').toUpperCase();
      const cls = st === 'RELEASED' ? 'ok' : st === 'REVERSED' ? 'bad' : 'hold';
      const shown = st === 'PENDING_HOLD' ? 'HOLD' : st;
      return `<div class="ref-row"><span>${escapeHtml(r.refereeMasked || 'Friend')}</span><span>${Number(r.points) || 0} pts</span><em class="chip ${cls}">${escapeHtml(shown)}</em></div>`;
    })
    .join('');
  return `
    <div class="invite-extra">
      <div class="tier-card">${ladder}<div class="tier-note">Unlimited referrals.</div></div>
      <p class="rule">Valid on friend's first &#8377;${minBill}+ bill or Mall order (excludes C-Cart). Points release after confirmation.</p>
      ${list ? `<div class="ref-list"><div class="ref-title">Your referrals${summary?.successful != null ? ` &middot; ${Number(summary.successful)} released` : ''}</div>${list}</div>` : ''}
    </div>`;
}

interface ReferralInviteContentProps {
  referralCode: string;
  onAction: (rawData: string) => void;
}

export function buildReferralInviteHtml(referralCode: string, summary?: ReferralSummary | null): string {
  const safeCode = referralCode.replace(/[<>&"']/g, '');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    :root {
      color-scheme: dark;
      --foreground: oklch(0.98 0.002 285);
      --primary: oklch(0.98 0.002 285);
      --primary-foreground: oklch(0.13 0.004 285);
      --invite-screen: oklch(0.085 0.003 285);
      --invite-sheet: #17171a;
      --invite-copy: #a1a1aa;
      --invite-row: #212124;
      --invite-dim: rgba(0, 0, 0, 0.62);
      --invite-blue: #3456c9;
      --invite-violet: #3b2fa8;
      --invite-pink: #6a3ba8;
      --invite-emboss: rgba(255, 255, 255, 0.035);
      --invite-shadow: rgba(0, 0, 0, 0.45);
    }

    * {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      -webkit-font-smoothing: antialiased;
      color: var(--foreground);
      overflow: hidden;
      overscroll-behavior: none;
      touch-action: none;
    }

    .invite-sheet {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      overflow: hidden;
      overscroll-behavior: none;
      touch-action: none;
      padding: 10px 20px 14px;
      background: var(--invite-sheet);
    }

    .sheet-handle {
      width: 42px;
      height: 4px;
      flex: 0 0 auto;
      margin: 0 auto 10px;
      border-radius: 999px;
      background: oklch(0.35 0.004 285);
      cursor: pointer;
    }

    .invite-heading {
      flex: 0 0 auto;
      margin: 0;
      font-size: 18px;
      font-weight: 500;
      letter-spacing: -0.2px;
      line-height: 1.25;
      color: var(--foreground);
    }

    .invite-artwork-frame {
      position: relative;
      width: min(100%, 340px);
      min-height: 136px;
      max-height: 152px;
      flex: 0 0 auto;
      margin: 4px 0 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 800px;
    }

    .invite-artwork {
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .ticket-float {
      transform-box: fill-box;
      transform-origin: center;
      animation: ticket-drift 4s cubic-bezier(0.37, 0, 0.63, 1) infinite;
      will-change: transform;
    }

    .glass-card-layer {
      position: absolute;
      top: 10%;
      right: 12%;
      width: 38%;
      aspect-ratio: 1 / 1;
      border-radius: 28%;
      background: linear-gradient(
        145deg,
        rgba(86, 86, 94, 0.20) 0%,
        rgba(58, 58, 66, 0.18) 50%,
        rgba(38, 38, 44, 0.28) 100%
      );
      border: 1.5px solid rgba(255, 255, 255, 0.34);
      box-shadow:
        0 22px 34px rgba(0, 0, 0, 0.5),
        inset 0 0 0 3.5px rgba(255, 255, 255, 0.08),
        inset 0 2px 4px rgba(255, 255, 255, 0.32),
        inset 0 -2px 5px rgba(255, 255, 255, 0.14);
      backdrop-filter: blur(2.5px) saturate(140%) brightness(1.32);
      -webkit-backdrop-filter: blur(2.5px) saturate(140%) brightness(1.32);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: glass-drift 4s cubic-bezier(0.37, 0, 0.63, 1) infinite;
      pointer-events: none;
      will-change: transform;
    }

    .glass-card-layer svg {
      width: 36%;
      height: 36%;
      filter: drop-shadow(0 0 14px rgba(155, 110, 255, 0.48));
    }

    .ticket-body {
      filter: drop-shadow(0 15px 19px var(--invite-shadow));
    }

    .ticket-emboss { pointer-events: none; }

    .invite-terms {
      appearance: none;
      border: 0;
      background: none;
      padding: 0 0 0 4px;
      font: inherit;
      color: #a78bfa;
      text-decoration: underline;
      cursor: pointer;
    }

    .invite-description {
      width: 100%;
      max-width: 320px;
      flex: 0 0 auto;
      margin: 0 0 10px;
      color: var(--invite-copy);
      font-size: 13.5px;
      line-height: 1.35;
      text-align: center;
    }

    .invite-extra { width: 100%; flex: 0 0 auto; margin-bottom: 10px; }
    .tier-card { background: var(--invite-row); border-radius: 16px; padding: 6px 14px; }
    .tier { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13.5px; color: var(--invite-copy); }
    .tier strong { color: var(--foreground); font-weight: 600; }
    .tier-note { font-size: 11.5px; color: var(--invite-copy); padding: 2px 0 4px; }
    .rule { margin: 8px 2px 0; font-size: 12px; line-height: 1.35; color: var(--invite-copy); }
    .ref-list { margin-top: 12px; }
    .ref-title { font-size: 13px; font-weight: 600; margin-bottom: 6px; }
    .ref-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 12px; margin-bottom: 6px; border-radius: 12px; background: var(--invite-row); font-size: 13px; color: var(--invite-copy); }
    .chip { font-style: normal; font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 8px; letter-spacing: 0.4px; }
    .chip.hold { background: rgba(245,158,11,0.16); color: #fbbf24; }
    .chip.ok { background: rgba(16,185,129,0.16); color: #34d399; }
    .chip.bad { background: rgba(239,68,68,0.16); color: #f87171; }
    .invite-count-row {
      width: 100%;
      min-height: 48px;
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 10px;
      padding: 0 16px;
      border-radius: 16px;
      background: var(--invite-row);
      color: var(--invite-copy);
      font-size: 13.5px;
    }

    .invite-count-row span {
      flex: 0 0 auto;
    }

    .invite-count-row strong {
      color: var(--foreground);
      font-weight: 600;
      letter-spacing: 0.2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-align: right;
    }

    .invite-actions {
      width: 100%;
      flex: 0 0 auto;
      display: flex;
      gap: 11px;
    }

    .invite-action {
      width: 50%;
      min-height: 48px;
      border-radius: 999px;
      /* Buttons don't inherit the page font in browsers; match the app's Inter Bold CTAs. */
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.2px;
      border: 1px solid transparent;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: opacity 0.15s ease;
    }

    .invite-action:active {
      opacity: 0.8;
    }

    .invite-action-copy {
      border-color: rgba(255, 255, 255, 0.12);
      background: #27272a;
      color: #ffffff;
    }

    .invite-action-share {
      background: #ffffff;
      color: #111113;
    }

    @keyframes ticket-drift {
      0%, 100% {
        transform: translate(6px, -6px) rotate(1.5deg);
      }
      50% {
        transform: translate(-10px, 10px) rotate(-4deg);
      }
    }

    @keyframes glass-drift {
      0%, 100% {
        transform: translate3d(-18px, 12px, 0) rotateZ(2deg) rotateX(4deg) rotateY(-6deg);
      }
      50% {
        transform: translate3d(16px, -14px, 0) rotateZ(10deg) rotateX(-5deg) rotateY(7deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
      }
    }
  </style>
</head>
<body>
  <section class="invite-sheet" aria-labelledby="invite-sheet-title">
    <div class="sheet-handle" onclick="sendAction('close')" aria-hidden="true"></div>
    <h1 class="invite-heading" id="invite-sheet-title">Refer &amp; Earn</h1>
    <div class="invite-artwork-frame">
      <svg
        aria-label="A luminous blue and violet invite ticket beneath a floating glass ticket tile"
        class="invite-artwork"
        role="img"
        viewBox="0 0 420 290"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="cikka-ticket-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--invite-blue)" />
            <stop offset="55%" stop-color="var(--invite-violet)" />
            <stop offset="100%" stop-color="var(--invite-pink)" />
          </linearGradient>
          <pattern
            height="42"
            id="cikka-emboss-pattern"
            patternTransform="rotate(-22)"
            patternUnits="userSpaceOnUse"
            width="48"
          >
            <g fill="none" stroke="var(--invite-emboss)" stroke-width="1.1">
              <g transform="translate(16 15)">
                <circle cx="-6" cy="-2" r="3.3" />
                <circle cx="0" cy="-6" r="3.3" />
                <circle cx="6" cy="-2" r="3.3" />
                <circle cx="-3" cy="5" r="3.3" />
                <circle cx="3" cy="5" r="3.3" />
                <circle cx="0" cy="12" r="3.3" />
              </g>
              <g transform="translate(40 37)">
                <circle cx="-6" cy="-2" r="3.3" />
                <circle cx="0" cy="-6" r="3.3" />
                <circle cx="6" cy="-2" r="3.3" />
                <circle cx="-3" cy="5" r="3.3" />
                <circle cx="3" cy="5" r="3.3" />
                <circle cx="0" cy="12" r="3.3" />
              </g>
            </g>
          </pattern>
          <linearGradient id="cikka-logo-wing" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="35%" stop-color="#f4f0fa" />
            <stop offset="70%" stop-color="#e2d7f2" />
            <stop offset="100%" stop-color="#cfbde9" />
          </linearGradient>
          <linearGradient id="cikka-logo-body" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#e9d5ff" />
            <stop offset="50%" stop-color="#ddd6fe" />
            <stop offset="100%" stop-color="#bda4e1" />
          </linearGradient>
          <linearGradient id="cikka-logo-dot" x1="20%" y1="20%" x2="80%" y2="80%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="100%" stop-color="#ddd6fe" />
          </linearGradient>
        </defs>

        <g class="ticket-float">
          <g transform="translate(30 34) scale(1.18) rotate(-8 120 115)">
            <path
              class="ticket-body"
              d="M 52 21 H 126 C 127 36 149 36 150 21 H 190 C 210 21 224 35 224 55 V 177 C 224 197 210 211 190 211 H 150 C 149 196 127 196 126 211 H 52 C 32 211 18 197 18 177 V 55 C 18 35 32 21 52 21 Z"
              fill="url(#cikka-ticket-gradient)"
              stroke="rgba(255, 255, 255, 0.14)"
              stroke-width="0.8"
            />
            <path
              class="ticket-emboss"
              d="M 52 21 H 126 C 127 36 149 36 150 21 H 190 C 210 21 224 35 224 55 V 177 C 224 197 210 211 190 211 H 150 C 149 196 127 196 126 211 H 52 C 32 211 18 197 18 177 V 55 C 18 35 32 21 52 21 Z"
              fill="url(#cikka-emboss-pattern)"
            />
            <g transform="translate(53 48) scale(0.27)" style="filter: drop-shadow(0 3px 10px rgba(10, 6, 32, 0.55));">
              <polygon points="285,106 413,106 289,241 223,241 223,173" fill="url(#cikka-logo-wing)" />
              <polygon points="89,242 222,242 299,319 299,385 232,385" fill="url(#cikka-logo-body)" />
              <circle cx="166" cy="192" r="28.5" fill="url(#cikka-logo-dot)" />
            </g>
          </g>
        </g>
      </svg>
      <div class="glass-card-layer" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wa-glass-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="rgba(255, 255, 255, 0.95)" />
              <stop offset="50%" stop-color="rgba(255, 255, 255, 0.72)" />
              <stop offset="100%" stop-color="rgba(235, 230, 255, 0.48)" />
            </linearGradient>
          </defs>
          <path
            d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.04 20.15C10.56 20.15 9.11 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.8 7.37 7.5 3.67 12.04 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15ZM16.56 14.37C16.31 14.25 15.09 13.65 14.86 13.56C14.63 13.48 14.47 13.44 14.3 13.68C14.14 13.93 13.65 14.5 13.5 14.67C13.35 14.83 13.2 14.85 12.95 14.73C12.7 14.6 11.91 14.34 10.97 13.5C10.24 12.85 9.74 12.05 9.6 11.8C9.45 11.55 9.58 11.42 9.71 11.3C9.82 11.18 9.96 11 10.08 10.86C10.2 10.72 10.25 10.62 10.33 10.45C10.41 10.29 10.37 10.15 10.31 10.02C10.25 9.9 9.76 8.7 9.56 8.2C9.36 7.72 9.16 7.78 9.01 7.78L8.54 7.77C8.38 7.77 8.11 7.83 7.88 8.08C7.66 8.33 7.02 8.93 7.02 10.15C7.02 11.37 7.91 12.54 8.03 12.71C8.16 12.87 9.78 15.37 12.26 16.44C12.85 16.7 13.31 16.85 13.67 16.97C14.26 17.15 14.8 17.13 15.22 17.06C15.7 16.99 16.69 16.46 16.9 15.88C17.1 15.3 17.1 14.81 17.04 14.71C16.98 14.6 16.81 14.5 16.56 14.37Z"
            fill="url(#wa-glass-fill)"
            stroke="rgba(255, 255, 255, 0.9)"
            stroke-width="0.35"
          />
        </svg>
      </div>
    </div>
    <p class="invite-description">
      Invite friends with your link and earn CI Points on their first bill or Mall order.
    </p>
    ${buildSummaryHtml(summary)}
    <div class="invite-count-row">
      <span>Your Referral Link</span>
      <strong>cikka.club/invite-${safeCode}</strong>
    </div>
    <div class="invite-actions">
      <button class="invite-action invite-action-copy" type="button" onclick="sendAction('copy')">
        Copy invite
      </button>
      <button class="invite-action invite-action-share" type="button" onclick="sendAction('share')">
        Share
      </button>
    </div>
  </section>
  <script>
    function sendAction(type) {
      var payload = JSON.stringify({ type: type });
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(payload);
      }
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*');
      }
    }
  </script>
</body>
</html>`;
}

export const ReferralInviteContent: React.FC<ReferralInviteContentProps> = ({
  referralCode,
  onAction,
}) => {
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  useEffect(() => {
    let alive = true;
    apiRequest<{ success?: boolean } & ReferralSummary>('/referral/summary', { timeoutMs: 8000 })
      .then((res) => {
        if (alive && res && (res.success === undefined || res.success)) setSummary(res);
      })
      .catch(() => { /* endpoint optional: the static ladder still renders */ });
    return () => {
      alive = false;
    };
  }, []);
  const html = useMemo(() => buildReferralInviteHtml(referralCode, summary), [referralCode, summary]);

  if (Platform.OS === 'web') {
    return (
      <iframe
        srcDoc={html}
        title="Refer & Earn"
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          backgroundColor: 'transparent',
          borderRadius: 30,
        }}
      />
    );
  }

  return (
    <WebView
      originWhitelist={['*']}
      source={{ html }}
      onMessage={(event: WebViewMessageEvent) => onAction(event.nativeEvent.data)}
      style={styles.webview}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
      androidLayerType="hardware"
    />
  );
};

const styles = StyleSheet.create({
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
