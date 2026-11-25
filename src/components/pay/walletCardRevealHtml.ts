// Pure GPU-compositor CSS @keyframes version of the wallet card reveal animation (zero GSAP JS overhead, 60fps on all devices)
const WALLET_CARD_REVEAL_HTML_SOURCE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Wallet Card Reveal</title>
  <style>
    :root {
      --stage: oklch(0.16 0.005 260);
      --sheet: oklch(1 0 0);
      --sheet-close: oklch(0.94 0.004 260);
      --sheet-close-fg: oklch(0.45 0.01 260);
      --title: oklch(0.55 0.005 260);
      --cta: oklch(0.955 0.006 270);
      --cta-fg: oklch(0.18 0.005 260);
      --folder-out: linear-gradient(180deg, oklch(0.965 0.003 260), oklch(0.93 0.004 260));
      --folder-rainbow: linear-gradient(160deg, oklch(0.72 0.17 135) 0%, oklch(0.86 0.15 95) 22%, oklch(0.97 0.02 90) 42%, oklch(0.83 0.08 240) 70%, oklch(0.65 0.14 290) 100%);
      --folder-rainbow-low: linear-gradient(170deg, oklch(0.8 0.15 70) 0%, oklch(0.72 0.17 35) 35%, oklch(0.63 0.2 0) 65%, oklch(0.6 0.16 300) 100%);
      --card-ti: linear-gradient(135deg, oklch(0.985 0.002 260) 0%, oklch(0.94 0.004 260) 55%, oklch(0.97 0.003 260) 100%);
      --chip: linear-gradient(135deg, oklch(0.9 0.005 260), oklch(0.72 0.008 260) 50%, oklch(0.88 0.005 260));
      --shadow-card: 0 18px 40px -16px oklch(0 0 0 / 0.28), 0 2px 6px oklch(0 0 0 / 0.08);
    }

    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .wallet-stage { background: var(--stage); }
    .wallet-sheet { background: var(--sheet); }
    .folder-out { background: var(--folder-out); }
    .folder-rainbow { background: var(--folder-rainbow); }
    .folder-rainbow-low { background: var(--folder-rainbow-low); }
    .card-ti { background: var(--card-ti); box-shadow: var(--shadow-card), inset 0 0 0 1px oklch(0.88 0.004 260); }
    .chip { background: var(--chip); }
    .sheet-close { background: var(--sheet-close); color: var(--sheet-close-fg); }
    .sheet-title { color: var(--title); }
    .sheet-cta { background: var(--cta); color: var(--cta-fg); }
    .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
    .preserve-3d { transform-style: preserve-3d; -webkit-transform-style: preserve-3d; }
    .sheet-heading { color: oklch(0.18 0.005 260); }

    .reveal-root {
      position: relative;
      flex-shrink: 0;
      width: min(520px, 92vw);
      height: 500px;
      user-select: none;
      -webkit-user-select: none;
      overflow: visible;
      transform-origin: center center;
      -webkit-transform-origin: center center;
    }

    .title {
      position: absolute;
      top: 36px;
      left: 0;
      width: 100%;
      text-align: center;
      font-size: 34px;
      letter-spacing: -0.025em;
      font-weight: 400;
      line-height: 1.15;
      margin: 0;
      opacity: 0;
      transform: translate3d(0, 12px, 0);
      will-change: transform, opacity;
      animation: animTitle 4.1s linear forwards;
    }

    .perspective-wrap {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      perspective: 1200px;
      -webkit-perspective: 1200px;
    }

    .folder {
      position: relative;
      width: 250px;
      height: 290px;
      transform: translate3d(0, 10px, 0) scale(1.28) rotateX(18deg);
      will-change: transform;
      animation: animFolder 4.1s linear forwards;
    }

    .folder-body {
      position: absolute;
      inset: 0;
      will-change: transform, opacity;
      animation: animFolderBody 4.1s linear forwards;
    }

    .folder-bottom {
      position: absolute;
      left: 0;
      top: 145px;
      width: 250px;
      height: 145px;
      border-bottom-left-radius: 14px;
      border-bottom-right-radius: 14px;
      overflow: hidden;
    }

    .folder-activate-text {
      position: absolute;
      left: 24px;
      right: 24px;
      top: 54px;
      text-align: center;
      font-size: 6px;
      font-weight: 600;
      color: oklch(1 0 0 / 0.85);
      line-height: 1.25;
    }

    .folder-activate-sub {
      font-weight: 400;
      opacity: 0.8;
    }

    .folder-hold-circle {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      bottom: 16px;
      width: 24px;
      height: 24px;
      border-radius: 9999px;
      border: 1px solid oklch(1 0 0 / 0.8);
      display: grid;
      place-items: center;
    }

    .folder-hold-inner {
      width: 12px;
      height: 14px;
      border-radius: 3px;
      border: 1px solid oklch(1 0 0 / 0.8);
    }

    .flap {
      position: absolute;
      left: 0;
      top: 0;
      width: 250px;
      height: 145px;
      transform-origin: 50% 100%;
      -webkit-transform-origin: 50% 100%;
      transform: rotateX(-180deg);
      will-change: transform;
      animation: animFlap 4.1s linear forwards;
    }

    .flap-inner {
      position: absolute;
      inset: 0;
      border-top-left-radius: 14px;
      border-top-right-radius: 14px;
      box-shadow: inset 0 -2px 0 oklch(1 0 0 / 0.9);
    }

    .flap-outer {
      position: absolute;
      inset: 0;
      border-bottom-left-radius: 14px;
      border-bottom-right-radius: 14px;
      display: grid;
      place-items: center;
      transform: rotateX(180deg);
      -webkit-transform: rotateX(180deg);
      box-shadow: 0 10px 30px -15px oklch(0 0 0 / 0.25);
    }

    .card-slot {
      position: absolute;
      left: 50%;
      top: 151px;
      margin-left: -105px;
      opacity: 0;
      transform: translate3d(0, 0, 1px) scale(0.9);
      will-change: transform, opacity;
      animation: animCardSlot 4.1s linear forwards;
    }

    .card-el {
      position: relative;
      width: 210px;
      height: 132px;
      border-radius: 14px;
      overflow: hidden;
      transform: translateZ(0);
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
    }

    .card-sheen {
      position: absolute;
      inset: 0;
      opacity: 0.6;
      background: radial-gradient(120% 80% at 20% 0%, oklch(1 0 0 / 0.9), transparent 60%);
    }

    .card-holder {
      position: absolute;
      left: 22px;
      top: 86px;
      font-size: 9px;
      font-weight: 500;
      letter-spacing: 0.025em;
    }

    .chip {
      position: absolute;
      right: 22px;
      top: 72px;
      width: 32px;
      height: 24px;
      border-radius: 5px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 2px;
      padding: 3px;
    }

    .chip-cell {
      border-radius: 3px;
      border: 1px solid oklch(0.6 0.006 260 / 0.5);
    }

    .pocket-front {
      position: absolute;
      left: 0;
      top: 237px;
      width: 250px;
      height: 1px;
      background: oklch(1 0 0 / 0.9);
      will-change: opacity;
      animation: animPocketFront 4.1s linear forwards;
    }

    .cta {
      position: absolute;
      left: 50%;
      margin-left: -80px;
      width: 160px;
      bottom: 40px;
      height: 46px;
      border-radius: 9999px;
      display: grid;
      place-items: center;
      font-size: 16px;
      font-weight: 600;
      border: none;
      cursor: pointer;
      outline: none;
      opacity: 0;
      transform: translate3d(0, 12px, 0);
      will-change: transform, opacity;
      animation: animCta 4.1s linear forwards;
    }

    .cta-text {
      opacity: 0.35;
      will-change: opacity;
      animation: animCtaText 4.1s linear forwards;
    }

    .cta:active {
      transform: scale(0.97);
    }

    /* ── GPU Compositor Keyframes (4.1s timeline, 100% off JS thread) ── */
    @keyframes animFolder {
      0%, 7.3% {
        transform: translate3d(0, 10px, 0) scale(1.28) rotateX(18deg);
        animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
      }
      34.1% {
        transform: translate3d(0, 0, 0) scale(1) rotateX(0deg);
        animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
      }
      61%, 100% {
        transform: translate3d(0, 14px, 0) scale(0.82) rotateX(0deg);
      }
    }

    @keyframes animFlap {
      0%, 8.5% {
        transform: rotateX(-180deg);
        animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
      }
      37.8%, 100% {
        transform: rotateX(0deg);
      }
    }

    @keyframes animCardSlot {
      0%, 18.3% {
        opacity: 0;
        transform: translate3d(0, 0, 1px) scale(0.9);
        animation-timing-function: linear;
      }
      24.4%, 51.2% {
        opacity: 1;
        transform: translate3d(0, 0, 1px) scale(0.9);
        animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
      }
      72% {
        opacity: 1;
        transform: translate3d(0, -60px, 1px) scale(1.1);
        animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
      }
      93.9%, 100% {
        opacity: 1;
        transform: translate3d(0, -100px, 1px) scale(2);
      }
    }

    @keyframes animPocketFront {
      0%, 52.4% { opacity: 1; }
      59.8%, 100% { opacity: 0; }
    }

    @keyframes animFolderBody {
      0%, 72% {
        opacity: 1;
        transform: scale(1);
        animation-timing-function: cubic-bezier(0.42, 0, 1, 1);
      }
      89%, 100% {
        opacity: 0;
        transform: scale(0.9);
      }
    }

    @keyframes animTitle {
      0%, 36.6% {
        opacity: 0;
        transform: translate3d(0, 12px, 0);
        animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
      }
      56.1%, 100% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
    }

    @keyframes animCta {
      0%, 39% {
        opacity: 0;
        transform: translate3d(0, 12px, 0);
        animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
      }
      58.5%, 100% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
    }

    @keyframes animCtaText {
      0%, 85.4% { opacity: 0.35; }
      100% { opacity: 1; }
    }
  </style>
