export interface Reward3DParams {
  cashbackAmount?: number;
  ciPointsAmount?: number;
  hasCashback?: boolean;
  billTitle?: string;
  subtitleCashback?: string;
  subtitleCiPoints?: string;
}

export function getReward3DHtmlSource(params?: Reward3DParams): string {
  const hasCashback = params?.hasCashback !== undefined
    ? Boolean(params.hasCashback)
    : (params?.cashbackAmount !== undefined && params.cashbackAmount > 0);
  const cashback = hasCashback ? (params?.cashbackAmount ?? 0) : 0;
  const ciPoints = params?.ciPointsAmount ?? 0;
  const billTitle = params?.billTitle ?? 'HDFC Bank Bill Payment';
  const subtitleCashback = params?.subtitleCashback ?? `Instant Cash Credit for ${billTitle}`;
  const subtitleCiPoints = params?.subtitleCiPoints ?? `Rewards Credited for ${billTitle}`;

  const formattedCashback = Number(cashback).toLocaleString('en-IN');
  const formattedCiPoints = Number(ciPoints).toLocaleString('en-IN');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Cikka 3D Mobile Gold Coin & Banknote Experience</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }
    
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #050408;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
      color: #ffffff;
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
    }
    
    body::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }

    /* Minimal Luxury Ambient Background Bloom */
    .bg-bloom {
      position: fixed;
      inset: 0;
      background: 
        radial-gradient(circle at 50% 35%, rgba(139, 92, 246, 0.12) 0%, rgba(5, 4, 8, 0) 70%),
        #050408;
      pointer-events: none;
      z-index: 1;
    }

    /* 3D WebGL Canvas Container - Full screen background */
    #canvas-container {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 2;
    }

    /* App Outer Stage - Centers UI across all screen sizes */
    .app-stage {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
      pointer-events: none;
    }

    /* Titanium Mobile Frame Container - Strictly mobile dimensioned */
    .mobile-frame {
      position: relative;
      width: 100%;
      max-width: 420px;
      height: 100%;
      margin: 0 auto;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      pointer-events: none;
    }

    /* Minimal Ambient Bloom Inside Mobile Screen */
    .mobile-bg-bloom {
      position: absolute;
      inset: 0;
      background: 
        radial-gradient(circle at 50% 35%, rgba(139, 92, 246, 0.14) 0%, rgba(5, 4, 8, 0) 70%);
      pointer-events: none;
      z-index: 1;
      transition: opacity 0.6s ease;
    }

    /* Skip Sequence Quick Button (hidden) */
    .btn-skip-sequence {
      display: none !important;
      position: absolute;
      top: 18px;
      right: 18px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: rgba(255, 255, 255, 0.72);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      cursor: pointer;
      z-index: 50;
      pointer-events: auto;
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      transition: all 0.2s ease;
    }

    .btn-skip-sequence:hover, .btn-skip-sequence:active {
      background: rgba(255, 255, 255, 0.18);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.35);
      transform: translateY(-1px);
    }

    /* Frameless Floating Reward Display - Zero Boxes, Pure Floating Luxury Typography */
    .reward-overlay-card {
      position: absolute;
      bottom: 42px;
      left: 50%;
      transform: translateX(-50%) translateY(24px) scale(0.96);
      width: calc(100% - 32px);
      max-width: 384px;
      z-index: 25;
      padding: 12px 16px;
      background: transparent;
      border: none;
      box-shadow: none;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      opacity: 0;
      pointer-events: none;
      will-change: transform, opacity;
      backface-visibility: hidden;
      transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .reward-overlay-card::before {
      display: none;
    }

    .reward-overlay-card.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0) scale(1);
      pointer-events: auto;
    }

    /* Distinct Gold Accent for CI Points Stage */
    #cipoints-card {
      background: transparent;
      border: none;
      box-shadow: none;
    }

    .reward-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 16px;
      border-radius: 999px;
      background: rgba(216, 180, 254, 0.12);
      border: 1px solid rgba(216, 180, 254, 0.3);
      color: #f3e8ff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 1.8px;
      text-transform: uppercase;
      margin-bottom: 12px;
      box-shadow: 0 0 20px rgba(168, 85, 247, 0.35);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
    }

    .reward-badge-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #c084fc;
      box-shadow: 0 0 10px #c084fc;
    }

    /* CI Points Badge Warm Gold Theme */
    .badge-ci-points {
      background: rgba(254, 240, 138, 0.12);
      border-color: rgba(252, 211, 77, 0.38);
      color: #fef08a;
      box-shadow: 0 0 20px rgba(245, 158, 11, 0.35);
    }

    .badge-ci-points .reward-badge-dot {
      background: #fbbf24;
      box-shadow: 0 0 10px #fbbf24;
    }

    .points-number {
      font-size: 56px;
      font-weight: 900;
      letter-spacing: -2px;
      line-height: 1.02;
      margin-bottom: 6px;
      font-feature-settings: "tnum";
      font-variant-numeric: tabular-nums;
      background: linear-gradient(180deg, #ffffff 20%, #edd9ff 65%, #c084fc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      filter: drop-shadow(0 8px 24px rgba(168, 85, 247, 0.45));
    }

    .points-number-gold {
      background: linear-gradient(180deg, #ffffff 20%, #fef08a 65%, #f59e0b 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      filter: drop-shadow(0 8px 24px rgba(245, 158, 11, 0.5));
    }

    .points-label {
      font-size: 12px;
      font-weight: 800;
      color: rgba(233, 213, 255, 0.9);
      letter-spacing: 2.2px;
      text-transform: uppercase;
      margin-bottom: 8px;
    }

    .points-label-gold {
      color: rgba(253, 224, 71, 0.95);
    }

    .reward-subtitle {
      font-size: 12px;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.65);
      line-height: 1.45;
      max-width: 300px;
      margin: 0 auto;
    }

    /* Final Summary Stacked Container - Frameless Floating Layout */
    .final-summary-container {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) scale(0.96);
      width: calc(100% - 32px);
      max-width: 384px;
      z-index: 35;
      display: flex;
      flex-direction: column;
      gap: 16px;
      opacity: 0;
      pointer-events: none;
      will-change: transform, opacity;
      backface-visibility: hidden;
      transition: transform 0.7s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .final-summary-container.show {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
      pointer-events: auto;
    }

    .summary-card {
      position: relative;
      width: 100%;
      padding: 8px 12px;
      background: transparent;
      border: none;
      box-shadow: none;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      opacity: 0;
      will-change: transform, opacity;
      backface-visibility: hidden;
    }

    .summary-card::before {
      display: none;
    }

    #summary-card-1 {
      border: none;
      box-shadow: none;
    }

    #summary-card-2 {
      border: none;
      box-shadow: none;
    }

    .summary-divider {
      width: 55%;
      height: 1px;
      margin: 2px auto;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), transparent);
    }

    /* Luxury Sleek White CTA Button */
    .btn-explore-store {
      width: 100%;
      height: 54px;
      margin-top: 14px;
      padding: 0 24px;
      border-radius: 999px;
      background: linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%);
      color: #050408;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.3px;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      opacity: 0;
      box-shadow: 0 12px 35px rgba(255, 255, 255, 0.25), 0 4px 12px rgba(0, 0, 0, 0.5);
      transition: background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
      pointer-events: auto !important;
      touch-action: manipulation !important;
      position: relative;
      z-index: 10000 !important;
      user-select: none;
      -webkit-user-select: none;
    }

    .btn-explore-store:hover, .btn-explore-store:active {
      background: #e2e8f0;
      transform: scale(0.97);
      box-shadow: 0 16px 45px rgba(255, 255, 255, 0.42);
    }
  </style>
