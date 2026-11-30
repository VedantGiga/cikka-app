/**
 * Standalone, pixel-perfect 5-card conveyor belt animation matching Auth.html.
 * Exact cardFlowToBack keyframes, cubic-bezier(0.38, 0, 0.52, 1) dip,
 * cubic-bezier(0.25, 1, 0.5, 1) rise, and zIndex handoff at 650ms.
 */
export const CARD_CONVEYOR_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Cikka Card Conveyor</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Poppins:wght@500;600;700&display=swap" rel="stylesheet">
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
      background: radial-gradient(circle at 50% 35%, #150f29 0%, #080713 70%, #05040e 100%) !important;
      background-color: #080713 !important;
      position: relative;
    }

    /* Ambient Atmosphere Glow matching Auth.html lines 760-761 & Reference Image */
    .ambient-glow-cyan {
      position: absolute;
      top: -48px;
      right: -48px;
      width: 250px;
      height: 250px;
      border-radius: 50%;
      background: #00a8ff;
      opacity: 0.22;
      filter: blur(55px);
      -webkit-filter: blur(55px);
      pointer-events: none;
      z-index: 1;
    }

    .ambient-glow-purple {
      position: absolute;
      bottom: 16px;
      left: -48px;
      width: 250px;
      height: 250px;
      border-radius: 50%;
      background: #7b2cff;
      opacity: 0.26;
      filter: blur(55px);
      -webkit-filter: blur(55px);
      pointer-events: none;
      z-index: 1;
    }

    /* Full-Scene 3D Conveyor Viewport (Perspective 1200px) */
    .conveyor-viewport {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 1200px;
      perspective-origin: 50% 50%;
      overflow: hidden;
      z-index: 10;
    }

    .conveyor-track {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      transform-style: flat;
      z-index: 10;
    }

    /* EXACT cardFlowToBack Keyframe Animation from Auth.html */
    @keyframes cardFlowToBack {
      0% {
        transform: translate3d(0px, 72px, 0px) scale(1);
        animation-timing-function: cubic-bezier(0.38, 0, 0.52, 1);
      }
      38% {
        transform: translate3d(0px, 218px, 0px) scale(0.94);
        animation-timing-function: cubic-bezier(0.25, 1, 0.5, 1);
      }
      100% {
        transform: translate3d(0px, -124px, 0px) scale(0.84);
      }
    }

    /* Large Immersive Cards */
    .large-stream-card {
      position: absolute !important;
      left: 50% !important;
      top: 50% !important;
      margin-left: -160px !important;
      margin-top: -88px !important;
      width: 320px !important;
      min-width: 320px !important;
      max-width: 320px !important;
      height: 176px !important;
      min-height: 176px !important;
      border-radius: 18px;
      border: none !important;
      outline: none !important;
      flex-shrink: 0 !important;
      will-change: transform, opacity;
      user-select: none;
      overflow: hidden;
      box-sizing: border-box;
      isolation: isolate;
      contain: paint;
      box-shadow: 0 24px 50px -10px rgba(0, 0, 0, 0.95);
      cursor: pointer;
    }

    /* Skin 1: Obsidian Black */
    .skin-obsidian {
      background: radial-gradient(circle at 10% 10%, rgba(135, 35, 255, 0.45) 0%, transparent 60%), #07070F !important;
      border: none !important;
      outline: none !important;
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.95);
    }

    /* Skin 2: Deep Navy */
    .skin-navy {
      background: radial-gradient(circle at 85% 20%, rgba(0, 195, 255, 0.55) 0%, rgba(10, 75, 250, 0.25) 45%, transparent 70%), #090C19 !important;
      border: none !important;
      outline: none !important;
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.95);
    }

    /* Skin 3: Hero Crisp White Card with Royal Blue Text */
    .skin-white {
      background: #FFFFFF !important;
      color: #0E1726;
      border: none !important;
      outline: none !important;
      box-shadow: 0 40px 90px -10px rgba(0, 0, 0, 0.95), 0 15px 35px rgba(0, 70, 255, 0.2);
    }

    /* Skin 4: Radiant Sapphire Blue with VISA */
    .skin-sapphire {
      background: radial-gradient(circle at 20% 15%, rgba(0, 230, 255, 0.60) 0%, transparent 55%), linear-gradient(140deg, #0A55E8 0%, #052D94 50%, #021245 100%) !important;
      border: none !important;
      outline: none !important;
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.95);
    }

    /* Skin 5: Rich Ultraviolet Purple with Mastercard */
    .skin-purple {
      background: radial-gradient(circle at 85% 15%, rgba(190, 95, 255, 0.55) 0%, transparent 65%), linear-gradient(140deg, #7417F8 0%, #36058F 55%, #12003A 100%) !important;
      border: none !important;
      outline: none !important;
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.95);
    }

    .card-content {
      position: relative;
      z-index: 10;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 16px 20px 18px 20px;
    }

    .card-row-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .card-row-bottom {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
    }

    .brand-title {
      font-size: 20px;
      font-weight: 800;
      font-family: 'Inter', sans-serif;
      color: #ffffff;
      letter-spacing: -0.03em;
    }

    .amount-mono {
      font-size: 12px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      letter-spacing: -0.02em;
    }

    .card-digits {
      font-family: 'Inter', sans-serif;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.18em;
    }

    .card-tier {
      font-size: 10px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      color: rgba(255, 255, 255, 0.4);
      text-transform: uppercase;
      letter-spacing: 0.15em;
    }

    .stream-tag-pill {
      background: #F1F4F9;
      color: #475569;
      font-size: 9.5px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      padding: 3px 8px;
      border-radius: 5px;
      letter-spacing: -0.01em;
      display: inline-block;
    }
  </style>
