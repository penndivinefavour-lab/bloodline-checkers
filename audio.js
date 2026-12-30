/* Bloodline Checker — Phase 4 Procedural Wood, Foley & Cinematic Web Audio Engine
   100% offline Web Audio synthesis · Zero audio file downloads · Respects Sound & Music toggles */
(function (root) {
  'use strict';

  function createAudio(getPrefs) {
    let ctx = null;
    let masterGain = null;
    let noiseBuf = null;
    let musicState = null;

    function prefs() {
      const p = typeof getPrefs === 'function' ? getPrefs() : {};
      const vol = typeof p.masterVolume === 'number' ? Math.max(0, Math.min(1, p.masterVolume)) : 0.85;
      return { soundOn: p.soundOn !== false, musicOn: !!p.musicOn, hapticsOn: p.hapticsOn !== false, masterVolume: vol };
    }

    function setVolume(vol) {
      const v = Math.max(0, Math.min(1, Number(vol)));
      if (masterGain && ctx) {
        try { masterGain.gain.setValueAtTime(v, ctx.currentTime); } catch (_) {}
      }
    }

    function haptic(pat) {
      if (prefs().hapticsOn && typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(pat); } catch (_) {}
      }
    }

    function ensureCtx() {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = prefs().masterVolume;
        masterGain.connect(ctx.destination);
      } else if (masterGain) {
        masterGain.gain.value = prefs().masterVolume;
      }
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (_) {}
      }
      if (!noiseBuf && ctx) {
        const len = Math.floor(ctx.sampleRate * 0.4);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      return ctx;
    }

    function tone(f1, f2, dur, type, vol, delay) {
      if (!prefs().soundOn) return;
      try {
        const c = ensureCtx(); if (!c) return;
        const t = c.currentTime + (delay || 0);
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(f1, t);
        if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
        g.gain.setValueAtTime(vol || 0.05, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(masterGain || c.destination);
        o.start(t); o.stop(t + dur + 0.025);
      } catch (_) {}
    }

    function woodBurst(freq, q, dur, vol, delay) {
      if (!prefs().soundOn) return;
      try {
        const c = ensureCtx(); if (!c || !noiseBuf) return;
        const t = c.currentTime + (delay || 0);
        const src = c.createBufferSource();
        src.buffer = noiseBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(freq, t);
        bp.Q.setValueAtTime(q || 3.8, t);
        const g = c.createGain();
        g.gain.setValueAtTime(vol || 0.14, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(bp).connect(g).connect(masterGain || c.destination);
        src.start(t); src.stop(t + dur + 0.02);
      } catch (_) {}
    }

    const jitter = (base, pct) => base * (1 + (Math.random() * 2 - 1) * (pct || 0.06));

    function updateMusic() {
      const on = prefs().musicOn;
      if (!on) {
        if (musicState) {
          const old = musicState;
          musicState = null;
          try {
            const now = old.ctx.currentTime;
            old.master.gain.cancelScheduledValues(now);
            old.master.gain.setValueAtTime(Math.max(0.0001, old.master.gain.value), now);
            old.master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
          } catch (_) {}
          setTimeout(() => old.nodes.forEach((n) => { try { n.stop(); } catch (_) {} }), 420);
        }
        return;
      }
      if (musicState) return;
      try {
        const c = ensureCtx(); if (!c) return;
        const master = c.createGain();
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 280; lp.Q.value = 1.6;
        master.gain.setValueAtTime(0.0001, c.currentTime);
        master.gain.linearRampToValueAtTime(0.024, c.currentTime + 1.4);
        lp.connect(master).connect(masterGain || c.destination);

        // Slow warm breathing LFO on filter cutoff
        const lfo = c.createOscillator(), lfoG = c.createGain();
        lfo.type = 'sine'; lfo.frequency.value = 0.09; lfoG.gain.value = 95;
        lfo.connect(lfoG).connect(lp.frequency); lfo.start();

        // Deep obsidian minor pad (D2, A2, F3, C4)
        const freqs = [73.42, 110.0, 174.61, 261.63];
        const nodes = [lfo];
        freqs.forEach((hz, i) => {
          const osc = c.createOscillator();
          osc.type = i % 2 ? 'triangle' : 'sine';
          osc.frequency.value = hz;
          osc.detune.value = (i - 1.5) * 3.5;
          osc.connect(lp); osc.start();
          nodes.push(osc);
        });
        musicState = { ctx: c, master, nodes };
      } catch (_) {}
    }

    return {
      select: () => {
        woodBurst(jitter(1150, 0.08), 5.5, 0.032, 0.055, 0);
        tone(jitter(520), jitter(610), 0.045, 'sine', 0.024, 0);
        haptic(9);
      },
      // Authentic weighted checker wood thud + tiny table slide
      move: () => {
        woodBurst(jitter(640, 0.09), 3.6, 0.065, 0.14, 0);
        woodBurst(jitter(1480, 0.09), 5.2, 0.028, 0.06, 0.004);
        tone(jitter(210), jitter(96), 0.085, 'triangle', 0.085, 0);
        haptic(16);
      },
      // Double clack capture impact + heavy wood knock
      capture: () => {
        woodBurst(jitter(920, 0.07), 4.2, 0.055, 0.18, 0);
        tone(jitter(165), jitter(62), 0.14, 'triangle', 0.11, 0);
        woodBurst(jitter(1900, 0.08), 6.0, 0.042, 0.11, 0.045);
        tone(jitter(285), jitter(110), 0.11, 'sine', 0.075, 0.045);
        haptic([24, 24, 42]);
      },
      // Sculpted gold crown drop + metallic harmonic shimmer
      promote: () => {
        woodBurst(jitter(2200, 0.05), 8.0, 0.09, 0.08, 0);
        tone(110, 55, 0.28, 'triangle', 0.085, 0);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          tone(f, f * 1.004, 0.42, i % 2 ? 'sine' : 'triangle', 0.048, i * 0.062);
        });
        haptic([32, 26, 60]);
      },
      intro: () => {
        tone(110, 146.83, 0.48, 'triangle', 0.045, 0);
        tone(220, 293.66, 0.42, 'sine', 0.032, 0.08);
        woodBurst(420, 2.2, 0.28, 0.04, 0);
      },
      shield: () => {
        tone(440, 880, 0.26, 'sine', 0.05, 0);
        tone(660, 1320, 0.22, 'triangle', 0.028, 0.04);
        haptic(32);
      },
      eclipse: () => {
        tone(130, 48, 0.42, 'sawtooth', 0.058, 0);
        [196, 293.66, 440].forEach((f, i) => tone(f, f, 0.36, 'triangle', 0.038, 0.1 + i * 0.06));
        haptic([48, 36, 80]);
      },
      blood: () => {
        tone(293.66, 587.33, 0.19, 'sine', 0.044, 0);
        tone(440, 440, 0.24, 'triangle', 0.025, 0.05);
        haptic(20);
      },
      tick: () => {
        woodBurst(1600, 7.5, 0.02, 0.05, 0);
        tone(900, 820, 0.026, 'triangle', 0.02, 0);
      },
      win: () => {
        [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => {
          tone(f, f, 0.38, i < 3 ? 'triangle' : 'sine', 0.052, i * 0.08);
        });
      },
      lose: () => {
        [329.63, 293.66, 261.63, 220].forEach((f, i) => tone(f, f * 0.985, 0.34, 'triangle', 0.048, i * 0.13));
      },
      draw: () => {
        [329.63, 392, 329.63].forEach((f, i) => tone(f, f, 0.24, 'sine', 0.042, i * 0.12));
      },
      notify: () => {
        tone(659.25, 659.25, 0.09, 'sine', 0.04, 0);
        tone(880, 880, 0.16, 'sine', 0.042, 0.075);
        haptic(18);
      },
      achieve: () => {
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, f, 0.22, 'sine', 0.048, i * 0.065));
      },
      error: () => {
        woodBurst(320, 3.0, 0.08, 0.08, 0);
        tone(205, 148, 0.13, 'sawtooth', 0.036, 0);
        haptic([32, 24, 32]);
      },
      updateMusic,
      setVolume,
      haptic,
    };
  }

  root.BloodlineAudio = { createAudio };
})(typeof self !== 'undefined' ? self : this);
