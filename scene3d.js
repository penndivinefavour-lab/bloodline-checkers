/* Bloodline Checker — Phase 4 True Three.js 3D Tabletop Board Engine
   100% offline · Real PBR beveled LatheGeometry pieces, 3D extruded crowns, inlaid board textures,
   parabolic jump arcs, crown drop promotion, Blood Moon shields/altars, intro dolly & spotlight. */
(function (root) {
  'use strict';

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (_) { return false; }
  }

  function createCrownShape(scale) {
    const s = scale || 1;
    const sh = new THREE.Shape();
    sh.moveTo(-0.24 * s, -0.14 * s);
    sh.lineTo(-0.27 * s, 0.16 * s);
    sh.lineTo(-0.10 * s, 0.00 * s);
    sh.lineTo(0.00 * s, 0.21 * s);
    sh.lineTo(0.10 * s, 0.00 * s);
    sh.lineTo(0.27 * s, 0.16 * s);
    sh.lineTo(0.24 * s, -0.14 * s);
    sh.closePath();
    return sh;
  }

  function buildCheckerProfile(radius, height) {
    const r = radius || 0.38;
    const h = height || 0.14;
    // Lathe profile (x=radius, y=height) with beveled rim, side grip grooves & recessed top face
    return [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(r * 0.94, 0),
      new THREE.Vector2(r, h * 0.10),
      new THREE.Vector2(r, h * 0.32),
      new THREE.Vector2(r * 0.96, h * 0.38),
      new THREE.Vector2(r, h * 0.44),
      new THREE.Vector2(r, h * 0.64),
      new THREE.Vector2(r * 0.96, h * 0.70),
      new THREE.Vector2(r, h * 0.76),
      new THREE.Vector2(r * 0.98, h * 0.92),
      new THREE.Vector2(r * 0.91, h),
      new THREE.Vector2(r * 0.80, h),
      new THREE.Vector2(r * 0.76, h * 0.88),
      new THREE.Vector2(r * 0.60, h * 0.88),
      new THREE.Vector2(r * 0.56, h * 0.93),
      new THREE.Vector2(0.001, h * 0.93),
    ];
  }

  function pieceColors(styleId, side) {
    const isRed = side === 1;
    if (styleId === 'crimson') {
      return isRed
        ? { body: 0xc22038, rim: 0xf2cfa0, crown: 0xfce2ae, rough: 0.22, metal: 0.12 }
        : { body: 0xf2eadc, rim: 0x9b7a52, crown: 0x7b4c2e, rough: 0.26, metal: 0.08 };
    }
    if (styleId === 'rune') {
      return isRed
        ? { body: 0x6220c9, rim: 0xffd27a, crown: 0xffe6a8, rough: 0.22, metal: 0.20 }
        : { body: 0xd96814, rim: 0xffe4b0, crown: 0xfff1cf, rough: 0.24, metal: 0.16 };
    }
    if (styleId === 'stone') {
      return isRed
        ? { body: 0x2f2530, rim: 0xe8c48b, crown: 0xf6d99c, rough: 0.45, metal: 0.24 }
        : { body: 0xdc8b43, rim: 0xfff0d8, crown: 0xffe6b8, rough: 0.40, metal: 0.18 };
    }
    if (styleId === 'brushed-metal') {
      return isRed
        ? { body: 0x3b495e, rim: 0x93e5f8, crown: 0xbaf0ff, rough: 0.24, metal: 0.82 }
        : { body: 0xd8dfe8, rim: 0x4b5d73, crown: 0x263242, rough: 0.22, metal: 0.85 };
    }
    if (styleId === 'ceramic') {
      return isRed
        ? { body: 0x8f2438, rim: 0xf4eee4, crown: 0xf8e2b2, rough: 0.14, metal: 0.05 }
        : { body: 0xf6f3ec, rim: 0x8f7a62, crown: 0x4c3a2d, rough: 0.12, metal: 0.05 };
    }
    // Default Bloodline Crimson & Champagne Ivory/Gold
    return isRed
      ? { body: 0xb01b35, rim: 0xedd0a0, crown: 0xfce2ae, rough: 0.20, metal: 0.15 }
      : { body: 0xf0e7d6, rim: 0xc8a570, crown: 0x6b3c22, rough: 0.26, metal: 0.08 };
  }

  function skinDef(skinId) {
    if (skinId === 'carrara-marble') return { l: 'assets/art/marble_light.jpg', d: 'assets/art/marble_dark.jpg', frame: 0x8f93a6, fc: 0xcfd4e0, lc: 0xdbe0ec, dc: 0x3b4150 };
    if (skinId === 'obsidian-slate') return { l: 'assets/art/obsidian_light.jpg', d: 'assets/art/obsidian_dark.jpg', frame: 0x241016, fc: 0x4b2230, lc: 0x4f3e44, dc: 0x180c10 };
    if (skinId === 'emerald-parlor') return { l: null, d: null, frame: 0x3e2d18, fc: 0x5c4223, lc: 0xe8e3ce, dc: 0x24634a };
    if (skinId === 'frosted-glass') return { l: null, d: null, frame: 0x1e2b3a, fc: 0x354d66, lc: 0xcbe0f0, dc: 0x22384d };
    if (skinId === 'minimal-mono') return { l: null, d: null, frame: 0x181a1f, fc: 0x2c303a, lc: 0xe7eaef, dc: 0x2a2e38 };
    return { l: 'assets/art/wood_light.jpg', d: 'assets/art/wood_dark.jpg', frame: 0x361e11, fc: 0x693f24, lc: 0xdcc4a2, dc: 0x4b2b18 };
  }

  function mount(canvas, opts) {
    if (!canvas || !root.THREE || !hasWebGL()) return null;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (_) {
      return null;
    }

    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
    }
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    let boardSz = (opts && opts.boardSize === 10) ? 10 : 8;
    function baseCamFor(sz) { return new THREE.Vector3(0, 14.8 * (sz / 8), 2.8 * (sz / 8)); }
    function introCamFor(sz) { return new THREE.Vector3(0, 11.4 * (sz / 8), 9.2 * (sz / 8)); }
    const BASE_CAM = baseCamFor(boardSz);
    const INTRO_CAM = introCamFor(boardSz);
    camera.position.copy(BASE_CAM);
    camera.lookAt(0, 0, 0);

    // Lighting rig (cool key, warm gold rim, crimson fill bounce)
    const hemi = new THREE.HemisphereLight(0xfff4ea, 0x3b121c, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e8, 1.35);
    key.position.set(5.5, 13.5, 6.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 30;
    const sd = 5.4;
    key.shadow.camera.left = -sd; key.shadow.camera.right = sd;
    key.shadow.camera.top = sd; key.shadow.camera.bottom = -sd;
    key.shadow.bias = -0.0008;
    scene.add(key);

    const rim = new THREE.PointLight(0xf2cfa0, 1.2, 24);
    rim.position.set(-5.8, 5.2, -5.5);
    scene.add(rim);

    const bloodGlow = new THREE.PointLight(0xc8233f, 0.85, 20);
    bloodGlow.position.set(5.0, 3.2, -4.5);
    scene.add(bloodGlow);

    const texLoader = new THREE.TextureLoader();
    const texCache = new Map();
    function loadTex(url) {
      if (!url) return null;
      if (texCache.has(url)) return texCache.get(url);
      const t = texLoader.load(url, () => renderOnce());
      if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
      texCache.set(url, t);
      return t;
    }

    // Shared geometries
    const pieceBodyGeo = new THREE.LatheGeometry(buildCheckerProfile(0.39, 0.16), 36);
    const rimRingGeo = new THREE.TorusGeometry(0.355, 0.022, 10, 36);
    rimRingGeo.rotateX(Math.PI / 2);
    const crownGeo = new THREE.ExtrudeGeometry(createCrownShape(0.86), {
      depth: 0.045, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2,
    });
    crownGeo.center();
    crownGeo.rotateX(-Math.PI / 2);

    const shieldGeo = new THREE.SphereGeometry(0.47, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const altarGeo = new THREE.RingGeometry(0.32, 0.43, 32);
    altarGeo.rotateX(-Math.PI / 2);

    const boardGroup = new THREE.Group();
    const squaresGroup = new THREE.Group();
    const overlaysGroup = new THREE.Group();
    const piecesGroup = new THREE.Group();
    const fxGroup = new THREE.Group();
    scene.add(boardGroup);
    boardGroup.add(squaresGroup, overlaysGroup, piecesGroup, fxGroup);

    let hitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(boardSz, boardSz),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitPlane.rotation.x = -Math.PI / 2;
    hitPlane.position.y = 0.02;
    boardGroup.add(hitPlane);

    const sqToWorld = (idx, flipped) => {
      const s = boardSz;
      const r = (idx / s) | 0, c = idx % s;
      const vr = flipped ? (s - 1) - r : r;
      const vc = flipped ? (s - 1) - c : c;
      const off = (s - 1) / 2;
      return { x: vc - off, z: vr - off };
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let state = {
      board: new Int8Array(64),
      flipped: false,
      skin: (opts && opts.boardSkin) || 'walnut-maple',
      pieceStyle: (opts && opts.pieceStyle) || 'resin',
      uiMode: (opts && opts.uiMode) || 'dark',
      selected: null,
      lastMove: null,
      hintMove: null,
      targets: [],
      altars: [],
      shields: { red: -1, ivory: -1 },
      winner: 0,
    };

    let currentSkinBuilt = '';
    let currentSizeBuilt = 0;
    let tileMeshes = [];
    let frameMesh = null;
    let pieceMeshes = new Map(); // sq -> Group
    let activeAnims = [];        // { obj, kind, start, dur, from, to, ... }
    let particles = [];
    let paused = false;
    let destroyed = false;
    let raf = 0;
    let introStart = 0;
    let spotlightEnd = 0;
    let resizeObserver = null;
    let needsRender = true;
    let lastTime = 0;

    function buildBoard(skinId, sz) {
      const s = sz === 10 ? 10 : 8;
      if (currentSkinBuilt === skinId && currentSizeBuilt === s && tileMeshes.length === s * s) return;
      currentSkinBuilt = skinId;
      currentSizeBuilt = s;
      boardSz = s;
      BASE_CAM.copy(baseCamFor(s));
      INTRO_CAM.copy(introCamFor(s));
      if (!introStart) { camera.position.copy(BASE_CAM); camera.lookAt(0, 0, 0); }
      hitPlane.geometry.dispose();
      hitPlane.geometry = new THREE.PlaneGeometry(s, s);
      while (squaresGroup.children.length) squaresGroup.remove(squaresGroup.children[0]);
      tileMeshes = [];

      const sdInfo = skinDef(skinId);
      const lTex = loadTex(sdInfo.l);
      const dTex = loadTex(sdInfo.d);

      const matLight = new THREE.MeshStandardMaterial({
        color: lTex ? 0xffffff : sdInfo.lc, map: lTex || null, roughness: skinId === 'carrara-marble' || skinId === 'frosted-glass' ? 0.22 : 0.42, metalness: 0.05,
      });
      const matDark = new THREE.MeshStandardMaterial({
        color: dTex ? 0xffffff : sdInfo.dc, map: dTex || null, roughness: skinId === 'carrara-marble' || skinId === 'frosted-glass' ? 0.20 : 0.40, metalness: 0.08,
      });

      const off = (s - 1) / 2;
      const sd = s * 0.68;
      key.shadow.camera.left = -sd; key.shadow.camera.right = sd;
      key.shadow.camera.top = sd; key.shadow.camera.bottom = -sd;
      key.shadow.camera.updateProjectionMatrix();
      const tileGeo = new THREE.BoxGeometry(1, 0.22, 1);
      for (let r = 0; r < s; r++) {
        for (let c = 0; c < s; c++) {
          const isDark = ((r + c) & 1) === 1;
          const m = new THREE.Mesh(tileGeo, isDark ? matDark : matLight);
          m.position.set(c - off, -0.11, r - off);
          m.receiveShadow = true;
          squaresGroup.add(m);
          tileMeshes.push(m);
        }
      }

      // Sculpted outer cabinet frame (scales smoothly for 8x8 and 10x10)
      if (frameMesh) boardGroup.remove(frameMesh);
      frameMesh = new THREE.Group();
      const fw = s + 0.48, fh = 0.34, t = 0.26, half = s / 2 + 0.13;
      const fMat = new THREE.MeshStandardMaterial({ color: sdInfo.frame, roughness: 0.36, metalness: 0.22 });
      const trimMat = new THREE.MeshStandardMaterial({ color: state.accent === 'cyan' ? 0x67e8f9 : 0xe8c48b, roughness: 0.28, metalness: 0.78 });
      [
        [fw, fh, t, 0, -0.15, -half],
        [fw, fh, t, 0, -0.15, half],
        [t, fh, fw - 2 * t, -half, -0.15, 0],
        [t, fh, fw - 2 * t, half, -0.15, 0],
      ].forEach(([w, h, d, x, y, z]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fMat);
        b.position.set(x, y, z);
        b.receiveShadow = true; b.castShadow = true;
        frameMesh.add(b);
      });
      const inlay = new THREE.Mesh(new THREE.BoxGeometry(s + 0.06, 0.018, s + 0.06), trimMat);
      inlay.position.set(0, -0.008, 0);
      frameMesh.add(inlay);
      boardGroup.add(frameMesh);
      needsRender = true;
    }

    function makePieceGroup(side, isKing, isShielded) {
      const col = pieceColors(state.pieceStyle, side);
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: col.body,
        roughness: col.rough,
        metalness: col.metal,
        clearcoat: state.pieceStyle === 'stone' ? 0.2 : 0.85,
        clearcoatRoughness: 0.16,
      });
      const body = new THREE.Mesh(pieceBodyGeo, bodyMat);
      body.castShadow = true; body.receiveShadow = true;
      g.add(body);

      const rimMat = new THREE.MeshStandardMaterial({ color: col.rim, roughness: 0.26, metalness: 0.78 });
      const rimM = new THREE.Mesh(rimRingGeo, rimMat);
      rimM.position.y = 0.155;
      g.add(rimM);

      if (isKing) {
        const crownMat = new THREE.MeshStandardMaterial({ color: col.crown, roughness: 0.22, metalness: 0.88, emissive: 0x3b2208, emissiveIntensity: 0.22 });
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.name = 'crown';
        crown.position.y = 0.19;
        crown.castShadow = true;
        g.add(crown);
      }
      if (isShielded) {
        const shMat = new THREE.MeshPhysicalMaterial({
          color: 0x78dcff, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.1, emissive: 0x2da8ff, emissiveIntensity: 0.45,
        });
        const sh = new THREE.Mesh(shieldGeo, shMat);
        sh.position.y = 0.01;
        sh.name = 'shield';
        g.add(sh);
      }
      g.userData = { side, isKing, isShielded };
      return g;
    }

    function rebuildOverlays() {
      while (overlaysGroup.children.length) overlaysGroup.remove(overlaysGroup.children[0]);
      const addTile = (idx, color, opacity, y) => {
        const w = sqToWorld(idx, state.flipped);
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(0.96, 0.96),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set(w.x, y || 0.012, w.z);
        overlaysGroup.add(m);
      };

      if (state.altars && state.altars.length) {
        const aMat = new THREE.MeshBasicMaterial({ color: 0xe63b57, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
        state.altars.forEach((idx) => {
          const w = sqToWorld(idx, state.flipped);
          const ring = new THREE.Mesh(altarGeo, aMat);
          ring.position.set(w.x, 0.014, w.z);
          overlaysGroup.add(ring);
        });
      }
      if (state.lastMove) {
        addTile(state.lastMove.from, 0xe8c48b, 0.28, 0.011);
        addTile(state.lastMove.to, 0xe8c48b, 0.40, 0.011);
      }
      if (state.hintMove) {
        addTile(state.hintMove.from, 0x38d399, 0.42, 0.013);
        addTile(state.hintMove.to, 0xffe066, 0.45, 0.013);
      }
      if (state.selected !== null && state.selected >= 0) {
        addTile(state.selected, 0xe63b57, 0.45, 0.014);
      }
      (state.targets || []).forEach((t) => {
        const w = sqToWorld(t.to, state.flipped);
        if (t.capture) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.36, 0.46, 28),
            new THREE.MeshBasicMaterial({ color: 0xff7043, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(w.x, 0.02, w.z);
          overlaysGroup.add(ring);
        } else {
          const dot = new THREE.Mesh(
            new THREE.CircleGeometry(0.15, 22),
            new THREE.MeshBasicMaterial({ color: 0xfce2ae, transparent: true, opacity: 0.92 })
          );
          dot.rotation.x = -Math.PI / 2;
          dot.position.set(w.x, 0.02, w.z);
          overlaysGroup.add(dot);
        }
      });
    }

    function syncPieces() {
      // Clear animations only if board reset
      while (piecesGroup.children.length) piecesGroup.remove(piecesGroup.children[0]);
      pieceMeshes = new Map();
      const b = state.board;
      if (!b) return;
      for (let i = 0; i < b.length; i++) {
        const v = b[i];
        if (!v) continue;
        const side = v > 0 ? 1 : -1;
        const king = Math.abs(v) === 2;
        const sh = (state.shields && (state.shields.red === i || state.shields.ivory === i));
        const g = makePieceGroup(side, king, sh);
        const w = sqToWorld(i, state.flipped);
        g.position.set(w.x, 0.01, w.z);
        if (state.selected === i) { g.position.y = 0.24; g.scale.setScalar(1.06); }
        piecesGroup.add(g);
        pieceMeshes.set(i, g);
      }
      needsRender = true;
    }

    function spawnBurst(idx, colorHex, count) {
      const w = sqToWorld(idx, state.flipped);
      const geo = new THREE.SphereGeometry(0.045, 8, 8);
      for (let i = 0; i < (count || 14); i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(w.x, 0.16, w.z);
        const ang = (i / (count || 14)) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 0.9 + Math.random() * 1.6;
        fxGroup.add(m);
        particles.push({ m, vx: Math.cos(ang) * spd, vy: 1.8 + Math.random() * 2.0, vz: Math.sin(ang) * spd, life: 0, max: 0.48 + Math.random() * 0.25 });
      }
      scheduleLoop();
    }

    function playHop(from, to, capIdx, promote) {
      const g = pieceMeshes.get(from);
      if (g) {
        const wFrom = sqToWorld(from, state.flipped);
        const wTo = sqToWorld(to, state.flipped);
        pieceMeshes.delete(from);
        pieceMeshes.set(to, g);
        activeAnims.push({ obj: g, kind: 'arc', start: performance.now(), dur: 250, from: wFrom, to: wTo, height: capIdx !== null && capIdx !== undefined ? 1.15 : 0.48 });
      }
      if (capIdx !== null && capIdx !== undefined) {
        const capMesh = pieceMeshes.get(capIdx);
        if (capMesh) {
          pieceMeshes.delete(capIdx);
          activeAnims.push({ obj: capMesh, kind: 'popout', start: performance.now(), dur: 280 });
        }
        spawnBurst(capIdx, 0xe63b57, 14);
      }
      if (promote && g) {
        const crownMat = new THREE.MeshStandardMaterial({ color: 0xfce2ae, roughness: 0.2, metalness: 0.9, emissive: 0x6b3a05, emissiveIntensity: 0.3 });
        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.y = 1.6;
        crown.castShadow = true;
        g.add(crown);
        activeAnims.push({ obj: crown, kind: 'crownDrop', start: performance.now() + 90, dur: 380, targetY: 0.19 });
        spawnBurst(to, 0xfce2ae, 16);
      }
      scheduleLoop();
    }

    function playIntro() {
      introStart = performance.now();
      scheduleLoop();
    }

    function playSpotlight() {
      spotlightEnd = performance.now() + 2600;
      scheduleLoop();
    }

    function resize() {
      if (destroyed) return false;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return false;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      needsRender = true;
      return true;
    }

    function renderOnce() {
      if (destroyed) return;
      renderer.render(scene, camera);
      needsRender = false;
    }

    function hasActiveMotion(now) {
      if (activeAnims.length > 0 || particles.length > 0) return true;
      if (introStart && now - introStart < 780) return true;
      if (spotlightEnd && now < spotlightEnd) return true;
      if (state.shields && (state.shields.red >= 0 || state.shields.ivory >= 0)) return true;
      return false;
    }

    function tick(now) {
      raf = 0;
      if (paused || destroyed || document.hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - (lastTime || now)) / 1000));
      lastTime = now;

      // Intro camera dolly
      if (introStart) {
        const u = Math.min(1, (now - introStart) / 760);
        const ease = 1 - Math.pow(1 - u, 3);
        camera.position.lerpVectors(INTRO_CAM, BASE_CAM, ease);
        camera.lookAt(0, 0, 0);
        needsRender = true;
        if (u >= 1) introStart = 0;
      } else if (spotlightEnd && now < spotlightEnd) {
        const ph = (spotlightEnd - now) * 0.0022;
        rim.position.set(Math.cos(ph) * 6.5, 5.2, Math.sin(ph) * 6.5);
        rim.intensity = 1.9;
        needsRender = true;
      } else if (spotlightEnd) {
        spotlightEnd = 0;
        rim.position.set(-5.8, 5.2, -5.5);
        rim.intensity = 1.2;
        needsRender = true;
      }

      // Piece animations (parabolic jump arcs, pop-out capture, gold crown drop)
      for (let i = activeAnims.length - 1; i >= 0; i--) {
        const a = activeAnims[i];
        if (now < a.start) { needsRender = true; continue; }
        const u = Math.min(1, (now - a.start) / a.dur);
        const ease = 1 - Math.pow(1 - u, 3);
        if (a.kind === 'arc') {
          a.obj.position.x = a.from.x + (a.to.x - a.from.x) * ease;
          a.obj.position.z = a.from.z + (a.to.z - a.from.z) * ease;
          a.obj.position.y = 0.01 + Math.sin(u * Math.PI) * a.height;
        } else if (a.kind === 'popout') {
          a.obj.scale.setScalar(Math.max(0.01, 1 - ease));
          a.obj.position.y = 0.01 + ease * 0.85;
          a.obj.rotation.y += dt * 9;
          if (u >= 1) piecesGroup.remove(a.obj);
        } else if (a.kind === 'crownDrop') {
          const bounce = u < 0.72 ? (u / 0.72) * (u / 0.72) : 1 - Math.sin((u - 0.72) / 0.28 * Math.PI) * 0.12;
          a.obj.position.y = 1.6 + (a.targetY - 1.6) * bounce;
        }
        needsRender = true;
        if (u >= 1) activeAnims.splice(i, 1);
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        pt.vy -= 5.8 * dt;
        pt.m.position.x += pt.vx * dt;
        pt.m.position.y = Math.max(0.02, pt.m.position.y + pt.vy * dt);
        pt.m.position.z += pt.vz * dt;
        pt.m.material.opacity = Math.max(0, 1 - pt.life / pt.max);
        needsRender = true;
        if (pt.life >= pt.max) {
          fxGroup.remove(pt.m);
          pt.m.material.dispose();
          particles.splice(i, 1);
        }
      }

      // Subtle shield pulse
      if (state.shields && (state.shields.red >= 0 || state.shields.ivory >= 0)) {
        const pulse = 0.28 + Math.sin(now * 0.005) * 0.1;
        pieceMeshes.forEach((g) => {
          const sh = g.getObjectByName('shield');
          if (sh) { sh.material.opacity = pulse; needsRender = true; }
        });
      }

      if (needsRender) renderOnce();
      if (hasActiveMotion(now)) raf = requestAnimationFrame(tick);
    }

    function scheduleLoop() {
      if (raf || paused || destroyed || document.hidden) return;
      raf = requestAnimationFrame(tick);
    }

    function getSquareAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return -1;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(hitPlane);
      if (!hits.length) return -1;
      const p = hits[0].point;
      const s = boardSz;
      const vc = Math.floor(p.x + s / 2);
      const vr = Math.floor(p.z + s / 2);
      if (vc < 0 || vc >= s || vr < 0 || vr >= s) return -1;
      const r = state.flipped ? (s - 1) - vr : vr;
      const c = state.flipped ? (s - 1) - vc : vc;
      return r * s + c;
    }

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => {
        if (!paused && !destroyed && resize()) renderOnce();
      });
      resizeObserver.observe(canvas);
    }

    const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!paused) scheduleLoop(); };
    document.addEventListener('visibilitychange', onVis);

    buildBoard(state.skin, boardSz);
    resize();

    return {
      updateState(next) {
        const prevAccent = state.accent;
        Object.assign(state, next || {});
        const nextSz = state.board && state.board.length === 100 ? 10 : 8;
        if (prevAccent !== state.accent) {
          bloodGlow.color.setHex(state.accent === 'cyan' ? 0x38bdf8 : 0xc8233f);
          currentSkinBuilt = '';
        }
        buildBoard(state.skin, nextSz);
        rebuildOverlays();
        syncPieces();
        if (!paused && !document.hidden) { renderOnce(); if (hasActiveMotion(performance.now())) scheduleLoop(); }
      },
      playHop,
      playIntro,
      playSpotlight,
      spawnBurst,
      getSquareAt,
      resize() { const ok = resize(); if (ok && !paused && !document.hidden) renderOnce(); return ok; },
      pause() { paused = true; cancelAnimationFrame(raf); raf = 0; },
      resume() {
        if (destroyed) return;
        paused = false;
        if (resize()) { renderOnce(); if (hasActiveMotion(performance.now())) scheduleLoop(); }
      },
      destroy() {
        destroyed = true;
        cancelAnimationFrame(raf);
        if (resizeObserver) resizeObserver.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        try { renderer.dispose(); } catch (_) {}
      },
    };
  }

  root.BloodlineScene3D = { mount, hasWebGL };
})(typeof self !== 'undefined' ? self : this);
