/**
 * Standalone, pixel-perfect reproduction of Screen 4 (Profile Verified),
 * the Directed Cinematic Transition Film, and the Welcome Screen from Auth.html.
 *
 * Features:
 * - Exact procedural Web Audio API sound synthesis (sub-bass swell, pop chords, crystal orbit, vortex merge, halo burst, wordmark chime, welcome chimes, name glide).
 * - Exact 360° circumambulation orbit with 2.2-second dedicated stationary read-hold.
 * - Dynamic SVG gradient interpolation from pristine white/lavender to brand purple.
 * - ZERO background circles (pure dark obsidian #09090b).
 * - ZERO circle outlines behind the Cikka logo (no orbit ring border).
 * - Seamless docking transition of user name to dashboard coordinates.
 */
export function getAuthVerifyHtml(topInset = 44, bottomInset = 34, userName = 'Member'): string {
  const safeTop = Math.max(topInset, 24);
  const safeBottom = Math.max(bottomInset, 16);
  const firstWord = (userName || 'Member').trim().split(/\s+/)[0] || 'Member';
  const cleanUserName = (firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase()).replace(/'/g, "\\'");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Cikka · Verified &amp; Onboarding</title>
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

    /* ─── SCREEN 4: PROFILE VERIFIED ─── */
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
      z-index: 10;
      background: #09090b;
      transition: opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* Top Header */
    .header-area {
      text-align: left;
      width: 100%;
    }
    .nsdl-badge {
      display: inline-flex;
      align-items: center;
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
    }
    .title {
      font-size: 27px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.025em;
      line-height: 1.22;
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

    /* Floating 3D Glass Emblem Container with 1000px perspective */
    .emblem-perspective-wrap {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 36px;
      perspective: 1000px;
      -webkit-perspective: 1000px;
    }

    /* EXACT cikkaFloat Keyframes from Auth.html */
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

    /* EXACT sheenSweep Keyframes from Auth.html */
    @keyframes sheenSweep {
      0% {
        transform: translateX(-180%) rotate(45deg);
      }
      100% {
        transform: translateX(180%) rotate(45deg);
      }
    }

    /* 3D Glass Disc with Native Cikka Insignia (Zero black borders) */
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
      transition: transform 0.7s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.5s ease, border-color 0.3s ease;
    }

    /* Specular Sheen Sweep */
    .cikka-sheen {
      position: absolute;
      inset: -100%;
      background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.28) 50%, transparent 100%);
      pointer-events: none;
      animation: sheenSweep 2.8s infinite ease-in-out;
      will-change: transform;
    }

    /* Insignia SVG */
    .cikka-svg {
      width: 67px;
      height: 67px;
      filter: drop-shadow(0 4px 16px rgba(255, 255, 255, 0.15));
      -webkit-filter: drop-shadow(0 4px 16px rgba(255, 255, 255, 0.15));
      display: block;
      z-index: 2;
    }

    /* Live Telemetry Stream with Progressive Sequential Loading */
    .telemetry-card {
      width: fit-content;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 14px;
      font-size: 13.5px;
      transition: opacity 0.4s ease, transform 0.4s ease;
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
      box-shadow: 0 0 10px rgba(255, 255, 255, 0.4);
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

    /* Bottom Area */
    .bottom-area {
      width: 100%;
      flex-shrink: 0;
    }
    .enter-btn {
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
    .enter-btn.unlocked {
      opacity: 1;
      transform: scale(1);
      pointer-events: auto;
      box-shadow: none;
    }
    .enter-btn:active {
      transform: scale(0.98);
      background: #f4f4f5;
    }
    .enter-btn svg {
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
      .enter-btn {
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
      .enter-btn svg {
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
      .enter-btn {
        height: 60px;
        border-radius: 20px;
        font-size: 17px;
      }
      .enter-btn svg {
        width: 20px;
        height: 20px;
      }
    }

    /* ─── CINEMATIC TRANSITION STAGE (ZERO BACKGROUND CIRCLES) ─── */
    #cikka-cinematic-stage {
      display: none;
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 100;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: #09090b;
      color: #ffffff;
      opacity: 0;
      pointer-events: none;
      box-sizing: border-box;
    }

    /* Unified Hero Cluster */
    #cinematic-hero-cluster {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 340px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      transform: translateY(-4px);
      transition: opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .hero-anchor-box {
      position: relative;
      width: 144px;
      height: 144px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    /* Center (0,0) Anchor for Logo & Orbit Satellites */
    .hero-center-point {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 0;
      height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }

    /* Halo Pulse on Absorption (Minimal White Glow) */
    #cinematic-halo-pulse {
      position: absolute;
      width: 176px;
      height: 176px;
      left: -88px;
      top: -88px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.16);
      filter: blur(40px);
      -webkit-filter: blur(40px);
      pointer-events: none;
      opacity: 0;
      transform: scale(0.5);
      transition: all 0.5s ease-out;
    }

    /* HERO CENTER: Pure Frameless 1.5x Cikka Insignia (144px) - NO CIRCLE BEHIND LOGO */
    #cinematic-cikka-logo {
      position: absolute;
      left: -72px;
      top: -72px;
      width: 144px;
      height: 144px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: 0;
      box-shadow: none;
      pointer-events: none;
      will-change: transform;
    }

    #cinematic-insignia-svg {
      width: 144px;
      height: 144px;
      filter: drop-shadow(0 8px 24px rgba(255, 255, 255, 0.10));
      -webkit-filter: drop-shadow(0 8px 24px rgba(255, 255, 255, 0.10));
      fill: none;
    }

    /* SATELLITE TILES: Luxury Glass Pods */
    .satellite-tile {
      position: absolute;
      left: -46px;
      top: -46px;
      z-index: 10;
      width: 92px;
      height: 92px;
      border-radius: 24px;
      background: #121216;
      border: 1px solid rgba(255, 255, 255, 0.20);
      box-shadow: 0 16px 36px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.25);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 8px;
      opacity: 0;
      pointer-events: none;
      transform: translate(0px, 0px) scale(0.2);
      will-change: transform, opacity;
    }

    .tile-icon-box {
      width: 32px;
      height: 32px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.10);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4px;
      color: #ddd6fe;
    }

    .tile-title {
      font-family: 'Poppins', sans-serif;
      font-size: 10.5px;
      font-weight: 600;
      color: #ffffff;
      letter-spacing: -0.01em;
      line-height: 1;
      margin-bottom: 3px;
      white-space: nowrap;
      text-align: center;
    }

    .tile-subtitle {
      font-family: 'Poppins', sans-serif;
      font-size: 8px;
      font-weight: 500;
      color: rgba(221, 214, 254, 0.70);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      line-height: 1;
      text-align: center;
    }

    /* BRAND WORDMARK AREA */
    #cinematic-typography-wrap {
      width: 100%;
      margin-top: 18px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      opacity: 0;
      transition: opacity 0.5s ease-out;
    }

    .cikka-wordmark-text {
      font-family: 'Poppins', sans-serif;
      font-size: 21px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      display: inline-block;
      line-height: 1;
      background: linear-gradient(90deg, #e5ceff 0%, #c48cfc 48%, #8d34dc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      filter: drop-shadow(0 2px 8px rgba(255, 255, 255, 0.12));
    }

    /* ─── CINEMATIC WELCOME SCREEN (STEP 2: ZERO BACKGROUND CIRCLES) ─── */
    #cikka-welcome-screen {
      display: none;
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 110;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: #09090b;
      color: #ffffff;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.5s ease;
    }

    #welcome-content-cluster {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 340px;
      padding: 0 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .welcome-name-row {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4px;
    }

    #welcome-user-name {
      font-family: 'Poppins', sans-serif;
      font-size: 28px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.02em;
      line-height: 1.2;
      display: inline-block;
      will-change: transform;
    }

    #welcome-name-comma {
      font-family: 'Poppins', sans-serif;
      font-size: 28px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }

    #welcome-onboard-title {
      font-family: 'Poppins', sans-serif;
      font-size: 19px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.90);
      letter-spacing: -0.01em;
      line-height: 1.3;
      margin-top: 2px;
      transition: all 0.5s ease;
    }

    #welcome-onboard-subline {
      font-family: 'Inter', sans-serif;
      font-size: 13px;
      font-weight: 400;
      color: rgba(255, 255, 255, 0.50);
      margin-top: 8px;
      line-height: 1.5;
      transition: all 0.5s ease;
    }
  </style>