</head>
<body>
  <!-- Ambient Atmosphere Glow Blobs matching Auth.html & Reference Image -->
  <div class="ambient-glow-cyan"></div>
  <div class="ambient-glow-purple"></div>

  <!-- Full-Scene 3D Conveyor Viewport -->
  <div class="conveyor-viewport">
    <div class="conveyor-track" id="onb-conveyor-track">

      <!-- Card 0: Obsidian Black -->
      <div class="large-stream-card skin-obsidian" id="onb-stream-card-0">
        <div class="card-content">
          <div class="card-row-top">
            <span class="brand-title">CIKKA</span>
            <span class="amount-mono" style="color: rgba(255,255,255,0.85);">₹1,24,000</span>
          </div>
          <div class="card-row-bottom">
            <div class="card-digits" style="color: #8892B0;">•••• 2400</div>
            <span class="card-tier">Titanium</span>
          </div>
        </div>
      </div>

      <!-- Card 1: Crisp White -->
      <div class="large-stream-card skin-white" id="onb-stream-card-1">
        <div class="card-content">
          <div class="card-row-top">
            <h3 style="font-size: 18px; font-weight: 700; color: #0055FF; letter-spacing: -0.025em; font-family: 'Inter', sans-serif;">Digital Services</h3>
            <span class="amount-mono" style="color: rgba(0, 85, 255, 0.85);">₹34,200</span>
          </div>
          <div class="card-row-bottom">
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <span class="stream-tag-pill">Web products</span>
              <span class="stream-tag-pill">Domains</span>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0055FF" stroke-width="2.2" stroke-linecap="round">
              <path d="M8.5 16.5a5 5 0 0 1 0-7"/>
              <path d="M12 19a8.5 8.5 0 0 0 0-12"/>
              <path d="M15.5 21.5a12 12 0 0 0 0-17"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- Card 2: Deep Navy -->
      <div class="large-stream-card skin-navy" id="onb-stream-card-2">
        <div class="card-content">
          <div class="card-row-top">
            <span class="brand-title">CIKKA</span>
            <span class="amount-mono" style="color: #38bdf8;">₹85,600</span>
          </div>
          <div class="card-row-bottom">
            <div class="card-digits" style="color: #7E94B0;">•••• 2590</div>
            <span class="card-tier">Platinum</span>
          </div>
        </div>
      </div>

      <!-- Card 3: Sapphire Blue VISA -->
      <div class="large-stream-card skin-sapphire" id="onb-stream-card-3">
        <div class="card-content">
          <div class="card-row-top">
            <span style="font-size: 20px; font-weight: 900; font-style: italic; color: #ffffff; letter-spacing: 0.05em; font-family: 'Inter', sans-serif;">VISA</span>
            <span class="amount-mono" style="color: rgba(255,255,255,0.90);">₹2,40,000</span>
          </div>
          <div class="card-row-bottom">
            <div class="card-digits" style="color: rgba(255,255,255,0.70);">•••• 4821</div>
            <div style="font-size: 24px; font-weight: 900; font-style: italic; color: #ffffff; letter-spacing: 0.05em; font-family: 'Inter', sans-serif;">VISA</div>
          </div>
        </div>
      </div>

      <!-- Card 4: Purple Mastercard -->
      <div class="large-stream-card skin-purple" id="onb-stream-card-4">
        <div class="card-content">
          <div class="card-row-top">
            <span style="font-size: 19px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; font-family: 'Inter', sans-serif;">CIKKA PAY</span>
            <span class="amount-mono" style="color: #e9d5ff;">₹92,500</span>
          </div>
          <div class="card-row-bottom">
            <div class="card-digits" style="color: #CCD6F6;">•••• 8820</div>
            <div style="display: flex; align-items: center;">
              <div style="width: 20px; height: 20px; border-radius: 50%; background-color: #EB001B; opacity: 0.9;"></div>
              <div style="width: 20px; height: 20px; border-radius: 50%; background-color: #F79E1B; opacity: 0.9; margin-left: -8px;"></div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>

  <script>
    // Exact Vertical Slots from Auth.html
    const VERTICAL_SLOTS = [
      { y: 72, scale: 1.0, opacity: 1.0, zIndex: 25, shadow: '0 24px 50px -10px rgba(0,0,0,0.95)' },
      { y: 20, scale: 0.96, opacity: 1.0, zIndex: 24, shadow: '0 20px 42px -8px rgba(0,0,0,0.9)' },
      { y: -30, scale: 0.92, opacity: 1.0, zIndex: 23, shadow: '0 16px 34px -6px rgba(0,0,0,0.85)' },
      { y: -78, scale: 0.88, opacity: 1.0, zIndex: 22, shadow: '0 12px 28px -5px rgba(0,0,0,0.8)' },
      { y: -124, scale: 0.84, opacity: 1.0, zIndex: 21, shadow: '0 10px 22px -4px rgba(0,0,0,0.75)' }
    ];

    let onbCardDeck = [];
    let onbShuffleTimer = null;
    let onbDipTimer = null;
    let onbIsShuffling = false;

    function getOnbCards() {
      return [
        document.getElementById('onb-stream-card-0'),
        document.getElementById('onb-stream-card-1'),
        document.getElementById('onb-stream-card-2'),
        document.getElementById('onb-stream-card-3'),
        document.getElementById('onb-stream-card-4')
      ].filter(Boolean);
    }

    function applySlotToCard(cardEl, slotIdx, animated, customTransition, overrideZIndex) {
      if (!cardEl) return;
      const slot = VERTICAL_SLOTS[slotIdx];
      if (customTransition) {
        cardEl.style.transition = customTransition;
      } else if (animated) {
        cardEl.style.transition = 'transform 1.8s cubic-bezier(0.25, 1, 0.5, 1), opacity 1.8s ease';
      } else {
        cardEl.style.transition = 'none';
      }
      cardEl.style.transform = 'translate3d(0px, ' + slot.y + 'px, 0px) scale(' + slot.scale + ')';
      cardEl.style.opacity = slot.opacity;
      cardEl.style.zIndex = (overrideZIndex !== undefined) ? overrideZIndex : slot.zIndex;
      cardEl.style.boxShadow = slot.shadow;
    }

    function startVerticalCardShuffle() {
      clearTimeout(onbShuffleTimer);
      clearTimeout(onbDipTimer);
      onbIsShuffling = false;

      onbCardDeck = getOnbCards();
      if (onbCardDeck.length < 5) return;

      onbCardDeck.forEach((card, idx) => {
        card.style.animation = 'none';
        card.style.transition = 'none';
        applySlotToCard(card, idx, false);
        card.onclick = () => {
          if (onbIsShuffling) return;
          const clickedIndex = onbCardDeck.indexOf(card);
          if (clickedIndex > 0) {
            clearTimeout(onbShuffleTimer);
            clearTimeout(onbDipTimer);
            stepVerticalShuffle();
          }
        };
      });

      // First card stays for exactly 0.8s upon arriving, then 2.0s for subsequent cards
      onbShuffleTimer = setTimeout(stepVerticalShuffle, 800);
    }

    function stepVerticalShuffle() {
      if (onbIsShuffling || onbCardDeck.length < 5) return;
      onbIsShuffling = true;

      const leavingCard = onbCardDeck[0];
      const incomingCards = onbCardDeck.slice(1);

      // 1. Incoming cards in bundle advance forward in one continuous, silky flow (1.8s)
      incomingCards.forEach((card, idx) => {
        applySlotToCard(card, idx, true, 'transform 1.8s cubic-bezier(0.25, 1, 0.5, 1), opacity 1.8s ease');
      });

      // 2. Leaving card travels in ONE UNINTERRUPTED CONTINUOUS FLOW:
      leavingCard.style.transition = 'none';
      leavingCard.style.zIndex = '28';
      leavingCard.style.animation = 'cardFlowToBack 1.8s linear forwards';

      // 3. At 650ms (38% of 1.8s), leavingCard reaches the bottom dip under the bundle (behind the white block).
      // Explicitly set its z-index to 5 (strictly LOWER than all bundle cards 21-25).
      clearTimeout(onbDipTimer);
      onbDipTimer = setTimeout(() => {
        leavingCard.style.zIndex = '5';
      }, 650);

      // 4. Once the single continuous flow completes at 1800ms, settle into Slot 4 and schedule next showcase
      setTimeout(() => {
        leavingCard.style.animation = 'none';
        applySlotToCard(leavingCard, 4, false);
        leavingCard.style.zIndex = VERTICAL_SLOTS[4].zIndex;

        onbCardDeck.push(onbCardDeck.shift());
        onbIsShuffling = false;

        // 2-second showcase for the new front card
        onbShuffleTimer = setTimeout(stepVerticalShuffle, 2000);
      }, 1800);
    }

    function setCardScale(scaleVal) {
      const track = document.getElementById('onb-conveyor-track');
      if (!track) return;
      const safe = (typeof scaleVal === 'number' && scaleVal > 0) ? scaleVal : 1;
      track.style.transform = safe === 1 ? '' : 'scale(' + safe + ')';
    }
    window.setCardScale = setCardScale;

    function handleScaleMessage(event) {
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data && data.type === 'SET_CARD_SCALE' && typeof data.scale === 'number') {
          setCardScale(data.scale);
        }
      } catch (_) {}
    }

    window.addEventListener('message', handleScaleMessage);
    document.addEventListener('message', handleScaleMessage);

    if (typeof window.__CIKKA_CARD_SCALE__ === 'number' && window.__CIKKA_CARD_SCALE__ !== 1) {
      setCardScale(window.__CIKKA_CARD_SCALE__);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function() {
        if (typeof window.__CIKKA_CARD_SCALE__ === 'number' && window.__CIKKA_CARD_SCALE__ !== 1) {
          setCardScale(window.__CIKKA_CARD_SCALE__);
        }
        startVerticalCardShuffle();
      });
    } else {
      setTimeout(startVerticalCardShuffle, 80);
    }
  </script>
</body>
</html>`;
