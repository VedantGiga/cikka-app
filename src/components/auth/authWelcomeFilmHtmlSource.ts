/**
 * Autonomous Directed Cinematic Film & First Name Welcome Engine
 *
 * Sequence:
 * 1. Instant Launch: Cikka 144px Insignia center stage.
 * 2. Color Gradient: SVG linear gradients dynamically interpolate from clean white/lavender to rich brand purple (#7C3AED).
 * 3. Satellites Pop: 3 luxury glass pods (Cikka Pay, Reward Store, Cikka Mall) pop up from corners with crystal pop chords.
 * 4. Dedicated Read-Hold: 2.2-second stationary hold so user can read each pod clearly.
 * 5. Celestial Orbit: Synchronized 360° circumambulation orbit around the logo with crystal glass chime & silk breath sweep.
 * 6. Spiral Vortex & Absorption Burst: Inward spiral collapse with halo burst, Apple-grade impact chime, and haptic vibration.
 * 7. Wordmark Reveal: Glowing "CIKKA" brand wordmark appears with confirmation chime.
 * 8. Personalized Welcome Screen:
 *    [UserFirstName],
 *    Welcome onboard on Cikka,
 *    Most rewarding credit card platform
 * 9. Name Glide & Dock: User name glides smoothly toward top-left coordinate.
 * 10. Emits { type: 'TRANSITION_COMPLETE' } to React Native container to mount Dashboard.
 */
export function getAuthWelcomeFilmHtml(topInset = 44, bottomInset = 34, userName = 'Member'): string {
  const safeTop = Math.max(topInset, 24);
  const safeBottom = Math.max(bottomInset, 16);
  const firstWord = (userName || 'Member').trim().split(/\s+/)[0] || 'Member';
  const cleanUserName = (firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase()).replace(/'/g, "\\'");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Cikka · Welcome Onboard</title>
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

    /* ─── CINEMATIC STAGE (ZERO BACKGROUND CIRCLES) ─── */
    #cikka-cinematic-stage {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: #09090b;
      color: #ffffff;
      opacity: 1;
      box-sizing: border-box;
    }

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

    /* Halo Pulse on Absorption */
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

    /* HERO CENTER: Pure Frameless 1.5x Cikka Insignia (144px) */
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

    /* BRAND WORDMARK */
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

    /* ─── CINEMATIC WELCOME SCREEN ─── */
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
      font-family: 'Inter', -apple-system, sans-serif;
      font-size: 28px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.5px;
      line-height: 33px;
      display: inline-block;
      will-change: transform;
    }

    #welcome-name-comma {
      font-family: 'Inter', -apple-system, sans-serif;
      font-size: 28px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.5px;
      line-height: 33px;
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

    /* ─── TABLET & IPAD ONLY SCALING (phone viewports remain 100% unchanged) ─── */
    @media (min-width: 560px) and (min-height: 560px) {
      :root {
        --s: 1.68;
      }
      #cinematic-hero-cluster {
        max-width: calc(340px * var(--s));
      }
      .hero-anchor-box {
        width: calc(144px * var(--s));
        height: calc(144px * var(--s));
      }
      #cinematic-halo-pulse {
        width: calc(176px * var(--s));
        height: calc(176px * var(--s));
        left: calc(-88px * var(--s));
        top: calc(-88px * var(--s));
        filter: blur(56px);
        -webkit-filter: blur(56px);
      }
      #cinematic-cikka-logo {
        left: calc(-72px * var(--s));
        top: calc(-72px * var(--s));
        width: calc(144px * var(--s));
        height: calc(144px * var(--s));
      }
      #cinematic-insignia-svg {
        width: calc(144px * var(--s));
        height: calc(144px * var(--s));
      }
      .satellite-tile {
        left: calc(-46px * var(--s));
        top: calc(-46px * var(--s));
        width: calc(92px * var(--s));
        height: calc(92px * var(--s));
        border-radius: calc(24px * var(--s));
        padding: calc(8px * var(--s));
      }
      .tile-icon-box {
        width: calc(32px * var(--s));
        height: calc(32px * var(--s));
        border-radius: calc(14px * var(--s));
        margin-bottom: calc(4px * var(--s));
      }
      .tile-icon-box svg {
        width: calc(20px * var(--s));
        height: calc(20px * var(--s));
      }
      .tile-title {
        font-size: calc(10.5px * var(--s));
        margin-bottom: calc(3px * var(--s));
      }
      .tile-subtitle {
        font-size: calc(8px * var(--s));
      }
      #cinematic-typography-wrap {
        margin-top: calc(18px * var(--s));
      }
      .cikka-wordmark-text {
        font-size: calc(21px * var(--s));
      }
      #welcome-content-cluster {
        max-width: calc(340px * var(--s));
        padding: 0 36px;
      }
      .welcome-name-row {
        margin-bottom: calc(4px * var(--s));
      }
      #welcome-user-name,
      #welcome-name-comma {
        font-size: calc(28px * var(--s));
        line-height: calc(33px * var(--s));
      }
      #welcome-onboard-title {
        font-size: calc(19px * var(--s));
        margin-top: calc(4px * var(--s));
      }
      #welcome-onboard-subline {
        font-size: calc(13px * var(--s));
        margin-top: calc(10px * var(--s));
      }
    }
  </style>
