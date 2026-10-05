export interface Reward3DParams {
  cashbackAmount?: number;
  ciPointsAmount?: number;
  billTitle?: string;
  subtitleCashback?: string;
  subtitleCiPoints?: string;
}

export function getReward3DHtmlSource(params?: Reward3DParams): string {
  const cashback = params?.cashbackAmount ?? 2347;
  const ciPoints = params?.ciPointsAmount ?? 2347;
  const billTitle = params?.billTitle ?? 'HDFC Regalia Bill Payment';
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
      position: absolute;
      inset: 0;
      background: 
        radial-gradient(circle at 50% 35%, rgba(139, 92, 246, 0.09) 0%, rgba(5, 4, 8, 0) 70%),
        #050408;
      pointer-events: none;
      z-index: 1;
    }

    /* App Outer Stage */
    .app-stage {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2;
    }

    /* Titanium Mobile Frame Container */
    .mobile-frame {
      position: relative;
      width: 100%;
      height: 100%;
      background: transparent;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    /* Minimal Ambient Bloom Inside Mobile Screen (Deep Obsidian) */
    .mobile-bg-bloom {
      position: absolute;
      inset: 0;
      background: 
        radial-gradient(circle at 50% 35%, rgba(139, 92, 246, 0.12) 0%, rgba(5, 4, 8, 0) 70%),
        #050408;
      pointer-events: none;
      z-index: 1;
      transition: opacity 0.6s ease;
    }

    /* 3D WebGL Canvas Container */
    #canvas-container {
      position: absolute;
      inset: 0;
      z-index: 2;
    }

    /* Ultra-Aesthetic Frosted Glass Rewards Overlay Card */
    .reward-overlay-card {
      position: absolute;
      bottom: 48px;
      left: 18px;
      right: 18px;
      z-index: 25;
      padding: 26px 20px 22px 20px;
      border-radius: 30px;
      background: linear-gradient(160deg, rgba(28, 20, 44, 0.88) 0%, rgba(14, 10, 24, 0.94) 100%);
      backdrop-filter: blur(28px);
      -webkit-backdrop-filter: blur(28px);
      border: 1px solid rgba(233, 213, 255, 0.22);
      box-shadow: 
        0 24px 60px rgba(0, 0, 0, 0.95),
        inset 0 1px 0 rgba(255, 255, 255, 0.28),
        inset 0 -1px 0 rgba(168, 85, 247, 0.15),
        0 0 40px rgba(147, 51, 234, 0.14);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      opacity: 0;
      transform: translateY(32px) scale(0.96) translateZ(0);
      pointer-events: none;
      will-change: transform, opacity;
      backface-visibility: hidden;
      transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .reward-overlay-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 25%;
      right: 25%;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(233, 213, 255, 0.65), transparent);
    }

    .reward-overlay-card.show {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }

    .btn-close-card {
      position: absolute;
      top: 14px;
      right: 14px;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: rgba(255, 255, 255, 0.6);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
      transition: all 0.2s ease;
      z-index: 50;
    }

    .btn-close-card:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.18);
    }

    .reward-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 14px;
      border-radius: 20px;
      background: linear-gradient(135deg, rgba(233, 213, 255, 0.12) 0%, rgba(168, 85, 247, 0.08) 100%);
      border: 1px solid rgba(233, 213, 255, 0.25);
      color: #e9d5ff;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 1.5px;
      text-transform: uppercase;
      margin-bottom: 12px;
      box-shadow: 0 2px 10px rgba(168, 85, 247, 0.15);
    }

    .reward-badge-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #e9d5ff;
      box-shadow: 0 0 10px #e9d5ff;
    }

    .points-number {
      font-size: 44px;
      font-weight: 800;
      letter-spacing: -1.2px;
      line-height: 1.05;
      margin-bottom: 4px;
      font-feature-settings: "tnum";
      font-variant-numeric: tabular-nums;
      background: linear-gradient(180deg, #ffffff 0%, #edd9ff 60%, #c4a1ff 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      filter: drop-shadow(0 6px 15px rgba(168, 85, 247, 0.3));
    }

    .points-label {
      font-size: 11px;
      font-weight: 600;
      color: rgba(233, 213, 255, 0.85);
      letter-spacing: 2px;
      text-transform: uppercase;
      margin-bottom: 10px;
    }

    .reward-subtitle {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.55);
      line-height: 1.4;
      margin-bottom: 0px;
    }

    /* Final Summary Stacked Container */
    .final-summary-container {
      position: absolute;
      top: 60px;
      bottom: 24px;
      left: 18px;
      right: 18px;
      z-index: 35;
      display: flex;
      flex-direction: column;
      gap: 14px;
      opacity: 0;
      transform: translateY(24px) scale(0.96) translateZ(0);
      pointer-events: none;
      will-change: transform, opacity;
      backface-visibility: hidden;
      transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .final-summary-container.show {
      opacity: 1;
      transform: translateY(0) scale(1) translateZ(0);
      pointer-events: auto;
    }

    .summary-card {
      position: relative;
      padding: 22px 20px;
      border-radius: 28px;
      background: linear-gradient(160deg, rgba(28, 20, 44, 0.88) 0%, rgba(14, 10, 24, 0.94) 100%);
      backdrop-filter: blur(28px);
      -webkit-backdrop-filter: blur(28px);
      border: 1px solid rgba(233, 213, 255, 0.22);
      box-shadow: 
        0 20px 50px rgba(0, 0, 0, 0.9),
        inset 0 1px 0 rgba(255, 255, 255, 0.28),
        inset 0 -1px 0 rgba(168, 85, 247, 0.15),
        0 0 30px rgba(147, 51, 234, 0.12);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      opacity: 0;
      overflow: hidden;
      will-change: transform, opacity;
      backface-visibility: hidden;
    }

    .summary-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 25%;
      right: 25%;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(233, 213, 255, 0.65), transparent);
    }

    /* White Button with Bold Black Text */
    .btn-explore-store {
      width: 100%;
      padding: 16px 20px;
      border-radius: 28px;
      background: #ffffff;
      color: #000000;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.3px;
      border: none;
      cursor: pointer;
      margin-top: auto;
      opacity: 0;
      box-shadow: 0 12px 35px rgba(255, 255, 255, 0.25);
      transition: background 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
    }

    .btn-explore-store:hover, .btn-explore-store:active {
      background: #f4f4f5;
      transform: translateY(-2px);
      box-shadow: 0 16px 45px rgba(255, 255, 255, 0.38);
    }
  </style>
