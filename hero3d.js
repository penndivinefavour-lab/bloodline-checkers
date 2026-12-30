/* Bloodline Checker — Phase 4 True Three.js 3D Levitating Hero Piece + Automatic 2D Fallback
   PBR LatheGeometry beveled disc, ExtrudeGeometry royal gold crown, studio 3-point lighting,
   floating embers, ResizeObserver, pause/resume off-screen & visibilitychange battery protection. */
(function (root) {
  'use strict';

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (_) { return false; }
  }

  function heroPalette(styleMode) {
    if (styleMode === 'crimson') {
      return {
        body: 0xc9223c, rim: 0xf4d4a0, crown: 0xfff0c2, glow: 0xd42c44,
        topA: '#FF8695', topB: '#D42C44', topC: '#6B0D1D',
        sideDark: '#420610', sideMid: '#9B1A2E', sideLight: '#E8566A',
        rimCss: '#F4D4A0', crownFill: '#FFF0C2', rimBounce: '#E8C48B',
      };
    }
    if (styleMode === 'stone') {
      return {
        body: 0x3b2a32, rim: 0xe8c48b, crown: 0xf6d99c, glow: 0xb41f39,
        topA: '#8E7D82', topB: '#3A2830', topC: '#150A0E',
        sideDark: '#0C0508', sideMid: '#2D1D24', sideLight: '#6B555E',
        rimCss: '#E8C48B', crownFill: '#F6D99C', rimBounce: '#D49A5A',
      };
    }
    if (styleMode === 'rune') {
      return {
        body: 0x6220c9, rim: 0xffd27a, crown: 0xffe6a8, glow: 0x7b2ff7,
        topA: '#E7C8FF', topB: '#6E26D9', topC: '#230C4F',
        sideDark: '#160734', sideMid: '#4D189E', sideLight: '#A86BFF',
        rimCss: '#FFD27A', crownFill: '#FFE6A8', rimBounce: '#E03B56',
      };
    }
    return {
      body: 0xb01b35, rim: 0xedd0a0, crown: 0xfce2ae, glow: 0xc8203c,
      topA: '#F46A7E', topB: '#A61C34', topC: '#4A0714',
      sideDark: '#2E040D', sideMid: '#7D1226', sideLight: '#D8344E',
      rimCss: '#EDD0A0', crownFill: '#FCE2AE', rimBounce: '#E8C48B',
    };
  }

  /* ==================== TRUE THREE.JS WEBGL HERO ==================== */
  function mountWebGL(canvas, opts) {
    if (!root.THREE || !hasWebGL()) return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
    } catch (_) { return null; }

    let styleMode = (opts && opts.pieceStyle) || 'resin';
    let uiMode = (opts && opts.uiMode) || 'dark';
    let paused = false, destroyed = false, raf = 0, t = 0;
    let tiltX = 0, tiltY = 0, curTiltX = 0, curTiltY = 0;
    let cssW = 0, cssH = 0;

    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
    }
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1.5, 0.1, 40);
    camera.position.set(0, 2.75, 5.2);
    camera.lookAt(0, -0.05, 0);

    // Studio 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0xfff5ec, 0x3b0c18, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ec, 1.9);
    key.position.set(3.5, 5.2, 4.0);
    scene.add(key);

    const rimLight = new THREE.PointLight(0xf2cfa0, 2.4, 18);
    rimLight.position.set(-3.8, 2.2, -3.2);
    scene.add(rimLight);

    const underGlow = new THREE.PointLight(0xc8203c, 1.9, 14);
    underGlow.position.set(2.8, -1.6, 2.6);
    scene.add(underGlow);

    // Sculpted beveled checker disc via LatheGeometry (with grip grooves & recessed rings)
    const profile = [
      new THREE.Vector2(0.001, -0.26),
      new THREE.Vector2(1.44, -0.26),
      new THREE.Vector2(1.56, -0.20),
      new THREE.Vector2(1.56, -0.06),
      new THREE.Vector2(1.49, 0.00),
      new THREE.Vector2(1.56, 0.06),
      new THREE.Vector2(1.56, 0.18),
      new THREE.Vector2(1.49, 0.24),
      new THREE.Vector2(1.56, 0.30),
      new THREE.Vector2(1.46, 0.38),
      new THREE.Vector2(1.26, 0.38),
      new THREE.Vector2(1.20, 0.28),
      new THREE.Vector2(0.95, 0.28),
      new THREE.Vector2(0.89, 0.33),
      new THREE.Vector2(0.001, 0.33),
    ];
    const group = new THREE.Group();
    scene.add(group);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xb01b35, roughness: 0.18, metalness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.12,
    });
    const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), bodyMat);
    group.add(bodyMesh);

    const rimMat = new THREE.MeshStandardMaterial({ color: 0xedd0a0, roughness: 0.20, metalness: 0.90 });
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(1.40, 0.055, 16, 64), rimMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 0.37;
    group.add(topRim);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.022, 12, 64), rimMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.31;
    group.add(innerRing);

    // True 3D extruded gold royal crown
    const sh = new THREE.Shape();
    sh.moveTo(-0.56, -0.32);
    sh.lineTo(-0.64, 0.36);
    sh.lineTo(-0.24, 0.02);
    sh.lineTo(0.0, 0.50);
    sh.lineTo(0.24, 0.02);
    sh.lineTo(0.64, 0.36);
    sh.lineTo(0.56, -0.32);
    sh.closePath();
    const crownGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.032, bevelSize: 0.026, bevelSegments: 3 });
    crownGeo.center();
    crownGeo.rotateX(-Math.PI / 2);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xfce2ae, roughness: 0.18, metalness: 0.92, emissive: 0x5c2e04, emissiveIntensity: 0.26 });
    const crownMesh = new THREE.Mesh(crownGeo, crownMat);
    crownMesh.position.y = 0.39;
    group.add(crownMesh);

    // Crown finial orbs matching uploaded Bloodline Checker logo
    const orbGeo = new THREE.SphereGeometry(0.072, 16, 16);
    [[-0.64, 0.44, -0.36], [0.0, 0.44, -0.50], [0.64, 0.44, -0.36]].forEach(([x, y, z]) => {
      const o = new THREE.Mesh(orbGeo, crownMat);
      o.position.set(x, y, z);
      group.add(o);
    });

    // Soft floating ground shadow disc
    const shGeo = new THREE.CircleGeometry(1.42, 48);
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 128; shCanvas.height = 128;
    const sctx = shCanvas.getContext('2d');
    const sg = sctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    sg.addColorStop(0, 'rgba(0,0,0,0.56)');
    sg.addColorStop(0.65, 'rgba(0,0,0,0.22)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg; sctx.fillRect(0, 0, 128, 128);
    const shMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, opacity: 0.8, depthWrite: false });
    const shMesh = new THREE.Mesh(shGeo, shMat);
    shMesh.rotation.x = -Math.PI / 2;
    shMesh.position.y = -1.05;
    scene.add(shMesh);

    // Floating 3D crimson ember & champagne dust particles
    const PCOUNT = 32;
    const pPos = new Float32Array(PCOUNT * 3);
    const pVel = [];
    for (let i = 0; i < PCOUNT; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 6.0;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 3.0;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 3.2 - 0.4;
      pVel.push(0.28 + Math.random() * 0.42);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xe8c48b, size: 0.085, transparent: true, opacity: 0.72, depthWrite: false });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    function applyPal() {
      const p = heroPalette(styleMode);
      bodyMat.color.setHex(p.body);
      bodyMat.roughness = styleMode === 'stone' ? 0.44 : 0.18;
      rimMat.color.setHex(p.rim);
      crownMat.color.setHex(p.crown);
      underGlow.color.setHex(p.glow);
      pMat.color.setHex(uiMode === 'light' ? p.glow : 0xe8c48b);
      pMat.opacity = uiMode === 'light' ? 0.52 : 0.78;
      shMat.opacity = uiMode === 'light' ? 0.36 : 0.82;
      hemi.intensity = uiMode === 'light' ? 1.15 : 0.90;
    }

    function resize() {
      if (destroyed) return false;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) { cssW = 0; cssH = 0; return false; }
      cssW = rect.width; cssH = rect.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(cssW, cssH, false);
      camera.aspect = cssW / cssH;
      camera.updateProjectionMatrix();
      return true;
    }

    function drawFrame() {
      if (destroyed || cssW < 10 || cssH < 10) return;
      t += 0.016;
      curTiltX += (tiltX - curTiltX) * 0.07;
      curTiltY += (tiltY - curTiltY) * 0.07;

      const bob = Math.sin(t * 1.4) * 0.14;
      group.position.y = bob + 0.06;
      group.rotation.x = 0.24 + Math.sin(t * 0.72) * 0.06 + curTiltY * 0.28;
      group.rotation.y = Math.sin(t * 0.48) * 0.32 + curTiltX * 0.45;
      group.rotation.z = Math.sin(t * 0.58) * 0.05;

      const shScale = 1 - ((bob + 0.14) / 0.28) * 0.14;
      shMesh.scale.set(shScale, shScale * 0.78, 1);

      const posAttr = pGeo.getAttribute('position');
      for (let i = 0; i < PCOUNT; i++) {
        let py = posAttr.getY(i) + pVel[i] * 0.012;
        if (py > 1.7) py = -1.5;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;

      rimLight.position.x = -3.2 + Math.sin(t * 0.7) * 1.4;
      renderer.render(scene, camera);
    }

    function tick() {
      raf = 0;
      if (paused || destroyed || document.hidden) return;
      if (cssW < 10 && !resize()) return;
      drawFrame();
      schedule();
    }
    function schedule() { if (!raf && !paused && !destroyed && !document.hidden) raf = requestAnimationFrame(tick); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    function onMove(ev) {
      if (paused || cssW < 10) return;
      const r = canvas.getBoundingClientRect();
      const pt = ev.touches ? ev.touches[0] : ev;
      if (!pt || r.width < 10) return;
      tiltX = Math.max(-1, Math.min(1, ((pt.clientX - r.left) / r.width - 0.5) * 2));
      tiltY = Math.max(-1, Math.min(1, ((pt.clientY - r.top) / r.height - 0.5) * 2));
    }
    function onLeave() { tiltX = 0; tiltY = 0; }
    function onVis() { if (document.hidden) stop(); else if (!paused && resize()) { drawFrame(); schedule(); } }
    function onLost(e) { e.preventDefault(); stop(); }

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => { if (!destroyed && resize() && !paused && !document.hidden) { drawFrame(); schedule(); } });
      ro.observe(canvas);
    }
    window.addEventListener('resize', () => { if (!paused && !destroyed && resize()) drawFrame(); });
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('webglcontextlost', onLost, false);

    applyPal();
    if (resize() && !document.hidden) { drawFrame(); schedule(); }

    return {
      setStyle(nextStyle, nextUiMode) {
        if (nextStyle) styleMode = nextStyle;
        if (nextUiMode) uiMode = nextUiMode;
        applyPal();
        if (!paused && !destroyed && cssW >= 10) drawFrame();
      },
      resize() { const ok = resize(); if (ok && !paused && !destroyed && !document.hidden) drawFrame(); return ok; },
      pause() { paused = true; stop(); },
      resume() { if (destroyed) return; paused = false; if (!document.hidden && resize()) { drawFrame(); schedule(); } },
      isRunning() { return raf !== 0 && !paused && !destroyed; },
      getRendererType() { return 'webgl'; },
      getSize() { return { cssW, cssH, bufW: canvas.width, bufH: canvas.height, dpr: renderer.getPixelRatio() }; },
      destroy() {
        destroyed = true; stop();
        if (ro) ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('webglcontextlost', onLost);
        try { renderer.dispose(); } catch (_) {}
      },
    };
  }

  /* ==================== 2D CANVAS FALLBACK (LITE MODE / NO WEBGL) ==================== */
  function mount2D(canvas, opts) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let raf = 0, paused = false, destroyed = false, t = 0;
    let tiltX = 0, tiltY = 0, curTiltX = 0, curTiltY = 0;
    let styleMode = (opts && opts.pieceStyle) || 'resin';
    let uiMode = (opts && opts.uiMode) || 'dark';
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0, ro = null;

    const motes = Array.from({ length: 24 }, () => ({
      x: Math.random(), y: Math.random(), r: 0.9 + Math.random() * 2.0,
      vy: 0.012 + Math.random() * 0.025, drift: (Math.random() - 0.5) * 0.018,
      phase: Math.random() * Math.PI * 2, isCrimson: Math.random() > 0.45,
    }));

    function resize() {
      if (destroyed) return false;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) { W = 0; H = 0; return false; }
      W = rect.width; H = rect.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }

    function drawCrown(cx, cy, rx, ry, rotAngle, color) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.rotate(rotAngle * 0.22);
      const cw = rx * 0.86, ch = rx * 0.56;
      ctx.beginPath();
      ctx.moveTo(-cw * 0.5, ch * 0.38); ctx.lineTo(-cw * 0.56, -ch * 0.44);
      ctx.lineTo(-cw * 0.22, ch * 0.02); ctx.lineTo(0, -ch * 0.52);
      ctx.lineTo(cw * 0.22, ch * 0.02); ctx.lineTo(cw * 0.56, -ch * 0.44);
      ctx.lineTo(cw * 0.5, ch * 0.38); ctx.closePath();
      ctx.fillStyle = color; ctx.shadowColor = 'rgba(232,196,139,0.65)'; ctx.shadowBlur = 10; ctx.fill();
      ctx.restore();
    }

    function drawFrame() {
      if (destroyed || (W < 10 && !resize())) return;
      t += 0.016;
      curTiltX += (tiltX - curTiltX) * 0.08;
      curTiltY += (tiltY - curTiltY) * 0.08;
      const pal = heroPalette(styleMode);
      ctx.clearRect(0, 0, W, H);
      const cx = W * 0.5 + curTiltX * 12;
      const bob = Math.sin(t * 1.45) * 8;
      const cy = H * 0.46 + bob + curTiltY * 7;
      const rx = Math.min(W * 0.33, H * 0.42);
      const ry = rx * Math.max(0.40, Math.min(0.68, 0.52 + Math.sin(t * 0.75) * 0.04 + curTiltY * 0.07));
      const thickness = Math.max(16, rx * 0.29);

      const maxHaloR = Math.min(W * 0.48, H * 0.48);
      const h1 = ctx.createRadialGradient(cx, cy, rx * 0.25, cx, cy, maxHaloR);
      h1.addColorStop(0, uiMode === 'light' ? 'rgba(180,28,54,0.20)' : 'rgba(200,32,60,0.42)');
      h1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = h1; ctx.beginPath(); ctx.arc(cx, cy, maxHaloR, 0, Math.PI * 2); ctx.fill();

      for (const m of motes) {
        m.y -= m.vy * 0.016 * 8; m.x += Math.sin(t + m.phase) * m.drift * 0.04;
        if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
        const a = (0.25 + 0.45 * Math.sin(t * 2.2 + m.phase)) * (uiMode === 'light' ? 0.48 : 0.85);
        ctx.fillStyle = m.isCrimson ? `rgba(220,48,76,${a})` : `rgba(238,198,132,${a})`;
        ctx.beginPath(); ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2); ctx.fill();
      }

      const shRx = rx * (0.98 - ((bob + 8) / 16) * 0.14);
      const sg = ctx.createRadialGradient(cx, H * 0.86, 4, cx, H * 0.86, shRx);
      const sa = uiMode === 'light' ? 0.24 : 0.56;
      sg.addColorStop(0, `rgba(0,0,0,${sa})`); sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, H * 0.86, shRx, shRx * 0.22, 0, 0, Math.PI * 2); ctx.fill();

      const wg = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
      wg.addColorStop(0, pal.sideDark); wg.addColorStop(0.28, pal.sideLight);
      wg.addColorStop(0.55, pal.sideMid); wg.addColorStop(0.84, pal.sideLight);
      wg.addColorStop(1, pal.rimBounce);
      const steps = Math.max(12, Math.floor(thickness));
      for (let i = steps; i >= 1; i--) {
        ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(cx, cy + i, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        if (i === Math.floor(steps * 0.35) || i === Math.floor(steps * 0.7)) {
          ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.ellipse(cx, cy + i, rx, ry, 0, 0.08, Math.PI - 0.08); ctx.stroke();
        }
      }
      ctx.fillStyle = pal.rimCss; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      const irx = rx * 0.92, iry = ry * 0.92;
      const tg = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.25, irx * 0.08, cx, cy, irx * 1.1);
      tg.addColorStop(0, pal.topA); tg.addColorStop(0.45, pal.topB); tg.addColorStop(1, pal.topC);
      ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(cx, cy, irx, iry, 0, 0, Math.PI * 2); ctx.fill();
      for (const f of [0.76, 0.64]) {
        ctx.strokeStyle = f === 0.76 ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * f, ry * f, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, cy, irx, iry, 0, 0, Math.PI * 2); ctx.clip();
      const gx = cx + Math.sin(t * 0.85) * rx * 0.9;
      const sheen = ctx.createLinearGradient(gx - rx * 0.35, cy - ry, gx + rx * 0.35, cy + ry);
      sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0.24)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
      ctx.restore();
      drawCrown(cx, cy, rx * 0.60, ry * 0.60, Math.sin(t * 0.8), pal.crownFill);
      ctx.strokeStyle = 'rgba(255,244,225,0.68)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.96, ry * 0.96, 0, Math.PI * 1.05, Math.PI * 1.72); ctx.stroke();
    }

    function tick() { raf = 0; if (paused || destroyed || document.hidden) return; if (W < 10 && !resize()) return; drawFrame(); schedule(); }
    function schedule() { if (!raf && !paused && !destroyed && !document.hidden) raf = requestAnimationFrame(tick); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function onVis() { if (document.hidden) stop(); else if (!paused && resize()) { drawFrame(); schedule(); } }
    function onMove(ev) {
      if (paused || W < 10) return;
      const r = canvas.getBoundingClientRect(), pt = ev.touches ? ev.touches[0] : ev;
      if (!pt || r.width < 10) return;
      tiltX = Math.max(-1, Math.min(1, ((pt.clientX - r.left) / r.width - 0.5) * 2));
      tiltY = Math.max(-1, Math.min(1, ((pt.clientY - r.top) / r.height - 0.5) * 2));
    }

    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => { if (!destroyed && resize() && !paused && !document.hidden) { drawFrame(); schedule(); } }); ro.observe(canvas); }
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointermove', onMove, { passive: true });
    if (resize() && !document.hidden) { drawFrame(); schedule(); }

    return {
      setStyle(nextStyle, nextUiMode) { if (nextStyle) styleMode = nextStyle; if (nextUiMode) uiMode = nextUiMode; if (!paused && !destroyed && W >= 10) drawFrame(); },
      resize() { const ok = resize(); if (ok && !paused && !destroyed && !document.hidden) drawFrame(); return ok; },
      pause() { paused = true; stop(); },
      resume() { if (destroyed) return; paused = false; if (!document.hidden && resize()) { drawFrame(); schedule(); } },
      isRunning() { return raf !== 0 && !paused && !destroyed; },
      getRendererType() { return '2d'; },
      getSize() { return { cssW: W, cssH: H, bufW: canvas.width, bufH: canvas.height, dpr }; },
      destroy() { destroyed = true; stop(); if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pointermove', onMove); },
    };
  }

  function mount(canvas, opts) {
    if (!canvas) return null;
    const q = (opts && opts.quality) || 'cinematic';
    if (q !== 'lite' && root.THREE && hasWebGL()) {
      const gl = mountWebGL(canvas, opts);
      if (gl) return gl;
    }
    return mount2D(canvas, opts);
  }

  root.BloodlineHero3D = { mount, hasWebGL };
})(typeof self !== 'undefined' ? self : this);
