/* Bloodline Checkers v5.0 — Features, Clear Easy/Medium/Hard Levels,
   Hint Economy, Daily Rewards, Skins, Replay Storage & 120-Puzzle Integration */
(function (root) {
  'use strict';

  const PROFILE_KEY = 'bloodline-profile-v5';
  const REPLAY_KEY = 'bloodline-replays-v5';

  const PLAY_CLASSES = [
    { id: 'classic',   name: 'Classic',    icon: '♟', desc: 'Pure English Draughts', timer: 0 },
    { id: 'bloodmoon', name: 'Blood Moon', icon: '◐', desc: 'Shield & Eclipse powers', timer: 0 },
    { id: 'blitz',     name: 'Blitz',      icon: '⚡', desc: 'Fast 45s clock', timer: 45 },
  ];

  const BOARD_SKINS = [
    { id: 'walnut-maple',   name: 'Walnut & Maple', swatch: ['#5c3824', '#dfc79e', '#C8233F'], unlockStars: 0, cost: 0 },
    { id: 'carrara-marble', name: 'Carrara Marble', swatch: ['#3c4352', '#e8eaf0', '#E8C48B'], unlockStars: 5, cost: 120 },
    { id: 'obsidian-slate', name: 'Obsidian Blood', swatch: ['#1a0b10', '#4a2430', '#D92A46'], unlockStars: 12, cost: 180 },
    { id: 'emerald-parlor', name: 'Emerald Parlor', swatch: ['#1f543d', '#e7e2cc', '#e7bd86'], unlockStars: 20, cost: 240 },
  ];

  const PIECE_STYLES = [
    { id: 'resin',   name: 'Bloodline Crimson', desc: 'Blood-red & gold crown discs', unlockStars: 0, cost: 0 },
    { id: 'crimson', name: 'Ruby & Pearl',      desc: 'Deep ruby & ivory pearl discs', unlockStars: 0, cost: 0 },
    { id: 'rune',    name: 'Royal Violet',      desc: 'Gold-rimmed etched discs',      unlockStars: 8, cost: 160 },
    { id: 'stone',   name: 'Obsidian Bronze',   desc: 'Matte slate & amber mineral',   unlockStars: 15, cost: 220 },
  ];

  /* 15 Crystal-Clear Levels grouped into EASY (1-5), MEDIUM (6-10), HARD (11-15) */
  const CAMPAIGN_LEVELS = [
    { id: 1,  tier: 'easy',   stage: 1, name: 'Easy 1',   difficulty: 'easy',   ruleset: 'classic',   timer: 0,  rewardCoins: 35, rewardHints: 1, icon: '♟' },
    { id: 2,  tier: 'easy',   stage: 2, name: 'Easy 2',   difficulty: 'easy',   ruleset: 'classic',   timer: 0,  rewardCoins: 40, rewardHints: 0, icon: '♟' },
    { id: 3,  tier: 'easy',   stage: 3, name: 'Easy 3',   difficulty: 'easy',   ruleset: 'bloodmoon', timer: 0,  rewardCoins: 50, rewardHints: 1, icon: '◐' },
    { id: 4,  tier: 'easy',   stage: 4, name: 'Easy 4',   difficulty: 'easy',   ruleset: 'blitz',     timer: 60, rewardCoins: 55, rewardHints: 0, icon: '⚡' },
    { id: 5,  tier: 'easy',   stage: 5, name: 'Easy 5',   difficulty: 'easy',   ruleset: 'classic',   timer: 0,  rewardCoins: 70, rewardHints: 1, icon: '★' },

    { id: 6,  tier: 'medium', stage: 1, name: 'Medium 1', difficulty: 'medium', ruleset: 'classic',   timer: 0,  rewardCoins: 65, rewardHints: 1, icon: '⚔' },
    { id: 7,  tier: 'medium', stage: 2, name: 'Medium 2', difficulty: 'medium', ruleset: 'bloodmoon', timer: 0,  rewardCoins: 75, rewardHints: 0, icon: '◐' },
    { id: 8,  tier: 'medium', stage: 3, name: 'Medium 3', difficulty: 'medium', ruleset: 'blitz',     timer: 45, rewardCoins: 85, rewardHints: 1, icon: '⚡' },
    { id: 9,  tier: 'medium', stage: 4, name: 'Medium 4', difficulty: 'medium', ruleset: 'classic',   timer: 0,  rewardCoins: 95, rewardHints: 0, icon: '⚔' },
    { id: 10, tier: 'medium', stage: 5, name: 'Medium 5', difficulty: 'medium', ruleset: 'bloodmoon', timer: 45, rewardCoins: 115, rewardHints: 2, icon: '★' },

    { id: 11, tier: 'hard',   stage: 1, name: 'Hard 1',   difficulty: 'hard',   ruleset: 'classic',   timer: 0,  rewardCoins: 110, rewardHints: 1, icon: '👑' },
    { id: 12, tier: 'hard',   stage: 2, name: 'Hard 2',   difficulty: 'hard',   ruleset: 'bloodmoon', timer: 0,  rewardCoins: 125, rewardHints: 1, icon: '◐' },
    { id: 13, tier: 'hard',   stage: 3, name: 'Hard 3',   difficulty: 'hard',   ruleset: 'blitz',     timer: 45, rewardCoins: 140, rewardHints: 1, icon: '⚡' },
    { id: 14, tier: 'hard',   stage: 4, name: 'Hard 4',   difficulty: 'hard',   ruleset: 'classic',   timer: 30, rewardCoins: 160, rewardHints: 2, icon: '🔥' },
    { id: 15, tier: 'hard',   stage: 5, name: 'Hard 5',   difficulty: 'hard',   ruleset: 'bloodmoon', timer: 45, rewardCoins: 220, rewardHints: 3, icon: '♛' },
  ];

  const DAILY_REWARDS = [
    { day: 1, coins: 40,  hints: 1 },
    { day: 2, coins: 55,  hints: 1 },
    { day: 3, coins: 75,  hints: 1 },
    { day: 4, coins: 90,  hints: 2 },
    { day: 5, coins: 110, hints: 2 },
    { day: 6, coins: 135, hints: 2 },
    { day: 7, coins: 200, hints: 3 },
  ];

  const HINT_COST_COINS = 50;

  const ACHIEVEMENTS = [
    { id: 'first-blood',    icon: '🩸', title: 'First Win',        desc: 'Win your first match.' },
    { id: 'double-fang',    icon: '⚔',  title: 'Double Jump',      desc: 'Capture 2 pieces in one turn.' },
    { id: 'triple-eclipse', icon: '◐',  title: 'Triple Sweep',     desc: 'Capture 3+ pieces in one turn.' },
    { id: 'crowned',        icon: '♛',  title: 'First Crown',      desc: 'Promote a piece into a King.' },
    { id: 'tactician',      icon: '🧠', title: 'Medium Slayer',    desc: 'Beat any Medium AI stage.' },
    { id: 'grandmaster',    icon: '👑', title: 'Hard Slayer',      desc: 'Beat any Hard AI stage.' },
    { id: 'unbroken',       icon: '🔥', title: '3-Win Streak',     desc: 'Win 3 matches in a row.' },
    { id: 'flawless',       icon: '🛡', title: 'Dominant Win',     desc: 'Win with 8+ pieces left.' },
    { id: 'puzzle-10',      icon: '🧩', title: 'Puzzle Trainee',   desc: 'Solve 10 tactical puzzles.' },
    { id: 'puzzle-30',      icon: '🎓', title: 'Tactical Mind',    desc: 'Solve 30 tactical puzzles.' },
    { id: 'blitz-victor',   icon: '⚡', title: 'Blitz Victor',     desc: 'Win a timed Blitz match.' },
    { id: 'online-duelist', icon: '🌐', title: 'Online Duelist',   desc: 'Finish an online P2P match.' },
  ];

  const EMOTES = ['GG!', 'Nice!', 'Oops!', 'GL!', '🔥', '👑', '💜', '🧡'];
  const BOT_RATING = { easy: 850, medium: 1150, hard: 1450 };

  function getPuzzles() { return (root.CheckersPuzzles && root.CheckersPuzzles.PUZZLES) || []; }
  function getLessons() { return (root.CheckersPuzzles && root.CheckersPuzzles.LESSONS) || []; }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function getDailyPuzzleIndex() {
    const list = getPuzzles();
    if (!list.length) return 0;
    const d = new Date();
    return (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) % list.length;
  }

  function defaultProfile() {
    return {
      name: 'Player',
      uiMode: 'dark',
      boardSkin: 'walnut-maple',
      pieceStyle: 'resin',
      unlockedSkins: ['walnut-maple'],
      unlockedPieces: ['resin', 'crimson'],
      playClass: 'classic',
      graphicsQuality: 'cinematic',
      board3D: false,
      evalBarOn: true,
      soundOn: true,
      musicOn: false,
      hapticsOn: true,
      tourDone: false,
      elo: 1000,
      coins: 120,
      hints: 3,
      dailyStreak: 0,
      lastDailyClaim: '',
      campaignStars: {},
      wins: 0, losses: 0, draws: 0,
      streak: 0, bestStreak: 0,
      captures: 0, promotions: 0, multiJumps: 0, onlineGames: 0,
      solvedPuzzles: [],
      doneLessons: [],
      achievements: [],
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY) || localStorage.getItem('bloodline-profile-v4');
      if (raw) return Object.assign(defaultProfile(), JSON.parse(raw) || {});
    } catch (_) {}
    return defaultProfile();
  }
  function saveProfile(p) { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (_) {} }

  function totalStars(p) { return Object.values(p.campaignStars || {}).reduce((a, b) => a + (Number(b) || 0), 0); }
  function isLevelUnlocked(p, levelId) {
    // Allow starting Easy 1, Medium 1, Hard 1 directly? User wants clear known Easy/Medium/Hard — yes!
    if (levelId === 1 || levelId === 6 || levelId === 11) return true;
    return Boolean(p.campaignStars && p.campaignStars[String(levelId - 1)] > 0);
  }

  function canClaimDaily(p) { return p.lastDailyClaim !== todayKey(); }
  function claimDaily(p) {
    if (!canClaimDaily(p)) return null;
    const y = new Date(Date.now() - 86400000);
    const yKey = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    const next = p.lastDailyClaim === yKey ? ((p.dailyStreak % 7) + 1) : 1;
    const r = DAILY_REWARDS[next - 1];
    p.dailyStreak = next; p.lastDailyClaim = todayKey();
    p.coins += r.coins; p.hints += r.hints;
    saveProfile(p);
    return r;
  }
  function buyHintToken(p) { if (p.coins < HINT_COST_COINS) return false; p.coins -= HINT_COST_COINS; p.hints += 1; saveProfile(p); return true; }
  function consumeHint(p) { if (p.hints <= 0) return false; p.hints -= 1; saveProfile(p); return true; }

  function unlockSkin(p, skinId) {
    const sk = BOARD_SKINS.find((s) => s.id === skinId);
    if (!sk) return false;
    if (p.unlockedSkins.indexOf(skinId) !== -1) return true;
    if (totalStars(p) >= sk.unlockStars || p.coins >= sk.cost) {
      if (totalStars(p) < sk.unlockStars) p.coins -= sk.cost;
      p.unlockedSkins.push(skinId); saveProfile(p); return true;
    }
    return false;
  }
  function unlockPieceStyle(p, styleId) {
    const st = PIECE_STYLES.find((s) => s.id === styleId);
    if (!st) return false;
    if (p.unlockedPieces.indexOf(styleId) !== -1) return true;
    if (totalStars(p) >= st.unlockStars || p.coins >= st.cost) {
      if (totalStars(p) < st.unlockStars) p.coins -= st.cost;
      p.unlockedPieces.push(styleId); saveProfile(p); return true;
    }
    return false;
  }

  function calcElo(a, b, s) { return Math.max(400, Math.round(a + 28 * (s - (1 / (1 + Math.pow(10, (b - a) / 400)))))); }
  function unlockAchievement(profile, id) {
    if (!id || profile.achievements.indexOf(id) !== -1) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    profile.achievements.push(id);
    return def;
  }

  function recordMatchResult(profile, opts) {
    const newly = [];
    const oldElo = profile.elo;
    const oppElo = (opts.mode === 'ai' || opts.mode === 'campaign') ? (BOT_RATING[opts.level] || 1150) : profile.elo;
    if (opts.mode !== 'local' && opts.mode !== 'puzzle') {
      const sc = opts.outcome === 'win' ? 1 : (opts.outcome === 'draw' ? 0.5 : 0);
      profile.elo = calcElo(profile.elo, oppElo, sc);
    }
    let coinsEarned = 0, hintsEarned = 0, starsEarned = 0;
    if (opts.outcome === 'win') {
      profile.wins++; profile.streak++;
      if (profile.streak > profile.bestStreak) profile.bestStreak = profile.streak;
      coinsEarned = opts.mode === 'online' ? 60 : (opts.level === 'hard' ? 50 : (opts.level === 'medium' ? 35 : 25));
      ['first-blood'].forEach((id) => { const a = unlockAchievement(profile, id); if (a) newly.push(a); });
      if (profile.streak >= 3) { const a = unlockAchievement(profile, 'unbroken'); if (a) newly.push(a); }
      if (opts.remainingPieces >= 8) { const a = unlockAchievement(profile, 'flawless'); if (a) newly.push(a); }
      if (opts.level === 'medium' || opts.level === 'hard') { const a = unlockAchievement(profile, 'tactician'); if (a) newly.push(a); }
      if (opts.level === 'hard') { const a = unlockAchievement(profile, 'grandmaster'); if (a) newly.push(a); }
      if (opts.playClass === 'blitz') { const a = unlockAchievement(profile, 'blitz-victor'); if (a) newly.push(a); }
      if (opts.mode === 'campaign' && opts.campaignLevelId) {
        const lvl = CAMPAIGN_LEVELS.find((l) => l.id === opts.campaignLevelId);
        starsEarned = (opts.remainingPieces >= 6) ? 3 : ((opts.remainingPieces >= 3 || (opts.plies || 999) <= 60) ? 2 : 1);
        const k = String(opts.campaignLevelId);
        const prev = Number(profile.campaignStars[k] || 0);
        if (prev === 0 && lvl) { coinsEarned += lvl.rewardCoins; hintsEarned += lvl.rewardHints; }
        if (starsEarned > prev) profile.campaignStars[k] = starsEarned;
      }
    } else if (opts.outcome === 'loss') { profile.losses++; profile.streak = 0; coinsEarned = 10; }
    else { profile.draws++; coinsEarned = 20; }
    if (opts.mode === 'online') { profile.onlineGames++; const a = unlockAchievement(profile, 'online-duelist'); if (a) newly.push(a); }
    profile.coins += coinsEarned; profile.hints += hintsEarned;
    saveProfile(profile);
    return { deltaElo: profile.elo - oldElo, coinsEarned, hintsEarned, starsEarned, unlocked: newly };
  }

  function recordMoveStats(profile, caps, prom) {
    const newly = [];
    if (caps > 0) profile.captures += caps;
    if (caps >= 2) { profile.multiJumps++; const a = unlockAchievement(profile, 'double-fang'); if (a) newly.push(a); }
    if (caps >= 3) { const a = unlockAchievement(profile, 'triple-eclipse'); if (a) newly.push(a); }
    if (prom) { profile.promotions++; const a = unlockAchievement(profile, 'crowned'); if (a) newly.push(a); }
    saveProfile(profile);
    return newly;
  }

  function recordPuzzleSolved(profile, puzzleId, coins) {
    const newly = [];
    let coinsEarned = 0;
    if (profile.solvedPuzzles.indexOf(puzzleId) === -1) {
      profile.solvedPuzzles.push(puzzleId);
      coinsEarned = coins || 25;
      profile.coins += coinsEarned;
    }
    if (profile.solvedPuzzles.length >= 10) { const a = unlockAchievement(profile, 'puzzle-10'); if (a) newly.push(a); }
    if (profile.solvedPuzzles.length >= 30) { const a = unlockAchievement(profile, 'puzzle-30'); if (a) newly.push(a); }
    saveProfile(profile);
    return { coinsEarned, unlocked: newly };
  }

  function recordLessonDone(profile, lessonId) {
    if (!profile.doneLessons) profile.doneLessons = [];
    if (profile.doneLessons.indexOf(lessonId) === -1) {
      profile.doneLessons.push(lessonId);
      profile.coins += 20;
      saveProfile(profile);
      return 20;
    }
    return 0;
  }

  /* Match Replay Archive (last 10 finished matches) */
  function loadReplays() {
    try { const r = JSON.parse(localStorage.getItem(REPLAY_KEY) || '[]'); return Array.isArray(r) ? r : []; }
    catch (_) { return []; }
  }
  function saveReplay(entry) {
    try {
      const list = loadReplays();
      list.unshift(Object.assign({ id: Date.now(), date: new Date().toLocaleDateString() }, entry));
      localStorage.setItem(REPLAY_KEY, JSON.stringify(list.slice(0, 10)));
    } catch (_) {}
  }

  const api = {
    PLAY_CLASSES, BOARD_SKINS, PIECE_STYLES, CAMPAIGN_LEVELS, DAILY_REWARDS,
    HINT_COST_COINS, ACHIEVEMENTS, EMOTES, BOT_RATING,
    getPuzzles, getLessons, getDailyPuzzleIndex,
    loadProfile, saveProfile, totalStars, isLevelUnlocked,
    canClaimDaily, claimDaily, buyHintToken, consumeHint,
    unlockSkin, unlockPieceStyle, recordMatchResult, recordMoveStats,
    recordPuzzleSolved, recordLessonDone, unlockAchievement,
    loadReplays, saveReplay,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersFeatures = api;
})(typeof self !== 'undefined' ? self : this);