</head>
<body>

  <div class="bg-bloom"></div>

  <div class="app-stage">
    <!-- Titanium Mobile UI Phone Frame -->
    <div class="mobile-frame">
      <div class="mobile-bg-bloom"></div>

      <div id="canvas-container"></div>

      <!-- STAGE 1: Frosted Glass Cashback Offer Overlay Card -->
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

      <!-- STAGE 2: Frosted Glass CI Points Offer Overlay Card -->
      <div id="cipoints-card" class="reward-overlay-card">
        <div class="reward-badge">
          <span class="reward-badge-dot"></span>
          <span>CI Points Unlocked</span>
        </div>

        <div id="cipoints-counter" class="points-number">0</div>
        <div class="points-label">CI Points Offered</div>
        
        <div class="reward-subtitle">
          ${subtitleCiPoints}
        </div>
      </div>

      <!-- FINAL STAGE: Stacked Rewards Summary Cards & Explore Store Button -->
      <div id="final-summary-stage" class="final-summary-container">
        <!-- 1st Card: Cashback Card (Slow Movement Slide Down from Top) -->
        <div id="summary-card-1" class="summary-card">
          <div class="reward-badge">
            <span class="reward-badge-dot"></span>
            <span>Cashback Unlocked</span>
          </div>
          <div class="points-number">₹${formattedCashback}</div>
          <div class="points-label">Cashback Offer</div>
          <div class="reward-subtitle">${subtitleCashback}</div>
        </div>

        <!-- 2nd Card: CI Points Card (Slow Movement Slide Up Below Card 1) -->
        <div id="summary-card-2" class="summary-card">
          <div class="reward-badge">
            <span class="reward-badge-dot"></span>
            <span>CI Points Unlocked</span>
          </div>
          <div class="points-number">${formattedCiPoints}</div>
          <div class="points-label">CI Points Offered</div>
          <div class="reward-subtitle">${subtitleCiPoints}</div>
        </div>

        <!-- White Button with Bold Black Text at Bottom of Screen -->
        <button id="btn-explore-store" class="btn-explore-store" onclick="handleExploreStoreClick()">
          Explore Rewards Store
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
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(data);
      } else if (window.parent && window.parent.postMessage) {
        window.parent.postMessage(data, '*');
      }
    }

    function handleExploreStoreClick() {
      postBridgeMessage('EXPLORE_STORE', {
        cashback: ${cashback},
        ciPoints: ${ciPoints}
      });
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

    const gravity = -0.0040;       // Elegant slow-motion gravity acceleration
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

      // 1. All 2,400 Coins start WAY ABOVE top of screen (y >= 12.0) in a live slow-motion waterfall rain cascade
      for (let i = 0; i < NUM_COINS; i++) {
        const c = {};

        const theta = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * 4.4;
        
        c.x = Math.cos(theta) * dist;
        c.z = Math.sin(theta) * dist - 0.2;
        
        c.y = 12.0 + (i * 0.0035) + (Math.random() * 2.0);

        c.vx = (Math.random() - 0.5) * 0.015;
        c.vy = -(Math.random() * 0.024 + 0.032); // Graceful slow downward float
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

      // 2. All 240 Banknotes start WAY ABOVE top of screen (y >= 12.5) in slow motion
      for (let i = 0; i < NUM_NOTES; i++) {
        const n = {};

        const theta = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * 4.0;

        n.x = Math.cos(theta) * dist;
        n.z = Math.sin(theta) * dist - 0.2;

        n.y = 12.5 + (i * 0.028) + (Math.random() * 2.0);

        n.vx = (Math.random() - 0.5) * 0.012;
        n.vy = -(Math.random() * 0.024 + 0.024); // Graceful slow fluttering float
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

    function showCashbackCard() {
      const card = document.getElementById('cashback-card');
      if (card) card.classList.add('show');
      postBridgeMessage('STAGE_CHANGE', { stage: 1, name: 'CASHBACK' });

      // Count-up to Cashback
      const obj = { val: 0 };
      const counterEl = document.getElementById('cashback-counter');
      gsap.to(obj, {
        val: ${cashback},
        duration: 1.8,
        ease: "power2.out",
        onUpdate: () => {
          counterEl.textContent = '₹' + Math.floor(obj.val).toLocaleString('en-IN');
        }
      });
    }

    function showCIPointsCard() {
      const card = document.getElementById('cipoints-card');
      if (card) card.classList.add('show');
      postBridgeMessage('STAGE_CHANGE', { stage: 2, name: 'CI_POINTS' });

      // Count-up to CI Points
      const obj = { val: 0 };
      const counterEl = document.getElementById('cipoints-counter');
      gsap.to(obj, {
        val: ${ciPoints},
        duration: 1.8,
        ease: "power2.out",
        onUpdate: () => {
          counterEl.textContent = Math.floor(obj.val).toLocaleString('en-IN');
        }
      });
    }

    // STAGE 1: BANKNOTE EMERGES TO DEAD CENTER (BIG MASTER SCALE) THEN MERGES INTO CASHBACK CARD BOX
    function startStage1Cashback() {
      if (sequenceStarted) return;
      sequenceStarted = true;

      // 1. Standalone 3D Banknote emerges UP out from mountain pile to DEAD CENTER OF SCREEN (CLEAN SEMI-HORIZONTAL POSE)!
      masterNoteMesh.position.set(0, -3.0, 0.5);
      masterNoteMesh.scale.set(0, 0, 0);
      masterNoteMesh.rotation.set(0.35, 0, 0);

      gsap.to(masterNoteMesh.position, {
        y: 1.8,
        z: 2.2, // Dead center of mobile screen UI!
        duration: 1.6,
        ease: "power3.out"
      });

      gsap.to(masterNoteMesh.scale, {
        x: 1.8,
        y: 1.8,
        z: 1.8, // Elegant master scale fitting comfortably within screen bounds!
        duration: 1.6,
        ease: "power3.out"
      });

      gsap.to(masterNoteMesh.rotation, {
        x: 0.35,
        y: 0,
        z: 0,
        duration: 1.6,
        ease: "power3.out",
        onComplete: () => {
          // 2. Reveal Cashback Offer Card Box at bottom of screen
          showCashbackCard();

          // 3. Banknote glides straight DOWN FROM CENTER INTO the Cashback Card Box & dissolves 100% into it!
          gsap.to(masterNoteMesh.position, {
            y: -1.8,
            z: 1.0,
            duration: 1.2,
            delay: 0.25,
            ease: "power2.inOut"
          });
          gsap.to(masterNoteMesh.scale, {
            x: 0,
            y: 0,
            z: 0,
            duration: 1.2,
            delay: 0.25,
            ease: "power2.inOut",
            onComplete: () => {
              // AUTOMATICALLY PROCEED TO STAGE 2 (CI POINTS) AFTER 1.5 SECOND SHOWCASE PAUSE!
              setTimeout(() => {
                proceedToStage2();
              }, 1500);
            }
          });
        }
      });
    }

    // STAGE 2: GOLD COIN EMERGES TO DEAD CENTER (BIG MASTER SCALE) THEN MERGES INTO CI POINTS CARD BOX
    let stage2Started = false;
    function proceedToStage2() {
      if (stage2Started) return;
      stage2Started = true;

      // Hide Cashback Card Box
      document.getElementById('cashback-card').classList.remove('show');

      // Quick 250ms transition
      setTimeout(() => {
        // 1. 3D Master Gold Coin emerges UP out from mountain pile to DEAD CENTER OF SCREEN (CLEAN SEMI-HORIZONTAL POSE)!
        masterCoinGroup.position.set(0, -3.0, 0.5);
        masterCoinGroup.scale.set(0, 0, 0);
        masterCoinGroup.rotation.set(0.35, 0, 0);

        gsap.to(masterCoinGroup.position, {
          y: 1.8,
          z: 2.2, // Dead center of mobile screen UI!
          duration: 1.6,
          ease: "power3.out"
        });

        gsap.to(masterCoinGroup.scale, {
          x: 0.58,
          y: 0.58,
          z: 0.58, // Perfectly scaled coin that fits comfortably within screen bounds!
          duration: 1.6,
          ease: "power3.out"
        });

        gsap.to(masterCoinGroup.rotation, {
          x: 0.35,
          y: 0,
          z: 0,
          duration: 1.6,
          ease: "power3.out",
          onComplete: () => {
            // 2. Reveal CI Points Offer Card Box at bottom of screen
            showCIPointsCard();

            // 3. Gold Coin glides straight DOWN FROM CENTER INTO the CI Points Card Box & dissolves 100% into it!
            gsap.to(masterCoinGroup.position, {
              y: -1.8,
              z: 1.0,
              duration: 1.2,
              delay: 0.25,
              ease: "power2.inOut"
            });
            gsap.to(masterCoinGroup.scale, {
              x: 0,
              y: 0,
              z: 0,
              duration: 1.2,
              delay: 0.25,
              ease: "power2.inOut",
              onComplete: () => {
                // WAIT 1.0s SHOWCASE PAUSE THEN BLAST ALL REWARDS OUTWARD AND STACK BOTH CARDS + BUTTON!
                setTimeout(() => {
                  triggerRewardsBlast();
                }, 1000);
              }
            });
          }
        });
      }, 250);
    }

    // Butter-smooth movement choreography for stacked summary cards and Explore button
    function revealSummarySlowFlow() {
      const summary = document.getElementById('final-summary-stage');
      if (summary) summary.classList.add('show');
      postBridgeMessage('STAGE_CHANGE', { stage: 3, name: 'FINAL_SUMMARY' });

      const card1 = document.getElementById('summary-card-1');
      const card2 = document.getElementById('summary-card-2');
      const btn = document.getElementById('btn-explore-store');

      // 1. Butter-smooth slide-down for Card 1 (Cashback)
      gsap.fromTo(card1, 
        { y: -40, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 1.6, ease: "power3.out", force3D: true }
      );

      // 2. Butter-smooth slide-up for Card 2 (CI Points)
      gsap.fromTo(card2, 
        { y: 40, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 1.6, delay: 0.28, ease: "power3.out", force3D: true }
      );

      // 3. Butter-smooth slide-up for White Explore Store Button
      gsap.fromTo(btn, 
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.6, delay: 0.56, ease: "power3.out", force3D: true }
      );
    }

    // AESTHETIC REWARD DISPERSION: Pure zero-gravity float & soft dissolve of 3D coins & banknotes
    function triggerRewardsBlast() {
      // Hide single stage cards
      document.getElementById('cashback-card').classList.remove('show');
      document.getElementById('cipoints-card').classList.remove('show');
      
      const cx = 0, cy = -3.0, cz = 0;

      // 1. Soft zero-gravity float for 2,400 Coins
      for (let i = 0; i < NUM_COINS; i++) {
        const c = coinsPhysics[i];
        const dx = c.x - cx;
        const dz = c.z - cz;
        const dist = Math.sqrt(dx * dx + dz * dz) + 0.1;

        c.settled = false;
        c.vx = (dx / dist) * (0.04 + Math.random() * 0.08);
        c.vy = 0.08 + Math.random() * 0.12; // Floating gently upward!
        c.vz = (dz / dist) * (0.04 + Math.random() * 0.08);

        c.vrx = (Math.random() - 0.5) * 0.06;
        c.vry = (Math.random() - 0.5) * 0.06;
        c.vrz = (Math.random() - 0.5) * 0.06;

        gsap.to(c, {
          scale: 0,
          duration: 1.5,
          ease: "power1.out"
        });
      }

      // 2. Soft zero-gravity float for 240 Banknotes
      for (let i = 0; i < NUM_NOTES; i++) {
        const n = notesPhysics[i];
        const dx = n.x - cx;
        const dz = n.z - cz;
        const dist = Math.sqrt(dx * dx + dz * dz) + 0.1;

        n.settled = false;
        n.vx = (dx / dist) * (0.05 + Math.random() * 0.09);
        n.vy = 0.09 + Math.random() * 0.14; // Soft fluttering ribbon upward breeze!
        n.vz = (dz / dist) * (0.05 + Math.random() * 0.09);

        n.vrx = (Math.random() - 0.5) * 0.05;
        n.vry = (Math.random() - 0.5) * 0.05;
        n.vrz = (Math.random() - 0.5) * 0.05;

        gsap.to(n, {
          scale: 0,
          duration: 1.5,
          ease: "power1.out"
        });
      }

      // 3. Ambient Lavender Bloom Soft Flash Pulse
      const bloom = document.querySelector('.mobile-bg-bloom');
      if (bloom) {
        gsap.to(bloom, {
          opacity: 1.25,
          duration: 0.6,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut"
        });
      }

      // 4. CALM 1.6 SECOND CLEAN SCREEN PAUSE -> THEN TRIGGER SLOW SMOOTH MOVEMENT OF CARDS AT THEIR PLACES!
      setTimeout(() => {
        revealSummarySlowFlow();
      }, 1600);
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
    let pileSettledTime = null;

    function animate() {
      requestAnimationFrame(animate);

      updatePhysics();

      if (!rainStartTime) rainStartTime = clock.getElapsedTime();

      // Dynamically detect when mountain pile completes landing
      if (!pileSettledTime) {
        let settledCount = 0;
        for (let i = 0; i < NUM_COINS; i++) {
          if (coinsPhysics[i].settled) settledCount++;
        }
        if (settledCount >= NUM_COINS * 0.95) {
          pileSettledTime = clock.getElapsedTime();
        }
      }

      // Rest motionless for EXACTLY 2.0 seconds after landing before starting Stage 1 emergence!
      if (pileSettledTime && (clock.getElapsedTime() - pileSettledTime) >= 2.0 && !sequenceStarted) {
        startStage1Cashback();
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();
  </script>
</body>
</html>`;
}
