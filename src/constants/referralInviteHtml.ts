/**
 * Self-contained HTML/CSS/SVG for the Referrals & Earn popup animation,
 * preserved verbatim from frame-matched-motion (InviteArtwork + invite-sheet).
 */
export function buildReferralInviteHtml(referralCode: string): string {
  const safeCode = referralCode.replace(/[<>&"']/g, '');

  return `<!DOCTYPE html>
<html lang="en">
<head>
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
      --invite-blue: #4669f2;
      --invite-violet: #6f64ee;
      --invite-pink: #be86f6;
      --invite-emboss: rgba(255, 255, 255, 0.045);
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
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif;
      color: var(--foreground);
      overflow: hidden;
    }

    .invite-sheet {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 10px 20px 18px;
      border: 1px solid oklch(0.28 0.004 285 / 48%);
      border-radius: 30px;
      background: var(--invite-sheet);
      box-shadow: 0 -12px 50px var(--invite-shadow);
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
      min-height: 190px;
      max-height: 265px;
      flex: 1 1 auto;
      margin: 2px 0 4px;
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
      animation: ticket-drift 4.6s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }

    .glass-card-layer {
      position: absolute;
      top: 9%;
      right: 10%;
      width: 45%;
      aspect-ratio: 1 / 1;
      border-radius: 26%;
      background: linear-gradient(
        145deg,
        rgba(255, 255, 255, 0.14) 0%,
        rgba(255, 255, 255, 0.05) 48%,
        rgba(255, 255, 255, 0.09) 100%
      );
      border: 1px solid rgba(255, 255, 255, 0.22);
      box-shadow:
        0 20px 32px rgba(0, 0, 0, 0.45),
        inset 0 1px 1.5px rgba(255, 255, 255, 0.28),
        inset 0 -1px 1px rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(10px) saturate(145%);
      -webkit-backdrop-filter: blur(10px) saturate(145%);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: glass-drift 4.6s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
      pointer-events: none;
      will-change: transform;
    }

    .glass-card-layer svg {
      width: 34%;
      height: 34%;
    }

    .ticket-body {
      filter: drop-shadow(0 15px 19px var(--invite-shadow));
    }

    .ticket-emboss { pointer-events: none; }

    .ticket-seal {
      fill: rgba(255, 255, 255, 0.07);
    }

    .ticket-seal-outline {
      fill: none;
      stroke: rgba(255, 255, 255, 0.09);
      stroke-width: 1.1px;
    }

    .glass-float {
      transform-box: fill-box;
      transform-origin: center;
      animation: glass-drift 4s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
    }

    .glass-tile {
      stroke: var(--invite-glass-edge);
      stroke-width: 1.4px;
      filter: drop-shadow(0 18px 23px var(--invite-shadow));
    }

    .glass-highlight {
      opacity: 0.82;
    }

    .glass-edge {
      fill: none;
      stroke: oklch(0.99 0.005 285 / 17%);
      stroke-width: 1px;
    }

    .ticket-glyph {
      fill: none;
      stroke: oklch(0.99 0.004 285);
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 5px;
    }

    .ticket-glyph-dot {
      fill: oklch(0.99 0.004 285);
    }

    .invite-description {
      width: 100%;
      max-width: 340px;
      flex: 0 0 auto;
      margin: 0 0 14px;
      color: var(--invite-copy);
      font-size: 14px;
      line-height: 1.35;
      text-align: center;
    }

    .invite-count-row {
      width: 100%;
      min-height: 56px;
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
      padding: 0 20px;
      border-radius: 18px;
      background: var(--invite-row);
      color: var(--invite-copy);
      font-size: 14px;
    }

    .invite-count-row strong {
      color: var(--foreground);
      font-weight: 600;
      letter-spacing: 0.6px;
    }

    .invite-actions {
      width: 100%;
      flex: 0 0 auto;
      display: flex;
      gap: 11px;
    }

    .invite-action {
      width: 50%;
      min-height: 54px;
      border-radius: 999px;
      font-size: 15px;
      font-weight: 500;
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
        transform: translate(0px, 0px) rotate(0deg);
      }
      50% {
        transform: translate(6px, -8px) rotate(2.5deg);
      }
    }

    @keyframes glass-drift {
      0%, 100% {
        transform: translate3d(-14px, 8px, 0) rotateZ(4deg) rotateX(4deg) rotateY(-6deg);
      }
      50% {
        transform: translate3d(10px, -10px, 0) rotateZ(9deg) rotateX(-4deg) rotateY(6deg);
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
        viewBox="0 0 420 330"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="cikka-ticket-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--invite-blue)" />
            <stop offset="55%" stop-color="var(--invite-violet)" />
            <stop offset="100%" stop-color="var(--invite-pink)" />
          </linearGradient>
          <linearGradient id="cikka-glass-gradient" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="var(--invite-glass)" />
            <stop offset="45%" stop-color="oklch(0.57 0.008 285 / 30%)" />
            <stop offset="100%" stop-color="oklch(0.34 0.008 285 / 43%)" />
          </linearGradient>
          <linearGradient id="cikka-glass-shine" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="oklch(0.99 0.005 285 / 22%)" />
            <stop offset="43%" stop-color="oklch(0.99 0.005 285 / 3%)" />
            <stop offset="100%" stop-color="oklch(0.99 0.005 285 / 0%)" />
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
          <clipPath id="cikka-ticket-clip">
            <path d="M 39 21 H 111 C 112 38 137 38 138 21 H 203 C 216 21 224 29 224 42 V 111 C 207 112 207 136 224 137 V 190 C 224 203 216 211 203 211 H 139 C 137 194 112 194 111 211 H 39 C 26 211 18 203 18 190 V 43 C 18 30 26 21 39 21 Z" />
          </clipPath>
        </defs>

        <g class="ticket-float">
          <g transform="translate(24 92) rotate(-5 120 115)">
            <path class="ticket-body" d="M 39 21 H 111 C 112 38 137 38 138 21 H 203 C 216 21 224 29 224 42 V 111 C 207 112 207 136 224 137 V 190 C 224 203 216 211 203 211 H 139 C 137 194 112 194 111 211 H 39 C 26 211 18 203 18 190 V 43 C 18 30 26 21 39 21 Z" fill="url(#cikka-ticket-gradient)" />
            <path class="ticket-emboss" d="M 39 21 H 111 C 112 38 137 38 138 21 H 203 C 216 21 224 29 224 42 V 111 C 207 112 207 136 224 137 V 190 C 224 203 216 211 203 211 H 139 C 137 194 112 194 111 211 H 39 C 26 211 18 203 18 190 V 43 C 18 30 26 21 39 21 Z" fill="url(#cikka-emboss-pattern)" />
            <g clip-path="url(#cikka-ticket-clip)">
              <g class="ticket-seal" transform="translate(99 105)">
                <circle cx="0" cy="0" r="8" />
                <circle cx="15" cy="0" r="8" />
                <circle cx="30" cy="0" r="8" />
                <circle cx="7.5" cy="13" r="8" />
                <circle cx="22.5" cy="13" r="8" />
                <circle cx="15" cy="26" r="8" />
              </g>
              <path
                class="ticket-seal-outline"
                d="M 39 43 C 81 57 84 78 120 86 C 151 94 174 111 205 106 M 30 161 C 72 146 99 154 129 168 C 159 181 188 176 215 160"
              />
            </g>
          </g>
        </g>

        </g>
      </svg>
      <div class="glass-card-layer" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M4 5.5h16v4a2.5 2.5 0 0 0 0 5v4H4v-4a2.5 2.5 0 0 0 0-5v-4Z"
            stroke="oklch(0.99 0.004 285)"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <circle cx="14" cy="9" r="0.9" fill="oklch(0.99 0.004 285)" />
          <circle cx="14" cy="12" r="0.9" fill="oklch(0.99 0.004 285)" />
          <circle cx="14" cy="15" r="0.9" fill="oklch(0.99 0.004 285)" />
        </svg>
      </div>
    </div>
    <p class="invite-description">
      Share your VIP code with friends. You both earn 500 CI Points on their first bill pay.
    </p>
    <div class="invite-count-row">
      <span>Your VIP Code</span>
      <strong>${safeCode}</strong>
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
