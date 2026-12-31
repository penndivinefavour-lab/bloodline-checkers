/* Bloodline Checkers v5.0 — Cinematic Game Controller
   Home (Levitating 3D Hero) | Levels (Easy/Med/Hard) | Training (6 Lessons + 120 Puzzles)
   Online P2P (Instant Forfeit Detection) | Replay Viewer | Rank & Supabase Auth/Updates | Settings */
(function () {
  'use strict';

  const E = window.CheckersEngine;
  const F = window.CheckersFeatures;
  const VAR = window.BloodlineVariants || null;
  const Flags = window.BloodlineFlags || null;
  const Coach = window.BloodlineCoach;
  const Online = window.CheckersOnline;
  const SB = window.BloodlineSupabase;
  const RED = E.RED, IVORY = E.IVORY, DRAW = 2;
  const ALTARS = E.BLOOD_ALTARS || [26, 28, 35, 37];
  const IS_APK = (window.location && window.location.hostname === 'appassets.androidplatform.net');
  const $ = (id) => document.getElementById(id);

  const VIEWS = ['home', 'variants', 'levels', 'online', 'training', 'replay', 'rank', 'settings', 'game'];
  let activeView = 'home';
  let profile = F.loadProfile();
  let hero3d = null;
  let currentUser = null;

  // Game state
  let mode = 'ai';           // 'ai' | 'campaign' | 'local' | 'puzzle' | 'lesson' | 'vlesson' | 'opening' | 'online'
  let campaignLevelId = null;
  let localCupActive = false;
  let levelTier = 'easy';
  let trainingTab = 'lessons';
  let playClass = profile.playClass || 'classic';
  const rulesetForClass = (cid) => {
    const pc = (F.PLAY_CLASSES || []).find((x) => x.id === cid);
    if (pc && pc.ruleset) return E.getRuleset(pc.ruleset).id;
    const direct = E.getRuleset(cid);
    return (direct && direct.id === cid) ? direct.id : 'english';
  };
  const playClassForRuleset = (rs) => (rs === 'english' ? 'classic' : rs);
  let ruleset = rulesetForClass(playClass);
  if (!(F.PLAY_CLASSES || []).some((c) => c.id === playClass)) playClass = playClassForRuleset(ruleset);
  let timerSec = playClass === 'blitz' ? 45 : 0;
  // World Variants selector state
  let variantFilter = 'all';
  let variantQuery = '';
  let selectedVariantId = null;
  let variantMobileDetail = false;
  let pendingMatchCinema = false;
  let matchCinemaTimer = null;
  const CINEMA_KEY = 'bloodline-cinema-seen-v1';
  let level = 'easy';
  let board = E.initialBoard(ruleset);
  let replayFlip = false, replaySpeedMs = 650;
  let kbIdx = -1;
  let lastCoachFeedback = null;
  let turn = RED;
  let selected = null;
  let chain = null;
  let legalCache = [];
  let busy = false;
  let winner = 0;
  let winReason = '';
  let winnerDismissed = false;
  let flipped = false;
  let lastMove = null;
  let hintMove = null;
  let history = [];
  let capturedByRed = [];
  let capturedByIvory = [];
  let undoStack = [];
  let quietHalfMoves = 0;
  let positionCounts = new Map();
  let animToken = 0;
  let requestId = 0;
  let pendingRequest = null;
  let lastMatchRewards = null;

  // Blood Moon
  let blood = { red: 0, ivory: 0 };
  let shields = { red: -1, ivory: -1 };
  let activeAbility = null;

  // Timer
  let remainingSec = 0;
  let timerHandle = null;

  // Training / Puzzle
  let puzzleIdx = 0;
  let lessonIdx = 0;
  let puzzleSolvedNow = false;

  // Online
  const ACTIVE_ONLINE_KEY = 'bloodline-active-online-v1';
  const ACTIVE_ONLINE_TTL_MS = 15 * 60 * 1000;
  const RECONNECT_GRACE_MS = (Online && Online.RECONNECT_GRACE_MS) || 15000;
  let mySide = RED, oppName = 'Opponent', hostStartsAs = RED;
  let netState = { state: 'idle', role: null, code: '', error: '', ping: null, shareUrl: '', connected: false };
  let rematchRequestedByMe = false, rematchRequestedByOpp = false;
  let onlineMatchStarted = false, readyMe = false, readyOpp = false;
  let drawOfferByMe = false, drawOfferByOpp = false;
  let disconnectTimer = null, disconnectInterval = null, disconnectDeadline = 0;
  const net = Online ? Online.createClient() : null;

  function saveActiveOnlineSnapshot() {
    if (mode !== 'online' || winner || !netState.code || !history.length) return;
    try {
      localStorage.setItem(ACTIVE_ONLINE_KEY, JSON.stringify({
        code: netState.code, role: netState.role, oppName,
        state: serializeState(), savedAt: Date.now(),
      }));
    } catch (_) {}
  }
  function loadActiveOnlineSnapshot() {
    try {
      const s = JSON.parse(localStorage.getItem(ACTIVE_ONLINE_KEY) || 'null');
      if (!s || !s.code || !s.savedAt || (Date.now() - s.savedAt > ACTIVE_ONLINE_TTL_MS)) {
        localStorage.removeItem(ACTIVE_ONLINE_KEY);
        return null;
      }
      return s;
    } catch (_) { return null; }
  }
  function clearActiveOnlineSnapshot() {
    try { localStorage.removeItem(ACTIVE_ONLINE_KEY); } catch (_) {}
  }

  // Replay Viewer
  let replayData = null, replayStep = 0, replayTimer = null;

  // Pieces DOM + Drag + 3D Engine
  let nextPieceId = 1, pieces = new Map(), drag = null, suppressNextClick = false;
  let toastTimer = null, chatPopTimer = null, deferredPrompt = null;
  let scene3d = null, scene3dUnavailable = false;
  const board3dCanvas = $('board3dCanvas');

  const boardEl = $('board'), boardFrame = $('boardFrame'), fxLayer = $('fxLayer'), chatPop = $('chatPop'), toastEl = $('toast');
  const sideName = (s) => (s === RED ? 'Crimson' : 'Ivory');
  const svgIco = (name, cls) => '<svg class="ui-ico' + (cls ? ' ' + cls : '') + '"><use href="#ico-' + name + '"/></svg>';
  const bloodKey = (s) => (s === RED ? 'red' : 'ivory');
  const bSz = () => E.getRuleset(ruleset).size;
  const viewRow = (r) => (flipped ? (bSz() - 1) - r : r);
  const viewCol = (c) => (flipped ? (bSz() - 1) - c : c);
  const activeShieldedFor = (mSide) => (ruleset === 'bloodmoon' ? shields[bloodKey(E.opponent(mSide))] : -1);
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sqName = (i, sz) => E.sqLabel(i, sz || bSz());
  const coordText = (f, t, cap, sz) => sqName(f, sz) + (cap ? '×' : '-') + sqName(t, sz);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const canUseWebGL = () => !!(window.BloodlineScene3D && window.BloodlineScene3D.hasWebGL && window.BloodlineScene3D.hasWebGL());
  const isBoard3DActive = () => !!(profile.board3D && profile.graphicsQuality !== 'lite' && !scene3dUnavailable && canUseWebGL());

  function showToast(msg, ms) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms || 2600); }
  function showAchievements(list) { (list || []).forEach((a, i) => setTimeout(() => { snd.achieve(); showToast(a.icon + ' ' + a.title + ' unlocked!', 3000); }, i * 1300)); }

  /* ==================== AUDIO & FOLEY (extracted to audio.js) ==================== */
  const snd = window.BloodlineAudio ? window.BloodlineAudio.createAudio(() => profile) : {
    select(){}, move(){}, capture(){}, promote(){}, intro(){}, shield(){}, eclipse(){}, blood(){},
    tick(){}, win(){}, lose(){}, draw(){}, notify(){}, achieve(){}, error(){}, updateMusic(){}, haptic(){},
  };
  const updateMusic = () => snd.updateMusic();

  /* ==================== HERO 3D & BOARD 3D HELPERS ==================== */
  function mountHero() {
    if (!window.BloodlineHero3D) return;
    if (hero3d) { try { hero3d.destroy(); } catch (_) {} hero3d = null; }
    // Replace canvas element so WebGL <-> 2D context switching never fails
    const old = $('heroCanvas');
    if (!old) return;
    const fresh = old.cloneNode(false);
    old.parentNode.replaceChild(fresh, old);
    hero3d = window.BloodlineHero3D.mount(fresh, {
      pieceStyle: profile.pieceStyle,
      uiMode: profile.uiMode,
      quality: profile.graphicsQuality || 'cinematic',
    });
    if (activeView !== 'home' && hero3d) hero3d.pause();
  }

  function ensureScene3D() {
    if (!isBoard3DActive()) {
      boardFrame.classList.remove('mode-3d');
      if (board3dCanvas) board3dCanvas.hidden = true;
      if (scene3d) scene3d.pause();
      return null;
    }
    if (!scene3d && window.BloodlineScene3D && board3dCanvas) {
      scene3d = window.BloodlineScene3D.mount(board3dCanvas, {
        boardSkin: profile.boardSkin,
        pieceStyle: profile.pieceStyle,
        uiMode: profile.uiMode,
      });
      if (!scene3d) {
        scene3dUnavailable = true;
        boardFrame.classList.remove('mode-3d');
        board3dCanvas.hidden = true;
        return null;
      }
      board3dCanvas.addEventListener('pointerdown', (ev) => {
        if (!isBoard3DActive() || !scene3d) return;
        const idx = scene3d.getSquareAt(ev.clientX, ev.clientY);
        if (idx >= 0) handleSquareAction(idx);
      });
    }
    boardFrame.classList.add('mode-3d');
    if (board3dCanvas) board3dCanvas.hidden = false;
    return scene3d;
  }

  function syncScene3D() {
    const b3dBtn = $('board3dBtn');
    if (b3dBtn) {
      b3dBtn.hidden = !canUseWebGL() || profile.graphicsQuality === 'lite';
      b3dBtn.classList.toggle('active', isBoard3DActive());
      b3dBtn.textContent = isBoard3DActive() ? '3D' : '2D';
    }
    if (activeView !== 'game') { if (scene3d) scene3d.pause(); return; }
    const s = ensureScene3D();
    if (!s) return;
    const targets = selected !== null ? legalCache.map((m) => ({ to: m.path[1], capture: m.captures.length > 0 })) : [];
    s.resume();
    s.updateState({
      board,
      flipped,
      skin: profile.boardSkin || 'walnut-maple',
      pieceStyle: profile.pieceStyle || 'resin',
      uiMode: profile.uiMode || 'dark',
      accent: profile.themeAccent || 'crimson',
      selected,
      lastMove,
      hintMove,
      targets,
      altars: (ruleset === 'bloodmoon' && mode !== 'puzzle' && mode !== 'lesson') ? ALTARS : [],
      shields: ruleset === 'bloodmoon' ? shields : { red: -1, ivory: -1 },
      winner,
    });
  }

  /* ==================== APPEARANCE & CURRENCY ==================== */
  function applyAppearance() {
    document.documentElement.setAttribute('data-mode', profile.uiMode === 'light' ? 'light' : 'dark');
    document.documentElement.setAttribute('data-accent', profile.themeAccent === 'cyan' ? 'cyan' : 'crimson');
    document.documentElement.setAttribute('data-motion', profile.reducedMotion ? 'reduced' : 'full');
    document.documentElement.setAttribute('data-contrast', profile.highContrast ? 'high' : 'normal');
    document.documentElement.setAttribute('data-skin', profile.boardSkin || 'walnut-maple');
    document.documentElement.setAttribute('data-pieces', profile.pieceStyle || 'resin');
    const mc = $('metaThemeColor'); if (mc) mc.content = profile.uiMode === 'light' ? '#F7F1F2' : (profile.themeAccent === 'cyan' ? '#070C14' : '#090305');
    $('modeIcon').innerHTML = svgIco(profile.uiMode === 'light' ? 'moon' : 'sun');
    document.querySelectorAll('#uiModeSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.uimode === profile.uiMode));
    document.querySelectorAll('#accentSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.accent === (profile.themeAccent || 'crimson')));
    document.querySelectorAll('#qualitySwitch button').forEach((b) => b.classList.toggle('active', b.dataset.quality === (profile.graphicsQuality || 'cinematic')));
    if (snd && snd.setVolume) snd.setVolume(typeof profile.masterVolume === 'number' ? profile.masterVolume : 0.85);
    const vSl = $('volumeSlider'), vLbl = $('volumePctLbl');
    if (vSl) vSl.value = String(Math.round((typeof profile.masterVolume === 'number' ? profile.masterVolume : 0.85) * 100));
    if (vLbl) vLbl.textContent = (vSl ? vSl.value : '85') + '%';
    const cSel = $('coachLevelSelect'); if (cSel) cSel.value = profile.coachLevel || 'beginner';
    const tCoach = $('toggleCoach'); if (tCoach) tCoach.checked = profile.coachOn !== false;
    const tRM = $('toggleReducedMotion'); if (tRM) tRM.checked = !!profile.reducedMotion;
    const tHC = $('toggleHighContrast'); if (tHC) tHC.checked = !!profile.highContrast;
    const tAd = $('toggleAdaptiveAI'); if (tAd) tAd.checked = !!profile.adaptiveAI;
    const gNote = $('graphicsNote');
    if (gNote) {
      const rType = hero3d && hero3d.getRendererType ? hero3d.getRendererType().toUpperCase() : '2D';
      gNote.textContent = 'Active hero engine: ' + rType + ' · ' + (canUseWebGL() ? 'WebGL supported' : '2D fallback active');
    }
    if (hero3d) hero3d.setStyle(profile.pieceStyle, profile.uiMode);
    if (activeView === 'game') syncScene3D();
  }
  function syncCurrency() {
    $('coinsChip').textContent = String(profile.coins);
    $('hintsChip').textContent = String(profile.hints);
    $('dockHintCount').textContent = String(profile.hints);
    $('shopCoins').textContent = String(profile.coins);
    $('shopHints').textContent = String(profile.hints);
    $('dailyDot').hidden = !F.canClaimDaily(profile);
    const rsKey = ruleset;
    const eloVal = (profile.ratingsByVariant && (profile.ratingsByVariant[rsKey] || profile.ratingsByVariant.english)) || profile.elo || 1000;
    $('homeElo').textContent = String(eloVal);
    const lg = F.leagueForXp ? F.leagueForXp(profile.xp || 0) : { tier: { name: 'Bronze' } };
    const lv = F.levelForXp ? F.levelForXp(profile.xp || 0) : 1;
    const hl = $('homeLeagueChip'); if (hl) hl.textContent = lg.tier.name + ' · Lv.' + lv;
    $('homeStars').textContent = F.totalStars(profile) + '/45';
  }

  /* ==================== VIEW ROUTER ==================== */
  function showView(v) {
    if (VIEWS.indexOf(v) === -1) v = 'home';
    if (replayTimer) { clearInterval(replayTimer); replayTimer = null; $('repPlay').textContent = '▶ Play'; }
    activeView = v;
    VIEWS.forEach((n) => { const el = $('view-' + n); if (el) el.classList.toggle('active', n === v); });
    const inGame = v === 'game';
    $('topBar').hidden = inGame; $('bottomNav').hidden = inGame;
    const navView = v === 'variants' ? 'home' : v;
    document.querySelectorAll('#bottomNav button').forEach((b) => b.classList.toggle('active', b.dataset.view === navView));
    if (v === 'home') { renderHome(); if (hero3d) hero3d.resume(); }
    else if (hero3d) { hero3d.pause(); }
    if (v === 'variants') { variantMobileDetail = false; renderVariants(); }
    if (v === 'levels') renderLevels();
    if (v === 'training') renderTraining();
    if (v === 'online') renderOnlineUI();
    if (v === 'replay') renderReplays();
    if (v === 'rank') renderRank();
    if (v === 'settings') renderSettings();
    if (v === 'game') {
      buildBoardDOM(); rebuildPieces(); renderGame();
      if (scene3d && isBoard3DActive()) scene3d.playIntro();
      if (pendingMatchCinema) { pendingMatchCinema = false; playMatchCinema(); }
    }
    else if (scene3d) { scene3d.pause(); }
    syncCurrency();
    window.scrollTo(0, 0);
  }

  /* ==================== HOME ==================== */
  function renderHome() {
    const strip = $('classStrip');
    if (strip) {
      strip.innerHTML = '';
      F.PLAY_CLASSES.forEach((c) => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'loadout-card' + (playClass === c.id ? ' active' : '');
        const ico = c.id === 'bloodmoon' ? 'bloodmoon' : (c.id === 'blitz' ? 'blitz' : 'classic');
        const v = VAR && VAR.getVariant(c.ruleset);
        const flagCode = (c.id !== 'classic' && c.id !== 'blitz') && v && v.regionCodes && v.regionCodes[0];
        const visual = flagCode && Flags
          ? '<span class="lc-ico lc-flag">' + Flags.flagHTML(flagCode) + '</span>'
          : '<span class="lc-ico">' + svgIco(ico, playClass === c.id ? 'blood' : 'gold') + '</span>';
        b.innerHTML = visual + '<strong>' + c.name + '</strong><small>' + c.desc + '</small>';
        b.addEventListener('click', () => {
          playClass = c.id; ruleset = rulesetForClass(c.id); timerSec = c.timer || 0;
          profile.playClass = c.id; profile.ruleset = ruleset; F.saveProfile(profile);
          snd.select(); renderHome(); syncCurrency();
        });
        strip.appendChild(b);
      });
    }
    // World Variants spotlight reflects the currently armed ruleset
    const activeV = VAR ? VAR.getVariant(ruleset) : null;
    const prev = $('homeVariantPreview');
    if (prev && activeV) prev.innerHTML = VAR.previewHTML(activeV.id, 62);
    const vn = $('homeVariantName'); if (vn && activeV) vn.textContent = activeV.name;
    const vm = $('homeVariantMeta');
    if (vm && activeV) vm.textContent = activeV.board + '×' + activeV.board + ' · ' + activeV.pieces + ' pieces per side · ' + (activeV.tags.indexOf('flying-kings') !== -1 ? 'Flying kings' : 'Short kings') + ' · ' + activeV.difficulty;
    const vc = $('homeVariantCount');
    if (vc && VAR) vc.textContent = String(VAR.list({ playableOnly: true }).length);
    $('homeApkBtn').hidden = IS_APK;
    $('webApkPromo').hidden = IS_APK;
    $('homeAuthBtn').textContent = currentUser ? (profile.name || 'Account') : 'Sign in';
  }

  /* ==================== WORLD VARIANTS (STAGE 3) ==================== */
  function playableVariant(id) { return VAR && VAR.getVariant(id); }
  function markVariantActive(v) {
    if (!v || !v.playable) return;
    ruleset = v.id;
    playClass = playClassForRuleset(v.id);
    timerSec = 0;
    profile.playClass = playClass; profile.ruleset = ruleset;
    F.saveProfile(profile);
  }
  function selectVariant(id, opts) {
    const v = VAR && VAR.getVariant(id);
    if (!v) return;
    selectedVariantId = v.id;
    variantMobileDetail = true;
    if (v.playable && !(opts && opts.previewOnly)) markVariantActive(v);
    if (!opts || !opts.silent) { renderVariants(); renderHome(); syncCurrency(); }
  }
  function renderVariants() {
    if (!VAR) { const l = $('variantList'); if (l) l.innerHTML = '<div class="card"><p class="view-sub">Variant catalogue unavailable.</p></div>'; return; }
    const playable = VAR.list({ playableOnly: true }).length;
    const pill = $('variantCountPill'); if (pill) pill.textContent = playable + ' playable · ' + (VAR.VARIANTS.length - playable) + ' concepts';
    const search = $('variantSearch');
    if (search && search.value !== variantQuery) search.value = variantQuery;
    const sec = $('view-variants');
    if (sec) sec.classList.toggle('mobile-detail', !!variantMobileDetail);
    const filters = $('variantFilters');
    if (filters) {
      filters.innerHTML = '';
      VAR.FILTERS.forEach((f) => {
        const b = document.createElement('button'); b.type = 'button';
        const n = VAR.list({ filter: f.id, query: variantQuery }).length;
        b.className = 'chip' + (variantFilter === f.id ? ' active' : '');
        b.textContent = f.label + ' · ' + n;
        b.setAttribute('aria-pressed', variantFilter === f.id ? 'true' : 'false');
        b.addEventListener('click', () => { variantFilter = f.id; snd.select(); renderVariants(); });
        filters.appendChild(b);
      });
    }
    const listEl = $('variantList');
    if (listEl) {
      const rows = VAR.list({ filter: variantFilter, query: variantQuery });
      listEl.innerHTML = '';
      if (!rows.length) {
        listEl.innerHTML = '<div class="card"><p class="view-sub">No variants match that search. Try “flying”, “10×10”, “Turkish” or clear the filters.</p></div>';
      }
      rows.forEach((v) => {
        const b = document.createElement('button'); b.type = 'button';
        const isSel = (selectedVariantId || ruleset) === v.id;
        const isActive = ruleset === v.id;
        b.className = 'variant-card' + (isSel ? ' selected' : '') + (isActive ? ' active' : '') + (v.playable ? '' : ' concept');
        b.setAttribute('data-variant', v.id);
        b.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        const flag = v.regionCodes && v.regionCodes[0] && Flags ? Flags.flagHTML(v.regionCodes[0], 'vc-flag') : '';
        b.innerHTML = '<span class="vc-preview">' + VAR.previewHTML(v.id, 82) + '</span>' +
          '<span class="vc-body">' +
            '<span class="vc-top"><strong>' + escapeHtml(v.name) + '</strong>' + (v.playable ? '' : '<em class="vc-badge concept">CONCEPT</em>') + '</span>' +
            '<small class="vc-region">' + flag + escapeHtml(v.region) + ' · ' + v.difficulty + '</small>' +
            '<span class="vc-facts"><i>' + v.board + '×' + v.board + '</i><i>' + v.pieces + ' pieces</i>' + (v.tags.indexOf('flying-kings') !== -1 ? '<i>Flying kings</i>' : '<i>Short kings</i>') + '</span>' +
            '<small class="vc-sum">' + escapeHtml(v.summary) + '</small>' +
          '</span>' +
          (isActive ? '<span class="vc-active" aria-label="Active ruleset">ACTIVE</span>' : '');
        b.addEventListener('click', () => { selectVariant(v.id, { previewOnly: !v.playable }); snd.select(); });
        listEl.appendChild(b);
      });
    }
    renderVariantDetail();
  }
  function renderVariantDetail() {
    const box = $('variantDetail');
    if (!box || !VAR) return;
    const v = VAR.getVariant(selectedVariantId || ruleset);
    const isActive = v.id === ruleset && v.playable;
    const flag = v.regionCodes && v.regionCodes[0] && Flags ? Flags.flagHTML(v.regionCodes[0]) : '';
    const formats = VAR.PLAY_FORMATS.map((f) => {
      const ok = !!f.available(v);
      return '<button type="button" class="format-btn' + (ok ? '' : ' disabled') + (f.offline && ok ? ' local-only' : '') + '" data-format="' + f.id + '"' + (ok ? '' : ' disabled aria-disabled="true"') + '>' +
        '<span class="fb-ico">' + svgIco(f.icon, ok ? 'gold' : '') + '</span>' +
        '<span class="fb-copy"><strong>' + escapeHtml(f.label) + '</strong><small>' + escapeHtml(f.note) + '</small></span>' +
        (ok ? '<span class="fb-go">→</span>' : '<span class="fb-go">' + (f.id === 'public' ? 'OFFLINE' : '—') + '</span>') +
      '</button>';
    }).join('');
    box.innerHTML =
      '<button id="variantBackBtn" class="variant-back-btn" type="button">← All variants</button>' +
      '<div class="vd-head">' +
        '<div class="vd-preview">' + VAR.previewHTML(v.id, 148) + '</div>' +
        '<div class="vd-info">' +
          '<span class="vd-eyebrow">1 · RULESET' + (isActive ? ' · ARMED FOR PLAY' : '') + '</span>' +
          '<h3>' + escapeHtml(v.name) + '</h3>' +
          '<p class="view-sub">' + escapeHtml(v.summary) + '</p>' +
          '<div class="vd-tags">' + flag + '<span>' + escapeHtml(v.region) + '</span><span>' + escapeHtml(v.category.toUpperCase()) + '</span>' + (v.playable ? '' : '<span class="vd-concept">CONCEPT · NOT PLAYABLE</span>') + '</div>' +
        '</div>' +
      '</div>' +
      (v.note ? '<p class="vd-note">' + escapeHtml(v.note) + '</p>' : '') +
      '<div class="vd-derived">' +
        '<div class="vd-step"><span class="vd-num">2</span><div><strong>Board &amp; pieces — derived, not chosen</strong><small>The ruleset fixes these values. Board size and starting setup can never drift from the selected rules.</small></div></div>' +
        '<div class="vd-facts">' +
          '<div class="vr-tile"><small>Board</small><strong>' + v.board + '×' + v.board + '</strong></div>' +
          '<div class="vr-tile"><small>Pieces / side</small><strong>' + v.pieces + '</strong></div>' +
          '<div class="vr-tile"><small>Kings</small><strong>' + (v.tags.indexOf('flying-kings') !== -1 ? 'Flying' : 'Short') + '</strong></div>' +
          '<div class="vr-tile"><small>Level</small><strong>' + escapeHtml(v.difficulty) + '</strong></div>' +
        '</div>' +
      '</div>' +
      '<div class="vd-rules">' +
        '<div class="vd-rule"><span>Men move</span><p>' + escapeHtml(v.menMove) + '</p></div>' +
        '<div class="vd-rule"><span>Men capture</span><p>' + escapeHtml(v.menCapture) + '</p></div>' +
        '<div class="vd-rule"><span>King</span><p>' + escapeHtml(v.king) + '</p></div>' +
        '<div class="vd-rule"><span>Capture priority</span><p>' + escapeHtml(v.capture) + '</p></div>' +
        '<div class="vd-rule"><span>Promotion</span><p>' + escapeHtml(v.promotion) + '</p></div>' +
        '<div class="vd-rule"><span>Draw rule</span><p>' + escapeHtml(v.drawRule) + '</p></div>' +
      '</div>' +
      '<div class="vd-formats-wrap">' +
        '<div class="vd-step"><span class="vd-num">3</span><div><strong>Choose how to play' + (v.playable ? ' ' + escapeHtml(v.shortName) : '') + '</strong><small>' + (v.playable ? 'The ruleset above stays locked for the whole match.' : 'This is a design concept and cannot be launched yet.') + '</small></div></div>' +
        '<div class="vd-formats">' + formats + '</div>' +
      '</div>';
    const backBtn = $('variantBackBtn');
    if (backBtn) backBtn.addEventListener('click', () => { variantMobileDetail = false; renderVariants(); window.scrollTo(0, 0); snd.select(); });
    box.querySelectorAll('.format-btn').forEach((btn) => {
      btn.addEventListener('click', () => startVariantFormat(v, btn.getAttribute('data-format')));
    });
  }
  function startVariantFormat(v, fid) {
    if (!v) return;
    if (!v.playable) { snd.error(); showToast('Concept only — not playable yet.'); return; }
    const fmt = VAR.PLAY_FORMATS.find((f) => f.id === fid);
    if (!fmt || !fmt.available(v)) { snd.error(); showToast((fmt && fmt.note) || 'Not available yet.'); return; }
    markVariantActive(v);
    selectedVariantId = v.id;
    if (fid === 'ai') {
      mode = 'ai'; localCupActive = false; campaignLevelId = null; timerSec = 0; flipped = false;
      resetBoardState(); showView('game');
    } else if (fid === 'local') {
      mode = 'local'; localCupActive = false; campaignLevelId = null; timerSec = 0; flipped = false;
      resetBoardState(); showView('game');
    } else if (fid === 'online') {
      showView('online');
      showToast(v.shortName + ' armed — create or join a room.');
    } else if (fid === 'training') {
      showView('training');
    } else if (fid === 'daily') {
      startPuzzle(F.getDailyPuzzleIndex());
    } else if (fid === 'rated') {
      showView('rank');
      showToast(v.shortName + ' local rating selected. Global ladder needs Supabase.');
    } else if (fid === 'tournament') {
      F.createLocalTournament(v.id, profile.name);
      showView('rank');
      showToast('Offline practice cup created for ' + v.shortName + '.');
    }
    snd.select();
  }

  /* ==================== LEVELS (EASY / MEDIUM / HARD) ==================== */
  function renderLevels() {
    $('levelsStarCount').textContent = String(F.totalStars(profile));
    document.querySelectorAll('#levelTierTabs button').forEach((b) => b.classList.toggle('active', b.dataset.tier === levelTier));
    // 6-tier Quick AI Match strip
    const aiStrip = $('aiTierStrip');
    if (aiStrip) {
      aiStrip.innerHTML = '';
      const qv = $('quickVariantBadge'); if (qv) qv.textContent = E.getRuleset(ruleset).name + ' (' + bSz() + '×' + bSz() + ')';
      const activeLv = profile.adaptiveAI && F.AI_TIERS[profile.adaptiveTierIdx || 1] ? F.AI_TIERS[profile.adaptiveTierIdx || 1].id : level;
      (F.AI_TIERS || []).forEach((t) => {
        const tb = document.createElement('button'); tb.type = 'button';
        tb.className = 'ai-tier-btn' + (activeLv === t.id ? ' active' : '');
        tb.innerHTML = '<span>' + t.name + '</span><small>' + t.rating + '</small>';
        tb.addEventListener('click', () => {
          level = t.id;
          if (profile.adaptiveAI) { profile.adaptiveTierIdx = F.AI_TIERS.indexOf(t); F.saveProfile(profile); }
          snd.select(); renderLevels();
        });
        aiStrip.appendChild(tb);
      });
    }
    const grid = $('levelsGrid'); grid.innerHTML = '';
    F.CAMPAIGN_LEVELS.filter((l) => l.tier === levelTier).forEach((lvl) => {
      const unlocked = F.isLevelUnlocked(profile, lvl.id);
      const earned = Number(profile.campaignStars[String(lvl.id)] || 0);
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = 'level-card' + (unlocked ? '' : ' locked');
      const stars = [1, 2, 3].map((n) => '<span class="' + (n <= earned ? 'lit' : '') + '">★</span>').join('');
      const lvlIco = !unlocked ? svgIco('lock') : svgIco(lvl.ruleset === 'bloodmoon' ? 'bloodmoon' : (lvl.timer ? 'blitz' : (lvl.tier === 'hard' ? 'crown' : (lvl.tier === 'medium' ? 'levels' : 'classic'))), lvl.ruleset === 'bloodmoon' ? 'blood' : 'gold');
      const lvlSub = lvl.ruleset === 'bloodmoon' ? 'Blood Moon'
        : (lvl.timer ? 'Blitz ' + lvl.timer + 's'
        : (lvl.ruleset === 'brazilian' ? 'Brazilian · Flying Kings'
        : (lvl.ruleset === 'russian' ? 'Russian · Mid-chain Crown'
        : (lvl.ruleset === 'international' ? 'Intl 10×10 · Flying' : 'English'))));
      btn.innerHTML = '<div class="lc-icon-box">' + lvlIco + '</div>' +
        '<div class="lc-info"><strong>' + lvl.name + '</strong><small>' +
        lvlSub +
        ' · +' + lvl.rewardCoins + ' ' + svgIco('coin', 'sm gold') + (lvl.rewardHints ? ' +' + lvl.rewardHints + ' ' + svgIco('hint', 'sm blood') : '') + '</small></div>' +
        '<div class="lc-stars">' + stars + '</div>';
      btn.addEventListener('click', () => {
        if (!unlocked) { snd.error(); showToast('Beat the previous stage first!'); return; }
        startCampaignLevel(lvl.id);
      });
      grid.appendChild(btn);
    });
  }
  function startCampaignLevel(id) {
    const lvl = F.CAMPAIGN_LEVELS.find((l) => l.id === id); if (!lvl) return;
    mode = 'campaign'; campaignLevelId = lvl.id; level = lvl.difficulty;
    playClass = lvl.ruleset; ruleset = E.getRuleset(lvl.ruleset).id;
    timerSec = lvl.timer || 0; flipped = false;
    resetBoardState(); showView('game'); snd.select();
  }

  /* ==================== TRAINING ACADEMY (6 LESSONS + 120 PUZZLES) ==================== */
  function renderTraining() {
    const allP = F.getPuzzles();
    $('puzzleSolvedCount').textContent = String(profile.solvedPuzzles.length);
    document.querySelectorAll('#trainingTabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === trainingTab));

    const dIdx = F.getDailyPuzzleIndex();
    const daily = allP[dIdx];
    if (daily) {
      const done = profile.solvedPuzzles.indexOf(daily.id) !== -1;
      $('dailyPuzzleCard').innerHTML = '<div><strong style="font-size:15px">' + svgIco('levels', 'sm gold') + ' Daily: ' + daily.title + '</strong><p class="view-sub">' + daily.tier.toUpperCase() + ' · +' + daily.coins + ' ' + svgIco('coin', 'sm gold') + (done ? ' (Solved)' : '') + '</p></div><button class="btn-primary sm" id="playDailyBtn" type="button">' + (done ? 'Replay' : 'Solve') + '</button>';
      $('playDailyBtn').addEventListener('click', () => startPuzzle(dIdx));
    }

    const grid = $('trainingGrid'); grid.innerHTML = '';
    if (trainingTab === 'lessons') {
      F.getLessons().forEach((les, i) => {
        const done = (profile.doneLessons || []).indexOf(les.id) !== -1;
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'train-card' + (done ? ' done' : '');
        b.innerHTML = '<span class="tc-ico">' + svgIco(done ? 'check' : 'train', done ? '' : 'gold') + '</span><strong>' + (i + 1) + '. ' + les.title + (done ? ' ✓' : '') + '</strong><small>' + les.level + ' · +20 ' + svgIco('coin', 'sm gold') + '</small>';
        b.addEventListener('click', () => startLesson(i));
        grid.appendChild(b);
      });
    } else if (trainingTab === 'vlessons') {
      (F.getVariantLessons ? F.getVariantLessons() : []).forEach((les, i) => {
        const done = (profile.doneLessons || []).indexOf(les.id) !== -1;
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'train-card' + (done ? ' done' : '');
        b.innerHTML = '<span class="tc-ico">' + svgIco(done ? 'check' : 'crown', done ? '' : 'gold') + '</span><strong>' + les.title + (done ? ' ✓' : '') + '</strong><small>' + les.ruleset.toUpperCase() + ' · +20 ' + svgIco('coin', 'sm gold') + '</small>';
        b.addEventListener('click', () => startVariantLesson(i));
        grid.appendChild(b);
      });
    } else if (trainingTab === 'openings') {
      (F.getOpenings ? F.getOpenings() : []).forEach((op, i) => {
        const done = (profile.doneOpenings || []).indexOf(op.id) !== -1;
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'train-card' + (done ? ' done' : '');
        b.innerHTML = '<span class="tc-ico">' + svgIco(done ? 'check' : 'levels', done ? '' : 'blood') + '</span><strong>' + op.name + (done ? ' ✓' : '') + '</strong><small>' + op.ruleset.toUpperCase() + ' · ' + op.moves + '</small>';
        b.addEventListener('click', () => startOpening(i));
        grid.appendChild(b);
      });
    } else {
      allP.forEach((p, globalIdx) => {
        if (p.tier !== trainingTab) return;
        const done = profile.solvedPuzzles.indexOf(p.id) !== -1;
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'train-card' + (done ? ' done' : '');
        b.innerHTML = '<span class="tc-ico">' + svgIco(done ? 'check' : 'puzzle', done ? '' : 'blood') + '</span><strong>' + p.title + '</strong><small>+' + p.coins + ' ' + svgIco('coin', 'sm gold') + ' · ' + p.tier.toUpperCase() + '</small>';
        b.addEventListener('click', () => startPuzzle(globalIdx));
        grid.appendChild(b);
      });
    }
  }

  function startLesson(i) {
    const les = F.getLessons()[i]; if (!les) return;
    mode = 'lesson'; lessonIdx = i; ruleset = 'english'; playClass = 'classic'; timerSec = 0; puzzleSolvedNow = false; lastCoachFeedback = null;
    stopTimer(); animToken++; requestId++; pendingRequest = null;
    board = new Int8Array(les.board); turn = 1; winner = 0; winReason = '';
    selected = null; chain = null; legalCache = []; lastMove = null; hintMove = null;
    history = []; capturedByRed = []; capturedByIvory = []; undoStack = []; busy = false; flipped = false;
    resetRepetition(); showView('game');
  }
  function startVariantLesson(i) {
    const les = (F.getVariantLessons ? F.getVariantLessons() : [])[i]; if (!les) return;
    mode = 'vlesson'; lessonIdx = i; ruleset = E.getRuleset(les.ruleset || 'brazilian').id; playClass = playClassForRuleset(ruleset); timerSec = 0; puzzleSolvedNow = false; lastCoachFeedback = null;
    stopTimer(); animToken++; requestId++; pendingRequest = null;
    board = new Int8Array(les.board); turn = les.turn || 1; winner = 0; winReason = '';
    selected = null; chain = null; legalCache = []; lastMove = null; hintMove = null;
    history = []; capturedByRed = []; capturedByIvory = []; undoStack = []; busy = false; flipped = false;
    resetRepetition(); showView('game');
  }
  function startOpening(i) {
    const op = (F.getOpenings ? F.getOpenings() : [])[i]; if (!op) return;
    mode = 'opening'; lessonIdx = i; ruleset = E.getRuleset(op.ruleset || 'english').id; playClass = playClassForRuleset(ruleset); timerSec = 0; puzzleSolvedNow = false; lastCoachFeedback = null;
    stopTimer(); animToken++; requestId++; pendingRequest = null;
    board = E.initialBoard(ruleset); turn = 1; winner = 0; winReason = '';
    selected = null; chain = null; legalCache = []; lastMove = null; hintMove = { from: op.from, to: op.to };
    history = []; capturedByRed = []; capturedByIvory = []; undoStack = []; busy = false; flipped = false;
    resetRepetition(); showView('game');
  }
  function startPuzzle(idx) {
    const allP = F.getPuzzles(); if (!allP.length) return;
    mode = 'puzzle'; puzzleIdx = (idx + allP.length) % allP.length;
    const p = allP[puzzleIdx]; ruleset = 'english'; playClass = 'classic'; timerSec = 0; puzzleSolvedNow = false; lastCoachFeedback = null;
    stopTimer(); animToken++; requestId++; pendingRequest = null;
    board = new Int8Array(p.board); turn = 1; winner = 0; winReason = '';
    selected = null; chain = null; legalCache = []; lastMove = null; hintMove = null;
    history = []; capturedByRed = []; capturedByIvory = []; undoStack = []; busy = false; flipped = false;
    resetRepetition(); showView('game');
  }

  /* ==================== REPLAY VIEWER ==================== */
  function renderReplays() {
    const list = F.loadReplays();
    const wrap = $('replayList'); wrap.innerHTML = '';
    if (!list.length) {
      $('replayPlayerCard').hidden = true;
      wrap.innerHTML = '<div class="card center-card"><p class="view-sub">No finished matches yet. Play a game and it will automatically save here for move-by-move review!</p></div>';
      return;
    }
    list.forEach((rep) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'list-row';
      b.innerHTML = '<div><strong>' + escapeHtml(rep.title) + '</strong><small>' + escapeHtml(rep.result) + ' · ' + rep.moves.length + ' moves · ' + rep.date + '</small></div><span>' + svgIco('replay', 'sm blood') + '</span>';
      b.addEventListener('click', () => openReplay(rep));
      wrap.appendChild(b);
    });
  }
  function openReplay(rep) {
    replayData = rep; replayStep = 0; replayFlip = false;
    $('replayPlayerCard').hidden = false;
    $('replayTitle').textContent = rep.title;
    const rs = E.getRuleset(rep.ruleset || 'english');
    const rb = $('replayRulesetBadge'); if (rb) rb.textContent = rs.name + ' (' + rs.size + '×' + rs.size + ')';
    renderReplayFrame();
  }
  function renderReplayFrame() {
    if (!replayData) return;
    const rs = E.getRuleset(replayData.ruleset || 'english');
    const sz = rs.size;
    let b = E.initialBoard(rs.id);
    for (let i = 0; i < replayStep; i++) {
      const mv = replayData.moves[i];
      if (mv && mv.move) b = E.applyMove(b, mv.move);
    }
    const mb = $('replayBoard'); mb.innerHTML = '';
    mb.style.setProperty('--rbsz', String(sz));
    for (let vr = 0; vr < sz; vr++) {
      for (let vc = 0; vc < sz; vc++) {
        const r = replayFlip ? (sz - 1) - vr : vr;
        const c = replayFlip ? (sz - 1) - vc : vc;
        const sq = document.createElement('div');
        sq.className = 'mini-sq ' + (rs.id === 'turkish' ? 'd' : (((r + c) & 1) ? 'd' : 'l'));
        const v = b[r * sz + c];
        if (v) {
          const pc = document.createElement('div');
          pc.className = 'mini-pc ' + (v > 0 ? 'r' : 'w');
          if (Math.abs(v) === 2) pc.textContent = '♛';
          sq.appendChild(pc);
        }
        mb.appendChild(sq);
      }
    }
    const sideToMove = replayStep % 2 === 0 ? RED : IVORY;
    const raw = E.quickEval(b, sideToMove, rs.id);
    const rf = $('replayEvalFill'), rl = $('replayEvalLbl'), rc = $('replayCoachNote');
    if (rf) rf.style.width = Math.max(5, Math.min(95, 50 + Math.tanh(raw / 320) * 45)).toFixed(1) + '%';
    if (rl) rl.textContent = Math.abs(raw) < 12 ? 'Even' : ((raw > 0 ? 'C +' : 'I +') + (Math.abs(raw) / 100).toFixed(1));
    if (rc && Coach) {
      const tip = Coach.explainPosition(b, sideToMove, rs.id, { coachLevel: profile.coachLevel || 'beginner' });
      rc.textContent = tip ? (tip.tag + ': ' + tip.text) : '';
    }
    $('replayCounter').textContent = replayStep + ' / ' + replayData.moves.length;
    $('replayMoveLabel').textContent = replayStep === 0 ? 'Start position' : (replayStep + '. ' + replayData.moves[replayStep - 1].text);
  }

  /* ==================== RANK & SUPABASE ==================== */
  async function renderRank() {
    const lg = F.leagueForXp ? F.leagueForXp(profile.xp || 0) : { tier: { name: 'Bronze' }, next: null, pct: 0, xp: 0 };
    const lv = F.levelForXp ? F.levelForXp(profile.xp || 0) : 1;
    $('rankMyElo').textContent = ((profile.ratingsByVariant && profile.ratingsByVariant.english) || profile.elo) + ' ELO';
    const rlt = $('rankLeagueText'); if (rlt) rlt.textContent = lg.tier.name + ' · Level ' + lv + ' · ' + lg.xp + ' XP';
    const rxf = $('rankXpFill'); if (rxf) rxf.style.width = lg.pct + '%';
    const rxn = $('rankXpNext'); if (rxn) rxn.textContent = lg.next ? ((lg.next.minXp - lg.xp) + ' XP to ' + lg.next.name) : 'Max tier reached!';
    const vrg = $('variantRatingsGrid');
    if (vrg) {
      if (!profile.ratingsByVariant) profile.ratingsByVariant = {};
      const ratedIds = F.RATED_VARIANTS || ['english'];
      vrg.innerHTML = ratedIds.map((k) => {
        const v = VAR ? VAR.getVariant(k) : null;
        const lbl = v ? (v.shortName + ' ' + v.board + '×' + v.board) : k;
        return '<div class="vr-tile' + (k === ruleset ? ' current' : '') + '"><small>' + escapeHtml(lbl) + '</small><strong>' + (profile.ratingsByVariant[k] || 1000) + '</strong></div>';
      }).join('');
    }
    const cupBox = $('localCupBox');
    if (cupBox && F.loadLocalTournament) {
      const t = F.loadLocalTournament();
      if (!t || t.status !== 'active') {
        const msg = t && t.status === 'champion' ? 'Champion! Ready for a new Cup.' : (t && t.status === 'eliminated' ? 'Eliminated — try again!' : '3-round offline practice bracket against calibrated AI (no fake live players).');
        cupBox.innerHTML = '<p class="view-sub" style="margin:0 0 8px">' + msg + '</p><button id="startCupBtn" class="btn-primary sm" type="button">Start Local Cup (' + E.getRuleset(ruleset).shortName + ')</button>';
        $('startCupBtn').addEventListener('click', () => { F.createLocalTournament(ruleset, profile.name); renderRank(); });
      } else {
        cupBox.innerHTML = '<div class="cup-round-list">' + t.opponents.map((op, i) => {
          const h = t.history[i];
          const cls = h ? (h.won ? 'done' : '') : (i === t.round ? 'active' : '');
          const st = h ? (h.won ? 'Won ✓' : 'Lost') : (i === t.round ? 'Next' : 'Locked');
          return '<div class="cup-row ' + cls + '"><span>R' + (i + 1) + ' · ' + op.name + '</span><strong>' + st + '</strong></div>';
        }).join('') + '</div><button id="playCupRoundBtn" class="btn-primary sm" type="button">Play Round ' + (t.round + 1) + '</button>';
        $('playCupRoundBtn').addEventListener('click', () => {
          const op = t.opponents[t.round];
          mode = 'ai'; localCupActive = true; campaignLevelId = null; level = op.level; ruleset = E.getRuleset(t.ruleset || 'english').id;
          playClass = playClassForRuleset(ruleset); timerSec = 0; flipped = false;
          resetBoardState(); showView('game');
        });
      }
    }
    $('rankMyW').textContent = String(profile.wins);
    $('rankMyL').textContent = String(profile.losses);
    $('rankMyP').textContent = String(profile.solvedPuzzles.length);
    $('rankSignInBtn').textContent = currentUser ? 'Account' : 'Sign in';

    const listEl = $('leaderboardList');
    if (!SB || !SB.isConfigured()) {
      $('rankPlayerCount').textContent = 'Connect Supabase in Settings to unlock live global rankings & player count.';
      listEl.innerHTML = '<div class="card center-card"><p class="view-sub">Top players &amp; live player totals appear automatically once your free Supabase URL &amp; anon key are connected.</p></div>';
      return;
    }
    $('rankPlayerCount').textContent = 'Loading live rankings…';
    try {
      const [rows, total] = await Promise.all([SB.fetchLeaderboard(20), SB.fetchTotalPlayers()]);
      $('rankPlayerCount').textContent = (total !== null ? total + ' registered players · ' : '') + 'Global Top 20';
      listEl.innerHTML = '';
      rows.forEach((r, i) => {
        const div = document.createElement('div'); div.className = 'list-row';
        div.innerHTML = '<div><strong>#' + (i + 1) + ' ' + escapeHtml(r.display_name) + '</strong><small>' + r.wins + ' wins · ' + r.stars + ' ★</small></div><strong>' + r.elo + ' ELO</strong>';
        listEl.appendChild(div);
      });
    } catch (err) {
      $('rankPlayerCount').textContent = 'Offline — showing local rating only.';
    }
  }

  function openAuthModal() {
    $('authSignedInBox').hidden = !currentUser;
    $('authFormBox').hidden = !!currentUser;
    if (currentUser) $('authUserEmail').textContent = currentUser.email || 'Signed-in player';
    $('authMsg').textContent = '';
    $('authModal').hidden = false;
  }

  async function mergeCloudProfile() {
    if (!SB || !currentUser) return;
    const remote = await SB.pullProfile();
    if (remote) {
      let changed = false;
      if (Number(remote.elo) > profile.elo) { profile.elo = Number(remote.elo); changed = true; }
      if (Number(remote.wins) > profile.wins) { profile.wins = Number(remote.wins); changed = true; }
      if (Number(remote.losses) > profile.losses) { profile.losses = Number(remote.losses); changed = true; }
      if (Number(remote.draws) > profile.draws) { profile.draws = Number(remote.draws); changed = true; }
      if (Number(remote.coins) > profile.coins) { profile.coins = Number(remote.coins); changed = true; }
      if (Number(remote.hints) > profile.hints) { profile.hints = Number(remote.hints); changed = true; }
      if (changed) { F.saveProfile(profile); syncCurrency(); }
    }
    SB.syncProfile(profile).catch(() => {});
  }

  async function initSupabase() {
    if (!SB) return;
    SB.consumeAuthCallback();
    if (!SB.isConfigured()) return;
    currentUser = await SB.getUser();
    if (currentUser) {
      $('accountNameLabel').textContent = profile.name || currentUser.email || 'Player';
      $('accountEmailLabel').textContent = 'Synced · ' + (currentUser.email || '');
      mergeCloudProfile().catch(() => {});
      if (!window.__blHeartbeat) {
        window.__blHeartbeat = setInterval(() => {
          if (currentUser && !document.hidden && SB && SB.isConfigured()) SB.syncProfile(profile).catch(() => {});
        }, 60000);
      }
    }
    // Check live announcements & remote updates silently
    const [ann, upd] = await Promise.all([SB.fetchAnnouncement(), SB.checkForUpdate()]);
    if (ann) {
      $('announceBanner').hidden = false;
      $('announceText').textContent = ann.title + ' — ' + ann.message;
      $('announceBanner').onclick = () => { if (ann.cta_url) window.open(ann.cta_url, '_blank'); else showToast(ann.message, 3500); };
    }
    if (upd) {
      $('updateVersion').textContent = 'v' + upd.version;
      $('updateNotes').textContent = upd.notes;
      $('updateDownloadBtn').href = upd.apk_url || '/apk';
      $('updateModal').hidden = false;
    }
    renderHome();
  }

  /* ==================== COUNTRY / REGION (STAGE 5) ==================== */
  function countryOptionsHTML() {
    const list = (Flags ? Flags.COUNTRIES.slice() : []).sort((a, b) => a.name.localeCompare(b.name));
    return '<option value="">Prefer not to say</option>' + list.map((c) => '<option value="' + c.code + '">' + escapeHtml(c.name) + '</option>').join('');
  }
  function syncCountryUI() {
    if (!Flags) return;
    const sel = $('countrySelect'); if (!sel) return;
    if (!sel.options.length) sel.innerHTML = countryOptionsHTML();
    const code = Flags.normalize(profile.countryCode);
    profile.countryCode = code;
    sel.value = code;
    const prev = $('countryFlagPreview');
    if (prev) prev.innerHTML = Flags.flagHTML(code);
  }
  function initCountrySelector() {
    if (!Flags) return;
    syncCountryUI();
    const sel = $('countrySelect'); if (!sel) return;
    sel.addEventListener('change', () => {
      profile.countryCode = Flags.normalize(sel.value);
      F.saveProfile(profile);
      syncCountryUI();
      snd.select();
      showToast(profile.countryCode ? 'Region set to ' + Flags.nameOf(profile.countryCode) + ' (stored locally).' : 'Region hidden — “Prefer not to say”.');
    });
  }

  /* ==================== CINEMATIC TITLE SEQUENCE & MATCH CARD ==================== */
  function showCinemaIntro(auto) {
    const el = $('cinemaIntro'); if (!el) return;
    el.hidden = false;
    el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
    if (auto) { try { snd.intro(); } catch (_) {} }
    if (hero3d) hero3d.pause();
    const btn = $('cinemaEnterBtn'); if (btn && !auto) btn.focus({ preventScroll: true });
  }
  function hideCinemaIntro() {
    const el = $('cinemaIntro'); if (!el || el.hidden) return;
    el.hidden = true; el.classList.remove('play');
    try { localStorage.setItem(CINEMA_KEY, '1'); } catch (_) {}
    if (activeView === 'home' && hero3d) hero3d.resume();
    if (!profile.tourDone) setTimeout(() => { if ($('cinemaIntro').hidden) { tourIdx = 0; showTour(); } }, 420);
  }
  function maybeAutoCinema() {
    let seen = false;
    try { seen = localStorage.getItem(CINEMA_KEY) === '1'; } catch (_) {}
    if (!seen && !profile.reducedMotion) { setTimeout(() => showCinemaIntro(true), 420); return; }
    if (!profile.tourDone) setTimeout(() => { tourIdx = 0; showTour(); }, 420);
  }
  let matchCinemaHide = null;
  function playMatchCinema() {
    const el = $('matchCinema'); if (!el || profile.reducedMotion) return;
    const isDrill = mode === 'puzzle' || mode === 'lesson' || mode === 'vlesson' || mode === 'opening';
    if (isDrill) return;
    const rs = E.getRuleset(ruleset);
    const kicker = mode === 'campaign' ? ('CAMPAIGN · LEVEL ' + campaignLevelId) : (mode === 'online' ? 'ONLINE DUEL' : (mode === 'local' ? 'LOCAL · PASS & PLAY' : 'EXHIBITION MATCH'));
    $('mcKicker').textContent = kicker;
    $('mcTitle').textContent = mode === 'online' ? ('YOU vs ' + (oppName || 'OPPONENT').toUpperCase()) : 'CRIMSON vs IVORY';
    $('mcSub').textContent = rs.name + ' · ' + rs.size + '×' + rs.size + (timerSec ? ' · ' + timerSec + 's' : '');
    el.hidden = false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
    clearTimeout(matchCinemaHide);
    matchCinemaHide = setTimeout(() => { el.hidden = true; el.classList.remove('play'); }, 1300);
  }

  /* ==================== SETTINGS ==================== */
  function renderSettings() {
    applyAppearance();
    syncCountryUI();
    $('settingsStarsHint').textContent = F.totalStars(profile) + ' ★';
    $('accountNameLabel').textContent = currentUser ? (profile.name || 'Signed in') : 'Guest Player';
    $('accountEmailLabel').textContent = currentUser ? ('Synced · ' + (currentUser.email || '')) : 'Sign in to sync stats & get updates on Web and APK.';

    const skGrid = $('skinPicker'); skGrid.innerHTML = '';
    F.BOARD_SKINS.forEach((sk) => {
      const owned = profile.unlockedSkins.indexOf(sk.id) !== -1;
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'skin-card' + (profile.boardSkin === sk.id ? ' active' : '');
      b.innerHTML = '<span class="skin-swatches">' + sk.swatch.map((c) => '<i style="background:' + c + '"></i>').join('') + '</span><span><strong>' + sk.name + '</strong><small>' + (owned ? (profile.boardSkin === sk.id ? 'Active' : 'Equip') : (sk.unlockStars + '★ or ' + sk.cost + ' 🪙')) + '</small></span>';
      b.addEventListener('click', () => {
        if (!owned && !F.unlockSkin(profile, sk.id)) { snd.error(); showToast('Need ' + sk.unlockStars + '★ or ' + sk.cost + ' 🪙'); return; }
        profile.boardSkin = sk.id; F.saveProfile(profile); applyAppearance(); renderSettings(); syncCurrency(); snd.select();
      });
      skGrid.appendChild(b);
    });

    const pGrid = $('piecePicker'); pGrid.innerHTML = '';
    F.PIECE_STYLES.forEach((st) => {
      const owned = profile.unlockedPieces.indexOf(st.id) !== -1;
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'skin-card' + (profile.pieceStyle === st.id ? ' active' : '');
      b.innerHTML = '<span><strong>' + st.name + '</strong><small>' + (owned ? (profile.pieceStyle === st.id ? 'Active' : st.desc) : (st.unlockStars + '★ or ' + st.cost + ' 🪙')) + '</small></span>';
      b.addEventListener('click', () => {
        if (!owned && !F.unlockPieceStyle(profile, st.id)) { snd.error(); showToast('Need ' + st.unlockStars + '★ or ' + st.cost + ' 🪙'); return; }
        profile.pieceStyle = st.id; F.saveProfile(profile); applyAppearance(); renderSettings(); syncCurrency(); snd.select();
      });
      pGrid.appendChild(b);
    });

    $('toggleSound').checked = !!profile.soundOn;
    $('toggleMusic').checked = !!profile.musicOn;
    $('toggleHaptics').checked = !!profile.hapticsOn;
    $('toggleEvalBar').checked = !!profile.evalBarOn;
    $('achCount').textContent = profile.achievements.length + '/' + F.ACHIEVEMENTS.length;
    const ach = $('achGrid'); ach.innerHTML = '';
    F.ACHIEVEMENTS.forEach((a) => {
      const ok = profile.achievements.indexOf(a.id) !== -1;
      const d = document.createElement('div'); d.className = 'ach-item' + (ok ? ' unlocked' : '');
      d.innerHTML = '<span class="ach-icon">' + a.icon + '</span><div class="ach-text"><strong>' + a.title + '</strong><span>' + a.desc + '</span></div>';
      ach.appendChild(d);
    });
  }

  /* ==================== REWARDS & TOUR ==================== */
  function openRewards() {
    syncCurrency();
    const g = $('dailyGrid'); g.innerHTML = '';
    const claimable = F.canClaimDaily(profile);
    const nextDay = claimable ? ((profile.dailyStreak % 7) + 1) : -1;
    F.DAILY_REWARDS.forEach((r) => {
      const d = document.createElement('div');
      d.className = 'daily-cell' + (!claimable && r.day <= profile.dailyStreak ? ' claimed' : '') + (claimable && r.day === nextDay ? ' today' : '');
      d.innerHTML = '<strong>Day ' + r.day + '</strong>+' + r.coins + ' 🪙<br>+' + r.hints + ' 💡';
      g.appendChild(d);
    });
    $('claimDailyBtn').disabled = !claimable;
    $('claimDailyBtn').textContent = claimable ? 'Claim Day ' + nextDay + ' Reward' : 'Come back tomorrow!';
    $('buyHintBtn').disabled = profile.coins < F.HINT_COST_COINS;
    $('rewardsModal').hidden = false;
  }

  const TOUR = [
    { img: 'assets/brand_logo.png', title: 'Welcome to Bloodline Checker', body: 'A cinematic crimson & gold checkers game by ICON Studios — built for sharp strategy, console-grade clarity, and live online duels.' },
    { iconId: 'bloodmoon', title: '11 World Rulesets, One Table', body: 'Open World Variants to pick a ruleset — board size and starting setup follow automatically — then choose Play vs AI, Local 2P, Online, Training or the Practice Cup. English, Brazilian, Russian, International, Italian, Portuguese, Turkish, Thai, Frisian, Giveaway, Blood Moon and Blitz.' },
    { iconId: 'train', title: 'Training & 120 Verified Puzzles', body: 'Learn the ropes in 6 guided lessons, then sharpen your tactics across 40 Easy, 40 Medium, and 40 Hard puzzles.' },
    { iconId: 'hint', title: 'Earned Hints & Cloud Sync', body: 'You start with 3 Hint Tokens & 120 Coins. Earn more daily or from stars. Sign in with Supabase to save progress across Web & APK!' },
  ];
  let tourIdx = 0;
  function showTour() {
    const s = TOUR[tourIdx];
    $('tourIcon').innerHTML = s.img ? '<img src="' + s.img + '" alt="" class="tour-logo">' : svgIco(s.iconId, 'xl blood');
    $('tourTitle').textContent = s.title; $('tourBody').textContent = s.body;
    $('tourNextBtn').textContent = tourIdx === TOUR.length - 1 ? 'Let’s Play!' : 'Next →';
    $('tourDots').innerHTML = TOUR.map((_, i) => '<i class="' + (i === tourIdx ? 'active' : '') + '"></i>').join('');
    $('tourModal').hidden = false;
  }

  /* ==================== BOARD & FX ==================== */
  function sqCenterPct(i) { const s = bSz(); return { x: ((viewCol(E.colOf(i, s)) + 0.5) / s) * 100, y: ((viewRow(E.rowOf(i, s)) + 0.5) / s) * 100 }; }
  function spawnRing(i, col) { const p = sqCenterPct(i), el = document.createElement('div'); el.className = 'fx-ring'; el.style.left = p.x + '%'; el.style.top = p.y + '%'; if (col) el.style.borderColor = col; fxLayer.appendChild(el); setTimeout(() => el.remove(), 460); }
  function spawnFloat(i, txt, col) { const p = sqCenterPct(i), el = document.createElement('div'); el.className = 'fx-float'; el.textContent = txt; el.style.left = Math.max(16, Math.min(84, p.x)) + '%'; el.style.top = Math.max(12, Math.min(88, p.y)) + '%'; if (col) el.style.color = col; fxLayer.appendChild(el); setTimeout(() => el.remove(), 950); }
  function shakeBoard() { boardFrame.classList.remove('shake'); void boardFrame.offsetWidth; boardFrame.classList.add('shake'); setTimeout(() => boardFrame.classList.remove('shake'), 280); }

  function resetRepetition() { quietHalfMoves = 0; positionCounts = new Map(); positionCounts.set(E.positionKey(board, turn), 1); }
  function trackRepetition(hadCapOrMan) { if (hadCapOrMan) { quietHalfMoves = 0; positionCounts = new Map(); } else quietHalfMoves++; const k = E.positionKey(board, E.opponent(turn)), c = (positionCounts.get(k) || 0) + 1; positionCounts.set(k, c); return c; }
  function isMyTurn() {
    if (winner || busy) return false;
    if (mode === 'puzzle' || mode === 'lesson' || mode === 'vlesson' || mode === 'opening') return !puzzleSolvedNow && turn === RED;
    if (mode === 'ai' || mode === 'campaign') return turn === RED;
    if (mode === 'local') return true;
    return mode === 'online' && netState.connected && turn === mySide;
  }

  function buildBoardDOM() {
    const sz = bSz();
    boardEl.innerHTML = '';
    boardEl.style.setProperty('--bsz', String(sz));
    boardEl.setAttribute('aria-label', sz + ' by ' + sz + ' checkers board');
    const wrapEl = boardEl.closest('.board-wrap');
    if (wrapEl) wrapEl.style.setProperty('--bsz', String(sz));
    for (let vr = 0; vr < sz; vr++) for (let vc = 0; vc < sz; vc++) {
      const r = viewRow(vr), c = viewCol(vc), i = r * sz + c, dark = ruleset === 'turkish' ? true : (((r + c) & 1) === 1);
      const sq = document.createElement('div'); sq.className = 'square ' + (dark ? 'dark playable' : 'light');
      if (dark && ruleset === 'bloodmoon' && ALTARS.indexOf(i) !== -1 && mode !== 'puzzle' && mode !== 'lesson' && mode !== 'vlesson' && mode !== 'opening') sq.classList.add('altar');
      sq.dataset.square = String(i);
      sq.setAttribute('aria-label', E.sqLabel(i, sz));
      boardEl.appendChild(sq);
    }
    const l = document.createElement('div'); l.className = 'pieces-layer'; l.id = 'piecesLayer'; boardEl.appendChild(l);
    const left = document.querySelector('.coords-left'), bot = document.querySelector('.coords-bottom');
    left.innerHTML = ''; bot.innerHTML = '';
    for (let vr = 0; vr < sz; vr++) { const s = document.createElement('span'); s.textContent = String(sz - viewRow(vr)); left.appendChild(s); }
    for (let vc = 0; vc < sz; vc++) { const s = document.createElement('span'); s.textContent = String.fromCharCode(97 + viewCol(vc)); bot.appendChild(s); }
  }
  const squareEl = (i) => boardEl.querySelector('.square[data-square="' + i + '"]');
  const posTransform = (pos) => { const s = bSz(); return 'translate(' + viewCol(E.colOf(pos, s)) * 100 + '%,' + viewRow(E.rowOf(pos, s)) * 100 + '%)'; };
  function makePieceEl(pos, side, king, id) {
    const el = document.createElement('div'); el.className = 'piece ' + (side === RED ? 'red' : 'ivory'); el.style.transform = posTransform(pos);
    el.innerHTML = '<div class="disc">' + (king ? '<span class="crown">♛</span>' : '') + '</div>';
    $('piecesLayer').appendChild(el); pieces.set(id, { el, pos, side, king, id }); return el;
  }
  function rebuildPieces() { nextPieceId = 1; pieces = new Map(); const l = $('piecesLayer'); if (!l) return; l.innerHTML = ''; for (let i = 0; i < board.length; i++) if (board[i]) makePieceEl(i, E.sideOf(board[i]), E.isKing(board[i]), nextPieceId++); applyBadges(); }
  function applyBadges() {
    for (const p of pieces.values()) {
      p.el.classList.toggle('shielded', ruleset === 'bloodmoon' && (shields.red === p.pos || shields.ivory === p.pos));
      const canE = activeAbility === 'eclipse' && p.side === turn && !p.king && ((turn === RED && E.rowOf(p.pos, 8) <= 3) || (turn === IVORY && E.rowOf(p.pos, 8) >= 4));
      p.el.classList.toggle('ability-pick', (activeAbility === 'shield' && p.side === turn) || canE);
    }
  }
  function syncPieces() {
    const needed = new Map();
    for (let i = 0; i < board.length; i++) {
      const v = board[i]; if (!v) continue;
      const side = E.sideOf(v), king = E.isKing(v);
      let m = null; for (const p of pieces.values()) if (!needed.has(p.id) && p.pos === i && p.side === side && p.king === king) { m = p; break; }
      if (m) needed.set(m.id, m); else { const id = nextPieceId++; makePieceEl(i, side, king, id); needed.set(id, pieces.get(id)); }
    }
    for (const [id, p] of Array.from(pieces.entries())) {
      if (!needed.has(id)) { p.el.remove(); pieces.delete(id); }
      else { const k = E.isKing(board[p.pos]); if (k !== p.king) { p.king = k; p.el.querySelector('.disc').innerHTML = k ? '<span class="crown">♛</span>' : ''; } p.el.style.transform = posTransform(p.pos); }
    }
    applyBadges();
  }
  function findPieceAt(pos) { for (const p of pieces.values()) if (p.pos === pos) return p; return null; }
  function spawnSparks(i, col, count) {
    const p = sqCenterPct(i);
    for (let k = 0; k < (count || 10); k++) {
      const sp = document.createElement('span');
      sp.className = 'fx-spark';
      sp.style.left = p.x + '%'; sp.style.top = p.y + '%';
      if (col) sp.style.background = col;
      const ang = (k / (count || 10)) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 26 + Math.random() * 34;
      sp.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      sp.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
      fxLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 580);
    }
  }
  function spawnCrownDrop(i) {
    const p = sqCenterPct(i), el = document.createElement('div');
    el.className = 'fx-crown'; el.textContent = '♛';
    el.style.left = p.x + '%'; el.style.top = p.y + '%';
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 680);
  }
  function animateHop(piece, from, to, capIdx, promote) {
    const tok = animToken;
    if (scene3d && isBoard3DActive()) {
      scene3d.playHop(from, to, capIdx, promote);
    }
    if (piece) {
      piece.pos = to;
      piece.el.classList.add('hopping');
      piece.el.style.transform = posTransform(to);
      setTimeout(() => { if (piece.el) piece.el.classList.remove('hopping'); }, 240);
      if (promote) {
        piece.king = true;
        piece.el.querySelector('.disc').innerHTML = '<span class="crown">♛</span>';
        spawnRing(to, '#FCE2AE');
        spawnCrownDrop(to);
        spawnSparks(to, '#FCE2AE', 12);
        spawnFloat(to, 'CROWNED!', '#FCE2AE');
      }
    }
    if (capIdx !== null && capIdx !== undefined) {
      spawnRing(capIdx, '#E63B57');
      spawnSparks(capIdx, '#E63B57', 10);
      const v = findPieceAt(capIdx);
      if (v) { v.el.classList.add('taken'); pieces.delete(v.id); setTimeout(() => v.el.remove(), 340); }
      snd.capture();
    } else snd.move();
    return sleep(260).then(() => tok === animToken);
  }

  /* ==================== DRAG & TAP ==================== */
  function sqFromPoint(cx, cy) {
    const r = boardEl.getBoundingClientRect();
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return -1;
    const sz = bSz();
    const vc = Math.floor(((cx - r.left) / r.width) * sz), vr = Math.floor(((cy - r.top) / r.height) * sz);
    return (vc < 0 || vc >= sz || vr < 0 || vr >= sz) ? -1 : viewRow(vr) * sz + viewCol(vc);
  }
  boardEl.addEventListener('pointerdown', (e) => {
    if ((e.button !== 0 && e.pointerType === 'mouse') || !isMyTurn() || activeAbility) return;
    const idx = sqFromPoint(e.clientX, e.clientY);
    if (idx < 0 || !board[idx] || E.sideOf(board[idx]) !== turn) return;
    const legal = chain ? legalCache : E.legalMoves(board, turn, undefined, activeShieldedFor(turn), ruleset).filter((m) => m.from === idx);
    if (!legal.length || (chain && idx !== chain.at)) return;
    const p = findPieceAt(idx); if (!p) return;
    drag = { id: e.pointerId, from: idx, p, sx: e.clientX, sy: e.clientY, r: boardEl.getBoundingClientRect(), moved: false };
    try { boardEl.setPointerCapture(e.pointerId); } catch (_) {}
  });
  boardEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) {
      drag.moved = true; selected = drag.from; legalCache = chain ? legalCache : E.legalMoves(board, turn, undefined, activeShieldedFor(turn), ruleset).filter((m) => m.from === drag.from);
      hintMove = null; drag.p.el.classList.add('dragging'); renderGame();
    }
    if (drag.moved) {
      const sz = bSz(), sq = drag.r.width / sz;
      drag.p.el.style.transform = 'translate(' + (((e.clientX - drag.r.left - sq / 2) / drag.r.width) * (sz * 100)) + '%,' + (((e.clientY - drag.r.top - sq / 2) / drag.r.height) * (sz * 100)) + '%)';
    }
  });
  const endDrag = (e) => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const d = drag; drag = null; try { boardEl.releasePointerCapture(d.id); } catch (_) {} d.p.el.classList.remove('dragging');
    if (d.moved) {
      suppressNextClick = true; setTimeout(() => { suppressNextClick = false; }, 110);
      const drop = sqFromPoint(e.clientX, e.clientY);
      if (drop >= 0 && legalCache.some((m) => m.path[chain ? chain.step + 1 : 1] === drop)) handleSquareAction(drop);
      else { d.p.el.style.transform = posTransform(d.p.pos); renderGame(); }
    }
  };
  boardEl.addEventListener('pointerup', endDrag); boardEl.addEventListener('pointercancel', endDrag);
  boardEl.addEventListener('click', (e) => { if (suppressNextClick) return; const sq = e.target.closest('.square'); if (sq) handleSquareAction(Number(sq.dataset.square)); });

  /* ==================== TIMER ==================== */
  function stopTimer() { if (timerHandle) { clearInterval(timerHandle); timerHandle = null; } $('turnTimer').hidden = true; $('turnTimer').classList.remove('warn'); }
  function startTimer(resumeSec) {
    stopTimer();
    if (!timerSec || winner || disconnectTimer || mode === 'puzzle' || mode === 'lesson' || mode === 'vlesson' || mode === 'opening' || (mode === 'online' && !netState.connected)) return;
    remainingSec = (typeof resumeSec === 'number' && resumeSec > 0) ? Math.min(timerSec, resumeSec) : timerSec;
    $('turnTimer').hidden = false;
    $('turnTimer').textContent = Math.floor(remainingSec / 60) + ':' + String(remainingSec % 60).padStart(2, '0');
    timerHandle = setInterval(() => {
      if (winner || disconnectTimer || (mode === 'online' && !netState.connected)) { stopTimer(); return; }
      remainingSec--;
      $('turnTimer').textContent = Math.floor(Math.max(0, remainingSec) / 60) + ':' + String(Math.max(0, remainingSec) % 60).padStart(2, '0');
      $('turnTimer').classList.toggle('warn', remainingSec <= 5);
      if (remainingSec <= 5 && remainingSec > 0 && isMyTurn()) snd.tick();
      if (remainingSec <= 0) {
        stopTimer(); if (mode === 'online' && turn !== mySide) return;
        if (mode === 'online' && net && netState.connected) net.send({ type: 'timeout', side: turn, seq: history.length });
        declareWinner(E.opponent(turn), 'timeout', true);
      }
    }, 1000);
  }

  /* ==================== RECONNECT GRACE PERIOD ==================== */
  function updateDisconnectBanner() {
    const el = $('disconnectBanner');
    if (!disconnectTimer) { if (el) el.hidden = true; return; }
    const left = Math.max(0, Math.ceil((disconnectDeadline - Date.now()) / 1000));
    const msg = 'Connection interrupted — waiting ' + left + 's to reconnect…';
    if (el) { el.textContent = msg; el.hidden = false; }
    if (activeView === 'online') $('onlineStatusText').textContent = msg;
    if (activeView === 'game' && !winner) $('statusText').textContent = 'Waiting ' + left + 's…';
  }
  function clearDisconnectGrace(recovered) {
    if (disconnectTimer) { clearTimeout(disconnectTimer); disconnectTimer = null; }
    if (disconnectInterval) { clearInterval(disconnectInterval); disconnectInterval = null; }
    disconnectDeadline = 0;
    const el = $('disconnectBanner'); if (el) el.hidden = true;
    if (recovered && mode === 'online' && !winner) {
      showToast('Reconnected! Resuming match.');
      startTimer(remainingSec > 0 ? remainingSec : undefined);
      if (activeView === 'game') renderGame();
      if (activeView === 'online') renderOnlineUI();
    }
  }
  function startDisconnectGrace(reason) {
    if (mode !== 'online' || winner || disconnectTimer) return;
    stopTimer();
    disconnectDeadline = Date.now() + RECONNECT_GRACE_MS;
    const secs = Math.ceil(RECONNECT_GRACE_MS / 1000);
    showToast((reason === 'timeout' ? 'Opponent connection stalled' : 'Opponent disconnected') + ' — waiting ' + secs + 's to reconnect…', 3500);
    disconnectTimer = setTimeout(() => {
      clearDisconnectGrace(false);
      if (mode === 'online' && !winner) {
        showToast('Opponent failed to reconnect — You win by forfeit!', 4000);
        declareWinner(mySide, 'opponent-left', true);
      }
    }, RECONNECT_GRACE_MS);
    disconnectInterval = setInterval(updateDisconnectBanner, 1000);
    updateDisconnectBanner();
  }

  /* ==================== RENDER GAME ==================== */
  function renderGame() {
    syncCurrency();
    boardEl.querySelectorAll('.square').forEach((sq) => { sq.classList.remove('selected', 'target', 'quiet', 'capture', 'last-from', 'last-to', 'hint-from', 'hint-to'); const h = sq.querySelector('.hint'); if (h) h.remove(); });
    for (const p of pieces.values()) p.el.classList.remove('selected');
    if (lastMove) { squareEl(lastMove.from)?.classList.add('last-from'); squareEl(lastMove.to)?.classList.add('last-to'); }
    if (hintMove) { squareEl(hintMove.from)?.classList.add('hint-from'); squareEl(hintMove.to)?.classList.add('hint-to'); }
    if (selected !== null) {
      squareEl(selected)?.classList.add('selected'); findPieceAt(selected)?.el.classList.add('selected');
      const stepIdx = chain ? chain.step + 1 : 1;
      const map = new Map(); for (const m of legalCache) { const tgt = m.path[stepIdx]; if (tgt !== undefined) map.set(tgt, m.captures.length ? 'capture' : 'quiet'); }
      for (const [d, k] of map) { const s = squareEl(d); if (s) { s.classList.add('target', k); const h = document.createElement('span'); h.className = 'hint ' + k; s.appendChild(h); } }
    }
    if (kbIdx >= 0) squareEl(kbIdx)?.classList.add('kb-focus');

    const rsObj = E.getRuleset(ruleset);
    const cLvl = mode === 'campaign' ? F.CAMPAIGN_LEVELS.find((l) => l.id === campaignLevelId) : null;
    const isDrill = mode === 'puzzle' || mode === 'lesson' || mode === 'vlesson' || mode === 'opening';
    $('gameModeTitle').textContent = mode === 'lesson' ? ('Lesson ' + (lessonIdx + 1)) : (mode === 'vlesson' ? ('Variant Lesson') : (mode === 'opening' ? 'Opening Academy' : (mode === 'puzzle' ? ('Puzzle #' + (puzzleIdx + 1)) : (cLvl ? cLvl.name : (mode === 'online' ? ('Online · ' + rsObj.shortName) : (mode === 'local' ? ('2P · ' + rsObj.shortName) : (level.toUpperCase() + ' · ' + rsObj.shortName)))))));
    $('statusText').textContent = winner === DRAW ? 'Draw' : (winner ? (winReason === 'opponent-left' ? 'Opponent left — You win!' : sideName(winner) + ' won!') : (isDrill ? (puzzleSolvedNow ? 'Solved!' : rsObj.name) : (busy ? 'Thinking…' : (isMyTurn() ? 'Your turn' : oppName + '’s turn'))));
    $('forcedBadge').hidden = !(!winner && !busy && isMyTurn() && E.legalMoves(board, turn, undefined, activeShieldedFor(turn), ruleset).some((m) => m.captures.length));
    $('oppAvatar').innerHTML = cLvl ? svgIco(cLvl.tier === 'hard' ? 'crown' : (cLvl.ruleset === 'bloodmoon' ? 'bloodmoon' : (cLvl.timer ? 'blitz' : 'classic')), 'gold') : svgIco(mode === 'online' ? 'online' : (mode === 'local' ? 'users' : 'bot'), 'gold');
    $('oppNameText').textContent = cLvl ? cLvl.name : (mode === 'online' ? oppName : (mode === 'local' ? 'Player 2' : (isDrill ? 'Training Board' : level.toUpperCase() + ' AI')));
    $('selfNameText').textContent = profile.name || 'You';
    $('selfTurnInd').classList.toggle('active', !winner && isMyTurn());
    $('oppTurnInd').classList.toggle('active', !winner && !isMyTurn() && mode !== 'puzzle' && mode !== 'lesson');

    // Update live 3-zone landscape Move Log Feed
    const mfList = $('moveFeedList'), mfCount = $('moveCountLbl');
    if (mfList && mfCount) {
      mfCount.textContent = String(history.length);
      if (!history.length) mfList.innerHTML = '<span class="mf-empty">No moves yet</span>';
      else {
        mfList.innerHTML = history.map((h, i) => '<div class="mf-row"><span class="mf-num">' + (i + 1) + '.</span><i class="mf-dot ' + (h.side === RED ? 'r' : 'w') + '"></i><span class="mf-txt">' + escapeHtml(h.text) + '</span></div>').join('');
        mfList.scrollTop = mfList.scrollHeight;
      }
    }

    const fill = (id, arr) => { const el = $(id); el.innerHTML = ''; arr.slice(-12).forEach((v) => { const s = document.createElement('span'); s.className = 'mini ' + (E.sideOf(v) === RED ? 'red' : 'ivory'); if (E.isKing(v)) s.textContent = '♛'; el.appendChild(s); }); };
    const iAmRed = mode !== 'online' || mySide === RED;
    fill('selfCapturedTray', iAmRed ? capturedByRed : capturedByIvory);
    fill('oppCapturedTray', iAmRed ? capturedByIvory : capturedByRed);

    const showEval = profile.evalBarOn && !isDrill;
    $('evalWrap').hidden = !showEval;
    if (showEval) { const raw = E.quickEval(board, turn, ruleset); $('evalRedFill').style.width = Math.max(5, Math.min(95, 50 + Math.tanh(raw / 320) * 45)).toFixed(1) + '%'; $('evalLabel').textContent = Math.abs(raw) < 12 ? 'Even' : ((raw > 0 ? 'C +' : 'I +') + (Math.abs(raw) / 100).toFixed(1)); }

    const showBlood = ruleset === 'bloodmoon' && !isDrill;
    $('bloodBar').hidden = !showBlood;
    if (showBlood) {
      const ch = blood[bloodKey(mode === 'online' ? mySide : (mode === 'local' ? turn : RED))];
      $('bloodPips').querySelectorAll('.pip').forEach((p, i) => p.classList.toggle('full', i < ch));
      $('abilityShieldBtn').disabled = !isMyTurn() || !!chain || ch < 1;
      $('abilityEclipseBtn').disabled = !isMyTurn() || !!chain || ch < 3;
      $('bloodStatusText').textContent = activeAbility ? ('Tap piece (' + activeAbility + ')') : (ch + '/3');
    }

    $('puzzleStrip').hidden = !isDrill;
    if (mode === 'lesson') { const l = F.getLessons()[lessonIdx]; $('puzzleTitle').textContent = l.title; $('puzzleGoal').textContent = puzzleSolvedNow ? ('✓ ' + l.summary) : l.goal; $('puzzleNextBtn').hidden = !puzzleSolvedNow; }
    if (mode === 'vlesson') { const l = F.getVariantLessons()[lessonIdx]; $('puzzleTitle').textContent = l.title + ' (' + l.ruleset.toUpperCase() + ')'; $('puzzleGoal').textContent = puzzleSolvedNow ? ('✓ ' + l.summary) : l.goal; $('puzzleNextBtn').hidden = !puzzleSolvedNow; }
    if (mode === 'opening') { const op = F.getOpenings()[lessonIdx]; $('puzzleTitle').textContent = op.name + ' (' + op.moves + ')'; $('puzzleGoal').textContent = puzzleSolvedNow ? ('✓ ' + op.replyNote) : op.idea; $('puzzleNextBtn').hidden = !puzzleSolvedNow; }
    if (mode === 'puzzle') { const p = F.getPuzzles()[puzzleIdx]; $('puzzleTitle').textContent = p.title + ' (' + p.tier.toUpperCase() + ')'; $('puzzleGoal').textContent = puzzleSolvedNow ? ('✓ Solved! ' + p.solutionLabel) : p.goal; $('puzzleNextBtn').hidden = !puzzleSolvedNow; }

    // Grounded Offline Coach Bar (never shown in live Online matches!)
    const cBar = $('coachBar');
    if (cBar && Coach) {
      const showCoach = profile.coachOn !== false && !isDrill && mode !== 'online' && !winner;
      cBar.hidden = !showCoach;
      if (showCoach) {
        if (lastCoachFeedback && lastCoachFeedback.text) {
          cBar.className = 'coach-bar tone-' + (lastCoachFeedback.tone || 'info');
          $('coachTag').textContent = lastCoachFeedback.label || 'Coach';
          $('coachText').textContent = lastCoachFeedback.text;
        } else {
          const tip = Coach.explainPosition(board, turn, ruleset, { coachLevel: profile.coachLevel || 'beginner', shielded: activeShieldedFor(turn) });
          if (tip) {
            cBar.className = 'coach-bar tone-' + (tip.tone || 'info');
            $('coachTag').textContent = tip.tag;
            $('coachText').textContent = tip.text;
          }
        }
      }
    }

    $('undoBtn').disabled = mode === 'online' || isDrill || busy || !undoStack.length || winner !== 0;
    $('hintBtn').disabled = mode === 'online' || busy || winner !== 0 || (isDrill && puzzleSolvedNow);
    $('chatToggleBtn').hidden = mode !== 'online' || !netState.connected;
    const drawBtn = $('drawOfferBtn');
    if (drawBtn) {
      drawBtn.hidden = !((mode === 'online' && netState.connected) || mode === 'local');
      drawBtn.disabled = winner !== 0 || busy || (mode === 'online' && drawOfferByMe);
    }
    const drawBan = $('drawOfferBanner');
    if (drawBan) drawBan.hidden = !(mode === 'online' && drawOfferByOpp && !winner);
    $('resignBtn').disabled = isDrill || winner !== 0 || busy || (mode === 'online' && !netState.connected);
    $('newBtnLbl').textContent = isDrill ? 'Retry' : (winner ? 'Again' : 'New');
    applyBadges(); syncScene3D(); renderWinnerUI(false);
  }

  /* ==================== WINNER / FORFEIT / DRAW ==================== */
  function reasonText(r) {
    return {
      captured: 'All opponent pieces captured',
      'no-moves': 'Opponent has no legal moves left',
      resign: 'Opponent forfeited the match',
      'opponent-left': 'Opponent left the game — You win by forfeit!',
      timeout: 'Time expired',
      repetition: 'Draw by 3-fold repetition',
      'forty-move': 'Draw by 40-move rule',
      agreement: 'Draw by mutual agreement',
    }[r] || r;
  }
  function renderWinnerUI(celebrate) {
    const end = winner === RED || winner === IVORY || winner === DRAW;
    $('winnerBanner').hidden = !end;
    if (!end) { $('winnerModal').hidden = true; return; }
    const isDraw = winner === DRAW;
    const iWon = !isDraw && (mode === 'local' ? true : winner === (mode === 'online' ? mySide : RED));
    const title = isDraw ? 'Draw!' : (winReason === 'opponent-left' ? 'Win by Forfeit!' : (winReason === 'resign' && iWon ? 'Opponent Forfeited!' : (iWon ? 'Victory!' : 'Defeat')));
    $('winnerBannerTitle').textContent = title;
    $('winnerBannerSub').textContent = reasonText(winReason);
    $('winnerEmblem').textContent = isDraw ? '½' : (iWon ? '♛' : '♟');
    $('winnerTitle').textContent = title;
    $('winnerSubtitle').textContent = isDraw ? 'Even match!' : (iWon ? 'Great play!' : 'Try again and strike back.');
    $('winnerReason').textContent = reasonText(winReason);
    const c = E.countPieces(board);
    $('statMoves').textContent = String(history.length);
    $('statRed').textContent = String((mode === 'online' && mySide === IVORY) ? c.ivory : c.red);
    $('statIvory').textContent = String((mode === 'online' && mySide === IVORY) ? c.red : c.ivory);
    const sr = $('winnerStarsRow');
    if (mode === 'campaign' && iWon && lastMatchRewards?.starsEarned > 0) { sr.hidden = false; sr.innerHTML = [1, 2, 3].map((n) => '<span class="' + (n <= lastMatchRewards.starsEarned ? 'lit' : '') + '">★</span>').join(''); } else sr.hidden = true;
    const rr = $('rewardsRow');
    if (lastMatchRewards && mode !== 'local') {
      rr.hidden = false;
      $('rewardElo').textContent = (lastMatchRewards.deltaElo >= 0 ? '+' : '') + lastMatchRewards.deltaElo + ' ELO';
      $('rewardElo').classList.toggle('neg', lastMatchRewards.deltaElo < 0);
      $('rewardCoins').textContent = '+' + lastMatchRewards.coinsEarned + ' 🪙';
      $('rewardHints').hidden = !(lastMatchRewards.hintsEarned > 0);
      $('rewardHints').textContent = '+' + lastMatchRewards.hintsEarned + ' 💡';
    } else rr.hidden = true;
    $('playAgainBtn').textContent = (mode === 'campaign' && iWon && campaignLevelId < 15) ? 'Next Level →' : (mode === 'online' ? (rematchRequestedByOpp ? 'Accept Rematch' : 'Rematch') : 'Play Again');
    if (celebrate) {
      const layer = $('confettiLayer'); layer.innerHTML = '';
      ['#C8233F', '#E63B57', '#E8C48B', '#FAF4F2', '#38D399'].forEach((col, ci) => {
        for (let i = 0; i < 7; i++) { const sp = document.createElement('span'); sp.className = 'confetti-piece'; sp.style.left = (Math.random() * 100) + '%'; sp.style.background = col; sp.style.animationDuration = (1.5 + Math.random() * 1.4) + 's'; sp.style.animationDelay = (Math.random() * 0.4) + 's'; layer.appendChild(sp); }
      });
    }
    $('winnerModal').hidden = winnerDismissed;
  }

  function declareWinner(w, reason, playAudio) {
    clearDisconnectGrace(false);
    drawOfferByMe = false; drawOfferByOpp = false;
    if (mode === 'online') clearActiveOnlineSnapshot();
    stopTimer(); winner = w; winReason = reason; winnerDismissed = false;
    selected = null; chain = null; legalCache = []; hintMove = null; activeAbility = null; busy = false;
    lastMatchRewards = null;
    if (playAudio) {
      const iWon = w !== DRAW && (mode === 'local' ? true : w === (mode === 'online' ? mySide : RED));
      if (w === DRAW) snd.draw(); else if (iWon) snd.win(); else snd.lose();
      if (mode !== 'local' && mode !== 'puzzle' && mode !== 'lesson' && mode !== 'vlesson' && mode !== 'opening') {
        const c = E.countPieces(board);
        lastMatchRewards = F.recordMatchResult(profile, { outcome: w === DRAW ? 'draw' : (iWon ? 'win' : 'loss'), mode, level, playClass, ruleset, remainingPieces: (mode === 'online' && mySide === IVORY) ? c.ivory : c.red, plies: history.length, campaignLevelId, oppName: mode === 'online' ? oppName : undefined });
        showAchievements(lastMatchRewards.unlocked);
        if (localCupActive && mode === 'ai' && F.advanceLocalTournament) {
          F.advanceLocalTournament(iWon);
          localCupActive = false;
        }
        if (SB && currentUser) {
          SB.syncProfile(profile).catch(() => {});
          SB.recordMatch({
            mode, ruleset, outcome: w === DRAW ? 'draw' : (iWon ? 'win' : 'loss'),
            reason, opponent: mode === 'online' ? oppName : (mode === 'campaign' ? ('Level ' + campaignLevelId) : level),
            plies: history.length, eloAfter: (profile.ratingsByVariant && profile.ratingsByVariant[ruleset]) || profile.elo,
          }).catch(() => {});
        }
      }
      // Save replay archive with exact ruleset & board size!
      if (history.length >= 2 && mode !== 'puzzle' && mode !== 'lesson' && mode !== 'vlesson' && mode !== 'opening') {
        F.saveReplay({
          title: mode === 'campaign' ? ('Level ' + campaignLevelId) : (mode === 'online' ? ('vs ' + oppName) : (mode === 'local' ? '2-Player Match' : 'vs ' + level.toUpperCase() + ' AI')),
          result: w === DRAW ? 'Draw' : (iWon ? 'Victory' : 'Defeat'),
          ruleset, size: bSz(),
          moves: history.slice(),
        });
      }
    }
    syncCurrency(); renderGame(); renderWinnerUI(true);
    if (scene3d && isBoard3DActive()) scene3d.playSpotlight();
  }

  function checkWinner(rep) {
    const c = E.countPieces(board), ns = E.opponent(turn), rs = E.getRuleset(ruleset);
    if (c.ivory === 0) { declareWinner(RED, 'captured', true); return true; }
    if (c.red === 0) { declareWinner(IVORY, 'captured', true); return true; }
    if (!E.legalMoves(board, ns, undefined, activeShieldedFor(ns), ruleset).length) { declareWinner(E.opponent(ns), 'no-moves', true); return true; }
    if (mode !== 'puzzle' && mode !== 'lesson' && mode !== 'vlesson' && mode !== 'opening') {
      if (quietHalfMoves >= (rs.drawQuietPlies || 80)) { declareWinner(DRAW, 'forty-move', true); return true; }
      if (rep >= 3) { declareWinner(DRAW, 'repetition', true); return true; }
    }
    return false;
  }

  function finishMove(move, isRemote) {
    const piece = board[move.from], mover = E.sideOf(piece), capOrMan = move.captures.length > 0 || !E.isKing(piece);
    for (const c of move.captures) if (board[c]) (mover === RED ? capturedByRed : capturedByIvory).push(board[c]);
    board = E.applyMove(board, move); lastMove = { from: move.from, to: move.to }; hintMove = null;
    shields[bloodKey(E.opponent(mover))] = -1;
    if (ruleset === 'bloodmoon' && mode !== 'puzzle' && mode !== 'lesson' && ALTARS.indexOf(move.to) !== -1 && blood[bloodKey(mover)] < 3) { blood[bloodKey(mover)]++; snd.blood(); spawnFloat(move.to, '+1 BLOOD', '#FF9A4D'); }
    if (!isRemote && mode !== 'puzzle' && mode !== 'lesson') showAchievements(F.recordMoveStats(profile, move.captures.length, move.promote));
    if (move.captures.length >= 2) { shakeBoard(); spawnFloat(move.to, '×' + move.captures.length + ' COMBO!', '#FF9A4D'); }
    history.push({ side: mover, text: coordText(move.from, move.to, move.captures.length > 0) + (move.promote ? ' ♛' : ''), move });
    if (move.promote) snd.promote();
    selected = null; chain = null; legalCache = [];
    drawOfferByMe = false; drawOfferByOpp = false;
    return trackRepetition(capOrMan);
  }

  function doLocalMove(move, startHop, movingPiece, isRemote) {
    if (!isRemote && mode !== 'online' && mode !== 'puzzle' && mode !== 'lesson') undoStack.push({ board: Array.from(board), turn, lastMove, history: history.slice(), capturedByRed: capturedByRed.slice(), capturedByIvory: capturedByIvory.slice(), blood: Object.assign({}, blood), shields: Object.assign({}, shields), quietHalfMoves, positionCounts: Array.from(positionCounts.entries()) });
    busy = true; chain = null; selected = null; legalCache = []; activeAbility = null; hintMove = null; renderGame();
    const fh = startHop || 0, piece = movingPiece || findPieceAt(move.path[fh]), tok = ++animToken;
    (async () => {
      for (let i = fh; i < move.path.length - 1; i++) {
        const cap = i < move.captures.length ? move.captures[i] : null;
        if (!(await animateHop(piece, move.path[i], move.path[i + 1], cap, i === move.path.length - 2 && move.promote)) || tok !== animToken) return;
      }
      const isDrill = mode === 'puzzle' || mode === 'lesson' || mode === 'vlesson' || mode === 'opening';
      const mover = E.sideOf(board[move.from]);
      // Grounded Coach evaluation before applying the player's move (fast depth-2 local check)
      if (!isRemote && !isDrill && mode !== 'online' && profile.coachOn !== false && Coach) {
        try {
          const ref = E.bestMove(new Int8Array(board), mover, 'easy', { ruleset, shielded: activeShieldedFor(mover), budgetMs: 65 });
          lastCoachFeedback = Coach.explainMoveChoice(board, mover, move, ref, ruleset, { coachLevel: profile.coachLevel || 'beginner', shielded: activeShieldedFor(mover) });
        } catch (_) { lastCoachFeedback = null; }
      }
      const rep = finishMove(move, isRemote);
      syncPieces(); busy = false;

      if (mode === 'lesson') {
        const l = F.getLessons()[lessonIdx];
        const ok = l.acceptAnyLegal || move.path.join(',') === (l.solutionPath || []).join(',');
        if (ok) { puzzleSolvedNow = true; snd.win(); spawnFloat(move.to, 'LESSON CLEAR!', '#38D399'); const c = F.recordLessonDone(profile, l.id); if (c) showToast('Lesson complete! +' + c + ' 🪙'); syncCurrency(); renderGame(); }
        else { snd.error(); showToast('Hint: ' + l.hint); setTimeout(() => startLesson(lessonIdx), 700); }
        return;
      }
      if (mode === 'vlesson') {
        const l = F.getVariantLessons()[lessonIdx];
        const ok = l.acceptAnyLegal || (l.acceptAnyCapture && move.captures.length > 0) || move.path.join(',') === (l.solutionPath || []).join(',');
        if (ok) { puzzleSolvedNow = true; snd.win(); spawnFloat(move.to, 'CLEAR! ★', '#38D399'); const c = F.recordLessonDone(profile, l.id); if (c) showToast('Variant lesson complete! +' + c + ' 🪙'); syncCurrency(); renderGame(); }
        else { snd.error(); showToast('Hint: ' + l.hint); setTimeout(() => startVariantLesson(lessonIdx), 700); }
        return;
      }
      if (mode === 'opening') {
        const op = F.getOpenings()[lessonIdx];
        const ok = move.from === op.from && move.to === op.to;
        if (ok) { puzzleSolvedNow = true; snd.win(); spawnFloat(move.to, op.name.toUpperCase() + '!', '#38D399'); const c = F.recordOpeningDone(profile, op.id); if (c) showToast('Opening mastered! +' + c + ' 🪙'); syncCurrency(); renderGame(); }
        else { snd.error(); showToast('Try ' + op.moves + ' (' + op.name + ')'); setTimeout(() => startOpening(lessonIdx), 700); }
        return;
      }
      if (mode === 'puzzle') {
        const p = F.getPuzzles()[puzzleIdx];
        if (move.path.join(',') === p.solutionPath.join(',')) {
          puzzleSolvedNow = true; snd.win(); spawnFloat(move.to, 'SOLVED! ★', '#38D399');
          const res = F.recordPuzzleSolved(profile, p.id, p.coins);
          if (res.coinsEarned) showToast('Solved! +' + res.coinsEarned + ' 🪙');
          showAchievements(res.unlocked); syncCurrency(); renderGame();
        } else { snd.error(); shakeBoard(); spawnFloat(move.to, 'TRY AGAIN', '#FF5266'); setTimeout(() => { if (mode === 'puzzle' && !puzzleSolvedNow) startPuzzle(puzzleIdx); }, 650); }
        return;
      }

      if (mode === 'online' && !isRemote && net?.getState().connected) {
        net.send({ type: 'move', seq: history.length, hash: E.positionKey(board, E.opponent(mover)), move });
      }
      if (mode === 'online' && !winner) saveActiveOnlineSnapshot();
      if (checkWinner(rep)) return;
      turn = E.opponent(mover); startTimer(); renderGame();
      if ((mode === 'ai' || mode === 'campaign') && turn === IVORY) requestWorker('move', IVORY, level);
    })();
  }

  function handleSquareAction(idx) {
    if (!isMyTurn() || idx < 0) return;
    if (activeAbility) {
      const v = board[idx], bk = bloodKey(turn);
      if (!v || E.sideOf(v) !== turn) { activeAbility = null; renderGame(); return; }
      const check = E.validateAbility(board, ruleset, blood, shields, turn, turn, activeAbility, idx);
      if (!check.ok) { snd.error(); showToast('Not eligible for that power.'); return; }
      const kind = activeAbility;
      if (kind === 'shield') {
        blood[bk]--; shields[bk] = idx; activeAbility = null; snd.shield(); spawnRing(idx, '#78DCFF'); spawnFloat(idx, 'SHIELDED!', '#A8E8FF');
      } else {
        blood[bk] -= 3; board[idx] = turn * 2; activeAbility = null; snd.eclipse(); shakeBoard(); syncPieces();
      }
      if (mode === 'online' && net && netState.connected) {
        net.send({ type: 'ability', kind, side: turn, idx, seq: history.length, hash: E.positionKey(board, turn) });
      }
      renderGame();
      return;
    }
    const side = turn, shielded = activeShieldedFor(side), v = board[idx];

    // Step-by-step interactive multi-jump using EXACT engine move objects (supports Flying Kings, Russian mid-chain crowns & 10x10!)
    if (chain) {
      const nextStep = chain.step + 1;
      const matching = legalCache.filter((m) => m.path[nextStep] === idx);
      if (!matching.length) return;
      const sample = matching[0];
      const cap = sample.captures[chain.step];
      const isFinalStep = matching.every((m) => m.path.length - 1 === nextStep);
      const from = chain.at;
      const chosenFinal = isFinalStep ? sample : null;
      const promNow = isFinalStep && sample.promote;

      chain.at = idx;
      chain.step = nextStep;
      busy = true; const tok = ++animToken;
      animateHop(findPieceAt(from), from, idx, cap !== undefined ? cap : null, promNow).then((ok) => {
        if (!ok || tok !== animToken) return; busy = false;
        if (chosenFinal) {
          doLocalMove(chosenFinal, chosenFinal.path.length - 1, findPieceAt(chain.at), false);
        } else {
          selected = idx;
          legalCache = matching;
          renderGame();
        }
      });
      return;
    }

    const fromHere = E.legalMoves(board, side, undefined, shielded, ruleset).filter((m) => m.from === idx);
    if (selected !== null) {
      const matching = legalCache.filter((x) => x.path[1] === idx);
      if (matching.length) {
        const sample = matching[0];
        if (sample.captures.length > 0 && matching.some((x) => x.path.length > 2)) {
          // Multi-jump sequence: animate hop 1 and filter remaining exact engine paths
          const cap = sample.captures[0];
          chain = { from: selected, at: idx, step: 1 };
          selected = idx;
          legalCache = matching;
          busy = true; const tok = ++animToken;
          animateHop(findPieceAt(chain.from), chain.from, idx, cap !== undefined ? cap : null, false).then((ok) => {
            if (ok && tok === animToken) { busy = false; renderGame(); }
          });
          return;
        }
        doLocalMove(sample, 0, null, false);
        return;
      }
    }
    if (v && E.sideOf(v) === side && fromHere.length) { selected = idx; legalCache = fromHere; hintMove = null; snd.select(); renderGame(); }
    else { selected = null; legalCache = []; renderGame(); }
  }

  let worker = null, workerBroken = false;
  function requestWorker(action, side, lv) {
    const id = ++requestId;
    const effectiveLv = (action === 'move' && profile.adaptiveAI && F.AI_TIERS && F.AI_TIERS[profile.adaptiveTierIdx || 1])
      ? F.AI_TIERS[profile.adaptiveTierIdx || 1].id : lv;
    const opts = {
      ruleset,
      shielded: activeShieldedFor(side),
      ownShielded: ruleset === 'bloodmoon' ? shields[bloodKey(side)] : -1,
      altarsBonus: ruleset === 'bloodmoon',
    };
    if (!worker && !workerBroken) {
      try {
        worker = new Worker('worker.js');
        worker.onmessage = (e) => {
          const msg = e.data; if (msg.id !== requestId || !pendingRequest) return;
          const act = pendingRequest.action; pendingRequest = null;
          if (!msg.ok || !msg.result?.move) return;
          if (act === 'hint') { hintMove = msg.result.move; selected = hintMove.from; legalCache = E.legalMoves(board, turn, undefined, activeShieldedFor(turn), ruleset).filter((m) => m.from === hintMove.from); snd.select(); renderGame(); }
          else playAI(msg.result.move);
        };
        worker.onerror = () => { workerBroken = true; worker = null; };
      } catch (_) { workerBroken = true; }
    }
    if (worker) { pendingRequest = { id, action }; worker.postMessage({ id, action, board: Array.from(board), side, level: effectiveLv, opts }); }
    else setTimeout(() => { if (id !== requestId || winner) return; const r = E.bestMove(new Int8Array(board), side, effectiveLv, opts); if (r?.move) { if (action === 'hint') { hintMove = r.move; selected = hintMove.from; legalCache = E.legalMoves(board, turn, undefined, opts.shielded, ruleset).filter((m) => m.from === hintMove.from); renderGame(); } else playAI(r.move); } }, 40);
  }
  function playAI(move) {
    if (!move || winner || turn !== IVORY) return;
    busy = true; renderGame(); const p = findPieceAt(move.from), tok = ++animToken;
    (async () => {
      for (let i = 0; i < move.path.length - 1; i++) { if (!(await animateHop(p, move.path[i], move.path[i + 1], i < move.captures.length ? move.captures[i] : null, i === move.path.length - 2 && move.promote)) || tok !== animToken) return; }
      const rep = finishMove(move, true); syncPieces(); busy = false; if (checkWinner(rep)) return; turn = RED; startTimer(); renderGame();
    })();
  }

  /* ==================== ONLINE ==================== */
  async function loadOpenRoomsUI() {
    const wrap = $('openRoomsWrap'), list = $('openRoomsList');
    if (!wrap || !list) return;
    if (!SB || !SB.isConfigured() || (netState.state !== 'idle' && netState.state !== 'error')) { wrap.hidden = true; return; }
    const rooms = await SB.listOpenRooms(8);
    if (!rooms.length) { wrap.hidden = true; return; }
    wrap.hidden = false; list.innerHTML = '';
    rooms.forEach((rm) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'list-row';
      b.innerHTML = '<div><strong>' + escapeHtml(rm.host_name) + '</strong><small>' + escapeHtml(rm.play_class || 'classic') + ' · Room ' + escapeHtml(rm.code) + '</small></div><span class="btn-primary sm">Join</span>';
      b.addEventListener('click', () => { $('roomCodeInput').value = rm.code; $('joinRoomBtn').click(); });
      list.appendChild(b);
    });
  }

  function renderOnlineUI() {
    const sw = $('onlineClassSwitch'); sw.innerHTML = '';
    F.PLAY_CLASSES.forEach((c) => {
      const rs = rulesetForClass(c.id);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (playClass === c.id ? ' active' : '');
      b.textContent = c.name + ' · ' + E.getRuleset(rs).size + '×' + E.getRuleset(rs).size;
      b.title = c.desc;
      b.addEventListener('click', () => {
        playClass = c.id; ruleset = rs; timerSec = c.timer || 0;
        profile.playClass = playClass; profile.ruleset = ruleset; F.saveProfile(profile);
        snd.select(); renderOnlineUI();
      });
      sw.appendChild(b);
    });
    const s = netState.state;
    const saved = loadActiveOnlineSnapshot();
    const resBan = $('onlineResumeBanner');
    if (resBan) {
      resBan.hidden = !(saved && (s === 'idle' || s === 'error'));
      if (saved) $('resumeRoomCode').textContent = saved.code;
    }
    $('onlineStatusRow').className = 'online-status ' + s;
    $('onlineStatusText').textContent = { idle: 'Create a room or enter a friend’s code.', creating: 'Creating room…', waiting: 'Room open! Share the code.', connecting: 'Joining ' + netState.code + '…', reconnecting: netState.error || 'Reconnecting…', connected: onlineMatchStarted ? ('Live vs ' + oppName) : ('Connected with ' + oppName + ' — ready up!'), disconnected: netState.error || 'Opponent left the game.', error: 'Connection error.' }[s] || '';
    $('onlinePing').hidden = !(netState.connected && typeof netState.ping === 'number');
    if (!$('onlinePing').hidden) $('onlinePing').textContent = netState.ping + 'ms';
    const inRoom = s !== 'idle' && s !== 'error';
    $('onlineLobby').hidden = inRoom; $('onlineRoomBox').hidden = !inRoom;
    $('roomCodeDisplay').textContent = netState.code || '------'; $('inviteLinkInput').value = netState.shareUrl || '';
    $('shareLinkBtn').hidden = !navigator.share;
    $('reconnectBtn').hidden = !(s === 'disconnected' || s === 'error');
    const showReady = netState.connected && !onlineMatchStarted && !history.length;
    const rBox = $('lobbyReadyBox');
    if (rBox) {
      rBox.hidden = !showReady;
      $('readyMeState').textContent = readyMe ? 'Ready ✓' : 'Not ready';
      $('readyOppState').textContent = readyOpp ? 'Ready ✓' : 'Waiting…';
      $('readyToggleBtn').textContent = readyMe ? 'Cancel Ready' : 'Ready Up';
      $('readyToggleBtn').className = (readyMe ? 'btn-outline' : 'btn-primary') + ' wide sm';
    }
    $('returnToMatchBtn').hidden = !(netState.connected && (onlineMatchStarted || history.length > 0));
    $('rematchPrompt').hidden = !(rematchRequestedByOpp && winner !== 0);
    $('onlineError').hidden = !(netState.error && (s === 'error' || s === 'disconnected'));
    if (!$('onlineError').hidden) $('onlineError').textContent = netState.error;
    // Populate TURN inputs once if empty
    if (Online && !$('turnUrlInput').value) {
      const tc = Online.getTurnConfig();
      $('turnUrlInput').value = tc.url || '';
      $('turnUserInput').value = tc.username || '';
      $('turnCredInput').value = tc.credential || '';
    }
    if (!inRoom) loadOpenRoomsUI();
  }

  function maybeHostStartAfterReady() {
    if (netState.role === 'host' && netState.connected && !onlineMatchStarted && readyMe && readyOpp) {
      onlineMatchStarted = true;
      resetBoardState();
      if (SB && netState.code) SB.removeOpenRoom(netState.code).catch(() => {});
      net.send({ type: 'start', state: serializeState() });
      showView('game');
      showToast('Both players ready — Match started!');
    }
  }

  function appendChat(sender, text, isMe) {
    const d = document.createElement('div'); d.className = 'chat-msg' + (isMe ? ' me' : '');
    d.innerHTML = '<strong>' + escapeHtml(sender) + ':</strong> ' + escapeHtml(text);
    const log = $('chatLog'); log.appendChild(d); log.scrollTop = log.scrollHeight;
    if (!isMe) { $('chatUnread').hidden = false; chatPop.textContent = sender + ': ' + text; chatPop.hidden = false; clearTimeout(chatPopTimer); chatPopTimer = setTimeout(() => { chatPop.hidden = true; }, 3200); snd.notify(); }
  }
  const serializeState = () => ({
    board: Array.from(board), turn, winner, winReason, lastMove, history,
    capturedByRed, capturedByIvory, blood, shields, ruleset, timerSec,
    remainingSec, hostSide: hostStartsAs, quietHalfMoves,
    seq: history.length, hash: E.positionKey(board, turn),
  });
  function requestOrSendSync() {
    if (!net || !netState.connected) return;
    net.send(netState.role === 'guest' ? { type: 'sync_request', seq: history.length } : { type: 'state_sync', state: serializeState() });
  }
  function applyState(s) {
    if (!s || !Array.isArray(s.board) || (s.board.length !== 64 && s.board.length !== 100)) return false;
    const nextBoard = new Int8Array(s.board);
    const nextTurn = s.turn === IVORY ? IVORY : RED;
    if (typeof s.hash === 'string' && s.hash && E.positionKey(nextBoard, nextTurn) !== s.hash) {
      console.warn('Rejected state_sync with mismatched board hash');
      return false;
    }
    animToken++; requestId++; pendingRequest = null; busy = false; lastCoachFeedback = null;
    board = nextBoard; turn = nextTurn; winner = s.winner || 0; winReason = s.winReason || ''; winnerDismissed = false;
    lastMove = s.lastMove || null; history = Array.isArray(s.history) ? s.history : []; capturedByRed = Array.isArray(s.capturedByRed) ? s.capturedByRed : []; capturedByIvory = Array.isArray(s.capturedByIvory) ? s.capturedByIvory : [];
    blood = s.blood || { red: 0, ivory: 0 }; shields = s.shields || { red: -1, ivory: -1 };
    if (typeof s.timerSec === 'number') timerSec = s.timerSec;
    if (s.ruleset) {
      ruleset = E.getRuleset(s.ruleset).id;
      playClass = (ruleset === 'english' && timerSec > 0) ? 'blitz' : playClassForRuleset(ruleset);
    }
    if (typeof s.hostSide === 'number' && netState.role === 'guest') { mySide = E.opponent(s.hostSide); flipped = mySide === IVORY; }
    quietHalfMoves = s.quietHalfMoves || 0; resetRepetition(); buildBoardDOM(); rebuildPieces();
    startTimer(typeof s.remainingSec === 'number' && s.remainingSec > 0 ? s.remainingSec : undefined);
    renderGame();
    if (mode === 'online' && !winner && history.length > 0) saveActiveOnlineSnapshot();
    return true;
  }

  if (net) {
    net.on('status', (st) => {
      const was = netState.connected; netState = st;
      if (st.state === 'waiting') {
        hostStartsAs = RED; mySide = RED; flipped = false;
        onlineMatchStarted = false; readyMe = false; readyOpp = false;
        if (SB && currentUser && st.code) SB.publishOpenRoom(st.code, profile.name, playClass).catch(() => {});
      }
      else if (st.state === 'connecting') {
        mySide = IVORY; flipped = true;
        onlineMatchStarted = false; readyMe = false; readyOpp = false;
      }
      else if (st.state === 'reconnecting' && mode === 'online' && history.length && !winner) {
        startDisconnectGrace('reconnecting');
      }
      else if (st.state === 'connected' && !was) {
        const wasMidMatch = history.length > 0 && !winner;
        const wasGrace = !!disconnectTimer;
        clearDisconnectGrace(wasGrace);
        snd.notify();
        net.send({ type: 'hello', name: profile.name || 'Player', seq: history.length });
        mode = 'online';
        if (wasMidMatch) {
          onlineMatchStarted = true;
          if (st.role === 'host') { mySide = hostStartsAs; flipped = mySide === IVORY; net.send({ type: 'state_sync', state: serializeState() }); }
          if (!wasGrace) showView('game');
        } else {
          // Require Lobby Ready Check before launching a fresh match
          readyMe = false; readyOpp = false; onlineMatchStarted = false;
          if (st.role === 'host') { mySide = hostStartsAs; flipped = mySide === IVORY; }
          if (activeView !== 'online') showView('online');
          showToast('Opponent joined! Tap Ready Up to start.');
        }
      }
      if (activeView === 'online') renderOnlineUI(); if (activeView === 'game') renderGame();
    });
    net.on('message', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'hello' && msg.name) {
        oppName = String(msg.name).slice(0, 18);
        if (disconnectTimer) clearDisconnectGrace(true);
        renderGame(); renderOnlineUI();
      }
      else if (msg.type === 'ready') {
        readyOpp = Boolean(msg.value);
        snd.notify();
        renderOnlineUI();
        maybeHostStartAfterReady();
      }
      else if (msg.type === 'draw_offer' && mode === 'online' && !winner) {
        if (typeof msg.seq === 'number' && msg.seq !== history.length) return;
        drawOfferByOpp = true;
        snd.notify();
        showToast(oppName + ' offered a draw!');
        renderGame();
      }
      else if (msg.type === 'draw_accept' && mode === 'online' && !winner) {
        if (!drawOfferByMe && !drawOfferByOpp) return;
        drawOfferByMe = false; drawOfferByOpp = false;
        showToast('Draw accepted!');
        declareWinner(DRAW, 'agreement', true);
      }
      else if (msg.type === 'draw_decline' && mode === 'online') {
        drawOfferByMe = false; drawOfferByOpp = false;
        showToast('Draw offer declined.');
        renderGame();
      }
      else if (msg.type === 'chat' && msg.text) appendChat(String(msg.name || oppName).slice(0, 18), String(msg.text).slice(0, 100), false);
      else if (msg.type === 'start' || msg.type === 'state_sync') {
        if (applyState(msg.state)) {
          onlineMatchStarted = true; readyMe = false; readyOpp = false;
          if (disconnectTimer) clearDisconnectGrace(true);
          rematchRequestedByMe = false; rematchRequestedByOpp = false;
          if (msg.type === 'start' || activeView === 'online') showView('game');
        } else if (netState.role === 'guest') {
          net.send({ type: 'sync_request', seq: history.length });
        }
      }
      else if (msg.type === 'move') {
        if (mode !== 'online' || winner) return;
        if (!msg.move || !Array.isArray(msg.move.path) || msg.move.path.length < 2) { requestOrSendSync(); return; }
        const expectedSeq = history.length + 1;
        if (typeof msg.seq === 'number') {
          if (msg.seq <= history.length) return; // stale or duplicate move
          if (msg.seq > expectedSeq) { requestOrSendSync(); return; } // out-of-order gap
        }
        if (turn === mySide) { requestOrSendSync(); return; }
        const key = msg.move.path.join(',');
        const m = E.legalMoves(board, turn, undefined, activeShieldedFor(turn), ruleset).find((x) => x.path.join(',') === key);
        if (!m) { requestOrSendSync(); return; }
        if (typeof msg.hash === 'string' && msg.hash) {
          const expectedHash = E.positionKey(E.applyMove(board, m), E.opponent(turn));
          if (expectedHash !== msg.hash) {
            console.warn('Rejected remote move with mismatched state hash');
            requestOrSendSync();
            return;
          }
        }
        if (disconnectTimer) clearDisconnectGrace(true);
        doLocalMove(m, 0, null, true);
      } else if (msg.type === 'ability') {
        if (mode !== 'online' || winner) return;
        if (typeof msg.seq === 'number' && msg.seq !== history.length) {
          console.warn('Rejected remote ability due to seq mismatch', msg.seq, history.length);
          requestOrSendSync();
          return;
        }
        const s = msg.side === IVORY ? IVORY : (msg.side === RED ? RED : 0);
        if (s === mySide) {
          console.warn('Rejected remote ability targeting local player side');
          requestOrSendSync();
          return;
        }
        const check = E.validateAbility(board, ruleset, blood, shields, s, turn, msg.kind, msg.idx);
        if (!check.ok) {
          console.warn('Rejected invalid remote ability:', check.reason, msg);
          requestOrSendSync();
          return;
        }
        const bk = bloodKey(s);
        if (msg.kind === 'shield') { blood[bk]--; shields[bk] = msg.idx; snd.shield(); spawnRing(msg.idx, '#78DCFF'); spawnFloat(msg.idx, 'SHIELDED!', '#A8E8FF'); renderGame(); }
        else if (msg.kind === 'eclipse') { blood[bk] -= 3; board[msg.idx] = s * 2; snd.eclipse(); shakeBoard(); syncPieces(); renderGame(); }
      } else if (msg.type === 'sync_request' && netState.role === 'host') net.send({ type: 'state_sync', state: serializeState() });
      else if (msg.type === 'opponent_disconnected') {
        if (mode === 'online' && !winner) startDisconnectGrace(msg.reason);
      } else if (msg.type === 'player_left' || (msg.type === 'opponent_left' && (msg.reason === 'left' || msg.reason === 'explicit'))) {
        // Explicit departure declares forfeit immediately in EVERY view (never dropped when away from game view!)
        if (mode === 'online' && !winner) {
          clearDisconnectGrace(false);
          showToast('Opponent left the game — You win by forfeit!', 3800);
          declareWinner(mySide, 'opponent-left', true);
        }
      } else if (msg.type === 'opponent_left') {
        // Legacy fallback for unexpected disconnects uses grace period instead of instant forfeit
        if (mode === 'online' && !winner) startDisconnectGrace(msg.reason);
      } else if (msg.type === 'resign' && mode === 'online' && !winner) {
        const s = msg.side === IVORY ? IVORY : (msg.side === RED ? RED : E.opponent(mySide));
        if (s === mySide) return;
        clearDisconnectGrace(false);
        showToast('Opponent forfeited!', 3200);
        declareWinner(E.opponent(s), 'resign', true);
      } else if (msg.type === 'timeout' && mode === 'online' && !winner && timerSec > 0) {
        if (typeof msg.seq === 'number' && msg.seq !== history.length) return; // stale timeout
        const s = msg.side === IVORY ? IVORY : (msg.side === RED ? RED : 0);
        if (s !== turn || s === mySide) return;
        clearDisconnectGrace(false);
        declareWinner(E.opponent(s), 'timeout', true);
      }
      else if (msg.type === 'rematch_request') { rematchRequestedByOpp = true; snd.notify(); showToast('Opponent wants a rematch!'); renderGame(); renderOnlineUI(); }
      else if (msg.type === 'rematch_accept' && netState.role === 'host') { hostStartsAs = E.opponent(hostStartsAs); mySide = hostStartsAs; flipped = mySide === IVORY; resetBoardState(); net.send({ type: 'start', state: serializeState() }); }
      else if (msg.type === 'rematch_decline') { rematchRequestedByMe = false; showToast('Rematch declined.'); renderGame(); }
    });
  }

  function resetBoardState() {
    clearDisconnectGrace(false);
    drawOfferByMe = false; drawOfferByOpp = false;
    animToken++; requestId++; pendingRequest = null; busy = false; stopTimer();
    board = E.initialBoard(ruleset); turn = RED; winner = 0; winReason = ''; winnerDismissed = false;
    selected = null; chain = null; legalCache = []; lastMove = null; hintMove = null; activeAbility = null; lastCoachFeedback = null; kbIdx = -1;
    history = []; capturedByRed = []; capturedByIvory = []; undoStack = [];
    blood = { red: 0, ivory: 0 }; shields = { red: -1, ivory: -1 };
    rematchRequestedByMe = false; rematchRequestedByOpp = false; lastMatchRewards = null;
    resetRepetition(); buildBoardDOM(); rebuildPieces(); startTimer(); renderGame();
    boardFrame.classList.remove('intro-anim'); void boardFrame.offsetWidth; boardFrame.classList.add('intro-anim');
    setTimeout(() => boardFrame.classList.remove('intro-anim'), 650);
    pendingMatchCinema = true;
    setTimeout(() => { if (pendingMatchCinema && activeView === 'game') { pendingMatchCinema = false; playMatchCinema(); } }, 90);
    if (activeView === 'game') {
      snd.intro();
      if (scene3d && isBoard3DActive()) scene3d.playIntro();
    }
  }

  /* ==================== WIRE EVENTS ==================== */
  applyAppearance(); syncCurrency();
  mountHero();

  document.querySelectorAll('#bottomNav button').forEach((b) => b.addEventListener('click', () => { snd.select(); showView(b.dataset.view); }));
  $('topBrandBtn').addEventListener('click', () => showView('home'));
  $('quickModeBtn').addEventListener('click', () => { profile.uiMode = profile.uiMode === 'dark' ? 'light' : 'dark'; F.saveProfile(profile); applyAppearance(); snd.select(); });
  $('coinsBtn').addEventListener('click', openRewards);
  $('hintsPillBtn').addEventListener('click', openRewards);
  $('homeDailyBtn').addEventListener('click', openRewards);
  $('closeRewardsBtn').addEventListener('click', () => { $('rewardsModal').hidden = true; });
  $('claimDailyBtn').addEventListener('click', () => { const r = F.claimDaily(profile); if (r) { snd.achieve(); showToast('Day ' + r.day + ': +' + r.coins + ' 🪙 +' + r.hints + ' 💡!'); syncCurrency(); openRewards(); } });
  $('buyHintBtn').addEventListener('click', () => { if (!F.buyHintToken(profile)) { snd.error(); showToast('Need 50 coins!'); return; } snd.select(); showToast('+1 Hint Token!'); syncCurrency(); openRewards(); });

  $('openVariantsBtn').addEventListener('click', () => { snd.select(); showView('variants'); });
  if ($('levelsVariantsBtn')) $('levelsVariantsBtn').addEventListener('click', (e) => { e.stopPropagation(); snd.select(); showView('variants'); });
  if ($('variantSearch')) $('variantSearch').addEventListener('input', (e) => { variantQuery = e.target.value; renderVariants(); });
  $('homeOnlineBtn').addEventListener('click', () => { snd.select(); showView('online'); });
  $('homePlayBtn').addEventListener('click', () => { snd.select(); showView('variants'); });
  $('tileTrainingBtn').addEventListener('click', () => { snd.select(); showView('training'); });
  $('tileLevelsBtn').addEventListener('click', () => { snd.select(); showView('levels'); });
  $('tileReplayBtn').addEventListener('click', () => { snd.select(); showView('replay'); });
  $('tileRankBtn').addEventListener('click', () => { snd.select(); showView('rank'); });
  $('homeAuthBtn').addEventListener('click', openAuthModal);
  $('rankSignInBtn').addEventListener('click', openAuthModal);
  $('openAuthBtn').addEventListener('click', openAuthModal);
  $('closeAuthBtn').addEventListener('click', () => { $('authModal').hidden = true; });
  $('continueGuestBtn').addEventListener('click', () => { $('authModal').hidden = true; });
  $('quickLocalBtn').addEventListener('click', () => { mode = 'local'; localCupActive = false; campaignLevelId = null; ruleset = rulesetForClass(playClass); timerSec = playClass === 'blitz' ? 45 : 0; flipped = false; resetBoardState(); showView('game'); });
  if ($('startQuickAIBtn')) $('startQuickAIBtn').addEventListener('click', () => { mode = 'ai'; localCupActive = false; campaignLevelId = null; ruleset = rulesetForClass(playClass); timerSec = playClass === 'blitz' ? 45 : 0; flipped = false; resetBoardState(); showView('game'); });
  if ($('toggleAdaptiveAI')) $('toggleAdaptiveAI').addEventListener('change', (e) => { profile.adaptiveAI = e.target.checked; F.saveProfile(profile); renderLevels(); });

  document.querySelectorAll('#levelTierTabs button').forEach((b) => b.addEventListener('click', () => { levelTier = b.dataset.tier; renderLevels(); snd.select(); }));
  document.querySelectorAll('#trainingTabs button').forEach((b) => b.addEventListener('click', () => { trainingTab = b.dataset.tab; renderTraining(); snd.select(); }));

  // Replay controls
  $('repStart').addEventListener('click', () => { replayStep = 0; renderReplayFrame(); });
  $('repEnd').addEventListener('click', () => { if (replayData) { replayStep = replayData.moves.length; renderReplayFrame(); } });
  $('repPrev').addEventListener('click', () => { if (replayStep > 0) { replayStep--; renderReplayFrame(); } });
  $('repNext').addEventListener('click', () => { if (replayData && replayStep < replayData.moves.length) { replayStep++; renderReplayFrame(); } });
  $('repPlay').addEventListener('click', () => {
    if (!replayData) return;
    if (replayTimer) { clearInterval(replayTimer); replayTimer = null; $('repPlay').textContent = '▶ Play'; return; }
    $('repPlay').textContent = '❚❚ Pause';
    replayTimer = setInterval(() => {
      if (replayStep < replayData.moves.length) { replayStep++; renderReplayFrame(); }
      else { clearInterval(replayTimer); replayTimer = null; $('repPlay').textContent = '▶ Play'; }
    }, replaySpeedMs);
  });
  if ($('repFlip')) $('repFlip').addEventListener('click', () => { replayFlip = !replayFlip; renderReplayFrame(); });
  if ($('repSpeed')) $('repSpeed').addEventListener('click', () => {
    replaySpeedMs = replaySpeedMs === 650 ? 320 : (replaySpeedMs === 320 ? 1200 : 650);
    $('repSpeed').textContent = replaySpeedMs === 320 ? '2×' : (replaySpeedMs === 1200 ? '0.5×' : '1×');
    if (replayTimer) { clearInterval(replayTimer); replayTimer = null; $('repPlay').click(); }
  });

  // Clean Player Auth (Google + Email/Password + Guest) & APK download tracking
  let authMode = 'signin';
  const setAuthMode = (m) => {
    authMode = m === 'signup' ? 'signup' : 'signin';
    $('authTabSignIn')?.classList.toggle('active', authMode === 'signin');
    $('authTabSignUp')?.classList.toggle('active', authMode === 'signup');
    if ($('authSubmitBtn')) $('authSubmitBtn').textContent = authMode === 'signup' ? 'Create Account' : 'Sign In';
    if ($('authPassInput')) $('authPassInput').setAttribute('autocomplete', authMode === 'signup' ? 'new-password' : 'current-password');
    if ($('authMsg')) $('authMsg').textContent = '';
  };
  $('authTabSignIn')?.addEventListener('click', () => setAuthMode('signin'));
  $('authTabSignUp')?.addEventListener('click', () => setAuthMode('signup'));
  $('googleAuthBtn')?.addEventListener('click', () => {
    if (!SB || !SB.isConfigured()) {
      $('authMsg').textContent = 'Google Sign-In is being activated — tap Continue as Guest to play now.';
      return;
    }
    window.location.href = SB.getGoogleOAuthUrl();
  });
  $('authEmailForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!SB || !SB.isConfigured()) {
      $('authMsg').textContent = 'Accounts are being activated — tap Continue as Guest to play now.';
      return;
    }
    const email = $('authEmailInput').value.trim();
    const pass = $('authPassInput').value;
    if (!email || !pass || pass.length < 6) {
      $('authMsg').textContent = 'Enter a valid email and a password of at least 6 characters.';
      return;
    }
    const btn = $('authSubmitBtn');
    btn.disabled = true;
    try {
      if (authMode === 'signup') {
        const res = await SB.signUpWithEmail(email, pass, profile.name);
        if (res.needsConfirm) {
          $('authMsg').textContent = 'Account created! Check your email to confirm, then sign in.';
        } else {
          currentUser = res.user;
          $('authModal').hidden = true;
          showToast('Account created & signed in!');
          await SB.syncProfile(profile).catch(() => {});
          renderHome(); renderSettings();
        }
      } else {
        currentUser = await SB.signInWithEmail(email, pass);
        $('authModal').hidden = true;
        showToast('Signed in & synced!');
        await mergeCloudProfile().catch(() => {});
        renderHome(); renderSettings();
      }
    } catch (err) {
      $('authMsg').textContent = (err && err.message) || 'Sign-in failed. Please check your details.';
    } finally {
      btn.disabled = false;
    }
  });
  document.querySelectorAll('.btn-apk').forEach((el) => {
    el.addEventListener('click', () => {
      if (SB && SB.recordApkDownload) SB.recordApkDownload(el.id || 'web-cta').catch(() => {});
    });
  });
  $('syncNowBtn').addEventListener('click', async () => { try { await SB.syncProfile(profile); showToast('Progress synced!'); } catch (e) { showToast('Sync failed: ' + e.message); } });
  $('signOutBtn').addEventListener('click', async () => { await SB.signOut(); currentUser = null; $('authModal').hidden = true; showToast('Signed out.'); renderHome(); renderSettings(); });
  $('checkUpdateBtn').addEventListener('click', async () => {
    if (!SB || !SB.isConfigured()) { showToast('You’re on Bloodline Checker v' + (SB ? SB.APP_VERSION : '7.1.0') + '!'); return; }
    const u = await SB.checkForUpdate();
    if (u) { $('updateVersion').textContent = 'v' + u.version; $('updateNotes').textContent = u.notes; $('updateModal').hidden = false; }
    else showToast('You’re on the latest version (v' + SB.APP_VERSION + ')!');
  });
  $('updateLaterBtn').addEventListener('click', () => { $('updateModal').hidden = true; });

  // Reusable non-blocking in-game confirmation modal
  let confirmAction = null;
  function openConfirm(opts) {
    const o = opts || {};
    $('confirmIcon').innerHTML = o.iconId ? svgIco(o.iconId, 'xl blood') : svgIco('warning', 'xl blood');
    $('confirmTitle').textContent = o.title || 'Are you sure?';
    $('confirmBody').textContent = o.body || '';
    const okBtn = $('confirmOkBtn');
    okBtn.textContent = o.okLabel || 'Confirm';
    okBtn.className = (o.danger === false ? 'btn-primary' : 'btn-danger') + ' sm';
    confirmAction = typeof o.onConfirm === 'function' ? o.onConfirm : null;
    $('confirmModal').hidden = false;
  }
  function closeConfirm() {
    $('confirmModal').hidden = true;
    confirmAction = null;
  }
  $('confirmCancelBtn').addEventListener('click', closeConfirm);
  $('confirmOkBtn').addEventListener('click', () => {
    const fn = confirmAction;
    closeConfirm();
    if (fn) fn();
  });

  // Game actions
  function leaveGameView() {
    if (mode === 'online' && netState.connected && !winner) {
      clearDisconnectGrace(false);
      clearActiveOnlineSnapshot();
      onlineMatchStarted = false; readyMe = false; readyOpp = false;
      drawOfferByMe = false; drawOfferByOpp = false;
      net.send({ type: 'player_left', reason: 'left', seq: history.length });
      declareWinner(mySide === RED ? IVORY : RED, 'resign', false);
      net.leave();
    }
    stopTimer();
    showView(mode === 'campaign' ? 'levels' : (mode === 'puzzle' || mode === 'lesson' || mode === 'vlesson' || mode === 'opening' ? 'training' : (mode === 'online' ? 'online' : 'home')));
  }
  $('gameBackBtn').addEventListener('click', () => {
    if (mode === 'online' && netState.connected && !winner) {
      openConfirm({
        iconId: 'online',
        title: 'Leave Online Match?',
        body: 'Your opponent will win this match by forfeit.',
        okLabel: 'Leave & Forfeit',
        danger: true,
        onConfirm: leaveGameView,
      });
      return;
    }
    leaveGameView();
  });
  $('undoBtn').addEventListener('click', () => {
    if (!undoStack.length || busy || winner) return;
    const s = undoStack.pop(); board = new Int8Array(s.board); turn = s.turn; lastMove = s.lastMove; history = s.history; capturedByRed = s.capturedByRed; capturedByIvory = s.capturedByIvory; blood = s.blood; shields = s.shields; quietHalfMoves = s.quietHalfMoves; positionCounts = new Map(s.positionCounts || []);
    selected = null; chain = null; legalCache = []; hintMove = null; rebuildPieces(); startTimer(); renderGame();
  });
  $('hintBtn').addEventListener('click', () => {
    if (!isMyTurn() || winner) return;
    if (!F.consumeHint(profile)) { snd.error(); showToast('No Hint Tokens left — claim Daily Reward or buy for 50 🪙!'); openRewards(); return; }
    syncCurrency();
    if (mode === 'lesson') { const l = F.getLessons()[lessonIdx]; if (l.solutionPath) hintMove = { from: l.solutionPath[0], to: l.solutionPath[1] }; showToast('Hint (-1 💡): ' + l.hint, 3000); renderGame(); }
    else if (mode === 'vlesson') { const l = F.getVariantLessons()[lessonIdx]; if (l.solutionPath) hintMove = { from: l.solutionPath[0], to: l.solutionPath[1] }; showToast('Hint (-1 💡): ' + l.hint, 3000); renderGame(); }
    else if (mode === 'opening') { const op = F.getOpenings()[lessonIdx]; hintMove = { from: op.from, to: op.to }; showToast('Hint (-1 💡): Play ' + op.moves + ' (' + op.name + ')', 3000); renderGame(); }
    else if (mode === 'puzzle') { const p = F.getPuzzles()[puzzleIdx]; hintMove = { from: p.solutionPath[0], to: p.solutionPath[1] }; showToast('Hint (-1 💡): ' + p.hint, 3000); renderGame(); }
    else { showToast('Using 1 Hint Token…', 1300); requestWorker('hint', turn, 'hint'); }
  });
  $('flipBtn').addEventListener('click', () => { flipped = !flipped; buildBoardDOM(); rebuildPieces(); renderGame(); });
  $('resignBtn').addEventListener('click', () => {
    if (winner || busy) return;
    openConfirm({
      iconId: 'forfeit',
      title: 'Forfeit Match?',
      body: 'Are you sure you want to forfeit this match?',
      okLabel: 'Forfeit',
      danger: true,
      onConfirm: () => {
        if (winner || busy) return;
        const s = mode === 'online' ? mySide : (mode === 'local' ? turn : RED);
        if (mode === 'online') net.send({ type: 'resign', side: s });
        declareWinner(E.opponent(s), 'resign', true);
      },
    });
  });
  $('newBtn').addEventListener('click', () => { if (mode === 'lesson') startLesson(lessonIdx); else if (mode === 'vlesson') startVariantLesson(lessonIdx); else if (mode === 'opening') startOpening(lessonIdx); else if (mode === 'puzzle') startPuzzle(puzzleIdx); else if (mode === 'online') handleRematch(); else resetBoardState(); });
  $('abilityShieldBtn').addEventListener('click', () => { activeAbility = activeAbility === 'shield' ? null : 'shield'; renderGame(); });
  $('abilityEclipseBtn').addEventListener('click', () => { activeAbility = activeAbility === 'eclipse' ? null : 'eclipse'; renderGame(); });
  $('puzzleNextBtn').addEventListener('click', () => { if (mode === 'lesson') startLesson((lessonIdx + 1) % F.getLessons().length); else if (mode === 'vlesson') startVariantLesson((lessonIdx + 1) % F.getVariantLessons().length); else if (mode === 'opening') startOpening((lessonIdx + 1) % F.getOpenings().length); else startPuzzle(puzzleIdx + 1); });

  function handleRematch() {
    if (mode === 'campaign' && winner === RED && campaignLevelId < 15) { startCampaignLevel(campaignLevelId + 1); return; }
    if (mode === 'online') { if (!netState.connected) return; if (rematchRequestedByOpp) { if (netState.role === 'host') { hostStartsAs = E.opponent(hostStartsAs); mySide = hostStartsAs; flipped = mySide === IVORY; resetBoardState(); net.send({ type: 'start', state: serializeState() }); } else net.send({ type: 'rematch_accept' }); } else { rematchRequestedByMe = true; net.send({ type: 'rematch_request' }); renderGame(); } return; }
    resetBoardState();
  }
  $('playAgainBtn').addEventListener('click', handleRematch);
  $('bannerRematchBtn').addEventListener('click', handleRematch);
  $('viewBoardBtn').addEventListener('click', () => { winnerDismissed = true; $('winnerModal').hidden = true; });
  $('bannerShowBtn').addEventListener('click', () => { winnerDismissed = false; renderWinnerUI(false); });

  // Online buttons (reset ready state on new room / join)
  $('playerNameInput').value = profile.name || 'Player';
  $('playerNameInput').addEventListener('change', () => { profile.name = $('playerNameInput').value.trim().slice(0, 18) || 'Player'; F.saveProfile(profile); });
  $('createRoomBtn').addEventListener('click', () => { if (!net) return; ruleset = rulesetForClass(playClass); timerSec = playClass === 'blitz' ? 45 : 0; mode = 'online'; resetBoardState(); net.createRoom(); });
  $('joinRoomBtn').addEventListener('click', () => { if (net) { mode = 'online'; net.joinRoom($('roomCodeInput').value); } });
  $('roomCodeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('joinRoomBtn').click(); });
  $('copyCodeBtn').addEventListener('click', () => navigator.clipboard?.writeText(netState.code).then(() => showToast('Code copied!')));
  $('copyLinkBtn').addEventListener('click', () => navigator.clipboard?.writeText(netState.shareUrl).then(() => showToast('Invite link copied!')));
  $('shareLinkBtn').addEventListener('click', () => navigator.share?.({ title: 'Play Bloodline Checker!', text: 'Room ' + netState.code, url: netState.shareUrl }).catch(() => {}));
  $('reconnectBtn').addEventListener('click', () => net?.reconnect());
  $('returnToMatchBtn').addEventListener('click', () => showView('game'));
  $('leaveRoomBtn').addEventListener('click', () => {
    const oldCode = netState.code;
    clearDisconnectGrace(false);
    clearActiveOnlineSnapshot();
    onlineMatchStarted = false; readyMe = false; readyOpp = false;
    drawOfferByMe = false; drawOfferByOpp = false;
    if (SB && oldCode) SB.removeOpenRoom(oldCode).catch(() => {});
    net?.leave(); renderOnlineUI();
  });
  $('readyToggleBtn').addEventListener('click', () => {
    if (!netState.connected || onlineMatchStarted) return;
    readyMe = !readyMe;
    net.send({ type: 'ready', value: readyMe });
    snd.select();
    renderOnlineUI();
    maybeHostStartAfterReady();
  });
  $('drawOfferBtn').addEventListener('click', () => {
    if (winner || busy) return;
    if (mode === 'local') {
      openConfirm({ iconId: 'bloodmoon', title: 'Agree to Draw?', body: 'End this 2-player match as a draw?', okLabel: 'End as Draw', danger: false, onConfirm: () => declareWinner(DRAW, 'agreement', true) });
      return;
    }
    if (mode === 'online' && netState.connected && !drawOfferByMe) {
      drawOfferByMe = true;
      net.send({ type: 'draw_offer', seq: history.length });
      showToast('Draw offer sent.');
      renderGame();
    }
  });
  $('acceptDrawBtn').addEventListener('click', () => {
    if (mode === 'online' && !winner && drawOfferByOpp) {
      drawOfferByMe = false; drawOfferByOpp = false;
      net?.send({ type: 'draw_accept', seq: history.length });
      declareWinner(DRAW, 'agreement', true);
    }
  });
  $('declineDrawBtn').addEventListener('click', () => {
    drawOfferByOpp = false;
    net?.send({ type: 'draw_decline' });
    renderGame();
  });
  $('resumeMatchBtn').addEventListener('click', () => {
    const saved = loadActiveOnlineSnapshot();
    if (!saved || !net) return;
    mode = 'online'; oppName = saved.oppName || 'Opponent';
    if (saved.state) applyState(saved.state);
    if (saved.role === 'host') { net.reconnect(); }
    else { net.joinRoom(saved.code); }
    showToast('Attempting to rejoin room ' + saved.code + '…');
  });
  $('discardResumeBtn').addEventListener('click', () => {
    clearActiveOnlineSnapshot();
    renderOnlineUI();
  });
  $('saveTurnBtn').addEventListener('click', () => {
    if (!Online) return;
    const res = Online.saveTurnConfig({
      url: $('turnUrlInput').value,
      username: $('turnUserInput').value,
      credential: $('turnCredInput').value,
    });
    $('turnMsg').textContent = res.ok ? (res.config.url ? 'Custom TURN relay saved!' : 'Using default free STUN.') : res.error;
  });
  $('clearTurnBtn').addEventListener('click', () => {
    if (!Online) return;
    Online.saveTurnConfig({ url: '', username: '', credential: '' });
    $('turnUrlInput').value = ''; $('turnUserInput').value = ''; $('turnCredInput').value = '';
    $('turnMsg').textContent = 'Cleared — using default free STUN.';
  });
  $('acceptRematchBtn').addEventListener('click', handleRematch);
  $('declineRematchBtn').addEventListener('click', () => { rematchRequestedByOpp = false; net?.send({ type: 'rematch_decline' }); renderOnlineUI(); });

  F.EMOTES.forEach((em) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'emote-btn'; b.textContent = em; b.addEventListener('click', () => { if (netState.connected) { appendChat(profile.name, em, true); net.send({ type: 'chat', name: profile.name, text: em }); } }); $('emoteBar').appendChild(b); });
  $('chatToggleBtn').addEventListener('click', () => { $('chatUnread').hidden = true; $('chatModal').hidden = false; });
  $('closeChatBtn').addEventListener('click', () => { $('chatModal').hidden = true; });
  $('chatForm').addEventListener('submit', (e) => { e.preventDefault(); const t = $('chatInput').value.trim(); if (t && netState.connected) { appendChat(profile.name, t, true); net.send({ type: 'chat', name: profile.name, text: t }); $('chatInput').value = ''; } });

  // Settings & Graphics Quality
  document.querySelectorAll('#uiModeSwitch button').forEach((b) => b.addEventListener('click', () => { profile.uiMode = b.dataset.uimode; F.saveProfile(profile); applyAppearance(); snd.select(); }));
  document.querySelectorAll('#accentSwitch button').forEach((b) => b.addEventListener('click', () => { profile.themeAccent = b.dataset.accent; F.saveProfile(profile); applyAppearance(); snd.select(); }));
  if ($('volumeSlider')) $('volumeSlider').addEventListener('input', (e) => {
    profile.masterVolume = Number(e.target.value) / 100;
    if ($('volumePctLbl')) $('volumePctLbl').textContent = e.target.value + '%';
    if (snd && snd.setVolume) snd.setVolume(profile.masterVolume);
    F.saveProfile(profile);
  });
  if ($('toggleCoach')) $('toggleCoach').addEventListener('change', (e) => { profile.coachOn = e.target.checked; F.saveProfile(profile); });
  if ($('coachLevelSelect')) $('coachLevelSelect').addEventListener('change', (e) => { profile.coachLevel = e.target.value; F.saveProfile(profile); });
  if ($('toggleReducedMotion')) $('toggleReducedMotion').addEventListener('change', (e) => { profile.reducedMotion = e.target.checked; F.saveProfile(profile); applyAppearance(); });
  if ($('toggleHighContrast')) $('toggleHighContrast').addEventListener('change', (e) => { profile.highContrast = e.target.checked; F.saveProfile(profile); applyAppearance(); });
  // Keyboard navigation during active gameplay (Arrows + Enter/Space + Escape)
  window.addEventListener('keydown', (e) => {
    if (activeView !== 'game' || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Escape'].includes(e.key)) return;
    const sz = bSz();
    if (kbIdx < 0 || kbIdx >= sz * sz) kbIdx = Math.floor(sz * sz / 2) + 1;
    if (e.key === 'Escape') { kbIdx = -1; selected = null; legalCache = []; renderGame(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSquareAction(kbIdx); return; }
    e.preventDefault();
    let r = E.rowOf(kbIdx, sz), c = E.colOf(kbIdx, sz);
    const d = flipped ? -1 : 1;
    if (e.key === 'ArrowUp') r = (r - d + sz) % sz;
    else if (e.key === 'ArrowDown') r = (r + d + sz) % sz;
    else if (e.key === 'ArrowLeft') c = (c - d + sz) % sz;
    else if (e.key === 'ArrowRight') c = (c + d + sz) % sz;
    kbIdx = r * sz + c;
    renderGame();
  });
  document.querySelectorAll('#qualitySwitch button').forEach((b) => b.addEventListener('click', () => {
    profile.graphicsQuality = b.dataset.quality;
    if (profile.graphicsQuality === 'lite') profile.board3D = false;
    F.saveProfile(profile);
    mountHero();
    applyAppearance();
    snd.select();
    showToast('Graphics: ' + b.textContent);
  }));
  $('board3dBtn').addEventListener('click', () => {
    if (!canUseWebGL()) { showToast('WebGL not available on this device.'); return; }
    profile.board3D = !profile.board3D;
    if (profile.board3D && profile.graphicsQuality === 'lite') profile.graphicsQuality = 'cinematic';
    F.saveProfile(profile);
    mountHero();
    applyAppearance();
    if (profile.board3D && scene3d) scene3d.playIntro();
    snd.select();
    showToast(profile.board3D ? '3D Tabletop enabled' : '2D Tactical board enabled');
  });
  $('toggleSound').addEventListener('change', (e) => { profile.soundOn = e.target.checked; F.saveProfile(profile); });
  $('toggleMusic').addEventListener('change', (e) => { profile.musicOn = e.target.checked; F.saveProfile(profile); updateMusic(); });
  $('toggleHaptics').addEventListener('change', (e) => { profile.hapticsOn = e.target.checked; F.saveProfile(profile); });
  $('toggleEvalBar').addEventListener('change', (e) => { profile.evalBarOn = e.target.checked; F.saveProfile(profile); });
  $('cinemaEnterBtn').addEventListener('click', hideCinemaIntro);
  $('cinemaSkipBtn').addEventListener('click', hideCinemaIntro);
  if ($('replayCinemaBtn')) $('replayCinemaBtn').addEventListener('click', () => { snd.select(); showCinemaIntro(false); });
  $('replayTourBtn').addEventListener('click', () => { tourIdx = 0; showTour(); });
  $('openRulesBtn').addEventListener('click', () => { $('rulesModal').hidden = false; });
  $('closeRulesBtn').addEventListener('click', () => { $('rulesModal').hidden = true; });
  $('closeRulesFootBtn').addEventListener('click', () => { $('rulesModal').hidden = true; });
  $('resetStatsBtn').addEventListener('click', () => {
    openConfirm({
      iconId: 'warning',
      title: 'Reset All Progress?',
      body: 'This will clear your stats, stars, replays, and unlocked skins.',
      okLabel: 'Reset Everything',
      danger: true,
      onConfirm: () => {
        localStorage.removeItem('bloodline-profile-v5');
        localStorage.removeItem('bloodline-replays-v5');
        profile = F.loadProfile();
        applyAppearance();
        syncCurrency();
        renderSettings();
        showToast('Reset complete.');
      },
    });
  });
  $('tourSkipBtn').addEventListener('click', () => { profile.tourDone = true; F.saveProfile(profile); $('tourModal').hidden = true; });
  $('tourNextBtn').addEventListener('click', () => { if (tourIdx >= TOUR.length - 1) { profile.tourDone = true; F.saveProfile(profile); $('tourModal').hidden = true; } else { tourIdx++; showTour(); snd.select(); } });

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:' && !IS_APK) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', async () => { if (deferredPrompt) { deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (_) {} deferredPrompt = null; $('installBtn').hidden = true; } });

  // Android / Web back-navigation & lifecycle hooks (used by MainActivity OnBackInvokedCallback)
  window.bloodlineHandleBack = function () {
    const openModals = document.querySelectorAll('.modal:not([hidden])');
    if (openModals.length) {
      const top = openModals[openModals.length - 1];
      if (top.id === 'winnerModal') winnerDismissed = true;
      if (top.id === 'confirmModal') { closeConfirm(); return 'handled'; }
      top.hidden = true;
      return 'handled';
    }
    const cinema = $('cinemaIntro');
    if (cinema && !cinema.hidden) { hideCinemaIntro(); return 'handled'; }
    if (activeView === 'game') {
      $('gameBackBtn').click();
      return 'handled';
    }
    if (activeView !== 'home') {
      showView('home');
      return 'handled';
    }
    return 'exit';
  };
  window.bloodlineOnPause = function () { if (hero3d) hero3d.pause(); if (scene3d) scene3d.pause(); };
  window.bloodlineOnResume = function () { if (activeView === 'home' && hero3d) hero3d.resume(); if (activeView === 'game' && scene3d && isBoard3DActive()) scene3d.resume(); };

  // Startup
  initCountrySelector();
  initSupabase();
  const urlRoom = Online ? Online.getRoomFromLocation() : '';
  if (urlRoom && net) { showView('online'); $('roomCodeInput').value = urlRoom; net.joinRoom(urlRoom); }
  else { showView('home'); maybeAutoCinema(); }
})();
