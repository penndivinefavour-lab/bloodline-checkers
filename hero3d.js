/* Bloodline Checkers v5.0 — Cinematic Levitating 3D-Shaded Hero Piece Engine
   Smooth 60 FPS DPR-scaled HTML5 Canvas · Zero external libraries · Works offline */
(function (root) {
  'use strict';

  function mount(canvas, opts) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let raf = 0;
    let paused = false;
    let destroyed = false;
    let t = 0;
    let tiltX = 0;       // target tilt from pointer (-1..1)
    let tiltY = 0;
    let curTiltX = 0;
    let curTiltY = 0;
    let styleMode = (opts && opts.pieceStyle) || 'resin';
    let uiMode = (opts && opts.uiMode) || 'dark';
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    let resizeObserver = null;

    // Ambient floating dust motes / embers
    const motes = [];
    for (let i = 0; i < 28; i++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.9 + Math.random() * 2.2,
        vy: 0.012 + Math.random() * 0.028,
        drift: (Math.random() - 0.5) * 0.018,
        phase: Math.random() * Math.PI * 2,
        isViolet: Math.random() > 0.45,
      });
    }

    function paletteFor() {
      if (styleMode === 'crimson') {
        return {
          topA: '#FF8695', topB: '#D42C44', topC: '#6B0D1D',
          sideDark: '#420610', sideMid: '#9B1A2E', sideLight: '#E8566A',
          rim: '#F4D4A0', glowA: 'rgba(212,44,68,0.45)', glowB: 'rgba(232,196,139,0.28)',
          crownFill: '#FFF0C2', rimBounce: '#E8C48B',
        };
      }
      if (styleMode === 'stone') {
        return {
          topA: '#8E7D82', topB: '#3A2830', topC: '#150A0E',
          sideDark: '#0C0508', sideMid: '#2D1D24', sideLight: '#6B555E',
          rim: '#E8C48B', glowA: 'rgba(180,31,57,0.38)', glowB: 'rgba(232,196,139,0.24)',
          crownFill: '#F6D99C', rimBounce: '#D49A5A',
        };
      }
      if (styleMode === 'rune') {
        return {
          topA: '#E7C8FF', topB: '#6E26D9', topC: '#230C4F',
          sideDark: '#160734', sideMid: '#4D189E', sideLight: '#A86BFF',
          rim: '#FFD27A', glowA: 'rgba(123,47,247,0.48)', glowB: 'rgba(214,40,68,0.34)',
          crownFill: '#FFE6A8', rimBounce: '#E03B56',
        };
      }
      // Default Bloodline Checker — Deep Blood Crimson with Champagne Gold Rim
      return {
        topA: '#F46A7E', topB: '#A61C34', topC: '#4A0714',
        sideDark: '#2E040D', sideMid: '#7D1226', sideLight: '#D8344E',
        rim: '#EDD0A0', glowA: 'rgba(200,32,60,0.48)', glowB: 'rgba(232,196,139,0.26)',
        crownFill: '#FCE2AE', rimBounce: '#E8C48B',
      };
    }

    function resize() {
      if (destroyed) return false;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) {
        W = 0;
        H = 0;
        return false;
      }
      const nextW = rect.width;
      const nextH = rect.height;
      const nextDpr = Math.min(2, window.devicePixelRatio || 1);
      const targetPw = Math.round(nextW * nextDpr);
      const targetPh = Math.round(nextH * nextDpr);
      W = nextW;
      H = nextH;
      dpr = nextDpr;
      if (canvas.width !== targetPw || canvas.height !== targetPh) {
        canvas.width = targetPw;
        canvas.height = targetPh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }

    function drawCrown(cx, cy, rx, ry, rotAngle, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.rotate(rotAngle * 0.25);
      const cw = rx * 0.86;
      const ch = rx * 0.56;
      ctx.beginPath();
      ctx.moveTo(-cw * 0.5, ch * 0.38);
      ctx.lineTo(-cw * 0.56, -ch * 0.44);
      ctx.lineTo(-cw * 0.22, ch * 0.02);
      ctx.lineTo(0, -ch * 0.52);
      ctx.lineTo(cw * 0.22, ch * 0.02);
      ctx.lineTo(cw * 0.56, -ch * 0.44);
      ctx.lineTo(cw * 0.5, ch * 0.38);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.save();
      ctx.translate(0, ch * 0.08);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = color;
      ctx.shadowColor = 'rgba(255, 200, 110, 0.7)';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();
    }

    function scheduleNextFrame() {
      if (raf || paused || destroyed || document.hidden) return;
      raf = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function drawFrame() {
      if (destroyed) return;
      if (W < 10 || H < 10) {
        if (!resize()) return;
      }
      t += 0.016;
      curTiltX += (tiltX - curTiltX) * 0.08;
      curTiltY += (tiltY - curTiltY) * 0.08;

      const pal = paletteFor();
      ctx.clearRect(0, 0, W, H);

      const cx = W * 0.5 + curTiltX * 14;
      const bob = Math.sin(t * 1.45) * 9;
      const cy = H * 0.46 + bob + curTiltY * 8;
      const rx = Math.min(W * 0.33, H * 0.42);
      const tiltPerspective = 0.52 + Math.sin(t * 0.75) * 0.045 + curTiltY * 0.08;
      const ry = rx * Math.max(0.40, Math.min(0.68, tiltPerspective));
      const thickness = Math.max(18, rx * 0.30);

      // Subtle ambient atmospheric halo (clamped cleanly inside canvas so Light Mode never clips)
      const maxHaloR = Math.min(W * 0.48, H * 0.48);
      const halo1 = ctx.createRadialGradient(cx, cy, rx * 0.25, cx, cy, maxHaloR);
      halo1.addColorStop(0, uiMode === 'light' ? 'rgba(180,28,54,0.22)' : pal.glowA);
      halo1.addColorStop(0.55, uiMode === 'light' ? 'rgba(180,28,54,0.08)' : 'rgba(120,12,32,0.18)');
      halo1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo1;
      ctx.beginPath(); ctx.arc(cx, cy, maxHaloR, 0, Math.PI * 2); ctx.fill();

      const halo2R = maxHaloR * 0.85;
      const halo2 = ctx.createRadialGradient(cx + rx * 0.22, cy - ry * 0.12, 4, cx + rx * 0.16, cy, halo2R);
      halo2.addColorStop(0, uiMode === 'light' ? 'rgba(218,170,98,0.16)' : pal.glowB);
      halo2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo2;
      ctx.beginPath(); ctx.arc(cx + rx * 0.16, cy, halo2R, 0, Math.PI * 2); ctx.fill();

      // Floating crimson embers & gold dust motes
      for (const m of motes) {
        m.y -= m.vy * 0.016 * 8;
        m.x += Math.sin(t + m.phase) * m.drift * 0.04;
        if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
        const alpha = (0.25 + 0.45 * Math.sin(t * 2.2 + m.phase)) * (uiMode === 'light' ? 0.50 : 0.88);
        ctx.fillStyle = m.isViolet ? `rgba(220, 48, 76, ${alpha})` : `rgba(238, 198, 132, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft ground levitation shadow (shrinks & softens as piece rises!)
      const liftNorm = (bob + 9) / 18; // 0 = low, 1 = high
      const shY = H * 0.86;
      const shRx = rx * (0.98 - liftNorm * 0.14);
      const shRy = shRx * 0.22;
      const shGrad = ctx.createRadialGradient(cx, shY, 4, cx, shY, shRx);
      const shAlpha = uiMode === 'light' ? (0.30 - liftNorm * 0.09) : (0.62 - liftNorm * 0.16);
      shGrad.addColorStop(0, `rgba(0,0,0,${shAlpha})`);
      shGrad.addColorStop(0.65, `rgba(0,0,0,${shAlpha * 0.35})`);
      shGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath(); ctx.ellipse(cx, shY, shRx, shRy, 0, 0, Math.PI * 2); ctx.fill();

      // Extruded physical cylinder wall with ridged horizontal grip grooves & sweeping rim light
      const wallGrad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
      const sweep = Math.sin(t * 1.1) * 0.25;
      wallGrad.addColorStop(0, pal.sideDark);
      wallGrad.addColorStop(Math.max(0.05, Math.min(0.45, 0.25 + sweep * 0.3)), pal.sideLight);
      wallGrad.addColorStop(0.55, pal.sideMid);
      wallGrad.addColorStop(Math.max(0.6, Math.min(0.95, 0.82 - sweep * 0.2)), pal.sideLight);
      wallGrad.addColorStop(1, pal.rimBounce || '#E8C48B'); // Subtle warm champagne-gold rim bounce!

      const steps = Math.max(12, Math.floor(thickness));
      for (let i = steps; i >= 1; i--) {
        const yOff = i;
        ctx.fillStyle = wallGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy + yOff, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        if (i === Math.floor(steps * 0.35) || i === Math.floor(steps * 0.7)) {
          ctx.strokeStyle = 'rgba(0,0,0,0.28)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(cx, cy + yOff, rx, ry, 0, 0.08, Math.PI - 0.08);
          ctx.stroke();
        }
      }

      // Beveled top rim ring
      ctx.fillStyle = pal.rim;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();

      // Main top face glossy gradient
      const irx = rx * 0.92, iry = ry * 0.92;
      const lx = cx - rx * 0.28 + Math.cos(t * 0.9) * rx * 0.14 + curTiltX * 16;
      const ly = cy - ry * 0.30 + Math.sin(t * 0.9) * ry * 0.10 + curTiltY * 8;
      const topGrad = ctx.createRadialGradient(lx, ly, irx * 0.08, cx, cy, irx * 1.1);
      topGrad.addColorStop(0, pal.topA);
      topGrad.addColorStop(0.45, pal.topB);
      topGrad.addColorStop(1, pal.topC);
      ctx.fillStyle = topGrad;
      ctx.beginPath(); ctx.ellipse(cx, cy, irx, iry, 0, 0, Math.PI * 2); ctx.fill();

      // Recessed concentric carved rings
      for (const f of [0.76, 0.64]) {
        ctx.strokeStyle = f === 0.76 ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * f, ry * f, 0, 0, Math.PI * 2); ctx.stroke();
      }

      // Rotating crisp specular sheen band across top face
      ctx.save();
      ctx.beginPath(); ctx.ellipse(cx, cy, irx, iry, 0, 0, Math.PI * 2); ctx.clip();
      const gleamX = cx + Math.sin(t * 0.85) * rx * 0.9;
      const gGrad = ctx.createLinearGradient(gleamX - rx * 0.35, cy - ry, gleamX + rx * 0.35, cy + ry);
      gGrad.addColorStop(0, 'rgba(255,255,255,0)');
      gGrad.addColorStop(0.5, 'rgba(255,255,255,0.24)');
      gGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gGrad;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
      ctx.restore();

      // Royal embossed center crown
      drawCrown(cx, cy, rx * 0.62, ry * 0.62, Math.sin(t * 0.8), pal.crownFill);

      // Subtle rim light glint on top-left edge
      ctx.strokeStyle = 'rgba(255,244,225,0.68)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.96, ry * 0.96, 0, Math.PI * 1.05, Math.PI * 1.72);
      ctx.stroke();
    }

    function tick() {
      raf = 0;
      if (paused || destroyed || document.hidden) return;
      if (W < 10 || H < 10) {
        if (!resize()) return;
      }
      drawFrame();
      scheduleNextFrame();
    }

    function pause() {
      paused = true;
      stopLoop();
    }

    function resume() {
      if (destroyed) return;
      paused = false;
      if (document.hidden) return;
      if (resize()) {
        drawFrame();
        scheduleNextFrame();
      }
    }

    function onVisibilityChange() {
      if (document.hidden) stopLoop();
      else if (!paused && !destroyed && resize()) {
        drawFrame();
        scheduleNextFrame();
      }
    }

    function onWindowResize() {
      if (!paused && !destroyed && resize()) {
        drawFrame();
      }
    }

    function onMove(ev) {
      if (paused || W < 10 || H < 10) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const pt = ev.touches ? ev.touches[0] : ev;
      if (!pt) return;
      tiltX = Math.max(-1, Math.min(1, ((pt.clientX - rect.left) / rect.width - 0.5) * 2));
      tiltY = Math.max(-1, Math.min(1, ((pt.clientY - rect.top) / rect.height - 0.5) * 2));
    }
    function onLeave() { tiltX = 0; tiltY = 0; }

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => {
        if (destroyed) return;
        const ok = resize();
        if (ok && !paused && !document.hidden) {
          drawFrame();
          scheduleNextFrame();
        }
      });
      resizeObserver.observe(canvas);
    }

    window.addEventListener('resize', onWindowResize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);

    if (resize() && !document.hidden) {
      drawFrame();
      scheduleNextFrame();
    }

    return {
      setStyle(nextStyle, nextUiMode) {
        if (nextStyle) styleMode = nextStyle;
        if (nextUiMode) uiMode = nextUiMode;
        if (!paused && !destroyed && W >= 10 && H >= 10) drawFrame();
      },
      resize() {
        const ok = resize();
        if (ok && !paused && !destroyed && !document.hidden) drawFrame();
        return ok;
      },
      pause,
      resume,
      isRunning() { return raf !== 0 && !paused && !destroyed; },
      getSize() { return { cssW: W, cssH: H, bufW: canvas.width, bufH: canvas.height, dpr }; },
      destroy() {
        destroyed = true;
        stopLoop();
        if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
        window.removeEventListener('resize', onWindowResize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerleave', onLeave);
      },
    };
  }

  root.BloodlineHero3D = { mount };
})(typeof self !== 'undefined' ? self : this);
