/**
 * Standalone, self-contained Three.js 3D Scene with 4 Models:
 * 1. Cikka 3D Logo (Page 0)
 * 2. Indian Rupee ₹ (Page 1)
 * 3. Cikka Mall 3D Luxury Shopping Bag (Page 2)
 * 4. Reward Store 3D Gift Box & Ribbon Bow (Page 3)
 * Exact geometry, materials, 360° rotation & scale morphing extracted from cikka3d.html.
 */
export const CIKKA_3D_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Cikka 3D Scene</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Inter', -apple-system, sans-serif; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: transparent !important;
      user-select: none;
      -webkit-user-select: none;
      touch-action: none;
    }
    #canvas-container {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      touch-action: none;
      cursor: grab;
    }
    #canvas-container:active {
      cursor: grabbing;
    }
    #canvas-container canvas {
      width: 100% !important;
      height: 100% !important;
      display: block;
      outline: none;
    }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
  <div id="canvas-container"></div>

  <script>
  (function () {
    const container = document.getElementById('canvas-container');
    let W = container.clientWidth || window.innerWidth || 360;
    let H = container.clientHeight || window.innerHeight || 340;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 1000);
    camera.position.set(0, 0, 750);

    // Ambient Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambient);

    // Subtle directional light for bevel highlights
    const bevelLight = new THREE.DirectionalLight(0xffffff, 0.24);
    bevelLight.position.set(120, 220, 350);
    scene.add(bevelLight);

    const fillLight = new THREE.DirectionalLight(0x9333ea, 0.18);
    fillLight.position.set(-180, -180, 200);
    scene.add(fillLight);

    // 1. Synchronous Cikka Brand Gradient Canvas Texture for 3D Logo Front Face
    const logoGradCanvas = document.createElement('canvas');
    logoGradCanvas.width = 512;
    logoGradCanvas.height = 512;
    const logoCtx = logoGradCanvas.getContext('2d');
    const logoGrad = logoCtx.createLinearGradient(560, -30, 0, 520);
    logoGrad.addColorStop(0.00, '#decff2');
    logoGrad.addColorStop(0.12, '#c4b1e5');
    logoGrad.addColorStop(0.28, '#a682db');
    logoGrad.addColorStop(0.48, '#8e5ccf');
    logoGrad.addColorStop(0.68, '#7337bd');
    logoGrad.addColorStop(0.85, '#591cb0');
    logoGrad.addColorStop(1.00, '#420b8c');
    logoCtx.fillStyle = logoGrad;
    logoCtx.fillRect(0, 0, 512, 512);

    const logoTexture = new THREE.CanvasTexture(logoGradCanvas);
    logoTexture.encoding = THREE.sRGBEncoding;

    const frontMat = new THREE.MeshStandardMaterial({
      map: logoTexture,
      roughness: 1.0,
      metalness: 0.0
    });

    const sideMat = new THREE.MeshStandardMaterial({
      color: 0x380c5e,
      roughness: 1.0,
      metalness: 0.0
    });

    // 2. Purplish-White Gradient Texture for Shopping Bag Handles & Gift Box Bow
    const purplishWhiteCanvas = document.createElement('canvas');
    purplishWhiteCanvas.width = 512;
    purplishWhiteCanvas.height = 512;
    const pwCtx = purplishWhiteCanvas.getContext('2d');
    const pwGrad = pwCtx.createLinearGradient(512, -20, 0, 520);
    pwGrad.addColorStop(0.00, '#ffffff');
    pwGrad.addColorStop(0.25, '#f4edff');
    pwGrad.addColorStop(0.55, '#e4d2fa');
    pwGrad.addColorStop(0.85, '#ccb0f5');
    pwGrad.addColorStop(1.00, '#b88ef0');
    pwCtx.fillStyle = pwGrad;
    pwCtx.fillRect(0, 0, 512, 512);

    const purplishWhiteTexture = new THREE.CanvasTexture(purplishWhiteCanvas);
    purplishWhiteTexture.encoding = THREE.sRGBEncoding;

    const purplishWhiteFrontMat = new THREE.MeshStandardMaterial({
      map: purplishWhiteTexture,
      roughness: 0.35,
      metalness: 0.10
    });

    const purplishWhiteSideMat = new THREE.MeshStandardMaterial({
      color: 0x8a54d6,
      roughness: 0.45,
      metalness: 0.10
    });

    // 3. Continuous brand gradient canvas texture for 3D Rupee, Mall Bag & Gift Box
    const rupeeGradCanvas = document.createElement('canvas');
    rupeeGradCanvas.width = 512;
    rupeeGradCanvas.height = 512;
    const rupeeCtx = rupeeGradCanvas.getContext('2d');
    const rupeeGrad = rupeeCtx.createLinearGradient(560, -30, 0, 520);
    rupeeGrad.addColorStop(0.00, '#decff2');
    rupeeGrad.addColorStop(0.12, '#c4b1e5');
    rupeeGrad.addColorStop(0.28, '#a682db');
    rupeeGrad.addColorStop(0.48, '#8e5ccf');
    rupeeGrad.addColorStop(0.68, '#7337bd');
    rupeeGrad.addColorStop(0.85, '#591cb0');
    rupeeGrad.addColorStop(1.00, '#420b8c');
    rupeeCtx.fillStyle = rupeeGrad;
    rupeeCtx.fillRect(0, 0, 512, 512);

    const rupeeTexture = new THREE.CanvasTexture(rupeeGradCanvas);
    rupeeTexture.encoding = THREE.sRGBEncoding;

    const rupeeFrontMat = new THREE.MeshStandardMaterial({
      map: rupeeTexture,
      roughness: 1.0,
      metalness: 0.0
    });

    const rupeeSideMat = new THREE.MeshStandardMaterial({
      color: 0x380c5e,
      roughness: 1.0,
      metalness: 0.0
    });

    const extrudeSettings = {
      depth: 25,
      bevelEnabled: true,
      bevelThickness: 2.2,
      bevelSize: 1.8,
      bevelOffset: 0,
      bevelSegments: 4,
    };

    function to3D(x, y) {
      return [x - 250, -(y - 250)];
    }

    const logoGroup = new THREE.Group();

    // Pixel-perfect UV mapping: maps vertex directly to the 500x500 logo space
    const pixelPerfectUVGenerator = {
      generateTopUV: function(geometry, vertices, indexA, indexB, indexC) {
        const ax = (vertices[indexA * 3] + 250) / 500;
        const ay = (vertices[indexA * 3 + 1] + 250) / 500;
        const bx = (vertices[indexB * 3] + 250) / 500;
        const by = (vertices[indexB * 3 + 1] + 250) / 500;
        const cx = (vertices[indexC * 3] + 250) / 500;
        const cy = (vertices[indexC * 3 + 1] + 250) / 500;
        return [
          new THREE.Vector2(ax, ay),
          new THREE.Vector2(bx, by),
          new THREE.Vector2(cx, cy)
        ];
      },
      generateSideWallUV: function(geometry, vertices, indexA, indexB, indexC, indexD) {
        return [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(1, 0),
          new THREE.Vector2(1, 1),
          new THREE.Vector2(0, 1)
        ];
      }
    };

    const rupeeUVGenerator = {
      generateTopUV: function(geometry, vertices, indexA, indexB, indexC) {
        const ax = (vertices[indexA * 3] + 80) / 170;
        const ay = (vertices[indexA * 3 + 1] + 135) / 270;
        const bx = (vertices[indexB * 3] + 80) / 170;
        const by = (vertices[indexB * 3 + 1] + 135) / 270;
        const cx = (vertices[indexC * 3] + 80) / 170;
        const cy = (vertices[indexC * 3 + 1] + 135) / 270;
        return [
          new THREE.Vector2(ax, ay),
          new THREE.Vector2(bx, by),
          new THREE.Vector2(cx, cy)
        ];
      },
      generateSideWallUV: function(geometry, vertices, indexA, indexB, indexC, indexD) {
        return [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(1, 0),
          new THREE.Vector2(1, 1),
          new THREE.Vector2(0, 1)
        ];
      }
    };

    function createShapeMesh(points, extrudeOpts) {
      const shape = new THREE.Shape();
      const p0 = to3D(points[0][0], points[0][1]);
      shape.moveTo(p0[0], p0[1]);
      for (let i = 1; i < points.length; i++) {
        const p = to3D(points[i][0], points[i][1]);
        shape.lineTo(p[0], p[1]);
      }
      shape.closePath();

      const geom = new THREE.ExtrudeGeometry(shape, {
        ...extrudeOpts,
        UVGenerator: pixelPerfectUVGenerator
      });

      return new THREE.Mesh(geom, [frontMat, sideMat]);
    }

    // ─── Group 1: 3D Cikka Logo (Step 1) ───
    const topWingPoints = [
      [285, 106],
      [413, 106],
      [289, 241],
      [223, 241],
      [223, 173]
    ];
    const topWingMesh = createShapeMesh(topWingPoints, extrudeSettings);

    const botShapePoints = [
      [89, 242],
      [222, 242],
      [299, 319],
      [299, 385],
      [232, 385]
    ];
    const botShapeMesh = createShapeMesh(botShapePoints, extrudeSettings);

    const dotPoints = [];
    const segments = 48;
    const cx = 166, cy = 192, r = 28.5;
    for (let i = 0; i < segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      dotPoints.push([cx + r * Math.cos(theta), cy + r * Math.sin(theta)]);
    }
    const dotMesh = createShapeMesh(dotPoints, {
      ...extrudeSettings,
      depth: 27,
      bevelThickness: 2.5,
      bevelSize: 2.0
    });

    const cikkaGroup = new THREE.Group();
    cikkaGroup.add(topWingMesh);
    cikkaGroup.add(botShapeMesh);
    cikkaGroup.add(dotMesh);
    cikkaGroup.visible = true;
    logoGroup.add(cikkaGroup);

    // ─── Group 2: 3D Indian Rupee Symbol (₹) (Step 2) ───
    function createRupeeMesh() {
      const s = 0.97;
      const ox = -6.5;

      function tx(x) { return x * s + ox; }
      function ty(y) { return -y * s; }

      const shape = new THREE.Shape();
      shape.moveTo(tx(-70.0), ty(-70.7));
      shape.lineTo(tx(18.0), ty(-70.7));
      shape.quadraticCurveTo(tx(16.5), ty(-78.4), tx(13.1), ty(-84.6));
      shape.quadraticCurveTo(tx(9.8), ty(-90.8), tx(3.7), ty(-95.2));
      shape.quadraticCurveTo(tx(-2.3), ty(-99.7), tx(-11.3), ty(-102.1));
      shape.quadraticCurveTo(tx(-20.3), ty(-104.6), tx(-32.6), ty(-104.6));
      shape.lineTo(tx(-70.0), ty(-104.6));
      shape.lineTo(tx(-70.0), ty(-130.0));
      shape.lineTo(tx(93.7), ty(-130.0));
      shape.lineTo(tx(93.7), ty(-104.6));
      shape.lineTo(tx(34.3), ty(-104.6));
      shape.quadraticCurveTo(tx(39.5), ty(-97.9), tx(42.9), ty(-89.5));
      shape.quadraticCurveTo(tx(46.3), ty(-81.1), tx(47.3), ty(-70.7));
      shape.lineTo(tx(93.7), ty(-70.7));
      shape.lineTo(tx(93.7), ty(-45.3));
      shape.lineTo(tx(46.4), ty(-45.3));
      shape.quadraticCurveTo(tx(42.6), ty(-23.6), tx(28.6), ty(-8.3));
      shape.quadraticCurveTo(tx(14.5), ty(7.0), tx(-7.0), ty(12.9));
      shape.lineTo(tx(-7.0), ty(13.6));
      shape.quadraticCurveTo(tx(-0.9), ty(16.5), tx(4.1), ty(20.3));
      shape.quadraticCurveTo(tx(9.3), ty(24.1), tx(14.0), ty(29.1));
      shape.quadraticCurveTo(tx(18.7), ty(34.1), tx(23.3), ty(40.6));
      shape.quadraticCurveTo(tx(27.9), ty(47.1), tx(33.2), ty(55.5));
      shape.lineTo(tx(79.4), ty(130.0));
      shape.lineTo(tx(45.0), ty(130.0));
      shape.lineTo(tx(3.6), ty(60.7));
      shape.quadraticCurveTo(tx(-2.3), ty(50.7), tx(-7.7), ty(43.1));
      shape.quadraticCurveTo(tx(-13.0), ty(35.5), tx(-19.1), ty(30.5));
      shape.quadraticCurveTo(tx(-25.2), ty(25.4), tx(-32.6), ty(22.8));
      shape.quadraticCurveTo(tx(-39.9), ty(20.3), tx(-49.7), ty(20.3));
      shape.lineTo(tx(-70.0), ty(20.3));
      shape.lineTo(tx(-70.0), ty(-4.6));
      shape.lineTo(tx(-32.8), ty(-4.6));
      shape.quadraticCurveTo(tx(-23.6), ty(-4.6), tx(-15.2), ty(-7.5));
      shape.quadraticCurveTo(tx(-6.9), ty(-10.5), tx(-0.3), ty(-15.9));
      shape.quadraticCurveTo(tx(6.4), ty(-21.2), tx(10.9), ty(-28.8));
      shape.quadraticCurveTo(tx(15.6), ty(-36.3), tx(17.6), ty(-45.3));
      shape.lineTo(tx(-70.0), ty(-45.3));
      shape.lineTo(tx(-70.0), ty(-70.7));
      shape.closePath();

      const geom = new THREE.ExtrudeGeometry(shape, {
        depth: 25,
        bevelEnabled: true,
        bevelThickness: 2.4,
        bevelSize: 1.8,
        bevelSegments: 4,
        curveSegments: 24,
        UVGenerator: rupeeUVGenerator
      });

      return new THREE.Mesh(geom, [rupeeFrontMat, rupeeSideMat]);
    }

    const rupeeGroup = new THREE.Group();
    const rupeeMesh = createRupeeMesh();
    rupeeGroup.add(rupeeMesh);
    rupeeGroup.visible = false;
    logoGroup.add(rupeeGroup);

    // ─── Group 3: 3D Cikka Mall (Luxury Shopping Bag) (Step 3) ───
    function createMallGroup() {
      const mallGroup = new THREE.Group();

      // 1. Tapered Shopping Bag Body
      const bagShape = new THREE.Shape();
      bagShape.moveTo(-75, -80);
      bagShape.lineTo(75, -80);
      bagShape.quadraticCurveTo(85, -80, 88, -70);
      bagShape.lineTo(100, 35);
      bagShape.quadraticCurveTo(105, 50, 90, 50);
      bagShape.lineTo(-90, 50);
      bagShape.quadraticCurveTo(-105, 50, -100, 35);
      bagShape.lineTo(-88, -70);
      bagShape.quadraticCurveTo(-85, -80, -75, -80);
      bagShape.closePath();

      const bagGeom = new THREE.ExtrudeGeometry(bagShape, {
        depth: 25,
        bevelEnabled: true,
        bevelThickness: 2.4,
        bevelSize: 1.8,
        bevelSegments: 4,
        curveSegments: 24,
        UVGenerator: rupeeUVGenerator
      });
      const bagMesh = new THREE.Mesh(bagGeom, [rupeeFrontMat, rupeeSideMat]);
      mallGroup.add(bagMesh);

      // 2. Extruded Purplish-White Gradient Handles on Top
      const handleShape = new THREE.Shape();
      handleShape.moveTo(-40, 48);
      handleShape.quadraticCurveTo(-40, 110, 0, 110);
      handleShape.quadraticCurveTo(40, 110, 40, 48);
      handleShape.lineTo(26, 48);
      handleShape.quadraticCurveTo(26, 90, 0, 90);
      handleShape.quadraticCurveTo(-26, 90, -26, 48);
      handleShape.closePath();

      const handleGeom = new THREE.ExtrudeGeometry(handleShape, {
        depth: 12,
        bevelEnabled: true,
        bevelThickness: 1.5,
        bevelSize: 1.2,
        bevelSegments: 3,
        curveSegments: 24,
        UVGenerator: rupeeUVGenerator
      });
      const handleMesh = new THREE.Mesh(handleGeom, [purplishWhiteFrontMat, purplishWhiteSideMat]);
      handleMesh.position.set(0, 0, 6.5);
      mallGroup.add(handleMesh);

      mallGroup.visible = false;
      return mallGroup;
    }

    // ─── Group 4: 3D Reward Store (Luxury Gift Box & Bow) (Step 4) ───
    function createRewardGroup() {
      const rewardGroup = new THREE.Group();

      // 1. Gift Box Base Container
      const boxShape = new THREE.Shape();
      boxShape.moveTo(-80, -85);
      boxShape.lineTo(80, -85);
      boxShape.quadraticCurveTo(90, -85, 90, -75);
      boxShape.lineTo(90, 20);
      boxShape.quadraticCurveTo(90, 25, 85, 25);
      boxShape.lineTo(-85, 25);
      boxShape.quadraticCurveTo(-90, 25, -90, 20);
      boxShape.lineTo(-90, -75);
      boxShape.quadraticCurveTo(-90, -85, -80, -85);
      boxShape.closePath();

      const boxGeom = new THREE.ExtrudeGeometry(boxShape, {
        depth: 70,
        bevelEnabled: true,
        bevelThickness: 3.5,
        bevelSize: 2.5,
        bevelSegments: 5,
        curveSegments: 24,
        UVGenerator: rupeeUVGenerator
      });
      const boxMesh = new THREE.Mesh(boxGeom, [rupeeFrontMat, rupeeSideMat]);
      rewardGroup.add(boxMesh);

      // 2. Gift Box Top Lid
      const lidShape = new THREE.Shape();
      lidShape.moveTo(-96, 22);
      lidShape.lineTo(96, 22);
      lidShape.quadraticCurveTo(100, 22, 100, 26);
      lidShape.lineTo(100, 52);
      lidShape.quadraticCurveTo(100, 56, 96, 56);
      lidShape.lineTo(-96, 56);
      lidShape.quadraticCurveTo(-100, 56, -100, 52);
      lidShape.lineTo(-100, 26);
      lidShape.quadraticCurveTo(-100, 22, -96, 22);
      lidShape.closePath();

      const lidGeom = new THREE.ExtrudeGeometry(lidShape, {
        depth: 75,
        bevelEnabled: true,
        bevelThickness: 3.0,
        bevelSize: 2.2,
        bevelSegments: 4,
        UVGenerator: rupeeUVGenerator
      });
      const lidMesh = new THREE.Mesh(lidGeom, [rupeeFrontMat, rupeeSideMat]);
      lidMesh.position.set(0, 0, -2.5);
      rewardGroup.add(lidMesh);

      // 3. Top Bow Loops
      const bowShape = new THREE.Shape();
      bowShape.moveTo(0, 54);
      bowShape.quadraticCurveTo(-45, 95, -55, 75);
      bowShape.quadraticCurveTo(-55, 55, 0, 54);
      bowShape.quadraticCurveTo(55, 55, 55, 75);
      bowShape.quadraticCurveTo(45, 95, 0, 54);
      bowShape.closePath();

      const bowGeom = new THREE.ExtrudeGeometry(bowShape, {
        depth: 18,
        bevelEnabled: true,
        bevelThickness: 2.0,
        bevelSize: 1.5,
        bevelSegments: 4,
        UVGenerator: rupeeUVGenerator
      });
      const bowMesh = new THREE.Mesh(bowGeom, [purplishWhiteFrontMat, purplishWhiteSideMat]);
      bowMesh.position.set(0, 0, 38);
      rewardGroup.add(bowMesh);

      rewardGroup.visible = false;
      return rewardGroup;
    }

    const mallGroup = createMallGroup();
    const rewardGroup = createRewardGroup();
    logoGroup.add(mallGroup);
    logoGroup.add(rewardGroup);

    // Initial clean resting position with subtle 3D perspective tilt
    logoGroup.position.set(0, 0, -12);
    logoGroup.rotation.set(0.08, -0.15, 0);
    scene.add(logoGroup);

    // ─── 4-Mode Transformation Controller ───
    const modes = ['cikka', 'rupee', 'mall', 'reward'];
    const groups = {
      cikka: cikkaGroup,
      rupee: rupeeGroup,
      mall: mallGroup,
      reward: rewardGroup
    };

    let currentModeIndex = 0;
    let currentMode = 'cikka';
    let fromMode = 'cikka';
    let toMode = 'cikka';
    let isTransforming = false;
    let transformStartTime = 0;
    const transformDuration = 900; // ms
    let startRotY = 0;
    let targetRotY = 0;

    // Interactive Drag / Inertia variables
    let isPointerDown = false;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let dragVelocityX = 0;
    let dragRotY = -0.15;
    let dragRotX = 0.08;

    function easeInOutCubic(x) {
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    function notifyRN(msg) {
      const payload = typeof msg === 'string' ? msg : JSON.stringify(msg);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(payload);
      } else if (window.parent && window.parent.postMessage) {
        window.parent.postMessage(payload, '*');
      }
    }

    function startTransformTo(target, forward = true) {
      if (currentMode === target && !isTransforming) return;
      isTransforming = true;
      transformStartTime = performance.now();
      fromMode = currentMode;
      toMode = target;
      currentModeIndex = modes.indexOf(target);
      if (currentModeIndex === -1) currentModeIndex = 0;

      startRotY = logoGroup.rotation.y;
      const spinDelta = forward ? (Math.PI * 2) : (-Math.PI * 2);
      targetRotY = startRotY + spinDelta;
    }

    window.goToPage = function(index) {
      if (index < 0 || index >= modes.length) return;
      if (index === currentModeIndex && !isTransforming) return;
      const forward = index >= currentModeIndex;
      startTransformTo(modes[index], forward);
    };

    // ─── Touch / Pointer Gestures for Interactive 3D Orbit & Swipe ───
    function onPointerDown(e) {
      isPointerDown = true;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      pointerStartX = clientX;
      pointerStartY = clientY;
      lastPointerX = clientX;
      lastPointerY = clientY;
      dragVelocityX = 0;
    }

    function onPointerMove(e) {
      if (!isPointerDown) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const deltaX = clientX - lastPointerX;
      const deltaY = clientY - lastPointerY;
      lastPointerX = clientX;
      lastPointerY = clientY;
      dragVelocityX = deltaX;

      if (!isTransforming) {
        dragRotY += deltaX * 0.008;
        dragRotX += deltaY * 0.006;
        dragRotX = Math.max(-0.6, Math.min(0.6, dragRotX));
        logoGroup.rotation.y = dragRotY;
        logoGroup.rotation.x = dragRotX;
      }
    }

    function onPointerUp(e) {
      if (!isPointerDown) return;
      isPointerDown = false;
      const clientX = e.changedTouches ? e.changedTouches[0].clientX : (e.clientX || lastPointerX);
      const totalDeltaX = clientX - pointerStartX;

      // Detect swipe gestures across onboarding steps
      if (Math.abs(totalDeltaX) > 45 || Math.abs(dragVelocityX) > 8) {
        if (totalDeltaX < -45 || dragVelocityX < -8) {
          // Swipe left -> Next Page
          if (currentModeIndex < modes.length - 1) {
            const nextIdx = currentModeIndex + 1;
            window.goToPage(nextIdx);
            notifyRN({ type: 'PAGE_CHANGE', index: nextIdx });
          }
        } else if (totalDeltaX > 45 || dragVelocityX > 8) {
          // Swipe right -> Prev Page
          if (currentModeIndex > 0) {
            const prevIdx = currentModeIndex - 1;
            window.goToPage(prevIdx);
            notifyRN({ type: 'PAGE_CHANGE', index: prevIdx });
          }
        }
      }
    }

    container.addEventListener('mousedown', onPointerDown, { passive: true });
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('mouseup', onPointerUp, { passive: true });

    container.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp, { passive: true });

    // React Native postMessage Listener
    function handleWindowMessage(event) {
      try {
        const raw = event.data;
        const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!data || !data.type) return;

        if (data.type === 'GO_TO_PAGE') {
          if (typeof data.index === 'number') {
            window.goToPage(data.index);
          }
        }
      } catch (_) {}
    }

    window.addEventListener('message', handleWindowMessage);
    document.addEventListener('message', handleWindowMessage);

    // ─── Render Loop with Morphing Scale & 360 Spin ───
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (isTransforming) {
        const elapsed = performance.now() - transformStartTime;
        const progress = Math.min(elapsed / transformDuration, 1.0);
        const eased = easeInOutCubic(progress);

        logoGroup.rotation.y = startRotY + (targetRotY - startRotY) * eased;
        dragRotY = logoGroup.rotation.y;

        if (progress < 0.25) {
          modes.forEach(m => { groups[m].visible = (m === fromMode); });
          groups[fromMode].scale.x = Math.max(0.01, 1 - (progress / 0.25));
        } else {
          modes.forEach(m => { groups[m].visible = (m === toMode); });
          groups[toMode].scale.x = Math.min(1.0, (progress - 0.25) / 0.75);
        }

        if (progress >= 1.0) {
          isTransforming = false;
          currentMode = toMode;
          modes.forEach(m => {
            groups[m].scale.set(1, 1, 1);
            groups[m].visible = (m === currentMode);
          });
        }
      } else {
        // Idle gentle float and momentum decay
        if (!isPointerDown) {
          dragVelocityX *= 0.92;
          dragRotY += dragVelocityX * 0.005;
          const idleTiltY = Math.sin(t * 1.4) * 0.04;
          const idleTiltX = Math.cos(t * 1.2) * 0.03;
          logoGroup.rotation.y = dragRotY + idleTiltY;
          logoGroup.rotation.x = dragRotX + idleTiltX;
          logoGroup.position.y = Math.sin(t * 1.8) * 3;
        }
      }

      renderer.render(scene, camera);
    }
    animate();

    notifyRN({ type: 'SCENE_READY' });

    window.addEventListener('resize', () => {
      const width = container.clientWidth || window.innerWidth || 360;
      const height = container.clientHeight || window.innerHeight || 340;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });

  })();
  </script>
</body>
</html>`;