</head>
<body>

  <div class="bg-bloom"></div>

  <!-- 3D WebGL Canvas Container - Full screen background -->
  <div id="canvas-container"></div>

  <div class="app-stage">
    <!-- Titanium Mobile UI Phone Frame -->
    <div class="mobile-frame">
      <div class="mobile-bg-bloom"></div>

      <!-- STAGE 1: Frameless Floating Cashback Display -->
      <div id="cashback-card" class="reward-overlay-card">
        <div class="reward-badge">
          <span class="reward-badge-dot"></span>
          <span>Cashback Unlocked</span>
        </div>

        <div id="cashback-counter" class="points-number">₹0</div>
        <div class="points-label">Cashback Offer</div>
        
        <div class="reward-subtitle">
          ${subtitleCashback}
        </div>
      </div>

      <!-- STAGE 2: Frameless Floating CI Points Display -->
      <div id="cipoints-card" class="reward-overlay-card">
        <div class="reward-badge badge-ci-points">
          <span class="reward-badge-dot"></span>
          <span>CI Points Unlocked</span>
        </div>

        <div id="cipoints-counter" class="points-number points-number-gold">0</div>
        <div class="points-label points-label-gold">CI Points Offered</div>
        
        <div class="reward-subtitle">
          ${subtitleCiPoints}
        </div>
      </div>

      <!-- FINAL STAGE: Frameless Summary Display & Explore Store Button -->
      <div id="final-summary-stage" class="final-summary-container">
        ${hasCashback ? `
        <!-- 1st Reward: Frameless Cashback -->
        <div id="summary-card-1" class="summary-card">
          <div class="reward-badge">
            <span class="reward-badge-dot"></span>
            <span>Cashback Unlocked</span>
          </div>
          <div class="points-number">₹${formattedCashback}</div>
          <div class="points-label">Cashback Offer</div>
          <div class="reward-subtitle">${subtitleCashback}</div>
        </div>

        <!-- Sleek Luminous Divider -->
        <div class="summary-divider"></div>
        ` : ''}

        <!-- 2nd Reward: Frameless CI Points -->
        <div id="summary-card-2" class="summary-card">
          <div class="reward-badge badge-ci-points">
            <span class="reward-badge-dot"></span>
            <span>CI Points Unlocked</span>
          </div>
          <div class="points-number points-number-gold">${formattedCiPoints}</div>
          <div class="points-label points-label-gold">CI Points Offered</div>
          <div class="reward-subtitle">${subtitleCiPoints}</div>
        </div>

        <!-- Luxury White CTA Button -->
        <button id="btn-explore-store" class="btn-explore-store" onclick="handleExploreStoreClick()">
          <span>Explore Rewards Store</span>
          <span style="font-size: 17px; margin-left: 2px;">→</span>
        </button>
      </div>
    </div>
  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/BufferGeometryUtils.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>

  <script>
    // Communication bridge with React Native
    function postBridgeMessage(type, payload = {}) {
      const data = JSON.stringify({ type, ...payload });
      try {
        if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
          window.ReactNativeWebView.postMessage(data);
        }
      } catch (err) {}
      try {
        if (window.parent && typeof window.parent.postMessage === 'function') {
          window.parent.postMessage(data, '*');
        }
      } catch (err) {}
      try {
        if (window.postMessage) {
          window.postMessage(data, '*');
        }
      } catch (err) {}
    }

    function handleExploreStoreClick() {
      const btn = document.getElementById('btn-explore-store');
      if (btn) {
        btn.style.opacity = '0.7';
        btn.style.transform = 'scale(0.96)';
      }
      postBridgeMessage('EXPLORE_STORE', {
        cashback: ${cashback},
        ciPoints: ${ciPoints}
      });
    }

    function setupExploreButton() {
      const btn = document.getElementById('btn-explore-store');
      if (!btn) return;
      const onTrigger = function(e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        handleExploreStoreClick();
      };
      btn.onclick = onTrigger;
      btn.ontouchend = onTrigger;
      btn.addEventListener('click', onTrigger, { capture: true });
      btn.addEventListener('touchend', onTrigger, { capture: true });
      btn.addEventListener('pointerup', onTrigger, { capture: true });
    }

    // --- 1. Scene & Renderer Setup for Mobile UI ---
    const container = document.getElementById('canvas-container');
    const width = container.clientWidth || window.innerWidth || 390;
    const height = container.clientHeight || window.innerHeight || 820;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 12.5);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.2, 0);
    controls.enableRotate = false;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = false;

    // --- 2. High-Contrast Studio HDR Environment Map ---
    function createStudioEnvironment() {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x050408);

      const keyMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const keyBox = new THREE.Mesh(new THREE.PlaneGeometry(32, 18), keyMat);
      keyBox.position.set(-16, 22, 16);
      keyBox.lookAt(0, 0, 0);
      envScene.add(keyBox);

      const warmMat = new THREE.MeshBasicMaterial({ color: 0xffc83b });
      const warmBox = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), warmMat);
      warmBox.position.set(16, 14, 12);
      warmBox.lookAt(0, 0, 0);
      envScene.add(warmBox);

      const rimMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
      const rimBox = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), rimMat);
      rimBox.position.set(12, 16, -20);
      rimBox.lookAt(0, 0, 0);
      envScene.add(rimBox);

      const renderTarget = pmremGenerator.fromScene(envScene);
      return renderTarget.texture;
    }

    const envMap = createStudioEnvironment();
    scene.environment = envMap;

    // --- 3. Studio Directional Lighting with Contact Shadows ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.22);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.0);
    keyLight.position.set(-10, 16, 14);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd8b4fe, 0.6);
    fillLight.position.set(12, -6, 10);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 1.4);
    rimLight.position.set(8, 12, -14);
    scene.add(rimLight);

    // --- 4. Deep Metallic PBR Materials ---
    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xc89929,           // Rich 24K gold tone
      emissive: 0x000000,        // Zero emissive wash
      metalness: 0.98,
      roughness: 0.20,
      clearcoat: 0.25,
      clearcoatRoughness: 0.15,
      reflectivity: 1.0,
      envMapIntensity: 1.85
    });

    const purpleDiscMaterial = new THREE.MeshStandardMaterial({
      color: 0x361642,           // Royal obsidian purple satin metal
      metalness: 0.55,
      roughness: 0.38,
      envMapIntensity: 1.2
    });

    // --- 6. Construct Detailed 3D Coin with Printed Cikka Logo ---
    function buildDetailedCoinGeometries() {
      const rOut = 0.44;
      const rIn = 0.33;
      const th = 0.09;

      const goldGeoms = [];

      const rShape = new THREE.Shape();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        if (i === 0) rShape.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        else rShape.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      }
      const rHole = new THREE.Path();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        if (i === 0) rHole.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        else rHole.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      }
      rShape.holes.push(rHole);

      const gRim = new THREE.ExtrudeGeometry(rShape, { depth: th, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
      gRim.center();
      goldGeoms.push(gRim);

      const bShape = new THREE.Shape();
      const rbOut = rIn + 0.01;
      const rbIn = rIn - 0.03;
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        if (i === 0) bShape.moveTo(Math.cos(a) * rbOut, Math.sin(a) * rbOut);
        else bShape.lineTo(Math.cos(a) * rbOut, Math.sin(a) * rbOut);
      }
      const bHole = new THREE.Path();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        if (i === 0) bHole.moveTo(Math.cos(a) * rbIn, Math.sin(a) * rbIn);
        else bHole.lineTo(Math.cos(a) * rbIn, Math.sin(a) * rbIn);
      }
      bShape.holes.push(bHole);
      const gBevel = new THREE.ExtrudeGeometry(bShape, { depth: th + 0.015, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
      gBevel.center();
      goldGeoms.push(gBevel);

      function addPrintedLogo(zOffset, rotateY = false) {
        const s = 0.0014;
        const cx = 250, cy = 250;
        function tx(x) { return (x - cx) * s; }
        function ty(y) { return (cy - y) * s; }

        const lExt = { depth: 0.03, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2 };

        const wShape = new THREE.Shape();
        const wPts = [[285, 106], [413, 106], [289, 241], [223, 241], [223, 173]];
        wShape.moveTo(tx(wPts[0][0]), ty(wPts[0][1]));
        for (let i = 1; i < wPts.length; i++) wShape.lineTo(tx(wPts[i][0]), ty(wPts[i][1]));
        wShape.closePath();
        const gW = new THREE.ExtrudeGeometry(wShape, lExt);
        if (rotateY) gW.rotateY(Math.PI);
        gW.translate(0, 0, zOffset);
        goldGeoms.push(gW);

        const bdShape = new THREE.Shape();
        const bdPts = [[89, 242], [222, 242], [299, 319], [299, 385], [232, 385]];
        bdShape.moveTo(tx(bdPts[0][0]), ty(bdPts[0][1]));
        for (let i = 1; i < bdPts.length; i++) bdShape.lineTo(tx(bdPts[i][0]), ty(bdPts[i][1]));
        bdShape.closePath();
        const gBd = new THREE.ExtrudeGeometry(bdShape, lExt);
        if (rotateY) gBd.rotateY(Math.PI);
        gBd.translate(0, 0, zOffset);
        goldGeoms.push(gBd);

        const dShape = new THREE.Shape();
        const dCx = tx(166), dCy = ty(192), dR = 28.5 * s;
        for (let i = 0; i <= 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          if (i === 0) dShape.moveTo(dCx + Math.cos(a) * dR, dCy + Math.sin(a) * dR);
          else dShape.lineTo(dCx + Math.cos(a) * dR, dCy + Math.sin(a) * dR);
        }
        const gD = new THREE.ExtrudeGeometry(dShape, lExt);
        if (rotateY) gD.rotateY(Math.PI);
        gD.translate(0, 0, zOffset);
        goldGeoms.push(gD);
      }

      addPrintedLogo((th / 2) + 0.004, false);
      addPrintedLogo(-(th / 2) - 0.034, true);

      const mergedGoldGeo = (window.THREE && THREE.BufferGeometryUtils) ? THREE.BufferGeometryUtils.mergeBufferGeometries(goldGeoms) : goldGeoms[0];

      const purpleGeo = new THREE.CylinderGeometry(rIn - 0.015, rIn - 0.015, th - 0.008, 24);
      purpleGeo.rotateX(Math.PI / 2);

      return { goldGeo: mergedGoldGeo, purpleGeo: purpleGeo };
    }

    const { goldGeo: pGoldGeo, purpleGeo: pDiscGeo } = buildDetailedCoinGeometries();

    // --- 6.5 Dynamic Cikka Currency Banknote Texture & Geometry ---
    function createCikkaBanknoteTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 436; // 2.35:1 aspect ratio matching banknote
      const ctx = canvas.getContext('2d');

      // Parchment Base Tone
      const bgGrad = ctx.createRadialGradient(512, 218, 50, 512, 218, 550);
      bgGrad.addColorStop(0, '#f2ede0');
      bgGrad.addColorStop(0.6, '#e4dccb');
      bgGrad.addColorStop(1, '#cbbfab');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1024, 436);

      // Paper Grain Jitter
      for (let i = 0; i < 6000; i++) {
        ctx.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.035) + ')';
        ctx.fillRect(Math.random() * 1024, Math.random() * 436, 1.5, 1.5);
      }

      // Engraved Intaglio Border Frame
      ctx.strokeStyle = '#233328';
      ctx.lineWidth = 10;
      ctx.strokeRect(18, 18, 988, 400);

      ctx.lineWidth = 3;
      ctx.strokeRect(26, 26, 972, 384);
      ctx.strokeRect(34, 34, 956, 368);

      // Guilloche Wave Lines Top/Bottom
      ctx.strokeStyle = 'rgba(35, 51, 40, 0.4)';
      ctx.lineWidth = 1.5;
      for (let y = 38; y <= 58; y += 4) {
        ctx.beginPath();
        for (let x = 40; x <= 984; x += 10) {
          const waveY = y + Math.sin(x * 0.05) * 6;
          if (x === 40) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.stroke();
      }

      for (let y = 378; y <= 398; y += 4) {
        ctx.beginPath();
        for (let x = 40; x <= 984; x += 10) {
          const waveY = y + Math.sin(x * 0.05) * 6;
          if (x === 40) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.stroke();
      }

      // Corner Medallion Circles
      const corners = [[50, 50], [974, 50], [50, 386], [974, 386]];
      corners.forEach(([cx, cy]) => {
        ctx.fillStyle = '#233328';
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#e4dccb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Central Cikka Logo Emblem (Engraved Metallic Green Tone)
      const scale = 1.3;
      const cX = 512, cY = 218;
      
      function tx(x) { return cX + (x - 250) * scale; }
      function ty(y) { return cY + (y - 250) * scale; }

      ctx.fillStyle = '#1c2820';

      // Wing
      ctx.beginPath();
      const wPts = [[285, 106], [413, 106], [289, 241], [223, 241], [223, 173]];
      ctx.moveTo(tx(wPts[0][0]), ty(wPts[0][1]));
      for (let i = 1; i < wPts.length; i++) ctx.lineTo(tx(wPts[i][0]), ty(wPts[i][1]));
      ctx.closePath();
      ctx.fill();

      // Body
      ctx.beginPath();
      const bPts = [[89, 242], [222, 242], [299, 319], [299, 385], [232, 385]];
      ctx.moveTo(tx(bPts[0][0]), ty(bPts[0][1]));
      for (let i = 1; i < bPts.length; i++) ctx.lineTo(tx(bPts[i][0]), ty(bPts[i][1]));
      ctx.closePath();
      ctx.fill();

      // Dot
      ctx.beginPath();
      ctx.arc(tx(166), ty(192), 28.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      // Hatching Lines inside Cikka Logo
      ctx.strokeStyle = 'rgba(242, 237, 224, 0.32)';
      ctx.lineWidth = 1.5;
      for (let l = -200; l < 200; l += 8) {
        ctx.beginPath();
        ctx.moveTo(cX + l - 100, cY - 100);
        ctx.lineTo(cX + l + 100, cY + 100);
        ctx.stroke();
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = 16;
      return texture;
    }

    function createCurvedBanknoteGeometry() {
      const geo = new THREE.PlaneGeometry(1.25, 0.54, 10, 5);
      const pos = geo.attributes.position;

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);

        // Organic paper wave bend/curl along length and width
        const bendZ = Math.sin((x / 1.25 + 0.5) * Math.PI) * 0.075 + Math.cos((y / 0.54) * Math.PI * 1.5) * 0.030;
        pos.setZ(i, bendZ);
      }

      geo.computeVertexNormals();
      return geo;
    }

    const noteTexture = createCikkaBanknoteTexture();
    const noteGeo = createCurvedBanknoteGeometry();
    const noteMaterial = new THREE.MeshStandardMaterial({
      map: noteTexture,
      side: THREE.DoubleSide,
      roughness: 0.75, // Soft paper matte finish
      metalness: 0.0,  // Zero metallic sheen
      envMapIntensity: 0.6
    });

    // --- 6.6 Standalone Emerging Master Banknote Mesh (STAGE 1) ---
    const masterNoteMesh = new THREE.Mesh(noteGeo, noteMaterial);
    masterNoteMesh.position.set(0, -2.0, 0);
    masterNoteMesh.scale.set(0, 0, 0);
    scene.add(masterNoteMesh);

    // --- 6.7 Standalone Emerging Master Gold Coin Mesh (STAGE 2) ---
    const heroRadius = 2.0;
    const heroThickness = 0.38;
    const heroInnerRadius = 1.55;

    const masterCoinGroup = new THREE.Group();
    masterCoinGroup.position.set(0, -2.0, 0);
    masterCoinGroup.scale.set(0, 0, 0);

    const rimShape = new THREE.Shape();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      if (i === 0) rimShape.moveTo(Math.cos(a) * heroRadius, Math.sin(a) * heroRadius);
      else rimShape.lineTo(Math.cos(a) * heroRadius, Math.sin(a) * heroRadius);
    }
    const rimHole = new THREE.Path();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      if (i === 0) rimHole.moveTo(Math.cos(a) * heroInnerRadius, Math.sin(a) * heroInnerRadius);
      else rimHole.lineTo(Math.cos(a) * heroInnerRadius, Math.sin(a) * heroInnerRadius);
    }
    rimShape.holes.push(rimHole);

    const rimGeo = new THREE.ExtrudeGeometry(rimShape, { depth: heroThickness, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 4 });
    rimGeo.center();
    masterCoinGroup.add(new THREE.Mesh(rimGeo, goldMaterial));

    const discGeo = new THREE.CylinderGeometry(heroInnerRadius - 0.03, heroInnerRadius - 0.03, heroThickness - 0.02, 64);
    discGeo.rotateX(Math.PI / 2);
    masterCoinGroup.add(new THREE.Mesh(discGeo, purpleDiscMaterial));

    function createCikkaLogoGroup() {
      const scale = 0.0070;
      const cx = 250, cy = 250;
      function tx(x) { return (x - cx) * scale; }
      function ty(y) { return (cy - y) * scale; }

      const logoGroup = new THREE.Group();
      const logoExtrude = { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3 };

      const wingShape = new THREE.Shape();
      const wingPts = [[285, 106], [413, 106], [289, 241], [223, 241], [223, 173]];
      wingShape.moveTo(tx(wingPts[0][0]), ty(wingPts[0][1]));
      for (let i = 1; i < wingPts.length; i++) wingShape.lineTo(tx(wingPts[i][0]), ty(wingPts[i][1]));
      wingShape.closePath();
      logoGroup.add(new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, logoExtrude), goldMaterial));

      const bodyShape = new THREE.Shape();
      const bodyPts = [[89, 242], [222, 242], [299, 319], [299, 385], [232, 385]];
      bodyShape.moveTo(tx(bodyPts[0][0]), ty(bodyPts[0][1]));
      for (let i = 1; i < bodyPts.length; i++) bodyShape.lineTo(tx(bodyPts[i][0]), ty(bodyPts[i][1]));
      bodyShape.closePath();
      logoGroup.add(new THREE.Mesh(new THREE.ExtrudeGeometry(bodyShape, logoExtrude), goldMaterial));

      const dotShape = new THREE.Shape();
      const dCx = tx(166), dCy = ty(192), dR = 28.5 * scale;
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        if (i === 0) dotShape.moveTo(dCx + Math.cos(a) * dR, dCy + Math.sin(a) * dR);
        else dotShape.lineTo(dCx + Math.cos(a) * dR, dCy + Math.sin(a) * dR);
      }
      logoGroup.add(new THREE.Mesh(new THREE.ExtrudeGeometry(dotShape, logoExtrude), goldMaterial));

      return logoGroup;
    }

    const heroLogoOffset = (heroThickness / 2) + 0.01;
    const heroLogoFront = createCikkaLogoGroup();
    heroLogoFront.position.set(0, 0, heroLogoOffset);
    masterCoinGroup.add(heroLogoFront);

    const heroLogoBack = createCikkaLogoGroup();
    heroLogoBack.position.set(0, 0, -heroLogoOffset);
    heroLogoBack.rotation.y = Math.PI;
    masterCoinGroup.add(heroLogoBack);

    scene.add(masterCoinGroup);

    // --- 7. Volumetric Solid Pyramid Mountain Physics Engine (1 Note per 10 Coins) ---
    const NUM_COINS = 2400; // 2,400 coins
    const NUM_NOTES = 240;  // 240 banknotes (Exact 1:10 ratio!)

    const instancedGoldMesh = new THREE.InstancedMesh(pGoldGeo, goldMaterial, NUM_COINS);
    const instancedPurpleMesh = new THREE.InstancedMesh(pDiscGeo, purpleDiscMaterial, NUM_COINS);
    const instancedNoteMesh = new THREE.InstancedMesh(noteGeo, noteMaterial, NUM_NOTES);

    scene.add(instancedGoldMesh);
    scene.add(instancedPurpleMesh);
    scene.add(instancedNoteMesh);

    const coinsPhysics = [];
    const notesPhysics = [];

    const gravity = -0.0065;       // Snappy, satisfying gravity acceleration
    const baseFloorY = -5.4;       // True bottom floor level of mobile screen
    const pyramidPeakHeight = 3.3;  // Mountain height filling EXACTLY 33% (1/3rd) of screen height from bottom!
    const pyramidRadius = 5.8;      // Wide mountain spread across bottom screen floor
    const floorFriction = 0.85;
    const bounceDamping = 0.12;

    function getPyramidSurfaceY(x, z) {
      const r = Math.sqrt(x * x + (z + 0.2) * (z + 0.2));
      if (r >= pyramidRadius) return baseFloorY;

      const slopeRatio = 1.0 - (r / pyramidRadius);
      return baseFloorY + (pyramidPeakHeight * Math.pow(slopeRatio, 1.10));
    }

    function getFlatCoinTilt(x, z) {
      const radialAngle = Math.atan2(z + 0.2, x);
      const r = Math.sqrt(x * x + (z + 0.2) * (z + 0.2));
      const slopeAngle = r < pyramidRadius ? 0.45 * (1.0 - r / pyramidRadius) : 0;

      // Organic 3D random scatter across mountain slope contours
      const baseRx = Math.PI * 0.25 + (Math.random() * 0.45);
      const tiltX = (Math.random() - 0.5) * 0.35 + (Math.cos(radialAngle) * slopeAngle);
      const tiltZ = (Math.random() - 0.5) * 0.45 + (Math.sin(radialAngle) * slopeAngle);

      return {
        rx: baseRx + tiltX,
        ry: Math.random() * Math.PI * 2, // Organic 360-degree natural rotation variety
        rz: tiltZ
      };
    }

    function initSingleRainCascade() {
      coinsPhysics.length = 0;
      notesPhysics.length = 0;

      // 1. All 2,400 Coins cascade down in an energetic, shimmering waterfall shower
      for (let i = 0; i < NUM_COINS; i++) {
        const c = {};

        const theta = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * 4.4;
        
        c.x = Math.cos(theta) * dist;
        c.z = Math.sin(theta) * dist - 0.2;
        
        c.y = 8.0 + (i * 0.0022) + (Math.random() * 1.5);

        c.vx = (Math.random() - 0.5) * 0.015;
        c.vy = -(Math.random() * 0.035 + 0.05); // Energetic cascading fall
        c.vz = (Math.random() - 0.5) * 0.015;

        c.rx = Math.random() * Math.PI * 2;
        c.ry = Math.random() * Math.PI * 2;
        c.rz = Math.random() * Math.PI * 2;

        c.vrx = (Math.random() - 0.5) * 0.07;
        c.vry = (Math.random() - 0.5) * 0.07;
        c.vrz = (Math.random() - 0.5) * 0.07;

        c.scale = Math.random() * 0.25 + 0.54;
        c.settled = false;

        coinsPhysics.push(c);
      }

      // 2. All 240 Banknotes flutter down in harmony
      for (let i = 0; i < NUM_NOTES; i++) {
        const n = {};

        const theta = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * 4.0;

        n.x = Math.cos(theta) * dist;
        n.z = Math.sin(theta) * dist - 0.2;

        n.y = 9.0 + (i * 0.016) + (Math.random() * 1.5);

        n.vx = (Math.random() - 0.5) * 0.012;
        n.vy = -(Math.random() * 0.030 + 0.04); // Graceful fluttering float
        n.vz = (Math.random() - 0.5) * 0.012;

        n.rx = Math.random() * Math.PI * 2;
        n.ry = Math.random() * Math.PI * 2;
        n.rz = Math.random() * Math.PI * 2;

        n.vrx = (Math.random() - 0.5) * 0.04;
        n.vry = (Math.random() - 0.5) * 0.04;
        n.vrz = (Math.random() - 0.5) * 0.04;

        n.scale = Math.random() * 0.2 + 0.90;
        n.settled = false;

        notesPhysics.push(n);
      }
    }

    initSingleRainCascade();

    // --- 8. Solid Flat Coin & Banknote Mountain Stacking Loop ---
    const matrix = new THREE.Matrix4();
    const posVec = new THREE.Vector3();
    const rotEuler = new THREE.Euler();
    const quatRot = new THREE.Quaternion();
    const scaleVec = new THREE.Vector3();

    const clock = new THREE.Clock();

    function updatePhysics() {
      const time = clock.getElapsedTime();

      // 1. Update Coins Physics
      for (let i = 0; i < NUM_COINS; i++) {
        const c = coinsPhysics[i];

        if (!c.settled) {
          c.vy += gravity;

          c.x += c.vx;
          c.y += c.vy;
          c.z += c.vz;

          c.rx += c.vrx;
          c.ry += c.vry;
          c.rz += c.vrz;

          const targetY = getPyramidSurfaceY(c.x, c.z);

          if (c.y <= targetY) {
            c.y = targetY + (Math.random() * 0.06);

            const tilt = getFlatCoinTilt(c.x, c.z);

            c.rx += (tilt.rx - c.rx) * 0.3;
            c.ry += (tilt.ry - c.ry) * 0.3;
            c.rz += (tilt.rz - c.rz) * 0.3;

            if (Math.abs(c.vy) > 0.01) {
              c.vy = -c.vy * bounceDamping;
            } else {
              c.vy = 0;
            }

            c.vx *= floorFriction;
            c.vz *= floorFriction;

            c.vrx *= 0.5;
            c.vry *= 0.5;
            c.vrz *= 0.5;

            if (Math.abs(c.vy) < 0.004 && Math.abs(c.vx) < 0.004 && Math.abs(c.vz) < 0.004) {
              c.settled = true;
              c.vy = 0;
              c.vx = 0;
              c.vz = 0;
              c.vrx = 0;
              c.vry = 0;
              c.vrz = 0;
              c.rx = tilt.rx;
              c.ry = tilt.ry;
              c.rz = tilt.rz;
            }
          }

          if (c.y < baseFloorY) {
            c.y = baseFloorY;
            c.settled = true;
          }
        }

        posVec.set(c.x, c.y, c.z);
        rotEuler.set(c.rx, c.ry, c.rz);
        quatRot.setFromEuler(rotEuler);
        scaleVec.set(c.scale, c.scale, c.scale);

        matrix.compose(posVec, quatRot, scaleVec);
        instancedGoldMesh.setMatrixAt(i, matrix);
        instancedPurpleMesh.setMatrixAt(i, matrix);
      }

      // 2. Update Banknotes Physics
      for (let i = 0; i < NUM_NOTES; i++) {
        const n = notesPhysics[i];

        if (!n.settled) {
          n.vy += gravity * 0.85;

          n.x += n.vx + Math.sin(time * 3.0 + i) * 0.004;
          n.y += n.vy;
          n.z += n.vz;

          n.rx += n.vrx;
          n.ry += n.vry;
          n.rz += n.vrz;

          const targetY = getPyramidSurfaceY(n.x, n.z);

          if (n.y <= targetY) {
            n.y = targetY + (Math.random() * 0.04);

            const tilt = getFlatCoinTilt(n.x, n.z);

            n.rx += (tilt.rx - n.rx) * 0.45;
            n.ry += (tilt.ry - n.ry) * 0.45;
            n.rz += (tilt.rz - n.rz) * 0.45;

            if (Math.abs(n.vy) > 0.01) {
              n.vy = -n.vy * 0.1;
            } else {
              n.vy = 0;
            }

            n.vx *= 0.8;
            n.vz *= 0.8;
            n.vrx *= 0.4;
            n.vry *= 0.4;
            n.vrz *= 0.4;

            if (Math.abs(n.vy) < 0.004 && Math.abs(n.vx) < 0.004) {
              n.settled = true;
              n.vy = 0;
              n.vx = 0;
              n.vz = 0;
              n.vrx = 0;
              n.vry = 0;
              n.vrz = 0;
              n.rx = tilt.rx;
              n.ry = tilt.ry;
              n.rz = tilt.rz;
            }
          }

          if (n.y < baseFloorY) {
            n.y = baseFloorY;
            n.settled = true;
          }
        }

        posVec.set(n.x, n.y, n.z);
        rotEuler.set(n.rx, n.ry, n.rz);
        quatRot.setFromEuler(rotEuler);
        scaleVec.set(n.scale, n.scale, n.scale);

        matrix.compose(posVec, quatRot, scaleVec);
        instancedNoteMesh.setMatrixAt(i, matrix);
      }

      instancedGoldMesh.instanceMatrix.needsUpdate = true;
      instancedPurpleMesh.instanceMatrix.needsUpdate = true;
      instancedNoteMesh.instanceMatrix.needsUpdate = true;
    }

    // --- 9. TWO-STAGE REWARD SEQUENCE: STAGE 1 (CASHBACK) THEN STAGE 2 (CI POINTS) ---
    let sequenceStarted = false;
    let stage2Started = false;

    function showCashbackCard() {
      const card = document.getElementById('cashback-card');
      if (card) card.classList.add('show');
      postBridgeMessage('STAGE_CHANGE', { stage: 1, name: 'CASHBACK' });

      // Silky smooth count-up to Cashback
      const obj = { val: 0 };
      const counterEl = document.getElementById('cashback-counter');
      gsap.to(obj, {
        val: ${cashback},
        duration: 1.0,
        ease: "power2.out",
        onUpdate: () => {
          if (counterEl) counterEl.textContent = '₹' + Math.floor(obj.val).toLocaleString('en-IN');
        }
      });
    }

    function showCIPointsCard() {
      const card = document.getElementById('cipoints-card');
      if (card) card.classList.add('show');
      postBridgeMessage('STAGE_CHANGE', { stage: 2, name: 'CI_POINTS' });

      // Silky smooth count-up to CI Points
      const obj = { val: 0 };
      const counterEl = document.getElementById('cipoints-counter');
      gsap.to(obj, {
        val: ${ciPoints},
        duration: 1.0,
        ease: "power2.out",
        onUpdate: () => {
          if (counterEl) counterEl.textContent = Math.floor(obj.val).toLocaleString('en-IN');
        }
      });
    }

    // STAGE 1: 3D MASTER BANKNOTE SPINS UP TO UPPER-CENTER -> GLIDES DOWN INTO CASHBACK CARD
    function startStage1Cashback() {
      if (sequenceStarted) return;
      sequenceStarted = true;

      // 1. Standalone 3D Banknote emerges UP out from mountain pile with elegant 3D spin
      masterNoteMesh.position.set(0, -2.5, 0.5);
      masterNoteMesh.scale.set(0, 0, 0);
      masterNoteMesh.rotation.set(-0.25, -Math.PI * 2, 0);

      gsap.to(masterNoteMesh.position, {
        y: 1.5,
        z: 2.8, // Upper-center of mobile screen UI, leaving bottom clear for card
        duration: 1.1,
        ease: "power2.out"
      });

      gsap.to(masterNoteMesh.scale, {
        x: 1.85,
        y: 1.85,
        z: 1.85,
        duration: 1.1,
        ease: "power2.out"
      });

      gsap.to(masterNoteMesh.rotation, {
        x: 0.22,
        y: 0,
        z: 0.04,
        duration: 1.1,
        ease: "power2.out",
        onComplete: () => {
          // Hover showcase for 0.7s so user can admire the banknote
          gsap.to(masterNoteMesh.position, {
            y: 1.56,
            duration: 0.7,
            yoyo: true,
            repeat: 1,
            ease: "sine.inOut"
          });

          // Banknote glides gracefully DOWN into the Cashback Card Box & dissolves
          setTimeout(() => {
            gsap.to(masterNoteMesh.position, {
              y: -2.0,
              z: 1.0,
              duration: 0.75,
              ease: "power2.in"
            });
            gsap.to(masterNoteMesh.rotation, {
              x: 0.55,
              duration: 0.75,
              ease: "power2.in"
            });
            gsap.to(masterNoteMesh.scale, {
              x: 0,
              y: 0,
              z: 0,
              duration: 0.75,
              ease: "power2.in",
              onComplete: () => {
                // Card impact pulse!
                const card = document.getElementById('cashback-card');
                if (card) {
                  gsap.fromTo(card, { scale: 1 }, { scale: 1.03, duration: 0.15, yoyo: true, repeat: 1, ease: "power1.out" });
                }
                setTimeout(proceedToStage2, 400);
              }
            });
          }, 700);
        }
      });

      // Reveal Cashback card with count-up starting slightly after banknote appears
      setTimeout(() => {
        showCashbackCard();
      }, 250);
    }

    // STAGE 2: 3D MASTER GOLD COIN SPINS UP TO UPPER-CENTER -> GLIDES DOWN INTO CI POINTS CARD
    function proceedToStage2() {
      if (stage2Started) return;
      stage2Started = true;

      // Hide Cashback Card Box
      const cbCard = document.getElementById('cashback-card');
      if (cbCard) cbCard.classList.remove('show');

      // 250ms transition to Stage 2
      setTimeout(() => {
        // 1. 3D Master Gold Coin emerges UP with rapid metallic spin
        masterCoinGroup.position.set(0, -2.5, 0.5);
        masterCoinGroup.scale.set(0, 0, 0);
        masterCoinGroup.rotation.set(0.2, -Math.PI * 2.5, 0);

        gsap.to(masterCoinGroup.position, {
          y: 1.5,
          z: 2.8,
          duration: 1.1,
          ease: "power2.out"
        });

        gsap.to(masterCoinGroup.scale, {
          x: 0.65,
          y: 0.65,
          z: 0.65,
          duration: 1.1,
          ease: "power2.out"
        });

        gsap.to(masterCoinGroup.rotation, {
          x: 0.22,
          y: 0,
          z: 0,
          duration: 1.1,
          ease: "power2.out",
          onComplete: () => {
            // Hover showcase
            gsap.to(masterCoinGroup.position, {
              y: 1.56,
              duration: 0.7,
              yoyo: true,
              repeat: 1,
              ease: "sine.inOut"
            });

            // Gold Coin glides straight DOWN into CI Points Card Box & dissolves
            setTimeout(() => {
              gsap.to(masterCoinGroup.position, {
                y: -2.0,
                z: 1.0,
                duration: 0.75,
                ease: "power2.in"
              });
              gsap.to(masterCoinGroup.rotation, {
                x: 0.55,
                duration: 0.75,
                ease: "power2.in"
              });
              gsap.to(masterCoinGroup.scale, {
                x: 0,
                y: 0,
                z: 0,
                duration: 0.75,
                ease: "power2.in",
                onComplete: () => {
                  const card = document.getElementById('cipoints-card');
                  if (card) {
                    gsap.fromTo(card, { scale: 1 }, { scale: 1.03, duration: 0.15, yoyo: true, repeat: 1, ease: "power1.out" });
                  }
                  setTimeout(triggerRewardsBlast, 400);
                }
              });
            }, 700);
          }
        });

        // Reveal CI Points card
        setTimeout(() => {
          showCIPointsCard();
        }, 250);
      }, 250);
    }

    // AESTHETIC REWARD DISPERSION: Zero-gravity float of background pile & reveal final summary
    function triggerRewardsBlast() {
      // Hide single stage cards
      const cbCard = document.getElementById('cashback-card');
      const ciCard = document.getElementById('cipoints-card');
      if (cbCard) cbCard.classList.remove('show');
      if (ciCard) ciCard.classList.remove('show');

      const cx = 0, cy = -3.0, cz = 0;

      // Soft zero-gravity float for Coins
      for (let i = 0; i < NUM_COINS; i++) {
        const c = coinsPhysics[i];
        const dx = c.x - cx;
        const dz = c.z - cz;
        const dist = Math.sqrt(dx * dx + dz * dz) + 0.1;

        c.settled = false;
        c.vx = (dx / dist) * (0.04 + Math.random() * 0.08);
        c.vy = 0.08 + Math.random() * 0.12;
        c.vz = (dz / dist) * (0.04 + Math.random() * 0.08);

        c.vrx = (Math.random() - 0.5) * 0.06;
        c.vry = (Math.random() - 0.5) * 0.06;
        c.vrz = (Math.random() - 0.5) * 0.06;

        gsap.to(c, {
          scale: 0,
          duration: 1.0,
          ease: "power1.out"
        });
      }

      // Soft zero-gravity float for Banknotes
      for (let i = 0; i < NUM_NOTES; i++) {
        const n = notesPhysics[i];
        const dx = n.x - cx;
        const dz = n.z - cz;
        const dist = Math.sqrt(dx * dx + dz * dz) + 0.1;

        n.settled = false;
        n.vx = (dx / dist) * (0.05 + Math.random() * 0.09);
        n.vy = 0.09 + Math.random() * 0.14;
        n.vz = (dz / dist) * (0.05 + Math.random() * 0.09);

        n.vrx = (Math.random() - 0.5) * 0.05;
        n.vry = (Math.random() - 0.5) * 0.05;
        n.vrz = (Math.random() - 0.5) * 0.05;

        gsap.to(n, {
          scale: 0,
          duration: 1.0,
          ease: "power1.out"
        });
      }

      // Ambient Lavender Bloom Flash Pulse
      const bloom = document.querySelector('.mobile-bg-bloom');
      if (bloom) {
        gsap.to(bloom, {
          opacity: 1.3,
          duration: 0.5,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut"
        });
      }

      // Smooth transition to final summary
      setTimeout(() => {
        revealSummarySlowFlow();
      }, 600);
    }

    // Butter-smooth movement choreography for stacked summary cards and Explore button
    function revealSummarySlowFlow() {
      // 1. Disable canvas touch interception
      const canvasContainer = document.getElementById('canvas-container');
      if (canvasContainer) canvasContainer.style.pointerEvents = 'none';

      // 2. Enable touch events across summary containers
      const appStage = document.querySelector('.app-stage');
      if (appStage) appStage.style.pointerEvents = 'auto';
      const mobileFrame = document.querySelector('.mobile-frame');
      if (mobileFrame) mobileFrame.style.pointerEvents = 'auto';

      const summary = document.getElementById('final-summary-stage');
      if (summary) {
        summary.classList.add('show');
        summary.style.pointerEvents = 'auto';
      }
      postBridgeMessage('STAGE_CHANGE', { stage: 3, name: 'FINAL_SUMMARY' });

      const card1 = document.getElementById('summary-card-1');
      const card2 = document.getElementById('summary-card-2');
      const btn = document.getElementById('btn-explore-store');

      setupExploreButton();

      // 1. Butter-smooth slide-down for Card 1 (Cashback)
      if (card1) {
        gsap.fromTo(card1, 
          { y: -30, opacity: 0, scale: 0.96 },
          { y: 0, opacity: 1, scale: 1, duration: 0.85, ease: "power2.out", force3D: true }
        );
      }

      // 2. Butter-smooth slide-up for Card 2 (CI Points)
      if (card2) {
        gsap.fromTo(card2, 
          { y: 30, opacity: 0, scale: 0.96 },
          { y: 0, opacity: 1, scale: 1, duration: 0.85, delay: 0.15, ease: "power2.out", force3D: true }
        );
      }

      // 3. Butter-smooth slide-up for White Explore Store Button
      if (btn) {
        btn.style.pointerEvents = 'auto';
        gsap.fromTo(btn, 
          { y: 25, opacity: 0, scale: 0.95 },
          { 
            y: 0, 
            opacity: 1, 
            scale: 1, 
            duration: 0.85, 
            delay: 0.3, 
            ease: "power2.out", 
            force3D: true,
            onComplete: () => {
              btn.style.pointerEvents = 'auto';
              setupExploreButton();
            }
          }
        );
      }
    }

    // Instant Skip Sequence Function
    function skipToSummary() {
      sequenceStarted = true;
      stage2Started = true;

      const canvasContainer = document.getElementById('canvas-container');
      if (canvasContainer) canvasContainer.style.pointerEvents = 'none';
      const appStage = document.querySelector('.app-stage');
      if (appStage) appStage.style.pointerEvents = 'auto';
      const mobileFrame = document.querySelector('.mobile-frame');
      if (mobileFrame) mobileFrame.style.pointerEvents = 'auto';

      const cbCard = document.getElementById('cashback-card');
      const ciCard = document.getElementById('cipoints-card');
      if (cbCard) cbCard.classList.remove('show');
      if (ciCard) ciCard.classList.remove('show');

      masterNoteMesh.scale.set(0, 0, 0);
      masterCoinGroup.scale.set(0, 0, 0);

      for (let i = 0; i < NUM_COINS; i++) coinsPhysics[i].scale = 0;
      for (let i = 0; i < NUM_NOTES; i++) notesPhysics[i].scale = 0;

      revealSummarySlowFlow();
    }

    // Window Resize Handler for Mobile Container
    window.addEventListener('resize', () => {
      const newW = container.clientWidth || window.innerWidth || 390;
      const newH = container.clientHeight || window.innerHeight || 820;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    });

    // --- 10. Main Render Loop ---
    let rainStartTime = null;

    function animate() {
      requestAnimationFrame(animate);

      updatePhysics();

      if (!rainStartTime) rainStartTime = clock.getElapsedTime();

      // Reliable trigger: Start Stage 1 or Stage 2 at 1.2s after rain begins
      if (!sequenceStarted && (clock.getElapsedTime() - rainStartTime) >= 1.2) {
        if (${hasCashback ? 'true' : 'false'}) {
          startStage1Cashback();
        } else {
          sequenceStarted = true;
          proceedToStage2();
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();
    setupExploreButton();
  </script>
</body>
</html>`;
}
