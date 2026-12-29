/* Bloodline Checkers v3.0 — UI Controller
   Modes: vs AI | Local 2-Player | Daily & Tactical Puzzles | Online P2P (PeerJS)
   Features: Blood Moon Variant, Draw Rules, Drag & Drop, Eval Bar, Hints,
   Turn Timer, Themes, Stats/ELO, Achievements, Chat/Emotes, SFX/Haptics, PWA */
(function () {
  'use strict';

  const E = window.CheckersEngine;
  const F = window.CheckersFeatures;
  const Online = window.CheckersOnline;
  const RED = E.RED, IVORY = E.IVORY;
  const DRAW = 2; // sentinel value for winner === DRAW
  const SAVE_KEY = 'bloodline-checkers-v3';
  const ALTARS = E.BLOOD_ALTARS || [26, 28, 35, 37];

  const $ = (id) => document.getElementById(id);
  const boardEl = $('board');
  const boardFrame = $('boardFrame');
  const fxLayer = $('fxLayer');
  const chatPop = $('chatPop');
  const statusBar = $('statusBar');
  const statusText = $('statusText');
  const turnDot = document.querySelector('.turn-dot');
  const turnTimerEl = $('turnTimer');
  const forcedBadge = $('forcedBadge');
  const showWinnerBtn = $('showWinnerBtn');
  const statusNewBtn = $('statusNewBtn');
  const historyEl = $('history');
  const moveCount = $('moveCount');
  const aiInfo = $('aiInfo');
  const capturedByRedEl = $('capturedByRed');
  const capturedByIvoryEl = $('capturedByIvory');
  const newBtn = $('newBtn');
  const undoBtn = $('undoBtn');
  const hintBtn = $('hintBtn');
  const resignBtn = $('resignBtn');
  const flipBtn = $('flipBtn');
  const soundBtn = $('soundBtn');
  const legendBottom = $('legendBottom');
  const legendTop = $('legendTop');
  const evalWrap = $('evalWrap');
  const evalRedFill = $('evalRedFill');
  const evalLabel = $('evalLabel');
  const rulesetBadge = $('rulesetBadge');
  const bloodBar = $('bloodBar');
  const bloodPips = $('bloodPips');
  const bloodStatusText = $('bloodStatusText');
  const abilityShieldBtn = $('abilityShieldBtn');
  const abilityEclipseBtn = $('abilityEclipseBtn');
  const matchConfigRow = $('matchConfigRow');
  const timerSelect = $('timerSelect');

  // Header & Profile
  const installBtn = $('installBtn');
  const profileBtn = $('profileBtn');
  const eloChip = $('eloChip');
  const profileModal = $('profileModal');
  const pElo = $('pElo'), pRecord = $('pRecord'), pStreak = $('pStreak');
  const pBest = $('pBest'), pCaptures = $('pCaptures'), pPuzzles = $('pPuzzles');
  const themePicker = $('themePicker');
  const toggleEvalBar = $('toggleEvalBar');
  const toggleHaptics = $('toggleHaptics');
  const achCount = $('achCount');
  const achGrid = $('achGrid');

  // Mode panels
  const aiControls = $('aiControls');
  const localControls = $('localControls');
  const puzzleControls = $('puzzleControls');
  const onlineControls = $('onlineControls');

  // Puzzle UI
  const puzzleBadge = $('puzzleBadge');
  const puzzleTitle = $('puzzleTitle');
  const puzzleDiff = $('puzzleDiff');
  const puzzleGoal = $('puzzleGoal');
  const puzzleGrid = $('puzzleGrid');
  const puzzleHintBtn = $('puzzleHintBtn');
  const puzzleResetBtn = $('puzzleResetBtn');
  const puzzleNextBtn = $('puzzleNextBtn');

  // Online UI
  const playerNameInput = $('playerNameInput');
  const onlineStatusRow = $('onlineStatusRow');
  const onlineStatusText = $('onlineStatusText');
  const onlinePing = $('onlinePing');
  const onlineLobby = $('onlineLobby');
  const onlineRoomBox = $('onlineRoomBox');
  const createRoomBtn = $('createRoomBtn');
  const roomCodeInput = $('roomCodeInput');
  const joinRoomBtn = $('joinRoomBtn');
  const roomCodeDisplay = $('roomCodeDisplay');
  const copyCodeBtn = $('copyCodeBtn');
  const inviteLinkInput = $('inviteLinkInput');
  const copyLinkBtn = $('copyLinkBtn');
  const shareLinkBtn = $('shareLinkBtn');
  const reconnectBtn = $('reconnectBtn');
  const leaveRoomBtn = $('leaveRoomBtn');
  const onlineChatBox = $('onlineChatBox');
  const chatUnread = $('chatUnread');
  const emoteBar = $('emoteBar');
  const chatLog = $('chatLog');
  const chatForm = $('chatForm');
  const chatInput = $('chatInput');
  const fileProtocolWarn = $('fileProtocolWarn');
  const onlineError = $('onlineError');
  const rematchPrompt = $('rematchPrompt');
  const acceptRematchBtn = $('acceptRematchBtn');
  const declineRematchBtn = $('declineRematchBtn');

  // Winner UI
  const winnerBanner = $('winnerBanner');
  const winnerBannerDisc = $('winnerBannerDisc');
  const winnerBannerTitle = $('winnerBannerTitle');
  const winnerBannerSub = $('winnerBannerSub');
  const bannerShowBtn = $('bannerShowBtn');
  const bannerRematchBtn = $('bannerRematchBtn');
  const winnerModal = $('winnerModal');
  const winnerCard = $('winnerCard');
  const confettiLayer = $('confettiLayer');
  const winnerEmblem = $('winnerEmblem');
  const winnerEyebrow = $('winnerEyebrow');
  const winnerTitle = $('winnerTitle');
  const winnerSubtitle = $('winnerSubtitle');
  const winnerReasonEl = $('winnerReason');
  const eloDeltaBadge = $('eloDeltaBadge');
  const statMoves = $('statMoves');
  const statRed = $('statRed');
  const statIvory = $('statIvory');
  const modalRematchNote = $('modalRematchNote');
  const playAgainBtn = $('playAgainBtn');
  const viewBoardBtn = $('viewBoardBtn');

  const rulesModal = $('rulesModal');
  const toastEl = $('toast');

  // Profile & Preferences
  let profile = F.loadProfile();

  // Game State
  let mode = 'ai';                     // 'ai' | 'local' | 'puzzle' | 'online'
  let ruleset = profile.ruleset || 'classic'; // 'classic' | 'bloodmoon'
  let timerSec = profile.timerSec || 0;
  let board = E.initialBoard();
  let turn = RED;
  let selected = null;
  let chain = null;
  let legalCache = [];
  let busy = false;
  let winner = 0;                      // RED | IVORY | DRAW | 0
  let winReason = '';                  // captured | no-moves | resign | timeout | forty-move | repetition
  let winnerDismissed = false;
  let lastEloDelta = null;
  let flipped = false;
  let level = 'medium';
  let soundOn = true;
  let lastMove = null;
  let hintMove = null;
  let history = [];
  let capturedByRed = [];
  let capturedByIvory = [];
  let undoStack = [];
  let quietHalfMoves = 0;              // for 40-move draw rule (80 plies)
  let positionCounts = new Map();      // for 3-fold repetition draw rule
  let animToken = 0;
  let requestId = 0;
  let pendingRequest = null;           // { id, action }
  let audioCtx = null;
  let toastTimer = null;
  let chatPopTimer = null;

  // Blood Moon Variant State
  let blood = { red: 0, ivory: 0 };
  let shields = { red: -1, ivory: -1 }; // square index of protected piece, expires after opponent turn
  let activeAbility = null;             // null | 'shield' | 'eclipse'

  // Turn Timer State
  let remainingSec = 0;
  let timerHandle = null;

  // Puzzle State
  let puzzleIdx = F.getDailyPuzzleIndex();
  let puzzleSolvedNow = false;

  // Online State
  let mySide = RED;
  let oppName = 'Opponent';
  let hostStartsAs = RED; // toggles on rematch for fair color swap
  let netState = { state: 'idle', role: null, code: '', error: '', ping: null, shareUrl: '', connected: false };
  let rematchRequestedByMe = false;
  let rematchRequestedByOpp = false;
  let chatMessages = [];
  const net = Online ? Online.createClient() : null;

  // Stable DOM piece nodes keyed by piece id for smooth transform animation
  let nextPieceId = 1;
  let pieces = new Map();

  // Drag & Drop State
  let drag = null;

  // PWA Install Prompt
  let deferredPrompt = null;

  const sideName = (s) => (s === RED ? 'Crimson (Red)' : 'Ivory (White)');
  const shortColor = (s) => (s === RED ? 'Red' : 'White');
  const sqName = (i) => String.fromCharCode(97 + (i & 7)) + (8 - (i >> 3));
  const coordText = (from, to, isCapture) => sqName(from) + (isCapture ? '×' : '-') + sqName(to);
  const viewRow = (r) => (flipped ? 7 - r : r);
  const viewCol = (c) => (flipped ? 7 - c : c);
  const bloodKey = (s) => (s === RED ? 'red' : 'ivory');
  const activeShieldedFor = (movingSide) => {
    if (ruleset !== 'bloodmoon') return -1;
    return shields[bloodKey(E.opponent(movingSide))];
  };

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

  function haptic(pattern) {
    if (!profile.hapticsOn || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try { navigator.vibrate(pattern); } catch (_) {}
  }

  function showToast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms || 2500);
  }

  function showAchievementToasts(list) {
    if (!list || !list.length) return;
    list.forEach((a, idx) => {
      setTimeout(() => {
        snd.achieve();
        showToast(a.icon + ' Achievement: ' + a.title + '!', 3200);
      }, idx * 1400);
    });
  }

  /* ---------- Enhanced Web Audio SFX ---------- */
  function ensureAudio() {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    if (!soundOn) return;
    try {
      const ctx = ensureAudio();
      const t = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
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
    move: () => { tone(260, 145, 0.09, 'triangle', 0.06); tone(620, 320, 0.035, 'sine', 0.022); haptic(16); },
    capture: () => {
      tone(190, 75, 0.16, 'sawtooth', 0.06);
      tone(340, 160, 0.11, 'triangle', 0.045, 0.03);
      haptic([28, 30, 42]);
    },
    promote: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.01, 0.2, 'triangle', 0.048, i * 0.07));
      haptic([35, 30, 65]);
    },
    shield: () => { tone(420, 760, 0.22, 'sine', 0.05); tone(640, 960, 0.2, 'triangle', 0.03, 0.05); haptic(35); },
    eclipse: () => { tone(120, 58, 0.35, 'sawtooth', 0.06); [392, 587, 784].forEach((f, i) => tone(f, f, 0.28, 'sine', 0.045, 0.06 + i * 0.08)); haptic([50, 40, 90]); },
    blood: () => { tone(310, 520, 0.18, 'sine', 0.04); haptic(22); },
    tick: () => tone(920, 860, 0.035, 'square', 0.015),
    win: () => [440, 554, 659, 880, 1108].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.055, i * 0.095)),
    lose: () => [392, 349, 311, 261].forEach((f, i) => tone(f, f * 0.98, 0.28, 'triangle', 0.05, i * 0.12)),
    draw: () => [392, 440, 392].forEach((f, i) => tone(f, f, 0.22, 'sine', 0.045, i * 0.12)),
    notify: () => { tone(660, 660, 0.09, 'sine', 0.04); tone(880, 880, 0.14, 'sine', 0.04, 0.08); haptic(20); },
    achieve: () => [587, 740, 880, 1175].forEach((f, i) => tone(f, f, 0.2, 'sine', 0.045, i * 0.065)),
    error: () => { tone(210, 160, 0.12, 'sawtooth', 0.035); haptic([35, 30, 35]); },
  };

  /* ---------- Board FX ---------- */
  function squareCenterPct(idx) {
    const r = viewRow(idx >> 3);
    const c = viewCol(idx & 7);
    return { x: ((c + 0.5) / 8) * 100, y: ((r + 0.5) / 8) * 100 };
  }

  function spawnRing(idx, color) {
    if (!fxLayer) return;
    const p = squareCenterPct(idx);
    const el = document.createElement('div');
    el.className = 'fx-ring';
    el.style.left = p.x + '%';
    el.style.top = p.y + '%';
    if (color) el.style.borderColor = color;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 480);
  }

  function spawnFloat(idx, text, color) {
    if (!fxLayer) return;
    const p = squareCenterPct(idx);
    const el = document.createElement('div');
    el.className = 'fx-float';
    el.textContent = text;
    el.style.left = Math.max(14, Math.min(86, p.x)) + '%';
    el.style.top = Math.max(10, Math.min(90, p.y)) + '%';
    if (color) el.style.color = color;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  function shakeBoard() {
    boardFrame.classList.remove('shake');
    void boardFrame.offsetWidth;
    boardFrame.classList.add('shake');
    setTimeout(() => boardFrame.classList.remove('shake'), 300);
  }

  function isMyTurn() {
    if (winner || busy) return false;
    if (mode === 'puzzle') return !puzzleSolvedNow && turn === RED;
    if (mode === 'ai') return turn === RED;
    if (mode === 'local') return true;
    if (mode === 'online') return netState.connected && turn === mySide;
    return false;
  }

  function applyTheme(themeId) {
    const valid = F.THEMES.some((t) => t.id === themeId) ? themeId : 'blood-moon';
    profile.theme = valid;
    document.documentElement.setAttribute('data-theme', valid);
    F.saveProfile(profile);
    if (themePicker) {
      themePicker.querySelectorAll('.theme-card').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.theme === valid);
      });
    }
  }

  /* ---------- Board Position Tracking & Draw Rules ---------- */
  function resetRepetition() {
    quietHalfMoves = 0;
    positionCounts = new Map();
    const k = E.positionKey(board, turn);
    positionCounts.set(k, 1);
  }

  function trackRepetitionAfterMove(hadCaptureOrManMove) {
    if (hadCaptureOrManMove) {
      quietHalfMoves = 0;
      positionCounts = new Map();
    } else {
      quietHalfMoves++;
    }
    const k = E.positionKey(board, E.opponent(turn));
    const c = (positionCounts.get(k) || 0) + 1;
    positionCounts.set(k, c);
    return c;
  }

  /* ---------- Board DOM ---------- */
  function buildBoardDOM() {
    boardEl.innerHTML = '';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = viewRow(vr);
        const c = viewCol(vc);
        const i = r * 8 + c;
        const sq = document.createElement('div');
        const dark = ((r + c) & 1) === 1;
        sq.className = 'square ' + (dark ? 'dark playable' : 'light');
        if (dark && ruleset === 'bloodmoon' && ALTARS.indexOf(i) !== -1 && mode !== 'puzzle') {
          sq.classList.add('altar');
        }
        sq.dataset.square = String(i);
        sq.setAttribute('role', 'button');
        sq.setAttribute('aria-label', sqName(i) + (dark ? ', dark' : ', light'));
        if (dark) sq.setAttribute('tabindex', '0');
        boardEl.appendChild(sq);
      }
    }
    const layer = document.createElement('div');
    layer.className = 'pieces-layer';
    layer.id = 'piecesLayer';
    boardEl.appendChild(layer);

    const left = document.querySelector('.coords-left');
    const bottom = document.querySelector('.coords-bottom');
    left.innerHTML = '';
    bottom.innerHTML = '';
    for (let vr = 0; vr < 8; vr++) {
      const x = document.createElement('span');
      x.textContent = String(8 - viewRow(vr));
      left.appendChild(x);
    }
    for (let vc = 0; vc < 8; vc++) {
      const x = document.createElement('span');
      x.textContent = String.fromCharCode(97 + viewCol(vc));
      bottom.appendChild(x);
    }
  }

  function squareEl(i) { return boardEl.querySelector('.square[data-square="' + i + '"]'); }
  function piecesLayer() { return $('piecesLayer'); }

  function posTransform(pos) {
    const r = viewRow(pos >> 3);
    const c = viewCol(pos & 7);
    return 'translate(' + c * 100 + '%,' + r * 100 + '%)';
  }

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

  function setPiecePos(p, pos) {
    p.pos = pos;
    p.el.style.transform = posTransform(pos);
  }

  function rebuildPieces() {
    nextPieceId = 1;
    pieces = new Map();
    const layer = piecesLayer();
    if (!layer) return;
    layer.innerHTML = '';
    for (let i = 0; i < 64; i++) {
      const v = board[i];
      if (v) makePieceEl(i, E.sideOf(v), E.isKing(v), nextPieceId++);
    }
    applyPieceBadges();
  }

  function applyPieceBadges() {
    for (const p of pieces.values()) {
      const isShielded = ruleset === 'bloodmoon' && (shields.red === p.pos || shields.ivory === p.pos);
      p.el.classList.toggle('shielded', isShielded);
      const canEclipse = activeAbility === 'eclipse' && p.side === turn && !p.king &&
        ((turn === RED && (p.pos >> 3) <= 3) || (turn === IVORY && (p.pos >> 3) >= 4));
      const canShield = activeAbility === 'shield' && p.side === turn;
      p.el.classList.toggle('ability-pick', canShield || canEclipse);
    }
  }

  function syncPieces() {
    const needed = new Map();
    for (let i = 0; i < 64; i++) {
      const v = board[i];
      if (!v) continue;
      const side = E.sideOf(v), king = E.isKing(v);
      let match = null;
      for (const p of pieces.values()) {
        if (!needed.has(p.id) && p.pos === i && p.side === side && p.king === king) { match = p; break; }
      }
      if (match) needed.set(match.id, match);
      else {
        const id = nextPieceId++;
        makePieceEl(i, side, king, id);
        needed.set(id, pieces.get(id));
      }
    }
    for (const [id, p] of Array.from(pieces.entries())) {
      if (!needed.has(id) || needed.get(id) !== p) {
        p.el.remove();
        pieces.delete(id);
      } else {
        const v = board[p.pos];
        const king = E.isKing(v);
        if (king !== p.king) {
          p.king = king;
          p.el.querySelector('.disc').innerHTML = king ? '<span class="crown">♛</span>' : '';
        }
        p.el.style.transform = posTransform(p.pos);
      }
    }
    applyPieceBadges();
  }

  function setFlipped(next) {
    flipped = !!next;
    buildBoardDOM();
    rebuildPieces();
    render();
  }

  function findPieceAt(pos) {
    for (const p of pieces.values()) if (p.pos === pos) return p;
    return null;
  }

  function animateHop(piece, from, to, capturedIdx, promote) {
    const token = animToken;
    if (piece) {
      setPiecePos(piece, to);
      if (promote) {
        piece.king = true;
        piece.el.querySelector('.disc').innerHTML = '<span class="crown">♛</span>';
        spawnRing(to, '#ffe3a8');
        spawnFloat(to, 'CROWNED!', '#ffe3a8');
      }
    }
    if (capturedIdx !== undefined && capturedIdx !== null) {
      const victim = findPieceAt(capturedIdx);
      spawnRing(capturedIdx, '#ff8e72');
      if (victim) {
        victim.el.classList.add('taken');
        pieces.delete(victim.id);
        setTimeout(() => victim.el.remove(), 340);
      }
    }
    if (capturedIdx !== undefined && capturedIdx !== null) snd.capture();
    else snd.move();
    return sleep(260).then(() => token === animToken);
  }

  /* ---------- Pointer Drag & Drop + Tap Handling ---------- */
  function squareIndexFromPoint(clientX, clientY) {
    const rect = boardEl.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return -1;
    const vc = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const vr = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (vc < 0 || vc > 7 || vr < 0 || vr > 7) return -1;
    return viewRow(vr) * 8 + viewCol(vc);
  }

  let suppressNextClick = false;

  boardEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!isMyTurn() || activeAbility) return;
    const idx = squareIndexFromPoint(e.clientX, e.clientY);
    if (idx < 0) return;
    const v = board[idx];
    if (!v || E.sideOf(v) !== turn) return;

    const legal = chain ? legalCache : E.legalMoves(board, turn, undefined, activeShieldedFor(turn)).filter((m) => m.from === idx);
    if (!legal.length || (chain && idx !== chain.at)) return;
    const piece = findPieceAt(idx);
    if (!piece) return;

    const rect = boardEl.getBoundingClientRect();
    drag = {
      pointerId: e.pointerId,
      from: idx,
      piece,
      startX: e.clientX,
      startY: e.clientY,
      rect,
      moved: false,
    };
    try { boardEl.setPointerCapture(e.pointerId); } catch (_) {}
  });

  boardEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 8) {
      drag.moved = true;
      selected = drag.from;
      legalCache = chain
        ? legalCache
        : E.legalMoves(board, turn, drag.from, activeShieldedFor(turn));
      hintMove = null;
      drag.piece.el.classList.add('dragging');
      render();
    }
    if (drag.moved) {
      const sqSize = drag.rect.width / 8;
      const fx = ((e.clientX - drag.rect.left - sqSize / 2) / drag.rect.width) * 800;
      const fy = ((e.clientY - drag.rect.top - sqSize / 2) / drag.rect.height) * 800;
      drag.piece.el.style.transform = 'translate(' + fx + '%,' + fy + '%)';
    }
  });

  function endDrag(e) {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pointerId)) return;
    const d = drag;
    drag = null;
    try { boardEl.releasePointerCapture(d.pointerId); } catch (_) {}
    d.piece.el.classList.remove('dragging');
    if (d.moved) {
      suppressNextClick = true;
      setTimeout(() => { suppressNextClick = false; }, 120);
      const dropIdx = squareIndexFromPoint(e.clientX, e.clientY);
      const canDrop = legalCache.some((m) => m.path[1] === dropIdx);
      if (dropIdx >= 0 && canDrop) {
        handleSquareAction(dropIdx);
      } else {
        d.piece.el.style.transform = posTransform(d.piece.pos);
        render();
      }
    }
  }
  boardEl.addEventListener('pointerup', endDrag);
  boardEl.addEventListener('pointercancel', endDrag);

  boardEl.addEventListener('click', (e) => {
    if (suppressNextClick) return;
    const sq = e.target.closest('.square');
    if (!sq) return;
    handleSquareAction(Number(sq.dataset.square));
  });

  boardEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const sq = e.target.closest('.square');
    if (!sq) return;
    e.preventDefault();
    handleSquareAction(Number(sq.dataset.square));
  });

  /* ---------- Turn Timer ---------- */
  function stopTimer() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    turnTimerEl.hidden = true;
    turnTimerEl.classList.remove('warn');
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function startTimer() {
    stopTimer();
    if (!timerSec || winner || mode === 'puzzle') return;
    if (mode === 'online' && !netState.connected) return;
    remainingSec = timerSec;
    turnTimerEl.hidden = false;
    turnTimerEl.textContent = formatTime(remainingSec);

    timerHandle = setInterval(() => {
      if (winner || (mode === 'online' && !netState.connected)) {
        stopTimer();
        return;
      }
      remainingSec--;
      turnTimerEl.textContent = formatTime(remainingSec);
      turnTimerEl.classList.toggle('warn', remainingSec <= 5);
      if (remainingSec <= 5 && remainingSec > 0 && isMyTurn()) snd.tick();
      if (remainingSec <= 0) {
        stopTimer();
        if (mode === 'online' && turn !== mySide) return; // let opponent declare timeout
        const loser = turn;
        if (mode === 'online' && net && netState.connected) {
          net.send({ type: 'timeout', side: loser });
        }
        declareWinner(E.opponent(loser), 'timeout', true);
      }
    }, 1000);
  }

  /* ---------- Blood Moon Abilities ---------- */
  function tryUseAbilityOnSquare(idx) {
    const v = board[idx];
    if (!v || E.sideOf(v) !== turn) {
      activeAbility = null;
      applyPieceBadges();
      renderBloodBar();
      return;
    }
    const bk = bloodKey(turn);
    if (activeAbility === 'shield') {
      if (blood[bk] < 1) { activeAbility = null; render(); return; }
      blood[bk] -= 1;
      shields[bk] = idx;
      activeAbility = null;
      snd.shield();
      spawnRing(idx, '#78dcff');
      spawnFloat(idx, 'SHIELDED!', '#9ee6ff');
      if (mode === 'online' && net && netState.connected) {
        net.send({ type: 'ability', kind: 'shield', side: turn, idx });
      }
      render();
      return;
    }
    if (activeAbility === 'eclipse') {
      const r = idx >> 3;
      const eligible = !E.isKing(v) && ((turn === RED && r <= 3) || (turn === IVORY && r >= 4));
      if (!eligible) {
        snd.error();
        showToast('Pick a non-King piece on the front half of the board.');
        return;
      }
      if (blood[bk] < 3) { activeAbility = null; render(); return; }
      blood[bk] -= 3;
      board[idx] = turn * 2;
      activeAbility = null;
      snd.eclipse();
      shakeBoard();
      spawnRing(idx, '#ff9aa8');
      spawnFloat(idx, 'ECLIPSE ♛', '#ffe3a8');
      syncPieces();
      if (mode === 'online' && net && netState.connected) {
        net.send({ type: 'ability', kind: 'eclipse', side: turn, idx });
      }
      render();
    }
  }

  function renderBloodBar() {
    const show = ruleset === 'bloodmoon' && mode !== 'puzzle';
    bloodBar.hidden = !show;
    rulesetBadge.hidden = !show;
    if (!show) return;

    const activeSide = mode === 'online' ? mySide : (mode === 'local' ? turn : RED);
    const charge = blood[bloodKey(activeSide)];
    const pips = bloodPips.querySelectorAll('.pip');
    pips.forEach((p, i) => p.classList.toggle('full', i < charge));

    const canAct = isMyTurn() && !chain;
    abilityShieldBtn.disabled = !canAct || charge < 1;
    abilityEclipseBtn.disabled = !canAct || charge < 3;
    abilityShieldBtn.classList.toggle('active', activeAbility === 'shield');
    abilityEclipseBtn.classList.toggle('active', activeAbility === 'eclipse');

    if (activeAbility === 'shield') bloodStatusText.textContent = 'Tap one of your pieces to shield';
    else if (activeAbility === 'eclipse') bloodStatusText.textContent = 'Tap a front-half man to crown!';
    else bloodStatusText.textContent = shortColor(activeSide) + ' ' + charge + '/3 Blood';
  }

  /* ---------- Winner / Draw Presentation ---------- */
  function reasonLabel(w, reason) {
    if (w === DRAW) {
      if (reason === 'repetition') return 'Draw by 3-fold repetition';
      return 'Draw by 40-move rule (80 quiet plies)';
    }
    const loser = shortColor(E.opponent(w));
    if (reason === 'resign') return loser + ' resigned';
    if (reason === 'timeout') return loser + ' ran out of time';
    if (reason === 'no-moves') return loser + ' has no legal moves left';
    return 'All ' + loser + ' pieces were captured';
  }

  function winnerSubtitleText(w, reason) {
    if (w === DRAW) return 'A hard-fought stalemate under the Blood Moon.';
    if (mode === 'local') {
      return reason === 'resign'
        ? sideName(E.opponent(w)) + ' resigned. ' + sideName(w) + ' takes the game!'
        : sideName(w) + ' wins this local match!';
    }
    if (mode === 'online') {
      if (w === mySide) return 'Victory! You defeated ' + oppName + '.';
      return 'Defeat — ' + oppName + ' won this match.';
    }
    if (w === RED) return 'Victory! You defeated the computer.';
    return reason === 'resign' ? 'You resigned — the computer wins.' : 'Defeat — the computer won.';
  }

  function spawnConfetti(w) {
    confettiLayer.innerHTML = '';
    const palette = w === DRAW
      ? ['#e7bd86', '#f2e4c7', '#c2a684']
      : (w === RED
        ? ['#ff6b79', '#d63b4e', '#f2c896', '#ffe4b5', '#fff2df']
        : ['#fffdf6', '#e9decb', '#f2c896', '#d9c5a2', '#ffefc9']);
    for (let i = 0; i < 36; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = (Math.random() * 100).toFixed(1) + '%';
      piece.style.background = palette[i % palette.length];
      piece.style.animationDuration = (1.6 + Math.random() * 1.4).toFixed(2) + 's';
      piece.style.animationDelay = (Math.random() * 0.45).toFixed(2) + 's';
      confettiLayer.appendChild(piece);
    }
  }

  function renderWinnerUI(shouldCelebrate) {
    const hasEnd = winner === RED || winner === IVORY || winner === DRAW;
    boardFrame.classList.toggle('red-win', winner === RED);
    boardFrame.classList.toggle('ivory-win', winner === IVORY);
    statusBar.classList.toggle('red-win', winner === RED);
    statusBar.classList.toggle('ivory-win', winner === IVORY);

    showWinnerBtn.hidden = !hasEnd;
    statusNewBtn.hidden = !hasEnd;

    if (!hasEnd) {
      winnerBanner.hidden = true;
      winnerModal.hidden = true;
      return;
    }

    const isDraw = winner === DRAW;
    const isRed = winner === RED;
    const counts = E.countPieces(board);
    const title = isDraw ? 'Match Drawn!' : (isRed ? 'Crimson (Red) Won!' : 'Ivory (White) Won!');
    const sub = winnerSubtitleText(winner, winReason);
    const reason = reasonLabel(winner, winReason);

    winnerBanner.hidden = false;
    winnerBanner.classList.toggle('ivory-win', !isRed && !isDraw);
    winnerBannerDisc.className = 'banner-disc ' + (isDraw ? 'ivory' : (isRed ? 'red' : 'ivory'));
    winnerBannerDisc.textContent = isDraw ? '½' : '♛';
    winnerBannerTitle.textContent = title;
    winnerBannerSub.textContent = sub + ' · ' + reason;

    let rematchLabel = 'Play Again';
    let rematchDisabled = false;
    if (mode === 'online') {
      if (!netState.connected) { rematchLabel = 'Opponent Left'; rematchDisabled = true; }
      else if (rematchRequestedByOpp) rematchLabel = 'Accept Rematch';
      else if (rematchRequestedByMe) { rematchLabel = 'Waiting…'; rematchDisabled = true; }
      else rematchLabel = 'Rematch';
    }
    bannerRematchBtn.textContent = rematchLabel;
    bannerRematchBtn.disabled = rematchDisabled;
    playAgainBtn.textContent = rematchLabel;
    playAgainBtn.disabled = rematchDisabled;
    statusNewBtn.textContent = rematchLabel;
    statusNewBtn.disabled = rematchDisabled;

    winnerCard.className = 'modal-card winner-card ' + (isDraw ? 'draw-win' : (isRed ? 'red-win' : 'ivory-win'));
    winnerEmblem.className = 'winner-emblem ' + (isDraw ? 'draw' : (isRed ? 'red' : 'ivory'));
    winnerEmblem.innerHTML = '<span class="emblem-crown">' + (isDraw ? '½' : '♛') + '</span>';
    winnerEyebrow.textContent = isDraw ? 'Stalemate' : ((mode === 'local') ? 'Game Over' : ((winner === mySide || (mode === 'ai' && winner === RED)) ? 'Victory!' : 'Game Over'));
    winnerTitle.textContent = title;
    winnerSubtitle.textContent = sub;
    winnerReasonEl.textContent = reason;
    statMoves.textContent = String(history.length);
    statRed.textContent = String(counts.red);
    statIvory.textContent = String(counts.ivory);

    if (lastEloDelta !== null && (mode === 'ai' || mode === 'online')) {
      eloDeltaBadge.hidden = false;
      eloDeltaBadge.classList.toggle('neg', lastEloDelta < 0);
      eloDeltaBadge.textContent = (lastEloDelta >= 0 ? '+' : '') + lastEloDelta + ' ELO (' + profile.elo + ')';
    } else {
      eloDeltaBadge.hidden = true;
    }

    if (mode === 'online' && rematchRequestedByOpp) {
      modalRematchNote.hidden = false;
      modalRematchNote.textContent = 'Opponent requested a rematch (colors will swap).';
    } else if (mode === 'online' && rematchRequestedByMe) {
      modalRematchNote.hidden = false;
      modalRematchNote.textContent = 'Rematch request sent. Waiting for opponent…';
    } else {
      modalRematchNote.hidden = true;
    }

    if (shouldCelebrate) spawnConfetti(winner);
    winnerModal.hidden = winnerDismissed;
  }

  /* ---------- Rendering ---------- */
  function renderEvalBar() {
    const show = profile.evalBarOn && mode !== 'puzzle';
    evalWrap.hidden = !show;
    if (!show) return;
    const raw = E.quickEval(board, turn);
    // Logistic curve maps centipawn-like score into 5%–95% fill
    const pct = Math.max(5, Math.min(95, 50 + Math.tanh(raw / 320) * 45));
    evalRedFill.style.width = pct.toFixed(1) + '%';
    if (Math.abs(raw) < 12) evalLabel.textContent = 'Even';
    else evalLabel.textContent = (raw > 0 ? 'R +' : 'W +') + (Math.abs(raw) / 100).toFixed(1);
  }

  function renderLegends() {
    const myLabel = profile.name || 'You';
    const redLabel = mode === 'online'
      ? (mySide === RED ? myLabel + ' · Red' : oppName + ' · Red')
      : (mode === 'local' ? 'Player 1 · Red' : (mode === 'puzzle' ? 'Puzzle · You (Red)' : myLabel + ' · Red'));
    const ivoryLabel = mode === 'online'
      ? (mySide === IVORY ? myLabel + ' · White' : oppName + ' · White')
      : (mode === 'local' ? 'Player 2 · White' : (mode === 'puzzle' ? 'Target · White' : 'AI (' + level + ') · White'));

    const redHTML = '<i class="dot crimson"></i> ' + escapeHtml(redLabel);
    const ivoryHTML = '<i class="dot ivory"></i> ' + escapeHtml(ivoryLabel);
    legendBottom.innerHTML = flipped ? ivoryHTML : redHTML;
    legendTop.innerHTML = flipped ? redHTML : ivoryHTML;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderOnlineUI() {
    const s = netState.state;
    onlineStatusRow.className = 'online-status ' + s;

    if (s === 'idle') onlineStatusText.textContent = 'Host a room or join with a friend’s link/code.';
    else if (s === 'creating') onlineStatusText.textContent = 'Creating free online room…';
    else if (s === 'waiting') onlineStatusText.textContent = 'Room open! Share the link or code below.';
    else if (s === 'connecting') onlineStatusText.textContent = 'Connecting to room ' + netState.code + '…';
    else if (s === 'reconnecting') onlineStatusText.textContent = netState.error || 'Reconnecting…';
    else if (s === 'connected') onlineStatusText.textContent = 'Live vs ' + oppName + ' · You: ' + sideName(mySide);
    else if (s === 'disconnected') onlineStatusText.textContent = netState.error || 'Opponent disconnected.';
    else if (s === 'error') onlineStatusText.textContent = 'Connection failed.';

    if (netState.connected && typeof netState.ping === 'number') {
      onlinePing.hidden = false;
      onlinePing.textContent = netState.ping + 'ms';
    } else onlinePing.hidden = true;

    const inRoom = (s === 'creating' || s === 'waiting' || s === 'connecting' || s === 'reconnecting' || s === 'connected' || s === 'disconnected');
    onlineLobby.hidden = inRoom;
    onlineRoomBox.hidden = !inRoom;
    onlineChatBox.hidden = !netState.connected;
    reconnectBtn.hidden = !(s === 'disconnected' || s === 'error');

    if (inRoom) {
      roomCodeDisplay.textContent = netState.code || '------';
      inviteLinkInput.value = netState.shareUrl || '';
      shareLinkBtn.hidden = !(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
      fileProtocolWarn.hidden = window.location.protocol !== 'file:';
    }

    rematchPrompt.hidden = !(mode === 'online' && rematchRequestedByOpp && winner !== 0);
    onlineError.hidden = !(netState.error && (s === 'error' || s === 'disconnected'));
    if (!onlineError.hidden) onlineError.textContent = netState.error;
  }

  function renderPuzzleUI() {
    const p = F.PUZZLES[puzzleIdx];
    const daily = F.getDailyPuzzleIndex();
    puzzleBadge.hidden = puzzleIdx !== daily;
    puzzleTitle.textContent = p.title;
    puzzleDiff.textContent = p.difficulty;
    puzzleGoal.textContent = puzzleSolvedNow
      ? '✓ Solved! (' + p.solutionLabel + ') Tap Next for another challenge.'
      : p.goal;

    puzzleGrid.innerHTML = '';
    F.PUZZLES.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-chip'
        + (idx === puzzleIdx ? ' active' : '')
        + (profile.solvedPuzzles.indexOf(item.id) !== -1 ? ' solved' : '')
        + (idx === daily ? ' daily' : '');
      btn.textContent = '#' + (idx + 1) + (profile.solvedPuzzles.indexOf(item.id) !== -1 ? '✓' : '');
      btn.title = item.title;
      btn.addEventListener('click', () => loadPuzzle(idx));
      puzzleGrid.appendChild(btn);
    });
  }

  function render() {
    eloChip.textContent = String(profile.elo);

    const squares = boardEl.querySelectorAll('.square');
    for (let i = 0; i < squares.length; i++) {
      const sq = squares[i];
      sq.classList.remove('selected', 'target', 'quiet', 'capture', 'last-from', 'last-to', 'hint-from', 'hint-to');
      const hint = sq.querySelector('.hint');
      if (hint) hint.remove();
    }
    for (const p of pieces.values()) p.el.classList.remove('selected');

    if (lastMove) {
      const f = squareEl(lastMove.from), t = squareEl(lastMove.to);
      if (f) f.classList.add('last-from');
      if (t) t.classList.add('last-to');
    }

    if (hintMove) {
      const hf = squareEl(hintMove.from), ht = squareEl(hintMove.to);
      if (hf) hf.classList.add('hint-from');
      if (ht) ht.classList.add('hint-to');
    }

    if (selected !== null) {
      const s = squareEl(selected);
      if (s) s.classList.add('selected');
      const piece = findPieceAt(selected);
      if (piece) piece.el.classList.add('selected');
      const dests = new Map();
      for (const m of legalCache) dests.set(m.path[1], m.captures.length > 0 ? 'capture' : 'quiet');
      for (const [dest, kind] of dests) {
        const sq = squareEl(dest);
        if (!sq) continue;
        sq.classList.add('target', kind);
        const dot = document.createElement('span');
        dot.className = 'hint ' + kind;
        sq.appendChild(dot);
      }
    }

    if (winner === DRAW) {
      turnDot.className = 'turn-dot win-ivory';
      statusText.textContent = 'DRAW — ' + reasonLabel(DRAW, winReason);
    } else if (winner === RED) {
      turnDot.className = 'turn-dot win-red';
      statusText.textContent = 'CRIMSON (RED) WON!';
    } else if (winner === IVORY) {
      turnDot.className = 'turn-dot win-ivory';
      statusText.textContent = 'IVORY (WHITE) WON!';
    } else if (mode === 'puzzle') {
      turnDot.className = 'turn-dot red';
      statusText.textContent = puzzleSolvedNow
        ? 'Puzzle Solved! — ' + F.PUZZLES[puzzleIdx].title
        : 'Puzzle #' + (puzzleIdx + 1) + ' — Red to move';
    } else {
      turnDot.className = 'turn-dot ' + (turn === RED ? 'red' : 'ivory');
      if (mode === 'online' && !netState.connected) {
        statusText.textContent = netState.state === 'waiting'
          ? 'Waiting for opponent in room ' + netState.code + '…'
          : (netState.state === 'connecting' || netState.state === 'reconnecting'
            ? (netState.error || 'Joining room ' + netState.code + '…')
            : 'Open or join a room to play online');
      } else if (busy && mode === 'ai' && turn === IVORY) {
        statusText.textContent = 'Ivory (White) is thinking…';
      } else if (busy) {
        statusText.textContent = 'Moving…';
      } else if (mode === 'online') {
        statusText.textContent = (turn === mySide)
          ? 'Your turn — ' + sideName(mySide)
          : oppName + '’s turn — ' + sideName(turn);
      } else if (mode === 'local') {
        statusText.textContent = sideName(turn) + '’s turn';
      } else {
        statusText.textContent = turn === RED ? 'Your turn — Crimson (Red)' : 'Ivory (White)’s turn';
      }
    }

    const mustCapture = !winner && !busy && isMyTurn() &&
      E.legalMoves(board, turn, undefined, activeShieldedFor(turn)).some((m) => m.captures.length > 0);
    forcedBadge.hidden = !mustCapture;

    document.querySelectorAll('#modeSwitch button').forEach((b) =>
      b.classList.toggle('active', b.dataset.mode === mode));
    document.querySelectorAll('#rulesetSwitch button').forEach((b) =>
      b.classList.toggle('active', b.dataset.ruleset === ruleset));
    timerSelect.value = String(timerSec);

    matchConfigRow.hidden = (mode === 'puzzle') || (mode === 'online' && netState.role === 'guest');
    aiControls.hidden = mode !== 'ai';
    localControls.hidden = mode !== 'local';
    puzzleControls.hidden = mode !== 'puzzle';
    onlineControls.hidden = mode !== 'online';

    if (mode === 'online') {
      newBtn.textContent = winner ? (rematchRequestedByOpp ? 'Accept Rematch' : (rematchRequestedByMe ? 'Waiting…' : 'Rematch')) : 'New Game';
      newBtn.disabled = !netState.connected || (!winner && history.length === 0) || rematchRequestedByMe;
      undoBtn.disabled = true;
      hintBtn.disabled = true;
      resignBtn.disabled = !netState.connected || winner !== 0 || busy;
    } else if (mode === 'puzzle') {
      newBtn.textContent = 'Retry';
      newBtn.disabled = false;
      undoBtn.disabled = true;
      hintBtn.disabled = puzzleSolvedNow;
      resignBtn.disabled = true;
      renderPuzzleUI();
    } else {
      newBtn.textContent = 'New Game';
      newBtn.disabled = false;
      undoBtn.disabled = busy || undoStack.length === 0 || winner !== 0;
      hintBtn.disabled = busy || winner !== 0 || !isMyTurn();
      resignBtn.disabled = winner !== 0 || busy;
    }

    applyPieceBadges();
    renderEvalBar();
    renderBloodBar();
    renderLegends();
    renderOnlineUI();
    renderWinnerUI(false);
    renderHistory();
    renderCaptures();
    if (mode !== 'online' && mode !== 'puzzle') save();
  }

  function renderHistory() {
    historyEl.innerHTML = '';
    const rows = Math.ceil(history.length / 2);
    for (let r = 0; r < rows; r++) {
      const li = document.createElement('li');
      const n = document.createElement('span'); n.className = 'num'; n.textContent = (r + 1) + '.';
      const a = document.createElement('span'); a.className = 'red-move'; a.textContent = history[r * 2] ? history[r * 2].text : '';
      const b = document.createElement('span'); b.className = 'ivory-move'; b.textContent = history[r * 2 + 1] ? history[r * 2 + 1].text : '';
      li.append(n, a, b);
      historyEl.appendChild(li);
    }
    historyEl.scrollTop = historyEl.scrollHeight;
    moveCount.textContent = history.length ? '(' + history.length + ')' : '';
  }

  function renderCaptures() {
    const mini = (v) => {
      const s = document.createElement('span');
      s.className = 'mini ' + (E.sideOf(v) === RED ? 'red' : 'ivory');
      if (E.isKing(v)) s.textContent = '♛';
      return s;
    };
    const fill = (el, arr) => {
      el.innerHTML = '';
      if (!arr.length) {
        const e = document.createElement('span'); e.className = 'mini empty'; e.textContent = '—'; el.appendChild(e);
      } else arr.forEach((v) => el.appendChild(mini(v)));
    };
    fill(capturedByRedEl, capturedByRed);
    fill(capturedByIvoryEl, capturedByIvory);
  }

  /* ---------- Profile Modal ---------- */
  function renderProfileModal() {
    pElo.textContent = String(profile.elo);
    pRecord.textContent = profile.wins + '-' + profile.losses + '-' + profile.draws;
    pStreak.textContent = String(profile.streak);
    pBest.textContent = String(profile.bestStreak);
    pCaptures.textContent = String(profile.captures);
    pPuzzles.textContent = profile.solvedPuzzles.length + '/' + F.PUZZLES.length;
    toggleEvalBar.checked = !!profile.evalBarOn;
    toggleHaptics.checked = !!profile.hapticsOn;

    themePicker.innerHTML = '';
    F.THEMES.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.theme = t.id;
      btn.className = 'theme-card' + (profile.theme === t.id ? ' active' : '');
      btn.innerHTML = '<span class="theme-swatches">' +
        t.swatch.map((c) => '<i style="background:' + c + '"></i>').join('') +
        '</span><span>' + t.name + '</span>';
      btn.addEventListener('click', () => { applyTheme(t.id); snd.select(); });
      themePicker.appendChild(btn);
    });

    achCount.textContent = profile.achievements.length + '/' + F.ACHIEVEMENTS.length;
    achGrid.innerHTML = '';
    F.ACHIEVEMENTS.forEach((a) => {
      const unlocked = profile.achievements.indexOf(a.id) !== -1;
      const div = document.createElement('div');
      div.className = 'ach-item' + (unlocked ? ' unlocked' : '');
      div.innerHTML = '<span class="ach-icon">' + a.icon + '</span>' +
        '<div class="ach-text"><strong>' + a.title + '</strong><span>' + a.desc + '</span></div>';
      achGrid.appendChild(div);
    });
  }

  /* ---------- Turn, Draw & Winner Logic ---------- */
  function pushUndo() {
    if (mode === 'online' || mode === 'puzzle') return;
    undoStack.push({
      board: Array.from(board),
      turn, winner, winReason, lastMove,
      history: history.slice(),
      capturedByRed: capturedByRed.slice(),
      capturedByIvory: capturedByIvory.slice(),
      blood: Object.assign({}, blood),
      shields: Object.assign({}, shields),
      quietHalfMoves,
      positionCounts: Array.from(positionCounts.entries()),
    });
    if (undoStack.length > 40) undoStack.shift();
  }

  function declareWinner(w, reason, playAudio) {
    stopTimer();
    winner = w;
    winReason = reason;
    winnerDismissed = false;
    selected = null;
    chain = null;
    legalCache = [];
    hintMove = null;
    activeAbility = null;
    busy = false;
    lastEloDelta = null;

    if (playAudio) {
      if (w === DRAW) {
        snd.draw();
      } else {
        const iWon = mode === 'local' ? true : (mode === 'online' ? w === mySide : w === RED);
        if (iWon) snd.win();
        else snd.lose();
      }

      if (mode === 'ai' || mode === 'online') {
        const outcome = w === DRAW ? 'draw' : ((mode === 'online' ? w === mySide : w === RED) ? 'win' : 'loss');
        const counts = E.countPieces(board);
        const myLeft = (mode === 'online' ? mySide : RED) === RED ? counts.red : counts.ivory;
        const res = F.recordMatchResult(profile, { outcome, mode, level, remainingPieces: myLeft });
        lastEloDelta = res.deltaElo;
        showAchievementToasts(res.unlocked);
      }
    }

    aiInfo.textContent = w === DRAW
      ? reasonLabel(DRAW, reason)
      : sideName(w) + ' won · ' + reasonLabel(w, reason) + ' (' + history.length + ' plies)';
    render();
    renderWinnerUI(true);
  }

  function checkWinner(repCount) {
    const counts = E.countPieces(board);
    const nextSide = E.opponent(turn);
    const nextShielded = activeShieldedFor(nextSide);
    if (counts.ivory === 0) { declareWinner(RED, 'captured', true); return true; }
    if (counts.red === 0) { declareWinner(IVORY, 'captured', true); return true; }
    if (E.legalMoves(board, nextSide, undefined, nextShielded).length === 0) {
      declareWinner(E.opponent(nextSide), 'no-moves', true);
      return true;
    }
    if (mode !== 'puzzle') {
      if (quietHalfMoves >= 80) { declareWinner(DRAW, 'forty-move', true); return true; }
      if (repCount >= 3) { declareWinner(DRAW, 'repetition', true); return true; }
    }
    return false;
  }

  function finishMove(move, isRemote) {
    const before = board;
    const movingPiece = before[move.from];
    const mover = E.sideOf(movingPiece);
    const hadCapOrMan = move.captures.length > 0 || !E.isKing(movingPiece);

    for (const cap of move.captures) {
      const taken = before[cap];
      if (!taken) continue;
      if (mover === RED) capturedByRed.push(taken);
      else capturedByIvory.push(taken);
    }
    board = E.applyMove(board, move);
    lastMove = { from: move.from, to: move.to };
    hintMove = null;

    // Clear opponent's shield now that this turn resolved
    shields[bloodKey(E.opponent(mover))] = -1;

    // Blood Moon altar charge
    if (ruleset === 'bloodmoon' && mode !== 'puzzle' && ALTARS.indexOf(move.to) !== -1) {
      const bk = bloodKey(mover);
      if (blood[bk] < 3) {
        blood[bk]++;
        snd.blood();
        spawnFloat(move.to, '+1 BLOOD', '#ff9aa8');
      }
    }

    // Track achievements for human moves
    if (!isRemote && mode !== 'puzzle' && (mode === 'local' || mover === (mode === 'online' ? mySide : RED))) {
      const newly = F.recordMoveStats(profile, move.captures.length, move.promote);
      showAchievementToasts(newly);
    }

    // Juice for multi-captures
    if (move.captures.length >= 2) {
      shakeBoard();
      spawnFloat(move.to, move.captures.length >= 3 ? 'TRIPLE! ×' + move.captures.length : 'DOUBLE! ×2', '#ffbc82');
    }

    const text = coordText(move.from, move.to, move.captures.length > 0) + (move.promote ? ' ♛' : '');
    history.push({ side: mover, text, move });
    if (move.promote) snd.promote();
    selected = null;
    chain = null;
    legalCache = [];

    return trackRepetitionAfterMove(hadCapOrMan);
  }

  function evaluatePuzzleMove(move) {
    const p = F.PUZZLES[puzzleIdx];
    const ok = move.path.join(',') === p.solutionPath.join(',');
    if (ok) {
      puzzleSolvedNow = true;
      snd.win();
      spawnFloat(move.to, 'SOLVED! ★', '#9ef5c6');
      const newly = F.recordPuzzleSolved(profile, p.id);
      showAchievementToasts(newly);
      showToast('Puzzle solved! ' + p.solutionLabel, 2800);
      render();
    } else {
      snd.error();
      shakeBoard();
      spawnFloat(move.to, 'TRY AGAIN', '#ff9ba3');
      showToast('Not the strongest move — try another!', 2200);
      setTimeout(() => {
        if (mode === 'puzzle' && !puzzleSolvedNow) loadPuzzle(puzzleIdx);
      }, 650);
    }
  }

  function doLocalMove(move, startHop, movingPiece, isRemote) {
    if (!isRemote) pushUndo();
    busy = true;
    chain = null;
    selected = null;
    legalCache = [];
    activeAbility = null;
    hintMove = null;
    render();

    const fromHop = startHop || 0;
    const piece = movingPiece || findPieceAt(move.path[fromHop]);
    const token = ++animToken;
    (async () => {
      for (let i = fromHop; i < move.path.length - 1; i++) {
        const to = move.path[i + 1];
        const isLast = i === move.path.length - 2;
        const cap = i < move.captures.length ? move.captures[i] : null;
        const ok = await animateHop(piece, move.path[i], to, cap, isLast && move.promote);
        if (!ok || token !== animToken) return;
      }
      const mover = E.sideOf(board[move.from]);
      const repCount = finishMove(move, isRemote);
      syncPieces();
      busy = false;

      if (mode === 'puzzle') {
        evaluatePuzzleMove(move);
        return;
      }

      if (mode === 'online' && !isRemote && net && netState.connected) {
        net.send({ type: 'move', move, seq: history.length });
      }

      if (checkWinner(repCount)) return;
      turn = E.opponent(mover);
      startTimer();
      render();
      if (mode === 'ai' && turn === IVORY) {
        await aiTurn();
      }
    })();
  }

  function isPromotionLanding(pieceVal, destIdx) {
    if (E.isKing(pieceVal)) return false;
    const side = E.sideOf(pieceVal);
    const r = destIdx >> 3;
    return (side === RED && r === 0) || (side === IVORY && r === 7);
  }

  function handleSquareAction(idx) {
    if (!isMyTurn() || idx < 0) return;

    if (activeAbility) {
      tryUseAbilityOnSquare(idx);
      return;
    }

    const side = turn;
    const shielded = activeShieldedFor(side);
    const v = board[idx];

    if (chain) {
      const opts = legalCache.filter((m) => m.path[1] === idx);
      if (!opts.length) return;
      const from = chain.at;
      const cap = (from + idx) / 2;
      const movingVal = chain.board[from];
      const promoteNow = isPromotionLanding(movingVal, idx);
      const piece = findPieceAt(from);

      chain.captured.push(cap);
      chain.path.push(idx);
      chain.board[idx] = promoteNow ? side * 2 : movingVal;
      chain.board[from] = 0;
      chain.board[cap] = 0;
      chain.at = idx;

      busy = true;
      const token = ++animToken;
      animateHop(piece, from, idx, cap, promoteNow).then((ok) => {
        if (!ok || token !== animToken) return;
        busy = false;
        const more = promoteNow
          ? []
          : E.legalMoves(chain.board, side, idx, shielded).filter((m) => m.captures.length > 0);
        if (more.length) {
          selected = idx;
          legalCache = more;
          render();
        } else {
          const move = {
            from: chain.from,
            to: idx,
            path: chain.path.slice(),
            captures: chain.captured.slice(),
            promote: promoteNow || (E.isKing(chain.board[idx]) && !E.isKing(board[chain.from])),
          };
          doLocalMove(move, chain.path.length - 1, findPieceAt(chain.at), false);
        }
      });
      return;
    }

    const all = E.legalMoves(board, side, undefined, shielded);
    const fromHere = all.filter((m) => m.from === idx);
    if (selected !== null) {
      const matches = legalCache.filter((m) => m.path[1] === idx);
      if (matches.length) {
        const opt = matches[0];
        const cap = opt.captures.length ? (selected + idx) / 2 : null;
        if (cap !== null) {
          const movingVal = board[selected];
          const promoteNow = isPromotionLanding(movingVal, idx);
          const vb = board.slice();
          vb[selected] = 0;
          vb[cap] = 0;
          vb[idx] = promoteNow ? side * 2 : movingVal;
          const more = promoteNow
            ? []
            : E.legalMoves(vb, side, idx, shielded).filter((m) => m.captures.length > 0);
          if (more.length) {
            chain = { base: board.slice(), board: vb, from: selected, at: idx, path: [selected, idx], captured: [cap] };
            selected = idx;
            legalCache = more;
            busy = true;
            const token = ++animToken;
            animateHop(findPieceAt(chain.path[0]), chain.path[0], idx, cap, false).then((ok) => {
              if (!ok || token !== animToken) return;
              busy = false;
              render();
            });
          } else {
            doLocalMove({ from: selected, to: idx, path: [selected, idx], captures: [cap], promote: promoteNow }, 0, null, false);
          }
          return;
        }
        doLocalMove(opt, 0, null, false);
        return;
      }
    }

    if (v && E.sideOf(v) === side && fromHere.length) {
      selected = idx;
      legalCache = fromHere;
      hintMove = null;
      snd.select();
      render();
    } else {
      selected = null;
      legalCache = [];
      render();
    }
  }

  /* ---------- AI & Hint Worker ---------- */
  let worker = null;
  let workerBroken = false;
  function ensureWorker() {
    if (worker || workerBroken) return worker;
    try {
      worker = new Worker('worker.js');
      worker.onmessage = (e) => {
        const msg = e.data;
        if (msg.id !== requestId || !pendingRequest) return;
        const action = pendingRequest.action;
        pendingRequest = null;
        if (!msg.ok) { aiInfo.textContent = 'AI error: ' + msg.error; return; }
        if (action === 'hint') {
          if (msg.result && msg.result.move) {
            hintMove = msg.result.move;
            selected = hintMove.from;
            legalCache = E.legalMoves(board, turn, hintMove.from, activeShieldedFor(turn));
            aiInfo.textContent = 'Hint: ' + coordText(hintMove.from, hintMove.to, hintMove.captures.length > 0) +
              ' (depth ' + msg.result.depth + ')';
            snd.select();
            render();
          }
          return;
        }
        aiInfo.textContent = 'Ivory · d' + msg.result.depth + ' · ' + msg.result.nodes + ' nodes · ' + msg.elapsed + 'ms';
        playAIMove(msg.result.move);
      };
      worker.onerror = () => { workerBroken = true; worker = null; };
    } catch (_) {
      workerBroken = true;
    }
    return worker;
  }

  function requestWorker(action, side, searchLevel) {
    const id = ++requestId;
    const opts = {
      shielded: activeShieldedFor(side),
      altarsBonus: ruleset === 'bloodmoon',
    };
    const w = ensureWorker();
    if (w) {
      pendingRequest = { id, action };
      w.postMessage({ id, action, board: Array.from(board), side, level: searchLevel, opts });
    } else {
      setTimeout(() => {
        if (id !== requestId || winner) return;
        const t0 = Date.now();
        const res = E.bestMove(new Int8Array(board), side, searchLevel, opts);
        if (id !== requestId || winner) return;
        if (action === 'hint' && res && res.move) {
          hintMove = res.move;
          selected = hintMove.from;
          legalCache = E.legalMoves(board, turn, hintMove.from, opts.shielded);
          aiInfo.textContent = 'Hint: ' + coordText(hintMove.from, hintMove.to, hintMove.captures.length > 0);
          render();
        } else if (action === 'move' && res && res.move) {
          aiInfo.textContent = 'Ivory · d' + res.depth + ' · ' + res.nodes + ' nodes · ' + (Date.now() - t0) + 'ms';
          playAIMove(res.move);
        }
      }, 30);
    }
  }

  function requestHint() {
    if (mode === 'puzzle') {
      const p = F.PUZZLES[puzzleIdx];
      hintMove = { from: p.solutionPath[0], to: p.solutionPath[1] };
      showToast('Hint: ' + p.hint, 3200);
      snd.select();
      render();
      return;
    }
    if (!isMyTurn() || winner) return;
    aiInfo.textContent = 'Thinking of a hint…';
    requestWorker('hint', turn, 'hint');
  }

  async function aiTurn() {
    if (winner || turn !== IVORY || mode !== 'ai') return;
    render();
    requestWorker('move', IVORY, level);
  }

  async function playAIMove(move) {
    if (!move || winner || turn !== IVORY || mode !== 'ai') return;
    busy = true;
    render();
    const piece = findPieceAt(move.from);
    const token = ++animToken;
    for (let i = 0; i < move.path.length - 1; i++) {
      const to = move.path[i + 1];
      const isLast = i === move.path.length - 2;
      const cap = i < move.captures.length ? move.captures[i] : null;
      const ok = await animateHop(piece, move.path[i], to, cap, isLast && move.promote);
      if (!ok || token !== animToken) return;
    }
    const repCount = finishMove(move, true);
    syncPieces();
    busy = false;
    if (checkWinner(repCount)) return;
    turn = RED;
    startTimer();
    render();
  }

  /* ---------- Puzzle Loader ---------- */
  function loadPuzzle(idx) {
    animToken++;
    requestId++;
    pendingRequest = null;
    stopTimer();
    puzzleIdx = (idx + F.PUZZLES.length) % F.PUZZLES.length;
    const p = F.PUZZLES[puzzleIdx];
    board = new Int8Array(p.board);
    turn = p.turn;
    winner = 0;
    winReason = '';
    winnerDismissed = false;
    lastEloDelta = null;
    puzzleSolvedNow = false;
    selected = null;
    chain = null;
    legalCache = [];
    lastMove = null;
    hintMove = null;
    activeAbility = null;
    history = [];
    capturedByRed = [];
    capturedByIvory = [];
    undoStack = [];
    busy = false;
    blood = { red: 0, ivory: 0 };
    shields = { red: -1, ivory: -1 };
    resetRepetition();
    aiInfo.textContent = 'Puzzle: ' + p.title + ' (' + p.difficulty + ')';
    if (flipped) setFlipped(false);
    else { buildBoardDOM(); rebuildPieces(); render(); }
  }

  /* ---------- Online Chat & Emotes ---------- */
  function appendChat(sender, text, isMe) {
    chatMessages.push({ sender, text, isMe });
    if (chatMessages.length > 40) chatMessages.shift();
    const div = document.createElement('div');
    div.className = 'chat-msg' + (isMe ? ' me' : '');
    div.innerHTML = '<strong>' + escapeHtml(sender) + ':</strong> ' + escapeHtml(text);
    chatLog.appendChild(div);
    chatLog.scrollTop = chatLog.scrollHeight;
    if (!isMe) {
      chatUnread.hidden = false;
      chatPop.textContent = sender + ': ' + text;
      chatPop.hidden = false;
      clearTimeout(chatPopTimer);
      chatPopTimer = setTimeout(() => { chatPop.hidden = true; }, 3200);
      snd.notify();
    }
  }

  function sendChatText(raw) {
    const text = String(raw || '').trim().slice(0, 100);
    if (!text || !netState.connected || !net) return;
    appendChat(profile.name || 'You', text, true);
    net.send({ type: 'chat', name: profile.name || 'Player', text });
  }

  /* ---------- Online Multiplayer Wiring ---------- */
  function serializeState() {
    return {
      board: Array.from(board),
      turn, winner, winReason, lastMove,
      history, capturedByRed, capturedByIvory,
      blood, shields, ruleset, timerSec,
      hostSide: hostStartsAs,
      quietHalfMoves,
    };
  }

  function applySerializedState(s) {
    if (!s || !Array.isArray(s.board) || s.board.length !== 64) return;
    animToken++;
    requestId++;
    pendingRequest = null;
    busy = false;
    board = new Int8Array(s.board);
    turn = s.turn === IVORY ? IVORY : RED;
    winner = s.winner || 0;
    winReason = s.winReason || '';
    winnerDismissed = false;
    lastMove = s.lastMove || null;
    history = Array.isArray(s.history) ? s.history : [];
    capturedByRed = Array.isArray(s.capturedByRed) ? s.capturedByRed : [];
    capturedByIvory = Array.isArray(s.capturedByIvory) ? s.capturedByIvory : [];
    blood = s.blood || { red: 0, ivory: 0 };
    shields = s.shields || { red: -1, ivory: -1 };
    if (s.ruleset) ruleset = s.ruleset;
    if (typeof s.timerSec === 'number') timerSec = s.timerSec;
    if (typeof s.hostSide === 'number' && netState.role === 'guest') {
      mySide = E.opponent(s.hostSide);
      flipped = (mySide === IVORY);
    }
    quietHalfMoves = s.quietHalfMoves || 0;
    selected = null;
    chain = null;
    legalCache = [];
    hintMove = null;
    activeAbility = null;
    undoStack = [];
    resetRepetition();
    buildBoardDOM();
    rebuildPieces();
    startTimer();
    render();
    if (winner) renderWinnerUI(false);
  }

  function resetBoardState() {
    animToken++;
    requestId++;
    pendingRequest = null;
    busy = false;
    stopTimer();
    board = E.initialBoard();
    turn = RED;
    winner = 0;
    winReason = '';
    winnerDismissed = false;
    lastEloDelta = null;
    selected = null;
    chain = null;
    legalCache = [];
    lastMove = null;
    hintMove = null;
    activeAbility = null;
    history = [];
    capturedByRed = [];
    capturedByIvory = [];
    undoStack = [];
    blood = { red: 0, ivory: 0 };
    shields = { red: -1, ivory: -1 };
    rematchRequestedByMe = false;
    rematchRequestedByOpp = false;
    resetRepetition();
    aiInfo.textContent = mode === 'online' ? 'Online match started.' : 'Ready when you are.';
    buildBoardDOM();
    rebuildPieces();
    startTimer();
    render();
  }

  function findMatchingLegalMove(remoteMove) {
    if (!remoteMove || !Array.isArray(remoteMove.path) || remoteMove.path.length < 2) return null;
    const legal = E.legalMoves(board, turn, undefined, activeShieldedFor(turn));
    const key = remoteMove.path.join(',');
    return legal.find((m) => m.path.join(',') === key) || null;
  }

  function bindOnlineClient() {
    if (!net) return;
    net.on('status', (st) => {
      const wasConnected = netState.connected;
      netState = st;

      if (st.state === 'waiting') {
        hostStartsAs = RED;
        mySide = RED;
        if (flipped) setFlipped(false);
      } else if (st.state === 'connecting') {
        mySide = IVORY;
        if (!flipped) setFlipped(true);
      } else if (st.state === 'connected' && !wasConnected) {
        snd.notify();
        net.send({ type: 'hello', name: profile.name || 'Player' });
        if (st.role === 'host') {
          mySide = hostStartsAs;
          flipped = (mySide === IVORY);
          if (history.length > 0 && !winner) {
            // Preserve live match on reconnect
            net.send({ type: 'state_sync', state: serializeState() });
            startTimer();
            showToast('Opponent reconnected! Match resumed.');
          } else {
            resetBoardState();
            net.send({ type: 'start', state: serializeState() });
            showToast('Friend joined! You play ' + sideName(mySide) + '.');
          }
        } else {
          showToast('Connected! Syncing board…');
        }
      } else if (st.state === 'disconnected' && wasConnected) {
        stopTimer();
        rematchRequestedByMe = false;
        rematchRequestedByOpp = false;
        showToast('Opponent disconnected.');
      }
      render();
    });

    net.on('message', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'hello' && msg.name) {
        oppName = String(msg.name).slice(0, 18);
        render();
        return;
      }
      if (msg.type === 'chat' && msg.text) {
        appendChat(String(msg.name || oppName).slice(0, 18), String(msg.text).slice(0, 100), false);
        return;
      }
      if (msg.type === 'start' || msg.type === 'state_sync') {
        applySerializedState(msg.state);
        rematchRequestedByMe = false;
        rematchRequestedByOpp = false;
        aiInfo.textContent = 'Synced · You play ' + sideName(mySide);
        render();
        return;
      }
      if (msg.type === 'move') {
        if (winner || turn === mySide) return;
        const verified = findMatchingLegalMove(msg.move);
        if (!verified) {
          if (netState.role === 'guest') net.send({ type: 'sync_request' });
          else net.send({ type: 'state_sync', state: serializeState() });
          return;
        }
        doLocalMove(verified, 0, null, true);
        return;
      }
      if (msg.type === 'ability' && ruleset === 'bloodmoon') {
        const s = msg.side === IVORY ? IVORY : RED;
        const bk = bloodKey(s);
        if (msg.kind === 'shield' && blood[bk] >= 1 && typeof msg.idx === 'number') {
          blood[bk]--;
          shields[bk] = msg.idx;
          snd.shield();
          spawnRing(msg.idx, '#78dcff');
          spawnFloat(msg.idx, 'SHIELDED!', '#9ee6ff');
          render();
        } else if (msg.kind === 'eclipse' && blood[bk] >= 3 && typeof msg.idx === 'number') {
          blood[bk] -= 3;
          board[msg.idx] = s * 2;
          snd.eclipse();
          spawnRing(msg.idx, '#ff9aa8');
          spawnFloat(msg.idx, 'ECLIPSE ♛', '#ffe3a8');
          syncPieces();
          render();
        }
        return;
      }
      if (msg.type === 'sync_request') {
        if (netState.role === 'host') net.send({ type: 'state_sync', state: serializeState() });
        return;
      }
      if (msg.type === 'resign') {
        if (winner) return;
        declareWinner(E.opponent(msg.side === IVORY ? IVORY : RED), 'resign', true);
        return;
      }
      if (msg.type === 'timeout') {
        if (winner) return;
        declareWinner(E.opponent(msg.side === IVORY ? IVORY : RED), 'timeout', true);
        return;
      }
      if (msg.type === 'rematch_request') {
        rematchRequestedByOpp = true;
        snd.notify();
        showToast('Opponent wants a rematch! Colors swap.');
        render();
        return;
      }
      if (msg.type === 'rematch_accept') {
        if (netState.role === 'host') {
          hostStartsAs = E.opponent(hostStartsAs);
          mySide = hostStartsAs;
          flipped = (mySide === IVORY);
          resetBoardState();
          net.send({ type: 'start', state: serializeState() });
        }
        showToast('Rematch started! Colors swapped.');
        return;
      }
      if (msg.type === 'rematch_decline') {
        rematchRequestedByMe = false;
        showToast('Opponent declined the rematch.');
        render();
      }
    });
  }

  function handleRematchOrNew() {
    if (mode === 'puzzle') { loadPuzzle(puzzleIdx); return; }
    if (mode === 'online') {
      if (!netState.connected) return;
      if (rematchRequestedByOpp) {
        if (netState.role === 'host') {
          hostStartsAs = E.opponent(hostStartsAs);
          mySide = hostStartsAs;
          flipped = (mySide === IVORY);
          resetBoardState();
          net.send({ type: 'start', state: serializeState() });
        } else {
          net.send({ type: 'rematch_accept' });
          showToast('Rematch accepted! Swapping colors…');
        }
        return;
      }
      if (winner) {
        rematchRequestedByMe = true;
        net.send({ type: 'rematch_request' });
        showToast('Rematch request sent…');
        render();
        return;
      }
      if (window.confirm('Start a new game for both players?')) {
        resetBoardState();
        net.send({ type: 'start', state: serializeState() });
      }
      return;
    }
    resetBoardState();
  }

  function handleResign() {
    if (winner || busy || mode === 'puzzle') return;
    const resigningSide = mode === 'online' ? mySide : (mode === 'local' ? turn : RED);
    if (!window.confirm('Resign as ' + sideName(resigningSide) + '?')) return;
    if (mode === 'online' && net && netState.connected) net.send({ type: 'resign', side: resigningSide });
    declareWinner(E.opponent(resigningSide), 'resign', true);
  }

  async function copyText(text, label) {
    if (!text) return;
    try { await navigator.clipboard.writeText(text); showToast(label + ' copied!'); }
    catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); showToast(label + ' copied!'); } catch (_) {}
      ta.remove();
    }
  }

  /* ---------- Mode Switching & Persistence ---------- */
  function setMode(nextMode) {
    if (nextMode === mode) return;
    if (mode === 'online' && nextMode !== 'online' && net && netState.state !== 'idle') {
      if (netState.connected && !window.confirm('Leave your current online match?')) return;
      net.leave();
      setFlipped(false);
    }
    stopTimer();
    mode = nextMode;
    selected = null;
    chain = null;
    legalCache = [];
    hintMove = null;
    activeAbility = null;

    if (mode === 'puzzle') {
      loadPuzzle(puzzleIdx);
      return;
    }
    if (mode === 'online') {
      requestId++;
      pendingRequest = null;
      busy = false;
      aiInfo.textContent = 'Host or join a room to play online.';
    } else {
      flipped = false;
      if (!load()) resetBoardState();
      else {
        buildBoardDOM();
        rebuildPieces();
        startTimer();
        if (mode === 'ai' && turn === IVORY && !winner) aiTurn();
      }
    }
    render();
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        board: Array.from(board), turn, winner, winReason, lastMove, history,
        capturedByRed, capturedByIvory, level, soundOn, ruleset, timerSec,
        blood, shields, quietHalfMoves,
      }));
    } catch (_) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!s || !Array.isArray(s.board) || s.board.length !== 64) return false;
      board = new Int8Array(s.board);
      turn = s.turn === IVORY ? IVORY : RED;
      winner = s.winner || 0;
      winReason = s.winReason || '';
      winnerDismissed = !!winner;
      lastMove = s.lastMove || null;
      history = Array.isArray(s.history) ? s.history : [];
      capturedByRed = Array.isArray(s.capturedByRed) ? s.capturedByRed : [];
      capturedByIvory = Array.isArray(s.capturedByIvory) ? s.capturedByIvory : [];
      if (s.level) level = s.level;
      if (typeof s.soundOn === 'boolean') soundOn = s.soundOn;
      if (s.ruleset) ruleset = s.ruleset;
      if (typeof s.timerSec === 'number') timerSec = s.timerSec;
      blood = s.blood || { red: 0, ivory: 0 };
      shields = s.shields || { red: -1, ivory: -1 };
      quietHalfMoves = s.quietHalfMoves || 0;
      resetRepetition();
      return true;
    } catch (_) { return false; }
  }

  function undo() {
    if (mode === 'online' || mode === 'puzzle' || busy || !undoStack.length || winner) return;
    animToken++;
    requestId++;
    pendingRequest = null;
    const s = undoStack.pop();
    board = new Int8Array(s.board);
    turn = s.turn;
    winner = s.winner;
    winReason = s.winReason || '';
    lastMove = s.lastMove;
    history = s.history;
    capturedByRed = s.capturedByRed;
    capturedByIvory = s.capturedByIvory;
    blood = s.blood || { red: 0, ivory: 0 };
    shields = s.shields || { red: -1, ivory: -1 };
    quietHalfMoves = s.quietHalfMoves || 0;
    positionCounts = new Map(s.positionCounts || []);
    selected = null;
    chain = null;
    legalCache = [];
    hintMove = null;
    activeAbility = null;
    rebuildPieces();
    startTimer();
    render();
  }

  function setLevel(l) {
    level = l;
    document.querySelectorAll('#difficulty button').forEach((b) =>
      b.classList.toggle('active', b.dataset.level === l));
    save();
  }

  /* ---------- PWA Registration ---------- */
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (_) {}
    deferredPrompt = null;
    installBtn.hidden = true;
  });

  /* ---------- Event Wiring ---------- */
  applyTheme(profile.theme);
  playerNameInput.value = profile.name || 'Player';
  playerNameInput.addEventListener('change', () => {
    profile.name = playerNameInput.value.trim().slice(0, 18) || 'Player';
    playerNameInput.value = profile.name;
    F.saveProfile(profile);
    renderLegends();
  });

  // Emotes bar
  F.EMOTES.forEach((em) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'emote-btn';
    b.textContent = em;
    b.addEventListener('click', () => sendChatText(em));
    emoteBar.appendChild(b);
  });
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendChatText(chatInput.value);
    chatInput.value = '';
    chatUnread.hidden = true;
  });
  chatInput.addEventListener('focus', () => { chatUnread.hidden = true; });

  bindOnlineClient();
  const params = new URLSearchParams(window.location.search);
  const urlRoom = Online ? Online.getRoomFromLocation() : '';
  const urlMode = params.get('mode');
  const restored = load();
  setLevel(level);
  soundBtn.textContent = soundOn ? '♪ Sound: On' : '♪ Sound: Off';
  buildBoardDOM();

  if (urlRoom && net) {
    mode = 'online';
    resetBoardState();
    roomCodeInput.value = urlRoom;
    render();
    net.joinRoom(urlRoom);
  } else if (urlMode === 'puzzle') {
    mode = 'puzzle';
    loadPuzzle(F.getDailyPuzzleIndex());
  } else if (urlMode === 'online') {
    mode = 'online';
    resetBoardState();
  } else {
    rebuildPieces();
    startTimer();
    render();
    if (restored && mode === 'ai' && turn === IVORY && !winner) aiTurn();
  }

  document.querySelectorAll('#modeSwitch button').forEach((b) =>
    b.addEventListener('click', () => { setMode(b.dataset.mode); snd.select(); }));

  document.querySelectorAll('#rulesetSwitch button').forEach((b) =>
    b.addEventListener('click', () => {
      const next = b.dataset.ruleset;
      if (next === ruleset) return;
      ruleset = next;
      profile.ruleset = next;
      F.saveProfile(profile);
      if (mode !== 'puzzle') resetBoardState();
      if (mode === 'online' && netState.connected && netState.role === 'host') {
        net.send({ type: 'start', state: serializeState() });
      }
      snd.select();
      showToast(next === 'bloodmoon' ? '🩸 Blood Moon Variant active!' : 'Classic English Draughts active');
    }));

  timerSelect.addEventListener('change', () => {
    timerSec = parseInt(timerSelect.value, 10) || 0;
    profile.timerSec = timerSec;
    F.saveProfile(profile);
    startTimer();
    if (mode === 'online' && netState.connected && netState.role === 'host') {
      net.send({ type: 'state_sync', state: serializeState() });
    }
    snd.select();
  });

  abilityShieldBtn.addEventListener('click', () => {
    if (!isMyTurn() || chain) return;
    activeAbility = activeAbility === 'shield' ? null : 'shield';
    snd.select();
    render();
  });
  abilityEclipseBtn.addEventListener('click', () => {
    if (!isMyTurn() || chain) return;
    activeAbility = activeAbility === 'eclipse' ? null : 'eclipse';
    snd.select();
    render();
  });

  puzzleHintBtn.addEventListener('click', requestHint);
  puzzleResetBtn.addEventListener('click', () => loadPuzzle(puzzleIdx));
  puzzleNextBtn.addEventListener('click', () => loadPuzzle(puzzleIdx + 1));

  $('onlineQuickBtn').addEventListener('click', () => {
    setMode('online');
    onlineControls.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  createRoomBtn.addEventListener('click', () => { if (net) { resetBoardState(); net.createRoom(); } });
  joinRoomBtn.addEventListener('click', () => { if (net) { resetBoardState(); net.joinRoom(roomCodeInput.value); } });
  roomCodeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoomBtn.click(); });
  copyCodeBtn.addEventListener('click', () => copyText(netState.code, 'Room code'));
  copyLinkBtn.addEventListener('click', () => copyText(netState.shareUrl, 'Invite link'));
  shareLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.share({
        title: 'Play Bloodline Checkers with me!',
        text: 'Join my Bloodline Checkers match (Room ' + netState.code + ')',
        url: netState.shareUrl,
      });
    } catch (_) {}
  });
  reconnectBtn.addEventListener('click', () => { if (net) net.reconnect(); });
  leaveRoomBtn.addEventListener('click', () => {
    if (!net) return;
    if (netState.connected && !window.confirm('Leave this online room?')) return;
    net.leave();
    resetBoardState();
    setFlipped(false);
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.has('room')) { u.searchParams.delete('room'); window.history.replaceState({}, '', u.toString()); }
    } catch (_) {}
  });

  acceptRematchBtn.addEventListener('click', handleRematchOrNew);
  declineRematchBtn.addEventListener('click', () => {
    rematchRequestedByOpp = false;
    if (net && netState.connected) net.send({ type: 'rematch_decline' });
    render();
  });

  newBtn.addEventListener('click', handleRematchOrNew);
  playAgainBtn.addEventListener('click', handleRematchOrNew);
  bannerRematchBtn.addEventListener('click', handleRematchOrNew);
  statusNewBtn.addEventListener('click', handleRematchOrNew);

  viewBoardBtn.addEventListener('click', () => { winnerDismissed = true; winnerModal.hidden = true; });
  bannerShowBtn.addEventListener('click', () => { winnerDismissed = false; renderWinnerUI(false); });
  showWinnerBtn.addEventListener('click', () => { winnerDismissed = false; renderWinnerUI(false); });

  undoBtn.addEventListener('click', undo);
  hintBtn.addEventListener('click', requestHint);
  resignBtn.addEventListener('click', handleResign);
  flipBtn.addEventListener('click', () => { setFlipped(!flipped); snd.select(); });
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? '♪ Sound: On' : '♪ Sound: Off';
    if (soundOn) snd.select();
    save();
  });
  document.querySelectorAll('#difficulty button').forEach((b) =>
    b.addEventListener('click', () => { setLevel(b.dataset.level); snd.select(); }));

  // Profile modal
  profileBtn.addEventListener('click', () => { renderProfileModal(); profileModal.hidden = false; });
  const closeProfile = () => { profileModal.hidden = true; };
  $('closeProfile').addEventListener('click', closeProfile);
  $('closeProfileTop').addEventListener('click', closeProfile);
  profileModal.addEventListener('click', (e) => { if (e.target === profileModal) closeProfile(); });
  toggleEvalBar.addEventListener('change', () => {
    profile.evalBarOn = toggleEvalBar.checked;
    F.saveProfile(profile);
    renderEvalBar();
  });
  toggleHaptics.addEventListener('change', () => {
    profile.hapticsOn = toggleHaptics.checked;
    F.saveProfile(profile);
  });
  $('resetStatsBtn').addEventListener('click', () => {
    if (!window.confirm('Reset your rating, wins, puzzles, and achievements?')) return;
    const keepTheme = profile.theme;
    const keepName = profile.name;
    localStorage.removeItem('bloodline-profile-v3');
    profile = F.loadProfile();
    profile.theme = keepTheme;
    profile.name = keepName;
    F.saveProfile(profile);
    renderProfileModal();
    render();
    showToast('Stats reset.');
  });

  // Rules modal
  const openRules = () => { rulesModal.hidden = false; };
  $('rulesBtn').addEventListener('click', openRules);
  $('rulesSideBtn').addEventListener('click', openRules);
  $('closeRules').addEventListener('click', () => { rulesModal.hidden = true; });
  rulesModal.addEventListener('click', (e) => { if (e.target === rulesModal) rulesModal.hidden = true; });
  winnerModal.addEventListener('click', (e) => {
    if (e.target === winnerModal) { winnerDismissed = true; winnerModal.hidden = true; }
  });

  document.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') {
      rulesModal.hidden = true;
      profileModal.hidden = true;
      activeAbility = null;
      if (!winnerModal.hidden) { winnerDismissed = true; winnerModal.hidden = true; }
      render();
      return;
    }
    if (rulesModal.hidden && profileModal.hidden && winnerModal.hidden) {
      if (e.key.toLowerCase() === 'u') undo();
      if (e.key.toLowerCase() === 'h') requestHint();
      if (e.key.toLowerCase() === 'n' && mode !== 'online') handleRematchOrNew();
    }
  });
})();
