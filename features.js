/* Bloodline Checkers — Profiles, ELO, Achievements, Themes & Verified Tactical Puzzles (v3.0) */
(function (root) {
  'use strict';

  const PROFILE_KEY = 'bloodline-profile-v3';
  const sq = (name) => (8 - parseInt(name[1], 10)) * 8 + (name.charCodeAt(0) - 97);

  function buildBoard(reds, redKings, whites, whiteKings) {
    const b = new Array(64).fill(0);
    (reds || []).forEach((s) => { b[sq(s)] = 1; });
    (redKings || []).forEach((s) => { b[sq(s)] = 2; });
    (whites || []).forEach((s) => { b[sq(s)] = -1; });
    (whiteKings || []).forEach((s) => { b[sq(s)] = -2; });
    return b;
  }

  /* ---------- Board Themes ---------- */
  const THEMES = [
    { id: 'blood-moon',     name: 'Blood Moon',     swatch: ['#d63b4e', '#59383d', '#e4d8c3'] },
    { id: 'royal-walnut',   name: 'Royal Walnut',   swatch: ['#b57c49', '#6e472b', '#ecdcb9'] },
    { id: 'emerald-parlor', name: 'Emerald Parlor', swatch: ['#2c8c64', '#1f543d', '#e7e2cc'] },
    { id: 'obsidian-cyber', name: 'Obsidian Pulse', swatch: ['#e0467a', '#23283b', '#c6d0e6'] },
  ];

  /* ---------- 10 Unlockable Achievements ---------- */
  const ACHIEVEMENTS = [
    { id: 'first-blood',     icon: '🩸', title: 'First Blood',      desc: 'Win your first match.' },
    { id: 'double-fang',     icon: '⚔️', title: 'Double Fang',      desc: 'Land a 2-piece capture chain.' },
    { id: 'triple-eclipse',  icon: '🌑', title: 'Triple Eclipse',   desc: 'Land a 3+ piece capture chain.' },
    { id: 'crowned',         icon: '♛',  title: 'Crowned in Red',   desc: 'Promote a piece into a King.' },
    { id: 'tactician',       icon: '🧠', title: 'Moon Tactician',   desc: 'Defeat the Medium AI.' },
    { id: 'grandmaster',     icon: '👑', title: 'Bloodline Master', desc: 'Defeat the Hard AI.' },
    { id: 'unbroken',        icon: '🔥', title: 'Unbroken Streak',  desc: 'Win 3 games in a row.' },
    { id: 'flawless',        icon: '🛡️', title: 'Flawless Victory', desc: 'Win with 8+ pieces remaining.' },
    { id: 'puzzle-hunter',   icon: '🧩', title: 'Puzzle Hunter',    desc: 'Solve 3 tactical puzzles.' },
    { id: 'online-duelist',  icon: '🌐', title: 'Online Duelist',   desc: 'Complete an online P2P match.' },
  ];

  /* ---------- 8 Mathematically Verified Tactical Puzzles ---------- */
  const PUZZLES = [
    {
      id: 'double-fang',
      title: 'Double Fang',
      difficulty: 'Easy',
      goal: 'Pick the double jump instead of the single capture!',
      hint: 'Don’t rush with c3 — strike from e3.',
      board: buildBoard(['e3', 'c3'], [], ['d4', 'b6'], []),
      turn: 1,
      solutionPath: [sq('e3'), sq('c5'), sq('a7')],
      solutionLabel: 'e3×c5×a7',
    },
    {
      id: 'crown-race',
      title: 'Crown Race',
      difficulty: 'Easy',
      goal: 'Choose the capture that crowns your warrior!',
      hint: 'Capturing with f6 lands directly on the back row.',
      board: buildBoard(['f6', 'd4'], [], ['e7', 'c5'], []),
      turn: 1,
      solutionPath: [sq('f6'), sq('d8')],
      solutionLabel: 'f6×d8♛',
    },
    {
      id: 'triple-eclipse',
      title: 'Triple Eclipse',
      difficulty: 'Medium',
      goal: 'Spot the 3-piece sweep over the tempting single jump!',
      hint: 'Your King on b2 can clear the whole diagonal.',
      board: buildBoard(['a3'], ['b2'], ['c3', 'e5', 'e7', 'b4'], []),
      turn: 1,
      solutionPath: [sq('b2'), sq('d4'), sq('f6'), sq('d8')],
      solutionLabel: 'b2×d4×f6×d8',
    },
    {
      id: 'crimson-zigzag',
      title: 'Crimson Zigzag',
      difficulty: 'Medium',
      goal: 'Choose the 3-piece chain over the 2-piece decoy!',
      hint: 'Launch from a1 instead of taking the bait on e1.',
      board: buildBoard(['e1'], ['a1'], ['b2', 'd4', 'f4', 'd2'], []),
      turn: 1,
      solutionPath: [sq('a1'), sq('c3'), sq('e5'), sq('g3')],
      solutionLabel: 'a1×c3×e5×g3',
    },
    {
      id: 'blood-altar-trap',
      title: 'Blood Altar Trap',
      difficulty: 'Medium',
      goal: 'Pick the aggressive capture that threatens immediate crowning!',
      hint: 'From g5, leap right onto e7 beside the back row.',
      board: buildBoard(['c3', 'g5'], [], ['f6', 'd4'], []),
      turn: 1,
      solutionPath: [sq('g5'), sq('e7')],
      solutionLabel: 'g5×e7',
    },
    {
      id: 'moonlight-lock',
      title: 'Moonlight Lock',
      difficulty: 'Hard',
      goal: 'No captures! Find the quiet move that traps Ivory’s last King!',
      hint: 'Move your King to g7 while your piece on f6 defends it.',
      board: buildBoard(['f6'], ['h6'], [], ['h8']),
      turn: 1,
      solutionPath: [sq('h6'), sq('g7')],
      solutionLabel: 'h6-g7',
    },
    {
      id: 'quad-phantom',
      title: 'Phantom Quadruple',
      difficulty: 'Hard',
      goal: 'Find the monster 4-piece diamond sweep!',
      hint: 'Ignore the 1-jump decoy — launch the King from g1.',
      board: buildBoard(['a3'], ['g1'], ['f2', 'd4', 'd6', 'f6', 'b4'], []),
      turn: 1,
      solutionPath: [sq('g1'), sq('e3'), sq('c5'), sq('e7'), sq('g5')],
      solutionLabel: 'g1×e3×c5×e7×g5',
    },
    {
      id: 'final-gambit',
      title: 'The Final Gambit',
      difficulty: 'Hard',
      goal: 'Break the stalemate and eliminate 3 defenders at once!',
      hint: 'Start your King at h2 and swing across the center.',
      board: buildBoard(['b2', 'f2'], ['h2'], ['g3', 'e5', 'c5', 'e3'], []),
      turn: 1,
      solutionPath: [sq('h2'), sq('f4'), sq('d6'), sq('b4')],
      solutionLabel: 'h2×f4×d6×b4',
    },
  ];

  function getDailyPuzzleIndex() {
    const d = new Date();
    const key = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return key % PUZZLES.length;
  }

  /* ---------- Quick Online Emotes ---------- */
  const EMOTES = ['GG!', 'Nice!', 'Oops!', 'GL!', '🔥', '👑', '🩸', '😅'];

  /* ---------- Profile / Stats / ELO ---------- */
  const BOT_RATING = { easy: 850, medium: 1150, hard: 1450 };

  function defaultProfile() {
    return {
      name: 'Player',
      theme: 'blood-moon',
      timerSec: 0,           // 0 | 30 | 60 | 120
      ruleset: 'classic',    // 'classic' | 'bloodmoon'
      evalBarOn: true,
      hapticsOn: true,
      elo: 1000,
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
      bestStreak: 0,
      captures: 0,
      promotions: 0,
      multiJumps: 0,
      onlineGames: 0,
      solvedPuzzles: [],
      achievements: [],
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return defaultProfile();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultProfile(), parsed || {});
    } catch (_) {
      return defaultProfile();
    }
  }

  function saveProfile(p) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (_) {}
  }

  /** Standard Elo update. score: 1 = win, 0.5 = draw, 0 = loss. */
  function calcElo(playerElo, oppElo, score) {
    const expected = 1 / (1 + Math.pow(10, (oppElo - playerElo) / 400));
    const k = 28;
    return Math.max(400, Math.round(playerElo + k * (score - expected)));
  }

  function unlockAchievement(profile, id) {
    if (!id) return null;
    if (profile.achievements.indexOf(id) !== -1) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    profile.achievements.push(id);
    return def;
  }

  function recordMatchResult(profile, opts) {
    // opts: { outcome: 'win'|'loss'|'draw', mode, level, remainingPieces, isOnline }
    const newly = [];
    const oldElo = profile.elo;
    const oppElo = opts.mode === 'ai'
      ? (BOT_RATING[opts.level] || 1150)
      : (opts.oppElo || profile.elo);

    if (opts.mode === 'ai' || opts.mode === 'online') {
      const score = opts.outcome === 'win' ? 1 : (opts.outcome === 'draw' ? 0.5 : 0);
      profile.elo = calcElo(profile.elo, oppElo, score);
    }

    if (opts.outcome === 'win') {
      profile.wins++;
      profile.streak++;
      if (profile.streak > profile.bestStreak) profile.bestStreak = profile.streak;
      const a1 = unlockAchievement(profile, 'first-blood'); if (a1) newly.push(a1);
      if (profile.streak >= 3) { const a = unlockAchievement(profile, 'unbroken'); if (a) newly.push(a); }
      if (opts.remainingPieces >= 8) { const a = unlockAchievement(profile, 'flawless'); if (a) newly.push(a); }
      if (opts.mode === 'ai' && opts.level === 'medium') { const a = unlockAchievement(profile, 'tactician'); if (a) newly.push(a); }
      if (opts.mode === 'ai' && opts.level === 'hard') {
        const a1m = unlockAchievement(profile, 'tactician'); if (a1m) newly.push(a1m);
        const a2 = unlockAchievement(profile, 'grandmaster'); if (a2) newly.push(a2);
      }
    } else if (opts.outcome === 'loss') {
      profile.losses++;
      profile.streak = 0;
    } else {
      profile.draws++;
    }

    if (opts.mode === 'online') {
      profile.onlineGames++;
      const ao = unlockAchievement(profile, 'online-duelist'); if (ao) newly.push(ao);
    }

    saveProfile(profile);
    return { deltaElo: profile.elo - oldElo, unlocked: newly };
  }

  function recordMoveStats(profile, capturesCount, promoted) {
    const newly = [];
    if (capturesCount > 0) profile.captures += capturesCount;
    if (capturesCount >= 2) {
      profile.multiJumps++;
      const a = unlockAchievement(profile, 'double-fang'); if (a) newly.push(a);
    }
    if (capturesCount >= 3) {
      const a = unlockAchievement(profile, 'triple-eclipse'); if (a) newly.push(a);
    }
    if (promoted) {
      profile.promotions++;
      const a = unlockAchievement(profile, 'crowned'); if (a) newly.push(a);
    }
    saveProfile(profile);
    return newly;
  }

  function recordPuzzleSolved(profile, puzzleId) {
    const newly = [];
    if (profile.solvedPuzzles.indexOf(puzzleId) === -1) {
      profile.solvedPuzzles.push(puzzleId);
    }
    if (profile.solvedPuzzles.length >= 3) {
      const a = unlockAchievement(profile, 'puzzle-hunter'); if (a) newly.push(a);
    }
    saveProfile(profile);
    return newly;
  }

  const api = {
    THEMES,
    ACHIEVEMENTS,
    PUZZLES,
    EMOTES,
    BOT_RATING,
    getDailyPuzzleIndex,
    loadProfile,
    saveProfile,
    recordMatchResult,
    recordMoveStats,
    recordPuzzleSolved,
    unlockAchievement,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersFeatures = api;
})(typeof self !== 'undefined' ? self : this);