</head>
<body>

  <!-- ─── SCREEN 4: USER DATA VERIFIED ─── -->
  <div class="screen-wrapper" id="auth-screen-4">
    <!-- Top Header Area: 2 Lines (NSDL Badge + Profile Title) -->
    <div class="header-area">
      <div class="nsdl-badge" id="s4-header-badge">
        <span class="badge-dot" id="s4-badge-dot"></span>
        <span id="s4-badge-text">PAN Details Collected</span>
      </div>
      <h1 class="title" id="s4-header-title">Profile under verification</h1>
    </div>

    <!-- Centerpiece: Floating Glass Cikka Insignia (Zero Background Circles) -->
    <div class="centerpiece-area">
      <div class="emblem-perspective-wrap">
        <div class="cikka-glass-pod" id="cikka-glass-pod">
          <!-- Dynamic Specular Sheen Sweep -->
          <div class="cikka-sheen"></div>

          <!-- Cikka Brand Geometric Insignia SVG (White Themed, 67px) -->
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

      <!-- Live Telemetry Stream: 3 Progressive Lines Centered -->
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
          <span>Securing your PAN details</span>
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
          <span>Connecting PAN to your profile</span>
        </div>
        <div class="telemetry-row" id="telemetry-row-3">
          <div class="telemetry-icon-box">
            <div class="telemetry-spinner"></div>
            <div class="check-icon">
              <svg viewBox="0 0 12 10" fill="none" stroke="#09090b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="1.5 5 4.5 8 10.5 1.5"></polyline>
              </svg>
            </div>
          </div>
          <span>Sent for verification</span>
        </div>
      </div>
    </div>

    <!-- Bottom Area: Enter Cikka Club CTA -->
    <div class="bottom-area">
      <button class="enter-btn" id="final-enter-app-btn" onclick="enterApplication()">
        <span>Enter Cikka Club</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      </button>
    </div>
  </div>

  <!-- ─── CINEMATIC TRANSITION STAGE (7-SECOND DIRECTED FILM - ZERO CIRCLE BEHIND LOGO) ─── -->
  <div id="cikka-cinematic-stage">
    <div id="cinematic-hero-cluster">
      <div class="hero-anchor-box">
        <div class="hero-center-point">
          <!-- Absorption Halo Pulse (Only on Tile Merge) -->
          <div id="cinematic-halo-pulse"></div>

          <!-- HERO CENTER: Pure Frameless 1.5x Cikka Insignia (144px) - NO CIRCLE BEHIND LOGO -->
          <div id="cinematic-cikka-logo">
            <svg id="cinematic-insignia-svg" viewBox="0 0 500 500">
              <defs>
                <linearGradient id="cinemaWingGrad" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#ffffff"/>
                  <stop offset="25%" stop-color="#f4f0fa"/>
                  <stop offset="55%" stop-color="#e2d7f2"/>
                  <stop offset="80%" stop-color="#d8c8ed"/>
                  <stop offset="100%" stop-color="#cfbde9"/>
                </linearGradient>
                <linearGradient id="cinemaBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#e9d5ff"/>
                  <stop offset="35%" stop-color="#ddd6fe"/>
                  <stop offset="70%" stop-color="#cbbeef"/>
                  <stop offset="100%" stop-color="#bda4e1"/>
                </linearGradient>
                <linearGradient id="cinemaDotGrad" x1="20%" y1="20%" x2="80%" y2="80%">
                  <stop offset="0%" stop-color="#ffffff"/>
                  <stop offset="45%" stop-color="#eee7fa"/>
                  <stop offset="100%" stop-color="#ddd6fe"/>
                </linearGradient>
              </defs>
              <polygon points="285,106 413,106 289,241 223,241 223,173" fill="url(#cinemaWingGrad)"/>
              <polygon points="89,242 222,242 299,319 299,385 232,385" fill="url(#cinemaBodyGrad)"/>
              <circle cx="166" cy="192" r="28.5" fill="url(#cinemaDotGrad)"/>
            </svg>
          </div>

          <!-- SATELLITE TILE 1: Cikka Pay -->
          <div id="sat-tile-pay" class="satellite-tile">
            <div class="tile-icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                <line x1="2" y1="10" x2="22" y2="10"></line>
              </svg>
            </div>
            <span class="tile-title">Cikka Pay</span>
            <span class="tile-subtitle">Instant</span>
          </div>

          <!-- SATELLITE TILE 2: Reward Store -->
          <div id="sat-tile-rewards" class="satellite-tile">
            <div class="tile-icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
            </div>
            <span class="tile-title">Reward Store</span>
            <span class="tile-subtitle">Perks</span>
          </div>

          <!-- SATELLITE TILE 3: Cikka Mall -->
          <div id="sat-tile-mall" class="satellite-tile">
            <div class="tile-icon-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
            </div>
            <span class="tile-title">Cikka Mall</span>
            <span class="tile-subtitle">Categories</span>
          </div>
        </div>
      </div>

      <!-- BRAND WORDMARK AREA -->
      <div id="cinematic-typography-wrap">
        <span class="cikka-wordmark-text">CIKKA</span>
      </div>
    </div>
  </div>

  <!-- ─── CINEMATIC WELCOME SCREEN (ZERO BACKGROUND CIRCLES) ─── -->
  <div id="cikka-welcome-screen">
    <div id="welcome-content-cluster">
      <div class="welcome-name-row">
        <span id="welcome-user-name">${cleanUserName}</span>
        <span id="welcome-name-comma">,</span>
      </div>
      <h2 id="welcome-onboard-title">Welcome onboard on Cikka,</h2>
      <p id="welcome-onboard-subline">Most rewarding credit card platform</p>
    </div>
  </div>

  <!-- ─── JAVASCRIPT: WEB AUDIO PROCEDURAL SOUND ENGINE & ANIMATION TIMELINE ─── -->
  <script>
    /* ─── CIKKA LUXURY PROCEDURAL SOUND ENGINE (WEB AUDIO API) ─── */
    window.CikkaAudio = (function() {
      let ctx = null;
      let masterGain = null;
      let compressor = null;

      function getContext() {
        if (!ctx) {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return null;
          ctx = new AudioContextClass();

          // Master Dynamics Compressor for studio warmth and zero digital clipping
          compressor = ctx.createDynamicsCompressor();
          compressor.threshold.setValueAtTime(-12, ctx.currentTime);
          compressor.knee.setValueAtTime(30, ctx.currentTime);
          compressor.ratio.setValueAtTime(10, ctx.currentTime);
          compressor.attack.setValueAtTime(0.003, ctx.currentTime);
          compressor.release.setValueAtTime(0.25, ctx.currentTime);

          // Master Gain (comfortable volume)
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

      function unlockAudio() {
        const c = getContext();
        if (c && c.state === 'suspended') {
          c.resume().catch(() => {});
        }
        window.removeEventListener('pointerdown', unlockAudio);
        window.removeEventListener('click', unlockAudio);
      }
      window.addEventListener('pointerdown', unlockAudio, { passive: true });
      window.addEventListener('click', unlockAudio, { passive: true });

      return {
        getContext: getContext,

        // PHASE 1: Cinematic Reveal (Sub-bass swell & airy crystalline rise)
        playCinematicReveal: function() {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;

          const sub = c.createOscillator();
          const subGain = c.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(68, now);
          sub.frequency.exponentialRampToValueAtTime(36, now + 0.85);

          subGain.gain.setValueAtTime(0.001, now);
          subGain.gain.linearRampToValueAtTime(0.38, now + 0.12);
          subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

          sub.connect(subGain);
          subGain.connect(compressor);
          sub.start(now);
          sub.stop(now + 0.95);

          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(440, now + 0.8);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.12, now + 0.3);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

          osc.connect(gain);
          gain.connect(compressor);
          osc.start(now);
          osc.stop(now + 0.9);
        },

        // PHASE 2: 3 Satellites Pop Up (Staggered harmonic crystal pop chords)
        playSatellitePop: function(index) {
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

          const overtone = c.createOscillator();
          const overGain = c.createGain();
          overtone.type = 'triangle';
          overtone.frequency.setValueAtTime(baseFreq * 2, now);

          overGain.gain.setValueAtTime(0.001, now);
          overGain.gain.linearRampToValueAtTime(0.08, now + 0.004);
          overGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

          osc.connect(gain);
          overtone.connect(overGain);
          gain.connect(compressor);
          overGain.connect(compressor);

          osc.start(now);
          overtone.start(now);
          osc.stop(now + 0.38);
          overtone.stop(now + 0.25);
        },

        // PHASE 4: 360° Celestial Orbit (Serene crystal glass ring + silk breath)
        playCelestialOrbit: function() {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;
          const duration = 2.4;

          const chimeGain = c.createGain();
          chimeGain.gain.setValueAtTime(0.0001, now);
          chimeGain.gain.linearRampToValueAtTime(0.07, now + 0.04);
          chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

          const osc1 = c.createOscillator();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(659.25, now);

          const osc2 = c.createOscillator();
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(1318.5, now);

          osc1.connect(chimeGain);
          osc2.connect(chimeGain);
          chimeGain.connect(compressor);

          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + duration + 0.05);
          osc2.stop(now + duration + 0.05);

          try {
            const bufferSize = Math.floor(c.sampleRate * 2.2);
            const noiseBuffer = c.createBuffer(1, bufferSize, c.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            let lastOut = 0.0;
            for (let i = 0; i < bufferSize; i++) {
              const white = Math.random() * 2 - 1;
              lastOut = (lastOut + (0.02 * white)) / 1.02;
              output[i] = lastOut * 3.5;
            }
            const noise = c.createBufferSource();
            noise.buffer = noiseBuffer;

            const noiseFilter = c.createBiquadFilter();
            noiseFilter.type = 'bandpass';
            noiseFilter.frequency.setValueAtTime(520, now);
            noiseFilter.Q.setValueAtTime(0.8, now);

            const noiseGain = c.createGain();
            noiseGain.gain.setValueAtTime(0.0001, now);
            noiseGain.gain.linearRampToValueAtTime(0.018, now + 0.8);
            noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(compressor);

            noise.start(now);
            noise.stop(now + 2.3);
          } catch (e) {}
        },

        // PHASE 5: Inward Spiral Vortex
        playInwardMerge: function() {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;
          const duration = 0.8;

          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(620, now + duration);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.22, now + 0.25);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

          osc.connect(gain);
          gain.connect(compressor);
          osc.start(now);
          osc.stop(now + duration + 0.05);
        },

        // PHASE 6: Absorption Halo Burst (Apple-grade impact chime)
        playHaloBurst: function() {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;

          const sub = c.createOscillator();
          const subGain = c.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(95, now);
          sub.frequency.exponentialRampToValueAtTime(42, now + 0.35);

          subGain.gain.setValueAtTime(0.42, now);
          subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

          sub.connect(subGain);
          subGain.connect(compressor);
          sub.start(now);
          sub.stop(now + 0.42);

          const chordFrequencies = [1318.51, 1661.22, 1975.53];
          chordFrequencies.forEach((freq, idx) => {
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.18 / (idx + 1), now + 0.005);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

            osc.connect(gain);
            gain.connect(compressor);
            osc.start(now);
            osc.stop(now + 0.9);
          });
        },

        // PHASE 7: Wordmark Confirmation Glow Chime
        playWordmarkChime: function() {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;

          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.4);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.12, now + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

          osc.connect(gain);
          gain.connect(compressor);
          osc.start(now);
          osc.stop(now + 0.65);
        },

        // PHASE 8: Welcome Screen Chime
        playWelcomeChime: function() {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;

          [587.33, 880.00].forEach((freq, i) => {
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + (i * 0.08));

            gain.gain.setValueAtTime(0.001, now + (i * 0.08));
            gain.gain.linearRampToValueAtTime(0.16, now + (i * 0.08) + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + (i * 0.08) + 0.9);

            osc.connect(gain);
            gain.connect(compressor);
            osc.start(now + (i * 0.08));
            osc.stop(now + (i * 0.08) + 0.95);
          });
        },

        // PHASE 9: Name Glide to Top Left
        playNameGlide: function() {
          const c = getContext();
          if (!c) return;
          const now = c.currentTime;

          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(554.37, now + 1.2);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.09, now + 0.3);
          gain.gain.setValueAtTime(0.09, now + 0.8);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

          osc.connect(gain);
          gain.connect(compressor);
          osc.start(now);
          osc.stop(now + 1.45);
        }
      };
    })();

    /* ─── DIRECTED CINEMATIC FILM (ZERO BACKGROUND CIRCLES, ZERO ORBIT RING BEHIND LOGO) ─── */
    window.enterApplication = function() {
      const btn = document.getElementById('final-enter-app-btn');
      if (btn) {
        btn.disabled = true;
        btn.style.transform = 'scale(0.98)';
        btn.style.opacity = '0.7';
      }

      // Proactively unlock and resume audio on user click
      if (window.CikkaAudio) {
        try {
          const c = window.CikkaAudio.getContext();
          if (c && c.state === 'suspended') c.resume();
        } catch (e) {}
      }

      const stage = document.getElementById('cikka-cinematic-stage');
      const cikkaLogo = document.getElementById('cinematic-cikka-logo');
      const satPay = document.getElementById('sat-tile-pay');
      const satRewards = document.getElementById('sat-tile-rewards');
      const satMall = document.getElementById('sat-tile-mall');
      const haloPulse = document.getElementById('cinematic-halo-pulse');
      const typoWrap = document.getElementById('cinematic-typography-wrap');

      if (!stage || !cikkaLogo || !satPay || !satRewards || !satMall) return;

      satPay.style.display = 'flex';
      satRewards.style.display = 'flex';
      satMall.style.display = 'flex';
      satPay.style.opacity = '0';
      satRewards.style.opacity = '0';
      satMall.style.opacity = '0';
      cikkaLogo.style.boxShadow = 'none';

      // Dissolve Screen 4 texts smoothly
      const s4Screen = document.getElementById('auth-screen-4');
      if (s4Screen) {
        const s4Header = document.getElementById('s4-header-title');
        const s4Badge = document.getElementById('s4-header-badge');
        const s4Telemetry = document.getElementById('s4-telemetry-card');
        [s4Header, s4Badge, s4Telemetry, btn].forEach(el => {
          if (el) {
            el.style.transition = 'opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
            el.style.opacity = '0';
            el.style.transform = 'scale(0.96)';
          }
        });
      }

      // Reveal Stage
      stage.style.display = 'flex';
      stage.style.opacity = '0';
      stage.style.pointerEvents = 'auto';

      // Easing helpers
      const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
      const easeInCubic = t => t * t * t;
      const easeInOutQuad = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const easeOutBack = t => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };

      // Orbit Radius R = 125px (Equilateral clearance from 144px logo)
      const R = 125;
      const anglePay = -Math.PI / 2;     // -90° (Top center)
      const angleRewards = Math.PI / 6;  // +30° (Bottom right)
      const angleMall = 5 * Math.PI / 6; // +150° (Bottom left)

      const origPay = { x: -130, y: -140 };
      const origRewards = { x: -140, y: 0 };
      const origMall = { x: -140, y: 100 };

      const targetPay = { x: R * Math.cos(anglePay), y: R * Math.sin(anglePay) };
      const targetRewards = { x: R * Math.cos(angleRewards), y: R * Math.sin(angleRewards) };
      const targetMall = { x: R * Math.cos(angleMall), y: R * Math.sin(angleMall) };

      // SVG dynamic gradient stops (White/Lavender -> Vibrant Purple)
      const WHITE_THEME = {
        wing: [[255, 255, 255], [244, 240, 250], [226, 215, 242], [216, 200, 237], [207, 189, 233]],
        body: [[233, 213, 255], [221, 214, 254], [203, 190, 239], [189, 164, 225]],
        dot: [[255, 255, 255], [238, 231, 250], [221, 214, 254]]
      };
      const PURPLE_THEME = {
        wing: [[209, 192, 234], [178, 149, 220], [147, 106, 206], [116, 63, 192], [85, 19, 178]],
        body: [[178, 149, 220], [147, 106, 206], [116, 63, 192], [85, 19, 177]],
        dot: [[209, 192, 234], [178, 149, 220], [141, 94, 203]]
      };

      const wingStops = document.querySelectorAll('#cinemaWingGrad stop');
      const bodyStops = document.querySelectorAll('#cinemaBodyGrad stop');
      const dotStops = document.querySelectorAll('#cinemaDotGrad stop');

      function lerpColor(c1, c2, t) {
        const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
        const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
        const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
        return 'rgb(' + r + ', ' + g + ', ' + b + ')';
      }

      function setLogoColorProgress(progress) {
        const p = Math.max(0, Math.min(1, progress));
        wingStops.forEach((stop, i) => {
          if (WHITE_THEME.wing[i] && PURPLE_THEME.wing[i]) {
            stop.setAttribute('stop-color', lerpColor(WHITE_THEME.wing[i], PURPLE_THEME.wing[i], p));
          }
        });
        bodyStops.forEach((stop, i) => {
          if (WHITE_THEME.body[i] && PURPLE_THEME.body[i]) {
            stop.setAttribute('stop-color', lerpColor(WHITE_THEME.body[i], PURPLE_THEME.body[i], p));
          }
        });
        dotStops.forEach((stop, i) => {
          if (WHITE_THEME.dot[i] && PURPLE_THEME.dot[i]) {
            stop.setAttribute('stop-color', lerpColor(WHITE_THEME.dot[i], PURPLE_THEME.dot[i], p));
          }
        });
      }

      setLogoColorProgress(0);

      // FLIP shared element positioning
      const s4Svg = document.getElementById('cikka-insignia-svg');
      const s4Pod = document.getElementById('cikka-glass-pod');
      let deltaX = 0;
      let deltaY = 0;
      let startScale = 0.46;

      if (s4Svg && stage && cikkaLogo) {
        const s4Rect = s4Svg.getBoundingClientRect();
        const targetRect = cikkaLogo.getBoundingClientRect();
        if (targetRect.width > 0) {
          deltaX = (s4Rect.left + s4Rect.width / 2) - (targetRect.left + targetRect.width / 2);
          deltaY = (s4Rect.top + s4Rect.height / 2) - (targetRect.top + targetRect.height / 2);
          startScale = s4Rect.width / targetRect.width;
        }
        if (s4Pod) {
          s4Pod.style.transform = 'scale(1.25)';
          s4Pod.style.borderColor = 'transparent';
          s4Pod.style.opacity = '0';
        }
      }

      const startTime = performance.now();
      const T_REVEAL_END = 800;
      const T_LOGO_HOLD_END = 2000;
      const T_POP_END = 2900;
      const T_READ_STOP_END = 5100; // 2.2s dedicated stop so user can read!
      const T_ORBIT_END = 7800;     // 360° circumambulation orbit
      const T_MERGE_END = 8600;     // Inward spiral collapse
      const T_PULSE_END = 8900;

      const soundFlags = {
        reveal: false,
        sat0: false,
        sat1: false,
        sat2: false,
        orbit: false,
        merge: false,
        pulse: false,
        wordmark: false
      };

      let hasTriggeredWelcome = false;

      function renderFrame(now) {
        const elapsed = now - startTime;

        // PHASE 1: Glide from Screen 4 logo to center (0ms -> 800ms)
        if (elapsed <= T_REVEAL_END) {
          if (!soundFlags.reveal && window.CikkaAudio) {
            soundFlags.reveal = true;
            window.CikkaAudio.playCinematicReveal();
          }
          const p = Math.min(1, elapsed / T_REVEAL_END);
          const ep = easeOutCubic(p);

          stage.style.opacity = String(Math.min(1, ep * 1.5));
          const curX = deltaX * (1 - ep);
          const curY = deltaY * (1 - ep);
          const curScale = startScale + (1 - startScale) * ep;
          cikkaLogo.style.transform = 'translate(' + curX.toFixed(2) + 'px, ' + curY.toFixed(2) + 'px) scale(' + curScale.toFixed(4) + ')';
        } else {
          stage.style.opacity = '1';
          if (s4Screen && s4Screen.style.display !== 'none') {
            s4Screen.style.display = 'none';
          }
        }

        // PHASE 1B: Stay on clean 144px Cikka Logo (800ms -> 2000ms)
        if (elapsed > T_REVEAL_END && elapsed < T_LOGO_HOLD_END) {
          cikkaLogo.style.transform = 'translate(0px, 0px) scale(1)';
          satPay.style.opacity = '0';
          satRewards.style.opacity = '0';
          satMall.style.opacity = '0';
        }

        // PHASE 2: 3 Satellites Pop Up From Corners (2000ms -> 2900ms)
        if (elapsed >= T_LOGO_HOLD_END && elapsed < T_POP_END) {
          if (!soundFlags.sat0 && window.CikkaAudio) {
            soundFlags.sat0 = true;
            window.CikkaAudio.playSatellitePop(0);
          }
          if (elapsed >= T_LOGO_HOLD_END + 240 && !soundFlags.sat1 && window.CikkaAudio) {
            soundFlags.sat1 = true;
            window.CikkaAudio.playSatellitePop(1);
          }
          if (elapsed >= T_LOGO_HOLD_END + 480 && !soundFlags.sat2 && window.CikkaAudio) {
            soundFlags.sat2 = true;
            window.CikkaAudio.playSatellitePop(2);
          }

          const p = (elapsed - T_LOGO_HOLD_END) / (T_POP_END - T_LOGO_HOLD_END);
          const ep = easeOutBack(p);
          const opacity = Math.min(1, p * 2.5);
          const scale = 0.2 + (0.8 * ep);

          const xPay = origPay.x + (targetPay.x - origPay.x) * ep;
          const yPay = origPay.y + (targetPay.y - origPay.y) * ep;
          satPay.style.transform = 'translate(' + xPay + 'px, ' + yPay + 'px) scale(' + scale + ')';
          satPay.style.opacity = String(opacity);

          const xRew = origRewards.x + (targetRewards.x - origRewards.x) * ep;
          const yRew = origRewards.y + (targetRewards.y - origRewards.y) * ep;
          satRewards.style.transform = 'translate(' + xRew + 'px, ' + yRew + 'px) scale(' + scale + ')';
          satRewards.style.opacity = String(opacity);

          const xMall = origMall.x + (targetMall.x - origMall.x) * ep;
          const yMall = origMall.y + (targetMall.y - origMall.y) * ep;
          satMall.style.transform = 'translate(' + xMall + 'px, ' + yMall + 'px) scale(' + scale + ')';
          satMall.style.opacity = String(opacity);
        }

        // PHASE 3: TILES STOP FIRST TO LET USER READ (2900ms -> 5100ms: 2.2s HOLD)
        if (elapsed >= T_POP_END && elapsed < T_READ_STOP_END) {
          satPay.style.transform = 'translate(' + targetPay.x + 'px, ' + targetPay.y + 'px) scale(1)';
          satPay.style.opacity = '1';

          satRewards.style.transform = 'translate(' + targetRewards.x + 'px, ' + targetRewards.y + 'px) scale(1)';
          satRewards.style.opacity = '1';

          satMall.style.transform = 'translate(' + targetMall.x + 'px, ' + targetMall.y + 'px) scale(1)';
          satMall.style.opacity = '1';
        }

        // PHASE 4: CIRCLE MOVEMENTS (1 FULL 360° ORBIT) (5100ms -> 7800ms)
        if (elapsed >= T_READ_STOP_END && elapsed < T_ORBIT_END) {
          if (!soundFlags.orbit && window.CikkaAudio) {
            soundFlags.orbit = true;
            window.CikkaAudio.playCelestialOrbit();
          }

          const p = (elapsed - T_READ_STOP_END) / (T_ORBIT_END - T_READ_STOP_END);
          const ep = easeInOutQuad(p);
          const rot = ep * 2 * Math.PI;

          const aP = anglePay + rot;
          satPay.style.transform = 'translate(' + (R * Math.cos(aP)) + 'px, ' + (R * Math.sin(aP)) + 'px) scale(1)';
          satPay.style.opacity = '1';

          const aR = angleRewards + rot;
          satRewards.style.transform = 'translate(' + (R * Math.cos(aR)) + 'px, ' + (R * Math.sin(aR)) + 'px) scale(1)';
          satRewards.style.opacity = '1';

          const aM = angleMall + rot;
          satMall.style.transform = 'translate(' + (R * Math.cos(aM)) + 'px, ' + (R * Math.sin(aM)) + 'px) scale(1)';
          satMall.style.opacity = '1';

          // Color begins smoothly adding up during orbit (0.0 -> 0.35)
          setLogoColorProgress(p * 0.35);
        }

        // PHASE 5: MERGE / INWARD COLLAPSE INTO CIKKA LOGO (7800ms -> 8600ms)
        if (elapsed >= T_ORBIT_END && elapsed < T_MERGE_END) {
          if (!soundFlags.merge && window.CikkaAudio) {
            soundFlags.merge = true;
            window.CikkaAudio.playInwardMerge();
          }

          const p = (elapsed - T_ORBIT_END) / (T_MERGE_END - T_ORBIT_END);
          const ep = easeInCubic(p);
          const currentR = R * (1 - ep);
          const currentScale = Math.max(0, 1 - ep);
          const currentOpacity = Math.max(0, 1 - ep);
          const spiralAngle = ep * (Math.PI / 3);

          const aP = anglePay + (2 * Math.PI) + spiralAngle;
          satPay.style.transform = 'translate(' + (currentR * Math.cos(aP)) + 'px, ' + (currentR * Math.sin(aP)) + 'px) scale(' + currentScale + ')';
          satPay.style.opacity = String(currentOpacity);

          const aR = angleRewards + (2 * Math.PI) + spiralAngle;
          satRewards.style.transform = 'translate(' + (currentR * Math.cos(aR)) + 'px, ' + (currentR * Math.sin(aR)) + 'px) scale(' + currentScale + ')';
          satRewards.style.opacity = String(currentOpacity);

          const aM = angleMall + (2 * Math.PI) + spiralAngle;
          satMall.style.transform = 'translate(' + (currentR * Math.cos(aM)) + 'px, ' + (currentR * Math.sin(aM)) + 'px) scale(' + currentScale + ')';
          satMall.style.opacity = String(currentOpacity);

          setLogoColorProgress(0.35 + (p * 0.65));
        }

        // PHASE 6: ABSORPTION BURST & HALO PULSE (8600ms -> 8900ms)
        if (elapsed >= T_MERGE_END && elapsed < T_PULSE_END) {
          if (!soundFlags.pulse) {
            soundFlags.pulse = true;
            if (window.CikkaAudio) {
              window.CikkaAudio.playHaloBurst();
            }
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              try { navigator.vibrate([28, 30, 28]); } catch (e) {}
            }
          }

          satPay.style.display = 'none';
          satRewards.style.display = 'none';
          satMall.style.display = 'none';
          setLogoColorProgress(1.0);

          const p = (elapsed - T_MERGE_END) / (T_PULSE_END - T_MERGE_END);
          const pulseScale = p < 0.5 ? 1 + (0.12 * (p / 0.5)) : 1.12 - (0.12 * ((p - 0.5) / 0.5));
          cikkaLogo.style.transform = 'scale(' + pulseScale + ')';

          haloPulse.style.opacity = String(0.85 * (1 - p));
          haloPulse.style.transform = 'scale(' + (1 + (1.3 * p)) + ')';
        }

        if (elapsed >= T_PULSE_END) {
          satPay.style.display = 'none';
          satRewards.style.display = 'none';
          satMall.style.display = 'none';
          cikkaLogo.style.transform = 'scale(1)';
          haloPulse.style.opacity = '0';
          setLogoColorProgress(1.0);
        }

        // PHASE 7: REVEAL CIKKA WORDMARK (8600ms+)
        if (elapsed >= T_MERGE_END) {
          if (typoWrap) typoWrap.style.opacity = '1';
          if (elapsed >= 8900 && !soundFlags.wordmark && window.CikkaAudio) {
            soundFlags.wordmark = true;
            window.CikkaAudio.playWordmarkChime();
          }
        }

        // PHASE 8: SHOWCASE STAY -> SHIFT TO WELCOME SCREEN (10600ms)
        if (elapsed >= 10600 && !hasTriggeredWelcome) {
          hasTriggeredWelcome = true;
          transitionToWelcomeScreen();
          return;
        }

        requestAnimationFrame(renderFrame);
      }

      requestAnimationFrame(renderFrame);
    };

    /* ─── TRANSITION TO WELCOME SCREEN (STEP 2: ZERO BACKGROUND CIRCLES) ─── */
    function transitionToWelcomeScreen() {
      const heroCluster = document.getElementById('cinematic-hero-cluster');
      const welcomeScreen = document.getElementById('cikka-welcome-screen');
      const userName = '${cleanUserName}';

      if (heroCluster) {
        heroCluster.style.opacity = '0';
        heroCluster.style.transform = 'translateY(-24px) scale(0.95)';
      }

      setTimeout(() => {
        if (welcomeScreen) {
          welcomeScreen.style.display = 'flex';
          welcomeScreen.style.pointerEvents = 'auto';

          const cluster = document.getElementById('welcome-content-cluster');
          if (cluster) {
            cluster.style.transform = 'translateY(16px)';
            cluster.style.opacity = '0';
            cluster.style.transition = 'all 0.65s cubic-bezier(0.16, 1, 0.3, 1)';
          }

          requestAnimationFrame(() => {
            welcomeScreen.style.opacity = '1';
            if (cluster) {
              cluster.style.transform = 'translateY(0)';
              cluster.style.opacity = '1';
            }
            if (window.CikkaAudio) {
              window.CikkaAudio.playWelcomeChime();
            }
          });
        }

        // Stay on Welcome Screen for 2.5 seconds (2500ms) as in Auth.html
        setTimeout(() => {
          transitionUserNameToDashboard(userName);
        }, 2500);

      }, 350);
    }

    /* ─── TRANSITION USER NAME TO TOP-LEFT DASHBOARD GREETING (SLOW & ULTRA SMOOTH) ─── */
    function transitionUserNameToDashboard(userName) {
      const welcomeScreen = document.getElementById('cikka-welcome-screen');
      const welcomeUserName = document.getElementById('welcome-user-name');
      const welcomeComma = document.getElementById('welcome-name-comma');
      const welcomeTitle = document.getElementById('welcome-onboard-title');
      const welcomeSubline = document.getElementById('welcome-onboard-subline');

      if (!welcomeUserName) return;

      if (welcomeComma) {
        welcomeComma.style.transition = 'opacity 0.8s ease-out';
        welcomeComma.style.opacity = '0';
      }
      if (welcomeTitle) {
        welcomeTitle.style.transition = 'opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.9s cubic-bezier(0.16, 1, 0.3, 1)';
        welcomeTitle.style.opacity = '0';
        welcomeTitle.style.transform = 'translateY(14px)';
      }
      if (welcomeSubline) {
        welcomeSubline.style.transition = 'opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.9s cubic-bezier(0.16, 1, 0.3, 1)';
        welcomeSubline.style.opacity = '0';
        welcomeSubline.style.transform = 'translateY(16px)';
      }

      // Glide user's name smoothly toward top-left screen (1.5s duration)
      const rect = welcomeUserName.getBoundingClientRect();
      const targetLeft = 24;
      const targetTop = ${safeTop + 28};
      const deltaX = targetLeft - rect.left;
      const deltaY = targetTop - rect.top;
      const scale = 26 / 28;

      welcomeUserName.style.transformOrigin = 'top left';
      welcomeUserName.style.transition = 'transform 1.5s cubic-bezier(0.22, 1, 0.36, 1)';
      welcomeUserName.style.transform = 'translate(' + deltaX.toFixed(2) + 'px, ' + deltaY.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ')';

      if (window.CikkaAudio) {
        window.CikkaAudio.playNameGlide();
      }

      // Fade out welcome screen slightly near end of glide & notify native container
      setTimeout(() => {
        if (welcomeScreen) {
          welcomeScreen.style.transition = 'opacity 0.4s ease-out';
          welcomeScreen.style.opacity = '0';
        }
      }, 1200);

      // Complete transition and navigate to Home Dashboard
      setTimeout(() => {
        const payload = JSON.stringify({ type: 'TRANSITION_COMPLETE' });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(payload);
        } else if (window.parent) {
          window.parent.postMessage(payload, '*');
        }
      }, 1500);
    }

    /* ─── PROGRESSIVE TELEMETRY SEQUENTIAL LOADING ─── */
    function startTelemetryLoading() {
      const row1 = document.getElementById('telemetry-row-1');
      const row2 = document.getElementById('telemetry-row-2');
      const row3 = document.getElementById('telemetry-row-3');
      const enterBtn = document.getElementById('final-enter-app-btn');

      // Step 1: Connecting with RBI-authorized bureaus
      setTimeout(() => {
        if (row1) row1.classList.add('active');
      }, 250);

      // Step 1 Complete -> Step 2 Loading
      setTimeout(() => {
        if (row1) row1.classList.add('done');
        if (window.CikkaAudio) window.CikkaAudio.playSatellitePop(0);
        if (row2) row2.classList.add('active');
      }, 1050);

      // Step 2 Complete -> Step 3 Loading
      setTimeout(() => {
        if (row2) row2.classList.add('done');
        if (window.CikkaAudio) window.CikkaAudio.playSatellitePop(1);
        if (row3) row3.classList.add('active');
      }, 1850);

      // Step 3 Complete -> Unlock Enter Cikka Club CTA
      setTimeout(() => {
        if (row3) row3.classList.add('done');
        if (window.CikkaAudio) window.CikkaAudio.playSatellitePop(2);
        if (enterBtn) enterBtn.classList.add('unlocked');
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