</head>
<body>

  <!-- ─── CINEMATIC TRANSITION STAGE ─── -->
  <div id="cikka-cinematic-stage">
    <div id="cinematic-hero-cluster">
      <div class="hero-anchor-box">
        <div class="hero-center-point">
          <!-- Absorption Halo Pulse -->
          <div id="cinematic-halo-pulse"></div>

          <!-- HERO CENTER: Pure Frameless 1.5x Cikka Insignia (144px) -->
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

  <!-- ─── CINEMATIC WELCOME SCREEN ─── -->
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

  <script>
    /* Procedural Web Audio API Synthesis */
    window.CikkaAudio = (function() {
      let ctx = null;
      let masterGain = null;
      let compressor = null;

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
        getContext: getContext,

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

          osc.connect(gain);
          gain.connect(compressor);
          osc.start(now);
          osc.stop(now + 0.38);
        },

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
        },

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

          [1318.51, 1661.22, 1975.53].forEach((freq, idx) => {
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

    function triggerNativeVibrate(pattern) {
      try {
        const payload = JSON.stringify({ type: 'VIBRATE', pattern: pattern });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(payload);
        } else if (window.parent) {
          window.parent.postMessage(payload, '*');
        }
      } catch (e) {}
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(pattern); } catch (e) {}
      }
    }

    /* Directed Film Timeline */
    function startDirectedFilm() {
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
      cikkaLogo.style.transform = 'translate(0px, 0px) scale(1)';

      const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
      const easeInCubic = t => t * t * t;
      const easeInOutQuad = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const easeOutBack = t => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };

      const isTabletView = Math.min(window.innerWidth, window.innerHeight) >= 560;
      const tabletScale = isTabletView
        ? Math.min(1.85, Math.max(1.48, Math.min(window.innerWidth, window.innerHeight) / 480))
        : 1;
      if (isTabletView) {
        document.documentElement.style.setProperty('--s', tabletScale.toFixed(3));
      }

      const R = 125 * tabletScale;
      const anglePay = -Math.PI / 2;
      const angleRewards = Math.PI / 6;
      const angleMall = 5 * Math.PI / 6;

      const origPay = { x: -130 * tabletScale, y: -140 * tabletScale };
      const origRewards = { x: -140 * tabletScale, y: 0 };
      const origMall = { x: -140 * tabletScale, y: 100 * tabletScale };

      const targetPay = { x: R * Math.cos(anglePay), y: R * Math.sin(anglePay) };
      const targetRewards = { x: R * Math.cos(angleRewards), y: R * Math.sin(angleRewards) };
      const targetMall = { x: R * Math.cos(angleMall), y: R * Math.sin(angleMall) };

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

      const startTime = performance.now();
      const T_POP_START = 800;
      const T_POP_END = 1800;
      const T_READ_STOP_END = 4000;
      const T_ORBIT_END = 6700;
      const T_MERGE_END = 7500;
      const T_PULSE_END = 7800;

      const soundFlags = {
        reveal: false,
        sat0: false,
        sat1: false,
        sat2: false,
        orbit: false,
        orbitMid: false,
        merge: false,
        pulse: false,
        wordmark: false
      };

      let hasTriggeredWelcome = false;

      function renderFrame(now) {
        const elapsed = now - startTime;

        // Phase 1: Logo Reveal
        if (!soundFlags.reveal && window.CikkaAudio) {
          soundFlags.reveal = true;
          window.CikkaAudio.playCinematicReveal();
          triggerNativeVibrate(22);
        }

        // Phase 2: 3 Satellites Pop Up
        if (elapsed >= T_POP_START && elapsed < T_POP_END) {
          if (!soundFlags.sat0 && window.CikkaAudio) {
            soundFlags.sat0 = true;
            window.CikkaAudio.playSatellitePop(0);
            triggerNativeVibrate(20);
          }
          if (elapsed >= T_POP_START + 240 && !soundFlags.sat1 && window.CikkaAudio) {
            soundFlags.sat1 = true;
            window.CikkaAudio.playSatellitePop(1);
            triggerNativeVibrate(20);
          }
          if (elapsed >= T_POP_START + 480 && !soundFlags.sat2 && window.CikkaAudio) {
            soundFlags.sat2 = true;
            window.CikkaAudio.playSatellitePop(2);
            triggerNativeVibrate(25);
          }

          const p = (elapsed - T_POP_START) / (T_POP_END - T_POP_START);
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

        // Phase 3: Dedicated 2.2s Read-Hold
        if (elapsed >= T_POP_END && elapsed < T_READ_STOP_END) {
          satPay.style.transform = 'translate(' + targetPay.x + 'px, ' + targetPay.y + 'px) scale(1)';
          satPay.style.opacity = '1';
          satRewards.style.transform = 'translate(' + targetRewards.x + 'px, ' + targetRewards.y + 'px) scale(1)';
          satRewards.style.opacity = '1';
          satMall.style.transform = 'translate(' + targetMall.x + 'px, ' + targetMall.y + 'px) scale(1)';
          satMall.style.opacity = '1';
        }

        // Phase 4: Synchronized 360° Orbit + Logo Coloration (Revolving Cards)
        if (elapsed >= T_READ_STOP_END && elapsed < T_ORBIT_END) {
          if (!soundFlags.orbit && window.CikkaAudio) {
            soundFlags.orbit = true;
            window.CikkaAudio.playCelestialOrbit();
            triggerNativeVibrate([0, 25, 50, 25]);
          }

          if (elapsed >= T_READ_STOP_END + 1350 && !soundFlags.orbitMid) {
            soundFlags.orbitMid = true;
            triggerNativeVibrate([0, 20, 45, 20]);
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

          setLogoColorProgress(p * 0.35);
        }

        // Phase 5: Inward Spiral Vortex Collapse
        if (elapsed >= T_ORBIT_END && elapsed < T_MERGE_END) {
          if (!soundFlags.merge && window.CikkaAudio) {
            soundFlags.merge = true;
            window.CikkaAudio.playInwardMerge();
            triggerNativeVibrate([0, 25, 40, 25]);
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

        // Phase 6: Absorption Halo Burst
        if (elapsed >= T_MERGE_END && elapsed < T_PULSE_END) {
          if (!soundFlags.pulse) {
            soundFlags.pulse = true;
            if (window.CikkaAudio) window.CikkaAudio.playHaloBurst();
            triggerNativeVibrate([0, 35, 45, 35]);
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

        // Phase 7: Wordmark Chime
        if (elapsed >= T_MERGE_END) {
          if (typoWrap) typoWrap.style.opacity = '1';
          if (elapsed >= 7800 && !soundFlags.wordmark && window.CikkaAudio) {
            soundFlags.wordmark = true;
            window.CikkaAudio.playWordmarkChime();
            triggerNativeVibrate(24);
          }
        }

        // Phase 8: Shift to Welcome Screen
        if (elapsed >= 9500 && !hasTriggeredWelcome) {
          hasTriggeredWelcome = true;
          transitionToWelcomeScreen();
          return;
        }

        requestAnimationFrame(renderFrame);
      }

      requestAnimationFrame(renderFrame);
    }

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
              triggerNativeVibrate(20);
            }
          });
        }

        // Stay on Welcome Screen for 2.5 seconds
        setTimeout(() => {
          transitionUserNameToDashboard(userName);
        }, 2500);

      }, 350);
    }

    function transitionUserNameToDashboard(userName) {
      const welcomeUserName = document.getElementById('welcome-user-name');
      const welcomeComma = document.getElementById('welcome-name-comma');
      const welcomeTitle = document.getElementById('welcome-onboard-title');
      const welcomeSubline = document.getElementById('welcome-onboard-subline');

      if (!welcomeUserName) return;

      // 1. Subtle, graceful fade-out of welcome sublines (NO FADE TO BLACK ON SCREEN)
      if (welcomeComma) {
        welcomeComma.style.transition = 'opacity 0.35s ease';
        welcomeComma.style.opacity = '0';
      }
      if (welcomeTitle) {
        welcomeTitle.style.transition = 'opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
        welcomeTitle.style.opacity = '0';
        welcomeTitle.style.transform = 'translateY(8px)';
      }
      if (welcomeSubline) {
        welcomeSubline.style.transition = 'opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
        welcomeSubline.style.opacity = '0';
        welcomeSubline.style.transform = 'translateY(10px)';
      }

      // 2. User Name glides smoothly into the exact coordinates of HomeScreen's greeting
      const rect = welcomeUserName.getBoundingClientRect();
      const isTabletView = Math.min(window.innerWidth, window.innerHeight) >= 560;
      const tabletScale = isTabletView
        ? Math.min(1.85, Math.max(1.48, Math.min(window.innerWidth, window.innerHeight) / 480))
        : 1;
      const isCompactTabletHeight = isTabletView && window.innerHeight < 860;
      const homeTabletScale = isTabletView
        ? (isCompactTabletHeight
            ? Math.min(1.38, Math.max(1.25, Math.min(window.innerWidth, window.innerHeight) / 560))
            : Math.min(1.55, Math.max(1.35, Math.min(window.innerWidth, window.innerHeight) / 520)))
        : 1;
      const targetLeft = isTabletView ? 36 : 20;
      const targetTop = isTabletView ? ${safeTop + 42} : ${safeTop + 34};
      const deltaX = targetLeft - rect.left;
      const deltaY = targetTop - rect.top;
      const glideScale = isTabletView ? (homeTabletScale / tabletScale) : 1;

      welcomeUserName.style.transformOrigin = 'top left';
      welcomeUserName.style.transition = 'transform 0.85s cubic-bezier(0.16, 1, 0.3, 1)';
      welcomeUserName.style.transform = isTabletView
        ? 'translate(' + deltaX.toFixed(2) + 'px, ' + deltaY.toFixed(2) + 'px) scale(' + glideScale.toFixed(3) + ')'
        : 'translate(' + deltaX.toFixed(2) + 'px, ' + deltaY.toFixed(2) + 'px)';

      if (window.CikkaAudio) {
        window.CikkaAudio.playNameGlide();
        triggerNativeVibrate(18);
      }

      // 3. Seamless handoff as docking settles (Zero black screen gap)
      setTimeout(() => {
        const payload = JSON.stringify({ type: 'TRANSITION_COMPLETE' });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(payload);
        } else if (window.parent) {
          window.parent.postMessage(payload, '*');
        }
      }, 880);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startDirectedFilm);
    } else {
      startDirectedFilm();
    }
  </script>
</body>
</html>`;
}