</head>
<body>
  <div class="reveal-root">
    <h2 class="title sheet-heading">Your card is ready</h2>

    <div class="perspective-wrap">
      <div class="folder preserve-3d">
        <div class="folder-body preserve-3d">
          <!-- bottom panel -->
          <div class="folder-rainbow-low folder-bottom">
            <div class="folder-activate-text">
              Activate Your Card<br /><span class="folder-activate-sub">Hold iPhone and hold here</span>
            </div>
            <div class="folder-hold-circle">
              <div class="folder-hold-inner"></div>
            </div>
          </div>
          <!-- flap hinged on the fold line -->
          <div class="flap preserve-3d">
            <div class="folder-rainbow backface-hidden flap-inner"></div>
            <div class="folder-out backface-hidden flap-outer"></div>
          </div>
        </div>
        <!-- card sitting in pocket -->
        <div class="card-slot">
          <div class="card-ti card-el">
            <div class="card-sheen"></div>
            <div class="sheet-title card-holder">Ian Zelbo</div>
            <div class="chip">
              <div class="chip-cell"></div>
              <div class="chip-cell"></div>
              <div class="chip-cell"></div>
              <div class="chip-cell"></div>
            </div>
          </div>
        </div>
        <div class="pocket-front"></div>
      </div>
    </div>

    <button id="wallet-cta-btn" type="button" class="cta sheet-cta">
      <span class="cta-text">Got it</span>
    </button>
  </div>

  <script>
    (function () {
      function postMsg(type) {
        var payload = JSON.stringify({ type: type });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(payload);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(payload, '*');
        }
      }

      function applyResponsiveScale() {
        var root = document.querySelector('.reveal-root');
        if (!root) return;
        var vw = window.innerWidth || 360;
        var vh = window.innerHeight || 260;
        var scale = Math.min(1, Math.max(0.35, Math.min((vh - 4) / 500, (vw - 12) / 370)));
        root.style.transform = 'scale(' + scale + ') translateZ(0)';
      }

      document.getElementById('wallet-cta-btn').addEventListener('click', function () {
        postMsg('GOT_IT_CLICKED');
      });

      window.addEventListener('resize', applyResponsiveScale);
      applyResponsiveScale();

      setTimeout(function () {
        postMsg('ANIMATION_COMPLETE');
      }, 4100);
    })();
  </script>
</body>
</html>`;

export const WALLET_CARD_REVEAL_HTML: string = WALLET_CARD_REVEAL_HTML_SOURCE;
