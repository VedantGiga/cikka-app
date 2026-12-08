/**
 * Standalone Screen 4: Profile Verified (NSDL & Bureau Authenticated)
 *
 * Features:
 * - Exact procedural Web Audio API sound synthesis for sequential telemetry checkmarks.
 * - Floating 3D glass Cikka insignia pod with specular sheen sweep.
 * - Progressive 3-step telemetry verification checklist with spinners and checkmarks.
 * - Luxury primary CTA button with text: "Continue" (replaces previous "Enter Cikka Club").
 * - Pure obsidian black background (#09090b).
 */
export function getAuthProfileVerifiedHtml(topInset = 44, bottomInset = 34, isFailed = false): string {
  const safeTop = Math.max(topInset, 24);
  const safeBottom = Math.max(bottomInset, 16);
  const badgeText = isFailed ? 'Verification Failed' : 'NSDL &amp; Bureau Authenticated';
  const headerTitle = isFailed ? 'Could not verify profile' : 'Profile verified';
  const step3Text = isFailed ? 'Invalid credentials or bureau mismatch' : 'User verified';
  const ctaText = isFailed ? 'Try Again' : 'Continue';
  const badgeDotColor = isFailed ? '#ef4444' : '#ffffff';
  const actionType = isFailed ? 'RETRY' : 'CONTINUE';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Cikka · Profile Verified</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: 'Inter', sans-serif;
      user-select: none;
      -webkit-user-select: none;
      -webkit-tap-highlight-color: transparent;
    }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #09090b !important;
      background-color: #09090b !important;
      color: #ffffff;
      position: relative;
    }

    .screen-wrapper {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: ${safeTop + 16}px 24px ${safeBottom + 20}px 24px;
      position: absolute;
      inset: 0;
      box-sizing: border-box;
      background: #09090b;
    }

    /* Top Header */
    .header-area {
      text-align: center;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .nsdl-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 12px;
      font-weight: 500;
      color: #ffffff;
      margin-bottom: 8px;
      letter-spacing: 0.02em;
    }
    .badge-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 0 8px rgba(255, 255, 255, 0.6);
    }
    .title {
      font-size: 27px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.025em;
      line-height: 1.22;
      text-align: center;
    }

    /* Centerpiece */
    .centerpiece-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      margin: auto 0;
      width: 100%;
      position: relative;
      z-index: 2;
    }

    /* Floating 3D Glass Emblem */
    .emblem-perspective-wrap {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 36px;
      perspective: 1000px;
      -webkit-perspective: 1000px;
    }

    @keyframes cikkaFloat {
      0%, 100% {
        transform: translateY(0px) rotateY(0deg) rotateX(0deg);
      }
      25% {
        transform: translateY(-7px) rotateY(16deg) rotateX(4deg);
      }
      50% {
        transform: translateY(0px) rotateY(0deg) rotateX(0deg);
      }
      75% {
        transform: translateY(7px) rotateY(-16deg) rotateX(-4deg);
      }
    }

    @keyframes sheenSweep {
      0% {
        transform: translateX(-180%) rotate(45deg);
      }
      100% {
        transform: translateX(180%) rotate(45deg);
      }
    }

    .cikka-glass-pod {
      position: relative;
      width: 96px;
      height: 96px;
      border-radius: 26px;
      background: rgba(18, 18, 22, 0.90);
      border: 1px solid rgba(255, 255, 255, 0.40);
      box-shadow: 0 0 25px rgba(221, 214, 254, 0.18), 0 0 10px rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      transform-style: preserve-3d;
      -webkit-transform-style: preserve-3d;
      animation: cikkaFloat 4.2s infinite ease-in-out;
      will-change: transform;
    }

    .cikka-sheen {
      position: absolute;
      inset: -100%;
      background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.28) 50%, transparent 100%);
      pointer-events: none;
      animation: sheenSweep 2.8s infinite ease-in-out;
      will-change: transform;
    }

    .cikka-svg {
      width: 67px;
      height: 67px;
      filter: drop-shadow(0 4px 16px rgba(255, 255, 255, 0.15));
      -webkit-filter: drop-shadow(0 4px 16px rgba(255, 255, 255, 0.15));
      display: block;
      z-index: 2;
    }

    /* Live Telemetry Stream */
    .telemetry-card {
      width: fit-content;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 14px;
      font-size: 13.5px;
    }
    .telemetry-row {
      display: flex;
      align-items: center;
      gap: 10px;
      letter-spacing: 0.02em;
      color: rgba(255, 255, 255, 0.4);
      font-weight: 500;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), color 0.3s ease;
    }
    .telemetry-row.active {
      opacity: 1;
      transform: translateY(0);
      color: #ffffff;
    }
    .telemetry-row.done {
      opacity: 1;
      transform: translateY(0);
      color: #ffffff;
    }
    .telemetry-icon-box {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      position: relative;
    }
    .telemetry-spinner {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid rgba(221, 214, 254, 0.3);
      border-top-color: #c084fc;
      animation: telSpin 0.75s linear infinite;
    }
    @keyframes telSpin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .check-icon {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #ffffff;
      display: none;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: none;
      animation: checkPop 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes checkPop {
      0% { transform: scale(0.4); opacity: 0; }
      70% { transform: scale(1.2); }
      100% { transform: scale(1); opacity: 1; }
    }
    .telemetry-row.done .telemetry-spinner {
      display: none;
    }
    .telemetry-row.done .check-icon {
      display: flex;
    }
    .check-icon svg {
      width: 10px;
      height: 10px;
    }

    /* Bottom Area with Continue Button */
    .bottom-area {
      width: 100%;
      flex-shrink: 0;
    }
    .continue-btn {
      width: 100%;
      height: 52px;
      border-radius: 16px;
      background: #ffffff;
      color: #000000;
      font-size: 15px;
      font-weight: 700;
      border: none;
      outline: none;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: none;
      cursor: pointer;
      opacity: 0.45;
      transform: scale(0.98);
      pointer-events: none;
      transition: transform 0.25s ease, background-color 0.15s ease, opacity 0.4s ease;
    }
    .continue-btn.unlocked {
      opacity: 1;
      transform: scale(1);
      pointer-events: auto;
      box-shadow: none;
    }
    .continue-btn:active {
      transform: scale(0.98);
      background: #f4f4f5;
    }
    .continue-btn svg {
      width: 18px;
      height: 18px;
    }

    /* Tablet / iPad / Laptop responsive scaling (phones remain completely untouched) */
    @media (min-width: 560px) and (min-height: 560px) {
      .screen-wrapper {
        padding: ${safeTop + 36}px 40px ${Math.max(safeBottom + 44, 72)}px 40px;
      }
      .centerpiece-area {
        flex: 1;
        min-height: 0;
        margin: 0;
      }
      .nsdl-badge {
        font-size: 18px;
        gap: 10px;
        margin-bottom: 14px;
      }
      .badge-dot {
        width: 11px;
        height: 11px;
      }
      .title {
        font-size: 48px;
        font-weight: 800;
        line-height: 1.15;
      }
      .emblem-perspective-wrap {
        margin-bottom: 52px;
      }
      .cikka-glass-pod {
        width: 148px;
        height: 148px;
        border-radius: 38px;
      }
      .cikka-svg {
        width: 102px;
        height: 102px;
      }
      .telemetry-card {
        gap: 22px;
        font-size: 20px;
      }
      .telemetry-row {
        gap: 14px;
      }
      .telemetry-icon-box {
        width: 24px;
        height: 24px;
      }
      .telemetry-spinner {
        width: 20px;
        height: 20px;
        border-width: 2.5px;
      }
      .check-icon {
        width: 24px;
        height: 24px;
      }
      .check-icon svg {
        width: 13px;
        height: 13px;
      }
      .bottom-area {
        display: flex;
        justify-content: center;
        padding-bottom: 8px;
      }
      .continue-btn {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        max-width: 480px;
        margin: 0 auto;
        height: 64px;
        border-radius: 22px;
        font-size: 19px;
        font-weight: 700;
        background: #ffffff;
        color: #000000;
        gap: 10px;
      }
      .continue-btn svg {
        width: 22px;
        height: 22px;
      }
    }

    @media (min-width: 560px) and (min-height: 560px) and (max-height: 849px) {
      .screen-wrapper {
        padding: ${safeTop + 20}px 40px ${Math.max(safeBottom + 32, 56)}px 40px;
      }
      .title {
        font-size: 42px;
        font-weight: 800;
      }
      .emblem-perspective-wrap {
        margin-bottom: 34px;
      }
      .cikka-glass-pod {
        width: 126px;
        height: 126px;
        border-radius: 34px;
      }
      .cikka-svg {
        width: 88px;
        height: 88px;
      }
      .telemetry-card {
        gap: 18px;
        font-size: 18px;
      }
      .continue-btn {
        height: 60px;
        border-radius: 20px;
        font-size: 17px;
      }
      .continue-btn svg {
        width: 20px;
        height: 20px;
      }
    }
  </style>
</head>
<body>

  <div class="screen-wrapper" id="auth-screen-4">
    <!-- Top Header Area -->
    <div class="header-area">
      <div class="nsdl-badge" id="s4-header-badge">
        <span class="badge-dot" id="s4-badge-dot" style="background: ${badgeDotColor}; box-shadow: 0 0 8px ${badgeDotColor};"></span>
        <span id="s4-badge-text">${badgeText}</span>
      </div>
      <h1 class="title" id="s4-header-title">${headerTitle}</h1>
    </div>

    <!-- Centerpiece: Floating Glass Cikka Insignia -->
    <div class="centerpiece-area">
      <div class="emblem-perspective-wrap">
        <div class="cikka-glass-pod" id="cikka-glass-pod">
          <div class="cikka-sheen"></div>
          <svg class="cikka-svg" id="cikka-insignia-svg" viewBox="0 0 500 500" fill="none">
            <defs>
              <linearGradient id="cikkaWingGrad" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="35%" stop-color="#f4f0fa"/>
                <stop offset="70%" stop-color="#e2d7f2"/>
                <stop offset="100%" stop-color="#cfbde9"/>
              </linearGradient>
              <linearGradient id="cikkaBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#e9d5ff"/>
                <stop offset="50%" stop-color="#ddd6fe"/>
                <stop offset="100%" stop-color="#bda4e1"/>
              </linearGradient>
              <linearGradient id="cikkaDotGrad" x1="20%" y1="20%" x2="80%" y2="80%">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="100%" stop-color="#ddd6fe"/>
              </linearGradient>
            </defs>
            <polygon points="285,106 413,106 289,241 223,241 223,173" fill="url(#cikkaWingGrad)"/>
            <polygon points="89,242 222,242 299,319 299,385 232,385" fill="url(#cikkaBodyGrad)"/>
            <circle cx="166" cy="192" r="28.5" fill="url(#cikkaDotGrad)"/>
          </svg>
        </div>
      </div>

      <!-- Live Telemetry Stream -->
      <div class="telemetry-card" id="s4-telemetry-card">
        <div class="telemetry-row" id="telemetry-row-1">
          <div class="telemetry-icon-box">
            <div class="telemetry-spinner"></div>
            <div class="check-icon">
              <svg viewBox="0 0 12 10" fill="none" stroke="#09090b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="1.5 5 4.5 8 10.5 1.5"></polyline>
              </svg>
            </div>
          </div>
          <span>Connecting with RBI-authorized bureaus</span>
        </div>
        <div class="telemetry-row" id="telemetry-row-2">
          <div class="telemetry-icon-box">
            <div class="telemetry-spinner"></div>
            <div class="check-icon">
              <svg viewBox="0 0 12 10" fill="none" stroke="#09090b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="1.5 5 4.5 8 10.5 1.5"></polyline>
              </svg>
            </div>
          </div>
          <span>Fetching user data</span>
        </div>
        <div class="telemetry-row" id="telemetry-row-3">
          <div class="telemetry-icon-box">
            <div class="telemetry-spinner"></div>
            <div class="check-icon" ${isFailed ? 'style="background: #ef4444;"' : ''}>
              ${isFailed
                ? `<svg viewBox="0 0 12 12" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round">
                    <line x1="2.5" y1="2.5" x2="9.5" y2="9.5"></line>
                    <line x1="9.5" y1="2.5" x2="2.5" y2="9.5"></line>
                  </svg>`
                : `<svg viewBox="0 0 12 10" fill="none" stroke="#09090b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="1.5 5 4.5 8 10.5 1.5"></polyline>
                  </svg>`}
            </div>
          </div>
          <span ${isFailed ? 'style="color: #fca5a5;"' : ''}>${step3Text}</span>
        </div>
      </div>
    </div>

    <!-- Bottom Area: Continue / Try Again CTA Button -->
    <div class="bottom-area">
      <button class="continue-btn" id="continue-btn" onclick="handleContinue()">
        <span>${ctaText}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      </button>
    </div>
  </div>

  <script>
    /* Procedural Web Audio API for Chimes */
    window.CikkaAudio = (function() {
      let ctx = null;
      let compressor = null;
      let masterGain = null;

      function getContext() {
        if (!ctx) {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return null;
          ctx = new AudioContextClass();
          compressor = ctx.createDynamicsCompressor();
          compressor.threshold.setValueAtTime(-12, ctx.currentTime);
          compressor.knee.setValueAtTime(30, ctx.currentTime);
          compressor.ratio.setValueAtTime(10, ctx.currentTime);
          compressor.attack.setValueAtTime(0.003, ctx.currentTime);
          compressor.release.setValueAtTime(0.25, ctx.currentTime);

          masterGain = ctx.createGain();
          masterGain.gain.setValueAtTime(0.70, ctx.currentTime);
          compressor.connect(masterGain);
          masterGain.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        return ctx;
      }

      return {
        playCheckPop: function(index) {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;
          const pitches = [659.25, 830.61, 987.77];
          const baseFreq = pitches[index] || 740;

          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq * 1.08, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.025);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.24, now + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

          osc.connect(gain);
          gain.connect(compressor);
          osc.start(now);
          osc.stop(now + 0.38);
        }
      };
    })();

    function handleContinue() {
      const btn = document.getElementById('continue-btn');
      if (btn) {
        btn.disabled = true;
        btn.style.transform = 'scale(0.98)';
        btn.style.opacity = '0.7';
      }

      const payload = JSON.stringify({ type: '${actionType}' });
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(payload);
      } else if (window.parent) {
        window.parent.postMessage(payload, '*');
      }
    }

    /* Sequential Telemetry Checklist Loader */
    function startTelemetryLoading() {
      const row1 = document.getElementById('telemetry-row-1');
      const row2 = document.getElementById('telemetry-row-2');
      const row3 = document.getElementById('telemetry-row-3');
      const continueBtn = document.getElementById('continue-btn');

      // Step 1: Connecting with RBI-authorized bureaus
      setTimeout(() => {
        if (row1) row1.classList.add('active');
      }, 250);

      // Step 1 Complete -> Step 2 Loading
      setTimeout(() => {
        if (row1) row1.classList.add('done');
        if (window.CikkaAudio) window.CikkaAudio.playCheckPop(0);
        if (row2) row2.classList.add('active');
      }, 1050);

      // Step 2 Complete -> Step 3 Loading
      setTimeout(() => {
        if (row2) row2.classList.add('done');
        if (window.CikkaAudio) window.CikkaAudio.playCheckPop(1);
        if (row3) row3.classList.add('active');
      }, 1850);

      // Step 3 Complete -> Unlock Continue CTA
      setTimeout(() => {
        if (row3) row3.classList.add('done');
        if (window.CikkaAudio) window.CikkaAudio.playCheckPop(2);
        if (continueBtn) continueBtn.classList.add('unlocked');
      }, 2600);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startTelemetryLoading);
    } else {
      startTelemetryLoading();
    }
  </script>
</body>
</html>`;
}

