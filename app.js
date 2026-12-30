/* Bloodline Checkers v4.0 — by ICON Studios
   Multi-screen game engine: Home | Levels | Online | Puzzles | Settings | Match */
(function () {
  'use strict';

  const E = window.CheckersEngine;
  const F = window.CheckersFeatures;
  const Online = window.CheckersOnline;
  const RED = E.RED, IVORY = E.IVORY;
  const DRAW = 2;
  const SAVE_KEY = 'bloodline-match-v4';
  const ALTARS = E.BLOOD_ALTARS || [26, 28, 35, 37];
  const IS_APK = (typeof window !== 'undefined' && window.location && window.location.hostname === 'appassets.androidplatform.net');

  const $ = (id) => document.getElementById(id);

  // Views & nav
  const VIEWS = ['home', 'levels', 'online', 'puzzles', 'settings', 'game'];
  const topBar = $('topBar');
  const bottomNav = $('bottomNav');
  let activeView = 'home';

  // Persistent state
  let profile = F.loadProfile();

  // Active match state
  let mode = 'ai';                      // 'ai' | 'campaign' | 'local' | 'puzzle' | 'online'
  let campaignLevelId = null;
  let playClass = profile.playClass || 'classic'; // 'classic' | 'bloodmoon' | 'blitz'
  let ruleset = playClass === 'bloodmoon' ? 'bloodmoon' : 'classic';
  let timerSec = playClass === 'blitz' ? 45 : 0;
  let level = 'medium';
  let board = E.initialBoard();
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

  // Blood Moon state
  let blood = { red: 0, ivory: 0 };
  let shields = { red: -1, ivory: -1 };
  let activeAbility = null;

  // Timer state
  let remainingSec = 0;
  let timerHandle = null;

  // Puzzle state
  let puzzleIdx = F.getDailyPuzzleIndex();
  let puzzleSolvedNow = false;

  // Online state
  let mySide = RED;
  let oppName = 'Opponent';
  let hostStartsAs = RED;
  let netState = { state: 'idle', role: null, code: '', error: '', ping: null, shareUrl: '', connected: false };
  let rematchRequestedByMe = false;
  let rematchRequestedByOpp = false;
  const net = Online ? Online.createClient() : null;

  // DOM piece cache + drag
  let nextPieceId = 1;
  let pieces = new Map();
  let drag = null;
  let suppressNextClick = false;

  // Audio / Music / Toasts
  let audioCtx = null;
  let musicNodes = null;
  let toastTimer = null;
  let chatPopTimer = null;
  let deferredPrompt = null;

  // Board DOM refs
  const boardEl = $('board');
  const boardFrame = $('boardFrame');
  const fxLayer = $('fxLayer');
  const chatPop = $('chatPop');
  const toastEl = $('toast');

  const sideName = (s) => (s === RED ? 'Purple' : 'Orange');
  const bloodKey = (s) => (s === RED ? 'red' : 'ivory');
  const viewRow = (r) => (flipped ? 7 - r : r);
  const viewCol = (c) => (flipped ? 7 - c : c);
  const activeShieldedFor = (movingSide) => (ruleset === 'bloodmoon' ? shields[bloodKey(E.opponent(movingSide))] : -1);
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sqName = (i) => String.fromCharCode(97 + (i & 7)) + (8 - (i >> 3));
  const coordText = (from, to, isCap) => sqName(from) + (isCap ? '×' : '-') + sqName(to);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function haptic(pattern) {
    if (!profile.hapticsOn || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try { navigator.vibrate(pattern); } catch (_) {}
  }

  function showToast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms || 2400);
  }

  function showAchievementToasts(list) {
    if (!list || !list.length) return;
    list.forEach((a, i) => setTimeout(() => {
      snd.achieve();
      showToast(a.icon + ' Unlocked: ' + a.title + '!', 3100);
    }, i * 1300));
  }

  /* ==================== AUDIO & CHILL AMBIENT MUSIC ==================== */
  function ensureAudio() {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    if (!profile.soundOn) return;
    try {
      const ctx = ensureAudio();
      const t = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      gain.gain.setValueAtTime(vol || 0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (_) {}
  }

  const snd = {
    select: () => { tone(540, 620, 0.06, 'sine', 0.032); haptic(10); },
    move: () => { tone(240, 128, 0.095, 'triangle', 0.065); tone(620, 290, 0.035, 'sine', 0.02); haptic(16); },
    capture: () => { tone(180, 68, 0.16, 'sawtooth', 0.06); tone(330, 150, 0.11, 'triangle', 0.045, 0.03); haptic([28, 28, 42]); },
    promote: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.048, i * 0.065)); haptic([35, 30, 65]); },
    shield: () => { tone(420, 760, 0.22, 'sine', 0.05); haptic(35); },
    eclipse: () => { tone(120, 56, 0.34, 'sawtooth', 0.06); [392, 587, 784].forEach((f, i) => tone(f, f, 0.26, 'sine', 0.04, 0.06 + i * 0.08)); haptic([50, 40, 85]); },
    blood: () => { tone(320, 540, 0.16, 'sine', 0.04); haptic(22); },
    tick: () => tone(920, 860, 0.03, 'square', 0.015),
    win: () => [440, 554, 659, 880, 1108].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.052, i * 0.09)),
    lose: () => [392, 349, 311, 261].forEach((f, i) => tone(f, f, 0.26, 'triangle', 0.048, i * 0.12)),
    draw: () => [392, 440, 392].forEach((f, i) => tone(f, f, 0.2, 'sine', 0.04, i * 0.12)),
    notify: () => { tone(660, 660, 0.08, 'sine', 0.04); tone(880, 880, 0.13, 'sine', 0.04, 0.08); haptic(18); },
    achieve: () => [587, 740, 880, 1175].forEach((f, i) => tone(f, f, 0.18, 'sine', 0.045, i * 0.06)),
    error: () => { tone(210, 160, 0.12, 'sawtooth', 0.035); haptic([35, 25, 35]); },
  };

  function updateAmbientMusic() {
    if (!profile.musicOn) {
      if (musicNodes) {
        try { musicNodes.gain.gain.linearRampToValueAtTime(0.0001, musicNodes.ctx.currentTime + 0.3); } catch (_) {}
        const old = musicNodes;
        setTimeout(() => { old.oscs.forEach((o) => { try { o.stop(); } catch (_) {} }); }, 360);
        musicNodes = null;
      }
      return;
    }
    if (musicNodes) return;
    try {
      const ctx = ensureAudio();
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      master.gain.value = 0.0001;
      master.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 1.2);
      filter.connect(master).connect(ctx.destination);
      const freqs = [110, 164.81, 220, 261.63]; // warm A minor7 pad
      const oscs = freqs.map((f, idx) => {
        const o = ctx.createOscillator();
        o.type = idx % 2 === 0 ? 'sine' : 'triangle';
        o.frequency.value = f;
        o.connect(filter);
        o.start();
        return o;
      });
      musicNodes = { ctx, gain: master, oscs };
    } catch (_) {}
  }

  /* ==================== THEME & APPEARANCE ==================== */
  function applyAppearance() {
    document.documentElement.setAttribute('data-mode', profile.uiMode === 'light' ? 'light' : 'dark');
    document.documentElement.setAttribute('data-skin', profile.boardSkin || 'walnut-maple');
    document.documentElement.setAttribute('data-pieces', profile.pieceStyle || 'resin');
    const mc = $('metaThemeColor');
    if (mc) mc.content = profile.uiMode === 'light' ? '#F4F2F8' : '#07060A';
    $('modeIcon').textContent = profile.uiMode === 'light' ? '☾' : '☀';
    document.querySelectorAll('#uiModeSwitch button').forEach((b) =>
      b.classList.toggle('active', b.dataset.uimode === profile.uiMode));
  }

  function syncCurrencyUI() {
    $('coinsChip').textContent = String(profile.coins);
    $('hintsChip').textContent = String(profile.hints);
    $('gameHintsChip').textContent = String(profile.hints);
    $('dockHintCount').textContent = String(profile.hints);
    $('shopCoins').textContent = String(profile.coins);
    $('shopHints').textContent = String(profile.hints);
    $('dailyDot').hidden = !F.canClaimDaily(profile);
    $('homeElo').textContent = String(profile.elo);
    $('homeStars').textContent = F.totalStars(profile) + '/24';
    $('homeStreak').textContent = String(profile.streak);
  }

  /* ==================== VIEW ROUTER ==================== */
  function showView(viewName) {
    if (VIEWS.indexOf(viewName) === -1) viewName = 'home';
    activeView = viewName;
    VIEWS.forEach((v) => {
      const el = $('view-' + v);
      if (el) el.classList.toggle('active', v === viewName);
    });
    const inGame = viewName === 'game';
    topBar.hidden = inGame;
    bottomNav.hidden = inGame;
    document.querySelectorAll('#bottomNav button').forEach((b) =>
      b.classList.toggle('active', b.dataset.view === viewName));

    if (viewName === 'home') renderHome();
    if (viewName === 'levels') renderLevels();
    if (viewName === 'online') renderOnlineUI();
    if (viewName === 'puzzles') renderPuzzlesList();
    if (viewName === 'settings') renderSettings();
    if (viewName === 'game') { buildBoardDOM(); rebuildPieces(); renderGame(); }
    syncCurrencyUI();
    window.scrollTo(0, 0);
  }

  /* ==================== HOME SCREEN ==================== */
  function renderHome() {
    const strip = $('classStrip');
    strip.innerHTML = '';
    F.PLAY_CLASSES.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'class-card' + (playClass === c.id ? ' active' : '');
      btn.innerHTML = '<span class="cc-icon">' + c.icon + '</span><strong>' + c.name + '</strong><small>' +
        (c.id === 'classic' ? 'Pure Rules' : (c.id === 'bloodmoon' ? 'Powers' : '45s Clock')) + '</small>';
      btn.addEventListener('click', () => {
        playClass = c.id;
        profile.playClass = c.id;
        F.saveProfile(profile);
        snd.select();
        renderHome();
      });
      strip.appendChild(btn);
    });

    $('homePrimaryLabel').textContent = IS_APK ? '★ Play Campaign' : '⇄ Play Online';
    $('homeApkBtn').hidden = IS_APK;
    $('webApkPromo').hidden = IS_APK;
  }

  /* ==================== CAMPAIGN LEVELS ==================== */
  function renderLevels() {
    const stars = F.totalStars(profile);
    $('levelsStarCount').textContent = String(stars);
    $('levelsProgressFill').style.width = Math.min(100, (stars / 24) * 100).toFixed(1) + '%';

    const grid = $('levelsGrid');
    grid.innerHTML = '';
    F.CAMPAIGN_LEVELS.forEach((lvl) => {
      const unlocked = F.isLevelUnlocked(profile, lvl.id);
      const earned = Number(profile.campaignStars[String(lvl.id)] || 0);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card' + (unlocked ? '' : ' locked');
      const starsHtml = [1, 2, 3].map((n) => '<span class="' + (n <= earned ? 'lit' : '') + '">★</span>').join('');
      card.innerHTML =
        '<div class="lc-top"><span class="lc-avatar">' + (unlocked ? lvl.avatar : '🔒') + '</span>' +
        '<span class="lc-num">LVL ' + lvl.id + '</span></div>' +
        '<strong>' + lvl.name + '</strong>' +
        '<span class="lc-title">' + lvl.title + '</span>' +
        '<div class="lc-tags"><span class="lc-tag">' + lvl.difficulty + '</span><span class="lc-tag">' + lvl.ruleset + '</span></div>' +
        '<div class="lc-stars">' + starsHtml + '</div>';
      card.addEventListener('click', () => {
        if (!unlocked) {
          snd.error();
          showToast('Beat Level ' + (lvl.id - 1) + ' first to unlock ' + lvl.name + '.');
          return;
        }
        startCampaignLevel(lvl.id);
      });
      grid.appendChild(card);
    });
  }

  function startCampaignLevel(id) {
    const lvl = F.CAMPAIGN_LEVELS.find((l) => l.id === id);
    if (!lvl) return;
    mode = 'campaign';
    campaignLevelId = lvl.id;
    level = lvl.difficulty;
    playClass = lvl.ruleset;
    ruleset = lvl.ruleset === 'bloodmoon' ? 'bloodmoon' : 'classic';
    timerSec = lvl.timer || 0;
    flipped = false;
    resetBoardState();
    showView('game');
    snd.select();
  }

  /* ==================== PUZZLES VIEW ==================== */
  function renderPuzzlesList() {
    $('puzzleSolvedCount').textContent = String(profile.solvedPuzzles.length);
    const dailyIdx = F.getDailyPuzzleIndex();
    const daily = F.PUZZLES[dailyIdx];
    const dailyDone = profile.solvedPuzzles.indexOf(daily.id) !== -1;
    $('dailyPuzzleCard').innerHTML =
      '<div><strong style="display:block;font-size:15px">★ Daily Puzzle: ' + daily.title + '</strong>' +
      '<p class="view-sub">' + daily.difficulty + ' · +' + daily.rewardCoins + ' 🪙 ' + (dailyDone ? '(Solved!)' : '') + '</p></div>' +
      '<button type="button" class="btn-primary sm" id="playDailyBtn">' + (dailyDone ? 'Replay' : 'Solve') + '</button>';
    $('playDailyBtn').addEventListener('click', () => startPuzzle(dailyIdx));

    const grid = $('puzzleListGrid');
    grid.innerHTML = '';
    F.PUZZLES.forEach((p, idx) => {
      const done = profile.solvedPuzzles.indexOf(p.id) !== -1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-item' + (done ? ' solved' : '');
      btn.innerHTML = '<strong>#' + (idx + 1) + ' ' + p.title + (done ? ' ✓' : '') + '</strong>' +
        '<small>' + p.difficulty + ' · +' + p.rewardCoins + ' 🪙</small>';
      btn.addEventListener('click', () => startPuzzle(idx));
      grid.appendChild(btn);
    });
  }

  function startPuzzle(idx) {
    mode = 'puzzle';
    campaignLevelId = null;
    ruleset = 'classic';
    timerSec = 0;
    puzzleIdx = (idx + F.PUZZLES.length) % F.PUZZLES.length;
    const p = F.PUZZLES[puzzleIdx];
    stopTimer();
    animToken++;
    requestId++;
    pendingRequest = null;
    board = new Int8Array(p.board);
    turn = p.turn;
    winner = 0;
    winReason = '';
    winnerDismissed = false;
    puzzleSolvedNow = false;
    selected = null;
    chain = null;
    legalCache = [];
    lastMove = null;
    hintMove = null;
    history = [];
    capturedByRed = [];
    capturedByIvory = [];
    undoStack = [];
    busy = false;
    flipped = false;
    blood = { red: 0, ivory: 0 };
    shields = { red: -1, ivory: -1 };
    resetRepetition();
    showView('game');
  }

  /* ==================== SETTINGS & PROFILE ==================== */
  function renderSettings() {
    applyAppearance();
    const stars = F.totalStars(profile);
    $('settingsStarsHint').textContent = stars + ' ★ earned';

    const skinGrid = $('skinPicker');
    skinGrid.innerHTML = '';
    F.BOARD_SKINS.forEach((sk) => {
      const owned = profile.unlockedSkins.indexOf(sk.id) !== -1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-card' + (profile.boardSkin === sk.id ? ' active' : '') + (owned ? '' : ' locked');
      btn.innerHTML = '<span class="skin-swatches">' + sk.swatch.map((c) => '<i style="background:' + c + '"></i>').join('') + '</span>' +
        '<span class="skin-meta"><strong>' + sk.name + '</strong><small>' +
        (owned ? (profile.boardSkin === sk.id ? 'Equipped' : 'Tap to equip') : (sk.unlockStars + '★ or ' + sk.cost + ' 🪙')) + '</small></span>';
      btn.addEventListener('click', () => {
        if (!owned) {
          if (!F.unlockSkin(profile, sk.id)) { snd.error(); showToast('Need ' + sk.unlockStars + '★ or ' + sk.cost + ' 🪙 to unlock!'); return; }
          showToast('Unlocked ' + sk.name + '!');
        }
        profile.boardSkin = sk.id;
        F.saveProfile(profile);
        applyAppearance();
        renderSettings();
        syncCurrencyUI();
        snd.select();
      });
      skinGrid.appendChild(btn);
    });

    const pGrid = $('piecePicker');
    pGrid.innerHTML = '';
    F.PIECE_STYLES.forEach((st) => {
      const owned = profile.unlockedPieces.indexOf(st.id) !== -1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'skin-card' + (profile.pieceStyle === st.id ? ' active' : '') + (owned ? '' : ' locked');
      btn.innerHTML = '<span class="skin-meta"><strong>' + st.name + '</strong><small>' +
        (owned ? (profile.pieceStyle === st.id ? 'Equipped' : st.desc) : (st.unlockStars + '★ or ' + st.cost + ' 🪙')) + '</small></span>';
      btn.addEventListener('click', () => {
        if (!owned) {
          if (!F.unlockPieceStyle(profile, st.id)) { snd.error(); showToast('Need ' + st.unlockStars + '★ or ' + st.cost + ' 🪙 to unlock!'); return; }
          showToast('Unlocked ' + st.name + '!');
        }
        profile.pieceStyle = st.id;
        F.saveProfile(profile);
        applyAppearance();
        renderSettings();
        syncCurrencyUI();
        snd.select();
      });
      pGrid.appendChild(btn);
    });

    $('toggleSound').checked = !!profile.soundOn;
    $('toggleMusic').checked = !!profile.musicOn;
    $('toggleHaptics').checked = !!profile.hapticsOn;
    $('toggleEvalBar').checked = !!profile.evalBarOn;

    $('pElo').textContent = String(profile.elo);
    $('pRecord').textContent = profile.wins + '-' + profile.losses + '-' + profile.draws;
    $('pStreak').textContent = String(profile.streak);
    $('pBest').textContent = String(profile.bestStreak);
    $('pCaptures').textContent = String(profile.captures);
    $('pPuzzles').textContent = profile.solvedPuzzles.length + '/' + F.PUZZLES.length;

    $('achCount').textContent = profile.achievements.length + '/' + F.ACHIEVEMENTS.length;
    const ach = $('achGrid');
    ach.innerHTML = '';
    F.ACHIEVEMENTS.forEach((a) => {
      const ok = profile.achievements.indexOf(a.id) !== -1;
      const div = document.createElement('div');
      div.className = 'ach-item' + (ok ? ' unlocked' : '');
      div.innerHTML = '<span class="ach-icon">' + a.icon + '</span><div class="ach-text"><strong>' + a.title + '</strong><span>' + a.desc + '</span></div>';
      ach.appendChild(div);
    });
  }

  /* ==================== DAILY REWARDS & HINT SHOP ==================== */
  function openRewardsModal() {
    syncCurrencyUI();
    const grid = $('dailyGrid');
    grid.innerHTML = '';
    const claimable = F.canClaimDaily(profile);
    const nextDay = claimable ? ((profile.dailyStreak % 7) + 1) : -1;
    F.DAILY_REWARDS.forEach((r) => {
      const div = document.createElement('div');
      const claimed = !claimable && r.day <= profile.dailyStreak;
      const isToday = claimable && r.day === nextDay;
      div.className = 'daily-cell' + (claimed ? ' claimed' : '') + (isToday ? ' today' : '');
      div.innerHTML = '<strong>Day ' + r.day + '</strong><span>+' + r.coins + ' 🪙<br>+' + r.hints + ' 💡</span>';
      grid.appendChild(div);
    });
    const claimBtn = $('claimDailyBtn');
    claimBtn.disabled = !claimable;
    claimBtn.textContent = claimable ? 'Claim Day ' + nextDay + ' Reward' : 'Come back tomorrow!';
    $('buyHintBtn').disabled = profile.coins < F.HINT_COST_COINS;
    $('rewardsModal').hidden = false;
  }

  /* ==================== FIRST-TIME QUICK TOUR ==================== */
  const TOUR_STEPS = [
    { icon: '◐', title: 'Welcome to Bloodline Checkers', body: 'Handcrafted by ICON Studios with real walnut & marble tabletop art, Dark & Light modes, and crisp 3D pieces.' },
    { icon: '⚔', title: 'Three Play Classes', body: 'Pick Classic (pure rules), Blood Moon (Shield & Eclipse altar powers), or Blitz (fast 45s clock) right on the Home screen.' },
    { icon: '💡', title: 'Hints Are Earned, Not Unlimited', body: 'You start with 3 Hint Tokens and 120 Coins. Earn more from Daily Rewards, Campaign Level stars, and Puzzles — or buy hints for 50 Coins.' },
    { icon: '⇄', title: 'Play Offline & Online Anywhere', body: 'Conquer 8 AI boss levels offline, or share a 6-character room code to duel friends live. Toggle Dark or Light Mode anytime in Settings!' },
  ];
  let tourIdx = 0;
  function renderTourStep() {
    const s = TOUR_STEPS[tourIdx];
    $('tourIcon').textContent = s.icon;
    $('tourTitle').textContent = s.title;
    $('tourBody').textContent = s.body;
    $('tourNextBtn').textContent = tourIdx === TOUR_STEPS.length - 1 ? 'Let’s Play!' : 'Next →';
    $('tourDots').innerHTML = TOUR_STEPS.map((_, i) => '<i class="' + (i === tourIdx ? 'active' : '') + '"></i>').join('');
    $('tourModal').hidden = false;
  }
  function closeTour() {
    profile.tourDone = true;
    F.saveProfile(profile);
    $('tourModal').hidden = true;
  }

  /* ==================== BOARD FX & HELPERS ==================== */
  function squareCenterPct(idx) {
    return { x: ((viewCol(idx & 7) + 0.5) / 8) * 100, y: ((viewRow(idx >> 3) + 0.5) / 8) * 100 };
  }
  function spawnRing(idx, color) {
    const p = squareCenterPct(idx);
    const el = document.createElement('div');
    el.className = 'fx-ring'; el.style.left = p.x + '%'; el.style.top = p.y + '%';
    if (color) el.style.borderColor = color;
    fxLayer.appendChild(el); setTimeout(() => el.remove(), 460);
  }
  function spawnFloat(idx, text, color) {
    const p = squareCenterPct(idx);
    const el = document.createElement('div');
    el.className = 'fx-float'; el.textContent = text;
    el.style.left = Math.max(15, Math.min(85, p.x)) + '%'; el.style.top = Math.max(10, Math.min(90, p.y)) + '%';
    if (color) el.style.color = color;
    fxLayer.appendChild(el); setTimeout(() => el.remove(), 960);
  }
  function shakeBoard() {
    boardFrame.classList.remove('shake'); void boardFrame.offsetWidth;
    boardFrame.classList.add('shake'); setTimeout(() => boardFrame.classList.remove('shake'), 300);
  }

  /* ==================== GAME ENGINE INTEGRATION ==================== */
  function resetRepetition() {
    quietHalfMoves = 0;
    positionCounts = new Map();
    positionCounts.set(E.positionKey(board, turn), 1);
  }
  function trackRepetitionAfterMove(hadCapOrMan) {
    if (hadCapOrMan) { quietHalfMoves = 0; positionCounts = new Map(); }
    else quietHalfMoves++;
    const k = E.positionKey(board, E.opponent(turn));
    const c = (positionCounts.get(k) || 0) + 1;
    positionCounts.set(k, c);
    return c;
  }

  function isMyTurn() {
    if (winner || busy) return false;
    if (mode === 'puzzle') return !puzzleSolvedNow && turn === RED;
    if (mode === 'ai' || mode === 'campaign') return turn === RED;
    if (mode === 'local') return true;
    if (mode === 'online') return netState.connected && turn === mySide;
    return false;
  }

  function buildBoardDOM() {
    boardEl.innerHTML = '';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = viewRow(vr), c = viewCol(vc), i = r * 8 + c;
        const dark = ((r + c) & 1) === 1;
        const sq = document.createElement('div');
        sq.className = 'square ' + (dark ? 'dark playable' : 'light');
        if (dark && ruleset === 'bloodmoon' && ALTARS.indexOf(i) !== -1 && mode !== 'puzzle') sq.classList.add('altar');
        sq.dataset.square = String(i);
        sq.setAttribute('role', 'button');
        sq.setAttribute('aria-label', sqName(i));
        boardEl.appendChild(sq);
      }
    }
    const layer = document.createElement('div');
    layer.className = 'pieces-layer'; layer.id = 'piecesLayer';
    boardEl.appendChild(layer);

    const left = document.querySelector('.coords-left');
    const bottom = document.querySelector('.coords-bottom');
    left.innerHTML = ''; bottom.innerHTML = '';
    for (let vr = 0; vr < 8; vr++) { const s = document.createElement('span'); s.textContent = String(8 - viewRow(vr)); left.appendChild(s); }
    for (let vc = 0; vc < 8; vc++) { const s = document.createElement('span'); s.textContent = String.fromCharCode(97 + viewCol(vc)); bottom.appendChild(s); }
  }

  function squareEl(i) { return boardEl.querySelector('.square[data-square="' + i + '"]'); }
  function piecesLayer() { return $('piecesLayer'); }
  function posTransform(pos) { return 'translate(' + viewCol(pos & 7) * 100 + '%,' + viewRow(pos >> 3) * 100 + '%)'; }

  function makePieceEl(pos, side, king, id) {
    const el = document.createElement('div');
    el.className = 'piece ' + (side === RED ? 'red' : 'ivory');
    el.style.transform = posTransform(pos);
    const disc = document.createElement('div');
    disc.className = 'disc';
    if (king) disc.innerHTML = '<span class="crown">♛</span>';
    el.appendChild(disc);
    piecesLayer().appendChild(el);
    pieces.set(id, { el, pos, side, king, id });
    return el;
  }

  function rebuildPieces() {
    nextPieceId = 1;
    pieces = new Map();
    const layer = piecesLayer();
    if (!layer) return;
    layer.innerHTML = '';
    for (let i = 0; i < 64; i++) {
      if (board[i]) makePieceEl(i, E.sideOf(board[i]), E.isKing(board[i]), nextPieceId++);
    }
    applyPieceBadges();
  }

  function applyPieceBadges() {
    for (const p of pieces.values()) {
      const sh = ruleset === 'bloodmoon' && (shields.red === p.pos || shields.ivory === p.pos);
      p.el.classList.toggle('shielded', sh);
      const canE = activeAbility === 'eclipse' && p.side === turn && !p.king &&
        ((turn === RED && (p.pos >> 3) <= 3) || (turn === IVORY && (p.pos >> 3) >= 4));
      p.el.classList.toggle('ability-pick', (activeAbility === 'shield' && p.side === turn) || canE);
    }
  }

  function syncPieces() {
    const needed = new Map();
    for (let i = 0; i < 64; i++) {
      const v = board[i]; if (!v) continue;
      const side = E.sideOf(v), king = E.isKing(v);
      let match = null;
      for (const p of pieces.values()) {
        if (!needed.has(p.id) && p.pos === i && p.side === side && p.king === king) { match = p; break; }
      }
      if (match) needed.set(match.id, match);
      else { const id = nextPieceId++; makePieceEl(i, side, king, id); needed.set(id, pieces.get(id)); }
    }
    for (const [id, p] of Array.from(pieces.entries())) {
      if (!needed.has(id)) { p.el.remove(); pieces.delete(id); }
      else {
        const king = E.isKing(board[p.pos]);
        if (king !== p.king) { p.king = king; p.el.querySelector('.disc').innerHTML = king ? '<span class="crown">♛</span>' : ''; }
        p.el.style.transform = posTransform(p.pos);
      }
    }
    applyPieceBadges();
  }

  function findPieceAt(pos) { for (const p of pieces.values()) if (p.pos === pos) return p; return null; }

  function animateHop(piece, from, to, capIdx, promote) {
    const tok = animToken;
    if (piece) {
      piece.pos = to; piece.el.style.transform = posTransform(to);
      if (promote) {
        piece.king = true; piece.el.querySelector('.disc').innerHTML = '<span class="crown">♛</span>';
        spawnRing(to, '#FFE49E'); spawnFloat(to, 'CROWNED!', '#FFE49E');
      }
    }
    if (capIdx !== null && capIdx !== undefined) {
      spawnRing(capIdx, '#FF9A4D');
      const vic = findPieceAt(capIdx);
      if (vic) { vic.el.classList.add('taken'); pieces.delete(vic.id); setTimeout(() => vic.el.remove(), 340); }
      snd.capture();
    } else snd.move();
    return sleep(250).then(() => tok === animToken);
  }

  /* ==================== DRAG & DROP + TAP ==================== */
  function squareIndexFromPoint(cx, cy) {
    const rect = boardEl.getBoundingClientRect();
    if (cx < rect.left || cx > rect.right || cy < rect.top || cy > rect.bottom) return -1;
    const vc = Math.floor(((cx - rect.left) / rect.width) * 8);
    const vr = Math.floor(((cy - rect.top) / rect.height) * 8);
    if (vc < 0 || vc > 7 || vr < 0 || vr > 7) return -1;
    return viewRow(vr) * 8 + viewCol(vc);
  }

  boardEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!isMyTurn() || activeAbility) return;
    const idx = squareIndexFromPoint(e.clientX, e.clientY);
    if (idx < 0 || !board[idx] || E.sideOf(board[idx]) !== turn) return;
    const legal = chain ? legalCache : E.legalMoves(board, turn, idx, activeShieldedFor(turn));
    if (!legal.length || (chain && idx !== chain.at)) return;
    const piece = findPieceAt(idx);
    if (!piece) return;
    drag = { id: e.pointerId, from: idx, piece, sx: e.clientX, sy: e.clientY, rect: boardEl.getBoundingClientRect(), moved: false };
    try { boardEl.setPointerCapture(e.pointerId); } catch (_) {}
  });

  boardEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) {
      drag.moved = true; selected = drag.from;
      legalCache = chain ? legalCache : E.legalMoves(board, turn, drag.from, activeShieldedFor(turn));
      hintMove = null; drag.piece.el.classList.add('dragging'); renderGame();
    }
    if (drag.moved) {
      const sq = drag.rect.width / 8;
      const fx = ((e.clientX - drag.rect.left - sq / 2) / drag.rect.width) * 800;
      const fy = ((e.clientY - drag.rect.top - sq / 2) / drag.rect.height) * 800;
      drag.piece.el.style.transform = 'translate(' + fx + '%,' + fy + '%)';
    }
  });

  function endDrag(e) {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    try { boardEl.releasePointerCapture(d.id); } catch (_) {}
    d.piece.el.classList.remove('dragging');
    if (d.moved) {
      suppressNextClick = true; setTimeout(() => { suppressNextClick = false; }, 110);
      const drop = squareIndexFromPoint(e.clientX, e.clientY);
      if (drop >= 0 && legalCache.some((m) => m.path[1] === drop)) handleSquareAction(drop);
      else { d.piece.el.style.transform = posTransform(d.piece.pos); renderGame(); }
    }
  }
  boardEl.addEventListener('pointerup', endDrag);
  boardEl.addEventListener('pointercancel', endDrag);
  boardEl.addEventListener('click', (e) => {
    if (suppressNextClick) return;
    const sq = e.target.closest('.square');
    if (sq) handleSquareAction(Number(sq.dataset.square));
  });

  /* ==================== TIMER ==================== */
  function stopTimer() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    $('turnTimer').hidden = true; $('turnTimer').classList.remove('warn');
  }
  function formatTime(s) {
    const n = Math.max(0, Math.ceil(s));
    return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  }
  function startTimer() {
    stopTimer();
    if (!timerSec || winner || mode === 'puzzle' || (mode === 'online' && !netState.connected)) return;
    remainingSec = timerSec;
    const el = $('turnTimer');
    el.hidden = false; el.textContent = formatTime(remainingSec);
    timerHandle = setInterval(() => {
      if (winner || (mode === 'online' && !netState.connected)) { stopTimer(); return; }
      remainingSec--;
      el.textContent = formatTime(remainingSec);
      el.classList.toggle('warn', remainingSec <= 5);
      if (remainingSec <= 5 && remainingSec > 0 && isMyTurn()) snd.tick();
      if (remainingSec <= 0) {
        stopTimer();
        if (mode === 'online' && turn !== mySide) return;
        if (mode === 'online' && net && netState.connected) net.send({ type: 'timeout', side: turn });
        declareWinner(E.opponent(turn), 'timeout', true);
      }
    }, 1000);
  }

  /* ==================== BLOOD MOON ABILITIES ==================== */
  function tryUseAbility(idx) {
    const v = board[idx];
    if (!v || E.sideOf(v) !== turn) { activeAbility = null; renderGame(); return; }
    const bk = bloodKey(turn);
    if (activeAbility === 'shield') {
      if (blood[bk] < 1) { activeAbility = null; renderGame(); return; }
      blood[bk]--; shields[bk] = idx; activeAbility = null;
      snd.shield(); spawnRing(idx, '#78DCFF'); spawnFloat(idx, 'SHIELDED!', '#A8E8FF');
      if (mode === 'online' && net && netState.connected) net.send({ type: 'ability', kind: 'shield', side: turn, idx });
      renderGame(); return;
    }
    if (activeAbility === 'eclipse') {
      const r = idx >> 3;
      const ok = !E.isKing(v) && ((turn === RED && r <= 3) || (turn === IVORY && r >= 4));
      if (!ok) { snd.error(); showToast('Pick a non-King man on the front half.'); return; }
      if (blood[bk] < 3) { activeAbility = null; renderGame(); return; }
      blood[bk] -= 3; board[idx] = turn * 2; activeAbility = null;
      snd.eclipse(); shakeBoard(); spawnRing(idx, '#FF9A4D'); spawnFloat(idx, 'ECLIPSE ♛', '#FFE49E');
      syncPieces();
      if (mode === 'online' && net && netState.connected) net.send({ type: 'ability', kind: 'eclipse', side: turn, idx });
      renderGame();
    }
  }

  /* ==================== RENDER ACTIVE GAME ==================== */
  function renderGame() {
    syncCurrencyUI();
    boardEl.querySelectorAll('.square').forEach((sq) => {
      sq.classList.remove('selected', 'target', 'quiet', 'capture', 'last-from', 'last-to', 'hint-from', 'hint-to');
      const h = sq.querySelector('.hint'); if (h) h.remove();
    });
    for (const p of pieces.values()) p.el.classList.remove('selected');

    if (lastMove) {
      const f = squareEl(lastMove.from), t = squareEl(lastMove.to);
      if (f) f.classList.add('last-from'); if (t) t.classList.add('last-to');
    }
    if (hintMove) {
      const hf = squareEl(hintMove.from), ht = squareEl(hintMove.to);
      if (hf) hf.classList.add('hint-from'); if (ht) ht.classList.add('hint-to');
    }
    if (selected !== null) {
      const s = squareEl(selected); if (s) s.classList.add('selected');
      const p = findPieceAt(selected); if (p) p.el.classList.add('selected');
      const dests = new Map();
      for (const m of legalCache) dests.set(m.path[1], m.captures.length > 0 ? 'capture' : 'quiet');
      for (const [d, kind] of dests) {
        const sq = squareEl(d); if (!sq) continue;
        sq.classList.add('target', kind);
        const dot = document.createElement('span'); dot.className = 'hint ' + kind; sq.appendChild(dot);
      }
    }

    // Header info
    const clsName = ruleset === 'bloodmoon' ? 'Blood Moon' : (timerSec > 0 ? 'Blitz' : 'Classic');
    const cLvl = mode === 'campaign' ? F.CAMPAIGN_LEVELS.find((l) => l.id === campaignLevelId) : null;
    $('gameModeTitle').textContent = mode === 'puzzle'
      ? ('Puzzle #' + (puzzleIdx + 1))
      : (mode === 'campaign' && cLvl
        ? ('LVL ' + cLvl.id + ' · ' + cLvl.name)
        : (clsName + ' · ' + (mode === 'online' ? 'Online' : (mode === 'local' ? '2 Players' : level.toUpperCase()))));

    let st = '';
    if (winner === DRAW) st = 'Draw — ' + winReason;
    else if (winner) st = sideName(winner) + ' won!';
    else if (mode === 'puzzle') st = puzzleSolvedNow ? 'Solved!' : 'Find the best move';
    else if (mode === 'online' && !netState.connected) st = 'Waiting for opponent…';
    else if (busy && (mode === 'ai' || mode === 'campaign') && turn === IVORY) st = 'Thinking…';
    else if (busy) st = 'Moving…';
    else st = isMyTurn() ? 'Your turn' : (mode === 'online' ? oppName + '’s turn' : 'Opponent’s turn');
    $('statusText').textContent = st;

    const mustCap = !winner && !busy && isMyTurn() && E.legalMoves(board, turn, undefined, activeShieldedFor(turn)).some((m) => m.captures.length > 0);
    $('forcedBadge').hidden = !mustCap;

    // Player strips
    $('oppAvatar').textContent = mode === 'campaign' && cLvl ? cLvl.avatar : (mode === 'online' ? '🌐' : (mode === 'local' ? '2P' : '🤖'));
    $('oppNameText').textContent = mode === 'campaign' && cLvl ? (cLvl.name + ' · ' + cLvl.title) : (mode === 'online' ? oppName : (mode === 'local' ? 'Player 2' : (mode === 'puzzle' ? 'Puzzle Target' : 'AI (' + level + ')')));
    $('selfNameText').textContent = profile.name || 'You';
    const myTurnNow = !winner && isMyTurn();
    $('selfTurnInd').classList.toggle('active', myTurnNow);
    $('oppTurnInd').classList.toggle('active', !winner && !myTurnNow && mode !== 'puzzle');

    const fillTray = (id, arr) => {
      const el = $(id); el.innerHTML = '';
      arr.slice(-12).forEach((v) => {
        const s = document.createElement('span');
        s.className = 'mini ' + (E.sideOf(v) === RED ? 'red' : 'ivory');
        if (E.isKing(v)) s.textContent = '♛';
        el.appendChild(s);
      });
    };
    const iAmRed = (mode !== 'online') || mySide === RED;
    fillTray('selfCapturedTray', iAmRed ? capturedByRed : capturedByIvory);
    fillTray('oppCapturedTray', iAmRed ? capturedByIvory : capturedByRed);

    // Eval bar
    const showEval = profile.evalBarOn && mode !== 'puzzle';
    $('evalWrap').hidden = !showEval;
    if (showEval) {
      const raw = E.quickEval(board, turn);
      $('evalRedFill').style.width = Math.max(5, Math.min(95, 50 + Math.tanh(raw / 320) * 45)).toFixed(1) + '%';
      $('evalLabel').textContent = Math.abs(raw) < 12 ? 'Even' : ((raw > 0 ? 'P +' : 'O +') + (Math.abs(raw) / 100).toFixed(1));
    }

    // Blood Moon bar
    const showBlood = ruleset === 'bloodmoon' && mode !== 'puzzle';
    $('bloodBar').hidden = !showBlood;
    if (showBlood) {
      const activeS = mode === 'online' ? mySide : (mode === 'local' ? turn : RED);
      const ch = blood[bloodKey(activeS)];
      $('bloodPips').querySelectorAll('.pip').forEach((p, i) => p.classList.toggle('full', i < ch));
      const canA = isMyTurn() && !chain;
      $('abilityShieldBtn').disabled = !canA || ch < 1;
      $('abilityEclipseBtn').disabled = !canA || ch < 3;
      $('abilityShieldBtn').classList.toggle('active', activeAbility === 'shield');
      $('abilityEclipseBtn').classList.toggle('active', activeAbility === 'eclipse');
      $('bloodStatusText').textContent = activeAbility === 'shield' ? 'Tap a piece to shield' : (activeAbility === 'eclipse' ? 'Tap a front-half man!' : ch + '/3 Blood');
    }

    // Puzzle strip
    $('puzzleStrip').hidden = mode !== 'puzzle';
    if (mode === 'puzzle') {
      const p = F.PUZZLES[puzzleIdx];
      $('puzzleTitle').textContent = p.title;
      $('puzzleGoal').textContent = puzzleSolvedNow ? ('Solved! ' + p.solutionLabel) : p.goal;
      $('puzzleNextBtn').hidden = !puzzleSolvedNow;
    }

    // Dock states
    $('undoBtn').disabled = mode === 'online' || mode === 'puzzle' || busy || !undoStack.length || winner !== 0;
    $('hintBtn').disabled = mode === 'online' || busy || winner !== 0 || (mode === 'puzzle' && puzzleSolvedNow);
    $('chatToggleBtn').hidden = mode !== 'online' || !netState.connected;
    $('resignBtn').disabled = mode === 'puzzle' || winner !== 0 || busy || (mode === 'online' && !netState.connected);
    $('newBtnLbl').textContent = mode === 'puzzle' ? 'Retry' : (winner ? 'Again' : 'New');

    applyPieceBadges();
    renderWinnerUI(false);
    if (mode !== 'online' && mode !== 'puzzle') saveMatch();
  }

  /* ==================== WINNER / DRAW MODAL ==================== */
  function spawnConfetti() {
    const layer = $('confettiLayer'); layer.innerHTML = '';
    const pal = ['#7B2FF7', '#FF5E00', '#FF9900', '#F7F6F9', '#38D399'];
    for (let i = 0; i < 36; i++) {
      const sp = document.createElement('span');
      sp.className = 'confetti-piece';
      sp.style.left = (Math.random() * 100).toFixed(1) + '%';
      sp.style.background = pal[i % pal.length];
      sp.style.animationDuration = (1.5 + Math.random() * 1.4).toFixed(2) + 's';
      sp.style.animationDelay = (Math.random() * 0.4).toFixed(2) + 's';
      layer.appendChild(sp);
    }
  }

  function renderWinnerUI(celebrate) {
    const hasEnd = winner === RED || winner === IVORY || winner === DRAW;
    $('winnerBanner').hidden = !hasEnd;
    if (!hasEnd) { $('winnerModal').hidden = true; return; }

    const isDraw = winner === DRAW;
    const iWon = !isDraw && (mode === 'local' ? true : winner === (mode === 'online' ? mySide : RED));
    const title = isDraw ? 'Match Drawn!' : (mode === 'local' ? sideName(winner) + ' Won!' : (iWon ? 'Victory!' : 'Defeat'));
    const reason = isDraw
      ? (winReason === 'repetition' ? '3-fold repetition' : '40-move rule')
      : (winReason === 'resign' ? 'By resignation' : (winReason === 'timeout' ? 'Time expired' : (winReason === 'no-moves' ? 'No legal moves left' : 'All pieces captured')));

    $('winnerBannerTitle').textContent = title;
    $('winnerBannerSub').textContent = reason;
    $('winnerEmblem').textContent = isDraw ? '½' : (iWon ? '♛' : '♟');
    $('winnerEyebrow').textContent = mode === 'campaign' ? ('Level ' + campaignLevelId) : 'Match Over';
    $('winnerTitle').textContent = title;
    $('winnerSubtitle').textContent = iWon ? 'You claimed the board!' : (isDraw ? 'Evenly matched under pressure.' : 'Study the moves and strike back.');
    $('winnerReason').textContent = reason;

    const counts = E.countPieces(board);
    const myLeft = (mode === 'online' && mySide === IVORY) ? counts.ivory : counts.red;
    const opLeft = (mode === 'online' && mySide === IVORY) ? counts.red : counts.ivory;
    $('statMoves').textContent = String(history.length);
    $('statRed').textContent = String(myLeft);
    $('statIvory').textContent = String(opLeft);

    const starsRow = $('winnerStarsRow');
    if (mode === 'campaign' && iWon && lastMatchRewards && lastMatchRewards.starsEarned > 0) {
      starsRow.hidden = false;
      starsRow.innerHTML = [1, 2, 3].map((n) => '<span class="' + (n <= lastMatchRewards.starsEarned ? 'lit' : '') + '">★</span>').join('');
    } else starsRow.hidden = true;

    const rRow = $('rewardsRow');
    if (lastMatchRewards && mode !== 'local') {
      rRow.hidden = false;
      const eEl = $('rewardElo');
      eEl.textContent = (lastMatchRewards.deltaElo >= 0 ? '+' : '') + lastMatchRewards.deltaElo + ' ELO';
      eEl.classList.toggle('neg', lastMatchRewards.deltaElo < 0);
      $('rewardCoins').textContent = '+' + lastMatchRewards.coinsEarned + ' 🪙';
      const hEl = $('rewardHints');
      hEl.hidden = !(lastMatchRewards.hintsEarned > 0);
      hEl.textContent = '+' + lastMatchRewards.hintsEarned + ' 💡';
    } else rRow.hidden = true;

    const pa = $('playAgainBtn');
    if (mode === 'campaign' && iWon && campaignLevelId < F.CAMPAIGN_LEVELS.length) pa.textContent = 'Next Level →';
    else if (mode === 'online') pa.textContent = rematchRequestedByOpp ? 'Accept Rematch' : (rematchRequestedByMe ? 'Waiting…' : 'Rematch');
    else pa.textContent = 'Play Again';
    pa.disabled = (mode === 'online' && (!netState.connected || rematchRequestedByMe));

    if (celebrate) spawnConfetti();
    $('winnerModal').hidden = winnerDismissed;
  }

  /* ==================== TURN, MOVE & AI LOGIC ==================== */
  function pushUndo() {
    if (mode === 'online' || mode === 'puzzle') return;
    undoStack.push({
      board: Array.from(board), turn, lastMove, history: history.slice(),
      capturedByRed: capturedByRed.slice(), capturedByIvory: capturedByIvory.slice(),
      blood: Object.assign({}, blood), shields: Object.assign({}, shields),
      quietHalfMoves, positionCounts: Array.from(positionCounts.entries()),
    });
    if (undoStack.length > 40) undoStack.shift();
  }

  function declareWinner(w, reason, playAudio) {
    stopTimer();
    winner = w; winReason = reason; winnerDismissed = false;
    selected = null; chain = null; legalCache = []; hintMove = null; activeAbility = null; busy = false;
    lastMatchRewards = null;

    if (playAudio) {
      const iWon = w !== DRAW && (mode === 'local' ? true : w === (mode === 'online' ? mySide : RED));
      if (w === DRAW) snd.draw(); else if (iWon) snd.win(); else snd.lose();
      if (mode !== 'local' && mode !== 'puzzle') {
        const outcome = w === DRAW ? 'draw' : (iWon ? 'win' : 'loss');
        const c = E.countPieces(board);
        const myLeft = (mode === 'online' && mySide === IVORY) ? c.ivory : c.red;
        lastMatchRewards = F.recordMatchResult(profile, {
          outcome, mode, level, playClass, remainingPieces: myLeft,
          plies: history.length, campaignLevelId,
        });
        showAchievementToasts(lastMatchRewards.unlocked);
      }
    }
    syncCurrencyUI();
    renderGame();
    renderWinnerUI(true);
  }

  function checkWinner(repCount) {
    const c = E.countPieces(board);
    const nextSide = E.opponent(turn);
    if (c.ivory === 0) { declareWinner(RED, 'captured', true); return true; }
    if (c.red === 0) { declareWinner(IVORY, 'captured', true); return true; }
    if (!E.legalMoves(board, nextSide, undefined, activeShieldedFor(nextSide)).length) {
      declareWinner(E.opponent(nextSide), 'no-moves', true); return true;
    }
    if (mode !== 'puzzle') {
      if (quietHalfMoves >= 80) { declareWinner(DRAW, 'forty-move', true); return true; }
      if (repCount >= 3) { declareWinner(DRAW, 'repetition', true); return true; }
    }
    return false;
  }

  function finishMove(move, isRemote) {
    const piece = board[move.from];
    const mover = E.sideOf(piece);
    const hadCapOrMan = move.captures.length > 0 || !E.isKing(piece);
    for (const cap of move.captures) {
      if (!board[cap]) continue;
      if (mover === RED) capturedByRed.push(board[cap]); else capturedByIvory.push(board[cap]);
    }
    board = E.applyMove(board, move);
    lastMove = { from: move.from, to: move.to };
    hintMove = null;
    shields[bloodKey(E.opponent(mover))] = -1;

    if (ruleset === 'bloodmoon' && mode !== 'puzzle' && ALTARS.indexOf(move.to) !== -1) {
      const bk = bloodKey(mover);
      if (blood[bk] < 3) { blood[bk]++; snd.blood(); spawnFloat(move.to, '+1 BLOOD', '#FF9A4D'); }
    }
    if (!isRemote && mode !== 'puzzle' && (mode === 'local' || mover === (mode === 'online' ? mySide : RED))) {
      showAchievementToasts(F.recordMoveStats(profile, move.captures.length, move.promote));
    }
    if (move.captures.length >= 2) {
      shakeBoard();
      spawnFloat(move.to, move.captures.length >= 3 ? 'TRIPLE ×' + move.captures.length : 'DOUBLE ×2', '#FF9A4D');
    }
    history.push({ side: mover, text: coordText(move.from, move.to, move.captures.length > 0) + (move.promote ? ' ♛' : ''), move });
    if (move.promote) snd.promote();
    selected = null; chain = null; legalCache = [];
    return trackRepetitionAfterMove(hadCapOrMan);
  }

  function doLocalMove(move, startHop, movingPiece, isRemote) {
    if (!isRemote) pushUndo();
    busy = true; chain = null; selected = null; legalCache = []; activeAbility = null; hintMove = null;
    renderGame();
    const fromHop = startHop || 0;
    const piece = movingPiece || findPieceAt(move.path[fromHop]);
    const tok = ++animToken;
    (async () => {
      for (let i = fromHop; i < move.path.length - 1; i++) {
        const cap = i < move.captures.length ? move.captures[i] : null;
        const ok = await animateHop(piece, move.path[i], move.path[i + 1], cap, i === move.path.length - 2 && move.promote);
        if (!ok || tok !== animToken) return;
      }
      const mover = E.sideOf(board[move.from]);
      const rep = finishMove(move, isRemote);
      syncPieces(); busy = false;

      if (mode === 'puzzle') {
        const p = F.PUZZLES[puzzleIdx];
        if (move.path.join(',') === p.solutionPath.join(',')) {
          puzzleSolvedNow = true; snd.win(); spawnFloat(move.to, 'SOLVED! ★', '#38D399');
          const res = F.recordPuzzleSolved(profile, p.id);
          if (res.coinsEarned) showToast('Solved! +' + res.coinsEarned + ' 🪙');
          showAchievementToasts(res.unlocked);
          syncCurrencyUI(); renderGame();
        } else {
          snd.error(); shakeBoard(); spawnFloat(move.to, 'TRY AGAIN', '#FF5266');
          setTimeout(() => { if (mode === 'puzzle' && !puzzleSolvedNow) startPuzzle(puzzleIdx); }, 650);
        }
        return;
      }
      if (mode === 'online' && !isRemote && net && netState.connected) net.send({ type: 'move', move });
      if (checkWinner(rep)) return;
      turn = E.opponent(mover); startTimer(); renderGame();
      if ((mode === 'ai' || mode === 'campaign') && turn === IVORY) requestWorker('move', IVORY, level);
    })();
  }

  function isPromotionLanding(val, dest) {
    return !E.isKing(val) && ((E.sideOf(val) === RED && (dest >> 3) === 0) || (E.sideOf(val) === IVORY && (dest >> 3) === 7));
  }

  function handleSquareAction(idx) {
    if (!isMyTurn() || idx < 0) return;
    if (activeAbility) { tryUseAbility(idx); return; }
    const side = turn, shielded = activeShieldedFor(side), v = board[idx];

    if (chain) {
      if (!legalCache.some((m) => m.path[1] === idx)) return;
      const from = chain.at, cap = (from + idx) / 2, mv = chain.board[from];
      const prom = isPromotionLanding(mv, idx);
      chain.captured.push(cap); chain.path.push(idx);
      chain.board[idx] = prom ? side * 2 : mv; chain.board[from] = 0; chain.board[cap] = 0; chain.at = idx;
      busy = true; const tok = ++animToken;
      animateHop(findPieceAt(from), from, idx, cap, prom).then((ok) => {
        if (!ok || tok !== animToken) return;
        busy = false;
        const more = prom ? [] : E.legalMoves(chain.board, side, idx, shielded).filter((m) => m.captures.length > 0);
        if (more.length) { selected = idx; legalCache = more; renderGame(); }
        else doLocalMove({ from: chain.from, to: idx, path: chain.path.slice(), captures: chain.captured.slice(), promote: prom || (E.isKing(chain.board[idx]) && !E.isKing(board[chain.from])) }, chain.path.length - 1, findPieceAt(chain.at), false);
      });
      return;
    }

    const fromHere = E.legalMoves(board, side, undefined, shielded).filter((m) => m.from === idx);
    if (selected !== null) {
      const m = legalCache.find((x) => x.path[1] === idx);
      if (m) {
        if (m.captures.length) {
          const cap = (selected + idx) / 2, mv = board[selected], prom = isPromotionLanding(mv, idx);
          const vb = board.slice(); vb[selected] = 0; vb[cap] = 0; vb[idx] = prom ? side * 2 : mv;
          const more = prom ? [] : E.legalMoves(vb, side, idx, shielded).filter((x) => x.captures.length > 0);
          if (more.length) {
            chain = { board: vb, from: selected, at: idx, path: [selected, idx], captured: [cap] };
            selected = idx; legalCache = more; busy = true; const tok = ++animToken;
            animateHop(findPieceAt(chain.path[0]), chain.path[0], idx, cap, false).then((ok) => {
              if (!ok || tok !== animToken) return; busy = false; renderGame();
            });
          } else doLocalMove({ from: selected, to: idx, path: [selected, idx], captures: [cap], promote: prom }, 0, null, false);
          return;
        }
        doLocalMove(m, 0, null, false); return;
      }
    }
    if (v && E.sideOf(v) === side && fromHere.length) { selected = idx; legalCache = fromHere; hintMove = null; snd.select(); renderGame(); }
    else { selected = null; legalCache = []; renderGame(); }
  }

  /* ==================== WEB WORKER AI & EARNED HINTS ==================== */
  let worker = null, workerBroken = false;
  function ensureWorker() {
    if (worker || workerBroken) return worker;
    try {
      worker = new Worker('worker.js');
      worker.onmessage = (e) => {
        const msg = e.data;
        if (msg.id !== requestId || !pendingRequest) return;
        const action = pendingRequest.action; pendingRequest = null;
        if (!msg.ok || !msg.result || !msg.result.move) return;
        if (action === 'hint') {
          hintMove = msg.result.move; selected = hintMove.from;
          legalCache = E.legalMoves(board, turn, hintMove.from, activeShieldedFor(turn));
          snd.select(); renderGame();
        } else playAIMove(msg.result.move);
      };
      worker.onerror = () => { workerBroken = true; worker = null; };
    } catch (_) { workerBroken = true; }
    return worker;
  }

  function requestWorker(action, side, searchLevel) {
    const id = ++requestId;
    const opts = { shielded: activeShieldedFor(side), altarsBonus: ruleset === 'bloodmoon' };
    const w = ensureWorker();
    if (w) { pendingRequest = { id, action }; w.postMessage({ id, action, board: Array.from(board), side, level: searchLevel, opts }); }
    else setTimeout(() => {
      if (id !== requestId || winner) return;
      const r = E.bestMove(new Int8Array(board), side, searchLevel, opts);
      if (r && r.move) { if (action === 'hint') { hintMove = r.move; selected = hintMove.from; legalCache = E.legalMoves(board, turn, hintMove.from, opts.shielded); renderGame(); } else playAIMove(r.move); }
    }, 40);
  }

  function playAIMove(move) {
    if (!move || winner || turn !== IVORY) return;
    busy = true; renderGame();
    const piece = findPieceAt(move.from), tok = ++animToken;
    (async () => {
      for (let i = 0; i < move.path.length - 1; i++) {
        const cap = i < move.captures.length ? move.captures[i] : null;
        const ok = await animateHop(piece, move.path[i], move.path[i + 1], cap, i === move.path.length - 2 && move.promote);
        if (!ok || tok !== animToken) return;
      }
      const rep = finishMove(move, true);
      syncPieces(); busy = false;
      if (checkWinner(rep)) return;
      turn = RED; startTimer(); renderGame();
    })();
  }

  function useEarnedHint() {
    if (!isMyTurn() || winner) return;
    if (!F.consumeHint(profile)) {
      snd.error();
      showToast('Out of Hint Tokens — claim Daily Reward or buy for 50 🪙');
      openRewardsModal();
      return;
    }
    syncCurrencyUI();
    if (mode === 'puzzle') {
      const p = F.PUZZLES[puzzleIdx];
      hintMove = { from: p.solutionPath[0], to: p.solutionPath[1] };
      showToast('Hint (-1 💡): ' + p.hint, 3200);
      snd.select(); renderGame();
    } else {
      showToast('Using 1 Hint Token…', 1500);
      requestWorker('hint', turn, 'hint');
    }
  }

  /* ==================== ONLINE MULTIPLAYER ==================== */
  function renderOnlineUI() {
    const sw = $('onlineClassSwitch');
    sw.innerHTML = '';
    F.PLAY_CLASSES.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = playClass === c.id ? 'active' : '';
      b.textContent = c.name;
      b.addEventListener('click', () => {
        playClass = c.id;
        ruleset = c.id === 'bloodmoon' ? 'bloodmoon' : 'classic';
        timerSec = c.timer || 0;
        snd.select();
        renderOnlineUI();
      });
      sw.appendChild(b);
    });

    const s = netState.state;
    $('onlineStatusRow').className = 'online-status ' + s;
    const msg = {
      idle: 'Create a room or join with a friend’s code.',
      creating: 'Creating room…',
      waiting: 'Room ready! Share the code or link.',
      connecting: 'Joining room ' + netState.code + '…',
      reconnecting: netState.error || 'Reconnecting…',
      connected: 'Connected vs ' + oppName + ' · You: ' + sideName(mySide),
      disconnected: netState.error || 'Opponent disconnected.',
      error: 'Connection failed.',
    }[s] || '';
    $('onlineStatusText').textContent = msg;
    $('onlinePing').hidden = !(netState.connected && typeof netState.ping === 'number');
    if (!$('onlinePing').hidden) $('onlinePing').textContent = netState.ping + 'ms';

    const inRoom = s !== 'idle' && s !== 'error';
    $('onlineLobby').hidden = inRoom;
    $('onlineRoomBox').hidden = !inRoom;
    $('roomCodeDisplay').textContent = netState.code || '------';
    $('inviteLinkInput').value = netState.shareUrl || '';
    $('shareLinkBtn').hidden = !(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    $('reconnectBtn').hidden = !(s === 'disconnected' || s === 'error');
    $('returnToMatchBtn').hidden = !netState.connected;
    $('rematchPrompt').hidden = !(rematchRequestedByOpp && winner !== 0);
    $('onlineError').hidden = !(netState.error && (s === 'error' || s === 'disconnected'));
    if (!$('onlineError').hidden) $('onlineError').textContent = netState.error;
  }

  function appendChat(sender, text, isMe) {
    const div = document.createElement('div');
    div.className = 'chat-msg' + (isMe ? ' me' : '');
    div.innerHTML = '<strong>' + escapeHtml(sender) + ':</strong> ' + escapeHtml(text);
    const log = $('chatLog'); log.appendChild(div); log.scrollTop = log.scrollHeight;
    if (!isMe) {
      $('chatUnread').hidden = false;
      chatPop.textContent = sender + ': ' + text; chatPop.hidden = false;
      clearTimeout(chatPopTimer); chatPopTimer = setTimeout(() => { chatPop.hidden = true; }, 3200);
      snd.notify();
    }
  }

  function serializeState() {
    return { board: Array.from(board), turn, winner, winReason, lastMove, history, capturedByRed, capturedByIvory, blood, shields, ruleset, timerSec, hostSide: hostStartsAs, quietHalfMoves };
  }

  function applySerializedState(s) {
    if (!s || !Array.isArray(s.board) || s.board.length !== 64) return;
    animToken++; requestId++; pendingRequest = null; busy = false;
    board = new Int8Array(s.board); turn = s.turn === IVORY ? IVORY : RED;
    winner = s.winner || 0; winReason = s.winReason || ''; winnerDismissed = false;
    lastMove = s.lastMove || null; history = s.history || [];
    capturedByRed = s.capturedByRed || []; capturedByIvory = s.capturedByIvory || [];
    blood = s.blood || { red: 0, ivory: 0 }; shields = s.shields || { red: -1, ivory: -1 };
    if (s.ruleset) { ruleset = s.ruleset; playClass = s.ruleset === 'bloodmoon' ? 'bloodmoon' : (s.timerSec > 0 ? 'blitz' : 'classic'); }
    if (typeof s.timerSec === 'number') timerSec = s.timerSec;
    if (typeof s.hostSide === 'number' && netState.role === 'guest') { mySide = E.opponent(s.hostSide); flipped = (mySide === IVORY); }
    quietHalfMoves = s.quietHalfMoves || 0;
    selected = null; chain = null; legalCache = []; hintMove = null; activeAbility = null; undoStack = [];
    resetRepetition(); buildBoardDOM(); rebuildPieces(); startTimer(); renderGame();
  }

  function bindOnline() {
    if (!net) return;
    net.on('status', (st) => {
      const was = netState.connected;
      netState = st;
      if (st.state === 'waiting') { hostStartsAs = RED; mySide = RED; flipped = false; }
      else if (st.state === 'connecting') { mySide = IVORY; flipped = true; }
      else if (st.state === 'connected' && !was) {
        snd.notify();
        net.send({ type: 'hello', name: profile.name || 'Player' });
        mode = 'online';
        if (st.role === 'host') {
          mySide = hostStartsAs; flipped = (mySide === IVORY);
          if (history.length > 0 && !winner) net.send({ type: 'state_sync', state: serializeState() });
          else { resetBoardState(); net.send({ type: 'start', state: serializeState() }); }
        }
        showView('game');
        showToast('Online match live!');
      } else if (st.state === 'disconnected' && was) { stopTimer(); showToast('Opponent disconnected.'); }
      if (activeView === 'online') renderOnlineUI();
      if (activeView === 'game') renderGame();
    });
    net.on('message', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'hello' && msg.name) { oppName = String(msg.name).slice(0, 18); renderGame(); renderOnlineUI(); }
      else if (msg.type === 'chat' && msg.text) appendChat(String(msg.name || oppName).slice(0, 18), String(msg.text).slice(0, 100), false);
      else if (msg.type === 'start' || msg.type === 'state_sync') { applySerializedState(msg.state); rematchRequestedByMe = false; rematchRequestedByOpp = false; showView('game'); }
      else if (msg.type === 'move' && !winner && turn !== mySide) {
        const key = (msg.move && msg.move.path || []).join(',');
        const m = E.legalMoves(board, turn, undefined, activeShieldedFor(turn)).find((x) => x.path.join(',') === key);
        if (m) doLocalMove(m, 0, null, true);
        else net.send(netState.role === 'guest' ? { type: 'sync_request' } : { type: 'state_sync', state: serializeState() });
      } else if (msg.type === 'ability' && ruleset === 'bloodmoon') {
        const s = msg.side === IVORY ? IVORY : RED, bk = bloodKey(s);
        if (msg.kind === 'shield' && blood[bk] >= 1) { blood[bk]--; shields[bk] = msg.idx; snd.shield(); spawnRing(msg.idx, '#78DCFF'); renderGame(); }
        if (msg.kind === 'eclipse' && blood[bk] >= 3) { blood[bk] -= 3; board[msg.idx] = s * 2; snd.eclipse(); syncPieces(); renderGame(); }
      } else if (msg.type === 'sync_request' && netState.role === 'host') net.send({ type: 'state_sync', state: serializeState() });
      else if (msg.type === 'resign' && !winner) declareWinner(E.opponent(msg.side === IVORY ? IVORY : RED), 'resign', true);
      else if (msg.type === 'timeout' && !winner) declareWinner(E.opponent(msg.side === IVORY ? IVORY : RED), 'timeout', true);
      else if (msg.type === 'rematch_request') { rematchRequestedByOpp = true; snd.notify(); showToast('Opponent wants a rematch!'); renderGame(); renderOnlineUI(); }
      else if (msg.type === 'rematch_accept' && netState.role === 'host') {
        hostStartsAs = E.opponent(hostStartsAs); mySide = hostStartsAs; flipped = (mySide === IVORY);
        resetBoardState(); net.send({ type: 'start', state: serializeState() });
      } else if (msg.type === 'rematch_decline') { rematchRequestedByMe = false; showToast('Rematch declined.'); renderGame(); }
    });
  }

  /* ==================== RESET & PERSIST ==================== */
  function resetBoardState() {
    animToken++; requestId++; pendingRequest = null; busy = false; stopTimer();
    board = E.initialBoard(); turn = RED; winner = 0; winReason = ''; winnerDismissed = false;
    selected = null; chain = null; legalCache = []; lastMove = null; hintMove = null; activeAbility = null;
    history = []; capturedByRed = []; capturedByIvory = []; undoStack = [];
    blood = { red: 0, ivory: 0 }; shields = { red: -1, ivory: -1 };
    rematchRequestedByMe = false; rematchRequestedByOpp = false; lastMatchRewards = null;
    resetRepetition(); buildBoardDOM(); rebuildPieces(); startTimer(); renderGame();
  }

  function saveMatch() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        mode, campaignLevelId, playClass, ruleset, timerSec, level,
        board: Array.from(board), turn, winner, winReason, lastMove, history,
        capturedByRed, capturedByIvory, blood, shields, quietHalfMoves,
      }));
    } catch (_) {}
  }

  function copyText(text, label) {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => showToast(label + ' copied!')).catch(() => showToast('Copy failed'));
  }

  /* ==================== EVENT WIRING ==================== */
  applyAppearance();
  syncCurrencyUI();
  bindOnline();

  // Bottom & top nav
  document.querySelectorAll('#bottomNav button').forEach((b) =>
    b.addEventListener('click', () => { snd.select(); showView(b.dataset.view); }));
  $('topBrandBtn').addEventListener('click', () => showView('home'));
  $('gameBackBtn').addEventListener('click', () => {
    stopTimer();
    showView(mode === 'campaign' ? 'levels' : (mode === 'puzzle' ? 'puzzles' : (mode === 'online' ? 'online' : 'home')));
  });
  $('quickModeBtn').addEventListener('click', () => {
    profile.uiMode = profile.uiMode === 'dark' ? 'light' : 'dark';
    F.saveProfile(profile); applyAppearance(); snd.select();
  });
  $('coinsBtn').addEventListener('click', openRewardsModal);
  $('hintsPillBtn').addEventListener('click', openRewardsModal);
  $('gameCoinsBtn').addEventListener('click', openRewardsModal);
  $('homeDailyBtn').addEventListener('click', openRewardsModal);
  $('closeRewardsBtn').addEventListener('click', () => { $('rewardsModal').hidden = true; });
  $('rewardsModal').addEventListener('click', (e) => { if (e.target === $('rewardsModal')) $('rewardsModal').hidden = true; });

  $('claimDailyBtn').addEventListener('click', () => {
    const r = F.claimDaily(profile);
    if (!r) return;
    snd.achieve(); showToast('Day ' + r.day + ': +' + r.coins + ' 🪙 & +' + r.hints + ' 💡!');
    syncCurrencyUI(); openRewardsModal();
  });
  $('buyHintBtn').addEventListener('click', () => {
    if (!F.buyHintToken(profile)) { snd.error(); showToast('Not enough coins!'); return; }
    snd.select(); showToast('+1 Hint Token added!');
    syncCurrencyUI(); openRewardsModal();
  });

  // Home CTAs
  $('homePrimaryBtn').addEventListener('click', () => {
    snd.select();
    showView(IS_APK ? 'levels' : 'online');
  });
  $('homeQuickAiBtn').addEventListener('click', () => {
    mode = 'ai'; campaignLevelId = null; level = 'medium';
    ruleset = playClass === 'bloodmoon' ? 'bloodmoon' : 'classic';
    timerSec = playClass === 'blitz' ? 45 : 0;
    flipped = false; resetBoardState(); showView('game'); snd.select();
  });
  $('homeLocalBtn').addEventListener('click', () => {
    mode = 'local'; campaignLevelId = null;
    ruleset = playClass === 'bloodmoon' ? 'bloodmoon' : 'classic';
    timerSec = playClass === 'blitz' ? 45 : 0;
    flipped = false; resetBoardState(); showView('game'); snd.select();
  });

  // Game dock
  $('undoBtn').addEventListener('click', () => {
    if (!undoStack.length || busy || winner) return;
    animToken++; requestId++; pendingRequest = null;
    const s = undoStack.pop();
    board = new Int8Array(s.board); turn = s.turn; lastMove = s.lastMove; history = s.history;
    capturedByRed = s.capturedByRed; capturedByIvory = s.capturedByIvory;
    blood = s.blood; shields = s.shields; quietHalfMoves = s.quietHalfMoves;
    positionCounts = new Map(s.positionCounts || []);
    selected = null; chain = null; legalCache = []; hintMove = null; activeAbility = null;
    rebuildPieces(); startTimer(); renderGame(); snd.select();
  });
  $('hintBtn').addEventListener('click', useEarnedHint);
  $('flipBtn').addEventListener('click', () => { flipped = !flipped; buildBoardDOM(); rebuildPieces(); renderGame(); snd.select(); });
  $('resignBtn').addEventListener('click', () => {
    if (winner || busy || mode === 'puzzle') return;
    if (!window.confirm('Resign this match?')) return;
    const side = mode === 'online' ? mySide : (mode === 'local' ? turn : RED);
    if (mode === 'online' && net && netState.connected) net.send({ type: 'resign', side });
    declareWinner(E.opponent(side), 'resign', true);
  });
  $('newBtn').addEventListener('click', () => {
    if (mode === 'puzzle') { startPuzzle(puzzleIdx); return; }
    if (mode === 'online') { handleRematch(); return; }
    resetBoardState();
  });

  // Blood Moon abilities
  $('abilityShieldBtn').addEventListener('click', () => { if (!isMyTurn() || chain) return; activeAbility = activeAbility === 'shield' ? null : 'shield'; renderGame(); snd.select(); });
  $('abilityEclipseBtn').addEventListener('click', () => { if (!isMyTurn() || chain) return; activeAbility = activeAbility === 'eclipse' ? null : 'eclipse'; renderGame(); snd.select(); });
  $('puzzleNextBtn').addEventListener('click', () => startPuzzle(puzzleIdx + 1));

  // Winner controls
  function handleRematch() {
    if (mode === 'campaign' && winner === RED && campaignLevelId < F.CAMPAIGN_LEVELS.length) {
      startCampaignLevel(campaignLevelId + 1); return;
    }
    if (mode === 'online') {
      if (!netState.connected) return;
      if (rematchRequestedByOpp) {
        if (netState.role === 'host') { hostStartsAs = E.opponent(hostStartsAs); mySide = hostStartsAs; flipped = (mySide === IVORY); resetBoardState(); net.send({ type: 'start', state: serializeState() }); }
        else net.send({ type: 'rematch_accept' });
      } else { rematchRequestedByMe = true; net.send({ type: 'rematch_request' }); renderGame(); }
      return;
    }
    resetBoardState();
  }
  $('playAgainBtn').addEventListener('click', handleRematch);
  $('bannerRematchBtn').addEventListener('click', handleRematch);
  $('viewBoardBtn').addEventListener('click', () => { winnerDismissed = true; $('winnerModal').hidden = true; });
  $('bannerShowBtn').addEventListener('click', () => { winnerDismissed = false; renderWinnerUI(false); });

  // Online controls
  $('playerNameInput').value = profile.name || 'Player';
  $('playerNameInput').addEventListener('change', () => {
    profile.name = $('playerNameInput').value.trim().slice(0, 18) || 'Player';
    $('playerNameInput').value = profile.name; F.saveProfile(profile);
  });
  $('createRoomBtn').addEventListener('click', () => {
    if (!net) return;
    ruleset = playClass === 'bloodmoon' ? 'bloodmoon' : 'classic';
    timerSec = playClass === 'blitz' ? 45 : 0;
    mode = 'online'; resetBoardState(); net.createRoom();
  });
  $('joinRoomBtn').addEventListener('click', () => { if (net) { mode = 'online'; net.joinRoom($('roomCodeInput').value); } });
  $('roomCodeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('joinRoomBtn').click(); });
  $('copyCodeBtn').addEventListener('click', () => copyText(netState.code, 'Room code'));
  $('copyLinkBtn').addEventListener('click', () => copyText(netState.shareUrl, 'Invite link'));
  $('shareLinkBtn').addEventListener('click', () => navigator.share?.({ title: 'Play Bloodline Checkers!', text: 'Join room ' + netState.code, url: netState.shareUrl }).catch(() => {}));
  $('reconnectBtn').addEventListener('click', () => net && net.reconnect());
  $('returnToMatchBtn').addEventListener('click', () => showView('game'));
  $('leaveRoomBtn').addEventListener('click', () => { if (net) net.leave(); renderOnlineUI(); });
  $('acceptRematchBtn').addEventListener('click', handleRematch);
  $('declineRematchBtn').addEventListener('click', () => { rematchRequestedByOpp = false; net && net.send({ type: 'rematch_decline' }); renderOnlineUI(); });

  // Chat modal
  F.EMOTES.forEach((em) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'emote-btn'; b.textContent = em;
    b.addEventListener('click', () => {
      if (!netState.connected) return;
      appendChat(profile.name || 'You', em, true);
      net.send({ type: 'chat', name: profile.name || 'Player', text: em });
    });
    $('emoteBar').appendChild(b);
  });
  $('chatToggleBtn').addEventListener('click', () => { $('chatUnread').hidden = true; $('chatModal').hidden = false; });
  $('closeChatBtn').addEventListener('click', () => { $('chatModal').hidden = true; });
  $('chatModal').addEventListener('click', (e) => { if (e.target === $('chatModal')) $('chatModal').hidden = true; });
  $('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const txt = $('chatInput').value.trim().slice(0, 100);
    if (!txt || !netState.connected) return;
    appendChat(profile.name || 'You', txt, true);
    net.send({ type: 'chat', name: profile.name || 'Player', text: txt });
    $('chatInput').value = '';
  });

  // Settings toggles
  document.querySelectorAll('#uiModeSwitch button').forEach((b) =>
    b.addEventListener('click', () => { profile.uiMode = b.dataset.uimode; F.saveProfile(profile); applyAppearance(); snd.select(); }));
  $('toggleSound').addEventListener('change', (e) => { profile.soundOn = e.target.checked; F.saveProfile(profile); if (profile.soundOn) snd.select(); });
  $('toggleMusic').addEventListener('change', (e) => { profile.musicOn = e.target.checked; F.saveProfile(profile); updateAmbientMusic(); });
  $('toggleHaptics').addEventListener('change', (e) => { profile.hapticsOn = e.target.checked; F.saveProfile(profile); });
  $('toggleEvalBar').addEventListener('change', (e) => { profile.evalBarOn = e.target.checked; F.saveProfile(profile); });
  $('replayTourBtn').addEventListener('click', () => { tourIdx = 0; renderTourStep(); });
  $('openRulesBtn').addEventListener('click', () => { $('rulesModal').hidden = false; });
  $('closeRulesBtn').addEventListener('click', () => { $('rulesModal').hidden = true; });
  $('closeRulesFootBtn').addEventListener('click', () => { $('rulesModal').hidden = true; });
  $('rulesModal').addEventListener('click', (e) => { if (e.target === $('rulesModal')) $('rulesModal').hidden = true; });
  $('resetStatsBtn').addEventListener('click', () => {
    if (!window.confirm('Reset all rating, stars, coins, and unlocked skins?')) return;
    localStorage.removeItem('bloodline-profile-v4');
    localStorage.removeItem(SAVE_KEY);
    profile = F.loadProfile();
    applyAppearance(); syncCurrencyUI(); renderSettings();
    showToast('Progress reset.');
  });

  // Tour events
  $('tourSkipBtn').addEventListener('click', closeTour);
  $('tourNextBtn').addEventListener('click', () => {
    if (tourIdx >= TOUR_STEPS.length - 1) { closeTour(); return; }
    tourIdx++; renderTourStep(); snd.select();
  });

  // PWA Service Worker & Install
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:' && !IS_APK) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (_) {}
    deferredPrompt = null; $('installBtn').hidden = true;
  });

  // Deep link / startup route
  const params = new URLSearchParams(window.location.search);
  const urlRoom = Online ? Online.getRoomFromLocation() : '';
  const urlMode = params.get('mode');
  if (urlRoom && net) {
    showView('online'); $('roomCodeInput').value = urlRoom; net.joinRoom(urlRoom);
  } else if (urlMode === 'puzzle') {
    startPuzzle(F.getDailyPuzzleIndex());
  } else if (urlMode === 'online') {
    showView('online');
  } else {
    showView('home');
    if (!profile.tourDone) setTimeout(() => { tourIdx = 0; renderTourStep(); }, 350);
  }
})();
