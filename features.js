/* Bloodline Checkers v4.0 — by ICON Studios
   Campaign Levels, Play Classes, Hint Economy, Daily Rewards, Board Skins,
   Piece Styles, Profile/ELO, Achievements & 8 Verified Tactical Puzzles */
(function (root) {
  'use strict';

  const PROFILE_KEY = 'bloodline-profile-v4';
  const sq = (name) => (8 - parseInt(name[1], 10)) * 8 + (name.charCodeAt(0) - 97);

  function buildBoard(reds, redKings, whites, whiteKings) {
    const b = new Array(64).fill(0);
    (reds || []).forEach((s) => { b[sq(s)] = 1; });
    (redKings || []).forEach((s) => { b[sq(s)] = 2; });
    (whites || []).forEach((s) => { b[sq(s)] = -1; });
    (whiteKings || []).forEach((s) => { b[sq(s)] = -2; });
    return b;
  }

  /* ---------- Play Classes ---------- */
  const PLAY_CLASSES = [
    { id: 'classic',   name: 'Classic',    icon: '♟', desc: 'Pure English Draughts — no powers, pure skill.', timer: 0 },
    { id: 'bloodmoon', name: 'Blood Moon', icon: '◐', desc: 'Glowing altars charge Shield & Eclipse powers.', timer: 0 },
    { id: 'blitz',     name: 'Blitz',      icon: '⚡', desc: 'Fast 45s turn clock — think sharp under pressure.', timer: 45 },
  ];

  /* ---------- Board Skins (Photographic Tabletop Realism) ---------- */
  const BOARD_SKINS = [
    { id: 'walnut-maple',   name: 'Walnut & Maple', swatch: ['#5c3824', '#dfc79e', '#7B2FF7'], unlockStars: 0, cost: 0 },
    { id: 'carrara-marble', name: 'Carrara Marble', swatch: ['#3c4352', '#e8eaf0', '#FF5E00'], unlockStars: 3, cost: 120 },
    { id: 'obsidian-slate', name: 'Obsidian Slate', swatch: ['#1e1b29', '#4a4560', '#7B2FF7'], unlockStars: 6, cost: 180 },
    { id: 'emerald-parlor', name: 'Emerald Parlor', swatch: ['#1f543d', '#e7e2cc', '#e7bd86'], unlockStars: 10, cost: 240 },
  ];

  /* ---------- Piece Styles ---------- */
  const PIECE_STYLES = [
    { id: 'resin',   name: 'Resin Carved',  desc: 'Glossy violet & orange physical discs', unlockStars: 0, cost: 0 },
    { id: 'crimson', name: 'Bloodline Classic', desc: 'Deep crimson & warm ivory discs',   unlockStars: 0, cost: 0 },
    { id: 'rune',    name: 'Carved Rune',   desc: 'Etched metallic rings & sharp crests',  unlockStars: 5, cost: 160 },
    { id: 'stone',   name: 'Polished Stone', desc: 'Matte slate & amber mineral feel',     unlockStars: 9, cost: 220 },
  ];

  /* ---------- 8 Campaign Levels (Rising Boss Ladder) ---------- */
  const CAMPAIGN_LEVELS = [
    { id: 1, name: 'Kofi',        title: 'The Rookie',     avatar: '♟', difficulty: 'easy',   ruleset: 'classic',   timer: 0,  rewardCoins: 45,  rewardHints: 1, tagline: 'Warm up your diagonal vision.' },
    { id: 2, name: 'Amina',       title: 'The Scout',      avatar: '🎯', difficulty: 'easy',   ruleset: 'classic',   timer: 0,  rewardCoins: 55,  rewardHints: 1, tagline: 'Punishes careless hanging pieces.' },
    { id: 3, name: 'Dante',       title: 'The Tactician',  avatar: '⚔', difficulty: 'medium', ruleset: 'classic',   timer: 0,  rewardCoins: 75,  rewardHints: 1, tagline: 'Spots forced double jumps.' },
    { id: 4, name: 'Sora',        title: 'Altar Keeper',   avatar: '◐', difficulty: 'medium', ruleset: 'bloodmoon', timer: 0,  rewardCoins: 85,  rewardHints: 1, tagline: 'First Blood Moon trial with altars.' },
    { id: 5, name: 'Vex',         title: 'Clockwork',      avatar: '⚡', difficulty: 'medium', ruleset: 'blitz',     timer: 45, rewardCoins: 95,  rewardHints: 2, tagline: '45-second Blitz pace.' },
    { id: 6, name: 'Nadia',       title: 'The Oracle',     avatar: '🔮', difficulty: 'hard',   ruleset: 'classic',   timer: 0,  rewardCoins: 120, rewardHints: 2, tagline: 'Deep lookahead & king chases.' },
    { id: 7, name: 'Kael',        title: 'Moon Warden',    avatar: '🛡', difficulty: 'hard',   ruleset: 'bloodmoon', timer: 0,  rewardCoins: 150, rewardHints: 2, tagline: 'Master the Shield & Eclipse powers.' },
    { id: 8, name: 'Orion',       title: 'Grandmaster',    avatar: '👑', difficulty: 'hard',   ruleset: 'blitz',     timer: 60, rewardCoins: 220, rewardHints: 3, tagline: 'The final throne under the clock.' },
  ];

  /* ---------- 7-Day Daily Rewards ---------- */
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

  /* ---------- 12 Achievements ---------- */
  const ACHIEVEMENTS = [
    { id: 'first-blood',    icon: '🩸', title: 'First Blood',      desc: 'Win your first match.' },
    { id: 'double-fang',    icon: '⚔',  title: 'Double Fang',      desc: 'Land a 2-piece capture chain.' },
    { id: 'triple-eclipse', icon: '◐',  title: 'Triple Eclipse',   desc: 'Land a 3+ piece capture chain.' },
    { id: 'crowned',        icon: '♛',  title: 'Crowned',          desc: 'Promote a piece into a King.' },
    { id: 'tactician',      icon: '🧠', title: 'Tactician',        desc: 'Defeat a Medium AI opponent.' },
    { id: 'grandmaster',    icon: '👑', title: 'Grandmaster',      desc: 'Defeat a Hard AI opponent.' },
    { id: 'unbroken',       icon: '🔥', title: 'Unbroken Streak',  desc: 'Win 3 matches in a row.' },
    { id: 'flawless',       icon: '🛡', title: 'Flawless Victory', desc: 'Win with 8+ pieces remaining.' },
    { id: 'puzzle-hunter',  icon: '🧩', title: 'Puzzle Hunter',    desc: 'Solve 3 tactical puzzles.' },
    { id: 'campaign-half',  icon: '⭐', title: 'Rising Star',      desc: 'Earn 10 total Campaign stars.' },
    { id: 'blitz-victor',   icon: '⚡', title: 'Blitz Victor',     desc: 'Win a timed Blitz match.' },
    { id: 'online-duelist', icon: '🌐', title: 'Online Duelist',   desc: 'Complete an online P2P match.' },
  ];

  /* ---------- 8 Verified Tactical Puzzles ---------- */
  const PUZZLES = [
    {
      id: 'double-fang',
      title: 'Double Fang',
      difficulty: 'Easy',
      goal: 'Pick the double jump instead of the single capture!',
      hint: 'Don’t rush with c3 — strike from e3.',
      rewardCoins: 35,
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
      rewardCoins: 35,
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
      rewardCoins: 50,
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
      rewardCoins: 50,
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
      rewardCoins: 55,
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
      rewardCoins: 75,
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
      rewardCoins: 85,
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
      rewardCoins: 85,
      board: buildBoard(['b2', 'f2'], ['h2'], ['g3', 'e5', 'c5', 'e3'], []),
      turn: 1,
      solutionPath: [sq('h2'), sq('f4'), sq('d6'), sq('b4')],
      solutionLabel: 'h2×f4×d6×b4',
    },
  ];

  const EMOTES = ['GG!', 'Nice!', 'Oops!', 'GL!', '🔥', '👑', '💜', '🧡'];
  const BOT_RATING = { easy: 850, medium: 1150, hard: 1450 };

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getDailyPuzzleIndex() {
    const d = new Date();
    return (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) % PUZZLES.length;
  }

  function defaultProfile() {
    return {
      name: 'Player',
      uiMode: 'dark',             // 'dark' | 'light'
      boardSkin: 'walnut-maple',
      pieceStyle: 'resin',
      unlockedSkins: ['walnut-maple'],
      unlockedPieces: ['resin', 'crimson'],
      playClass: 'classic',       // 'classic' | 'bloodmoon' | 'blitz'
      timerSec: 0,
      evalBarOn: true,
      soundOn: true,
      musicOn: false,
      hapticsOn: true,
      tourDone: false,
      // Economy & Progression
      elo: 1000,
      coins: 120,
      hints: 3,                   // Hint tokens — NOT unlimited!
      dailyStreak: 0,
      lastDailyClaim: '',
      campaignStars: {},          // { '1': 3, '2': 2, ... }
      // Stats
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
      if (raw) return Object.assign(defaultProfile(), JSON.parse(raw) || {});
      // Seamless migration from v3 profile if present
      const old = localStorage.getItem('bloodline-profile-v3');
      if (old) {
        const prev = JSON.parse(old) || {};
        return Object.assign(defaultProfile(), {
          name: prev.name || 'Player',
          elo: prev.elo || 1000,
          wins: prev.wins || 0,
          losses: prev.losses || 0,
          draws: prev.draws || 0,
          streak: prev.streak || 0,
          bestStreak: prev.bestStreak || 0,
          captures: prev.captures || 0,
          promotions: prev.promotions || 0,
          solvedPuzzles: prev.solvedPuzzles || [],
          achievements: prev.achievements || [],
        });
      }
    } catch (_) {}
    return defaultProfile();
  }

  function saveProfile(p) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (_) {}
  }

  function totalStars(p) {
    return Object.values(p.campaignStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  }

  function isLevelUnlocked(p, levelId) {
    if (levelId <= 1) return true;
    return (p.campaignStars && p.campaignStars[String(levelId - 1)] > 0);
  }

  function canClaimDaily(p) {
    return p.lastDailyClaim !== todayKey();
  }

  function claimDaily(p) {
    if (!canClaimDaily(p)) return null;
    const yesterday = new Date(Date.now() - 86400000);
    const yKey = yesterday.getFullYear() + '-' + String(yesterday.getMonth() + 1).padStart(2, '0') + '-' + String(yesterday.getDate()).padStart(2, '0');
    const nextStreak = p.lastDailyClaim === yKey ? ((p.dailyStreak % 7) + 1) : 1;
    const reward = DAILY_REWARDS[nextStreak - 1];
    p.dailyStreak = nextStreak;
    p.lastDailyClaim = todayKey();
    p.coins += reward.coins;
    p.hints += reward.hints;
    saveProfile(p);
    return reward;
  }

  function buyHintToken(p) {
    if (p.coins < HINT_COST_COINS) return false;
    p.coins -= HINT_COST_COINS;
    p.hints += 1;
    saveProfile(p);
    return true;
  }

  function consumeHint(p) {
    if (p.hints <= 0) return false;
    p.hints -= 1;
    saveProfile(p);
    return true;
  }

  function unlockSkin(p, skinId) {
    const sk = BOARD_SKINS.find((s) => s.id === skinId);
    if (!sk) return false;
    if (p.unlockedSkins.indexOf(skinId) !== -1) return true;
    if (totalStars(p) >= sk.unlockStars || p.coins >= sk.cost) {
      if (totalStars(p) < sk.unlockStars) p.coins -= sk.cost;
      p.unlockedSkins.push(skinId);
      saveProfile(p);
      return true;
    }
    return false;
  }

  function unlockPieceStyle(p, styleId) {
    const st = PIECE_STYLES.find((s) => s.id === styleId);
    if (!st) return false;
    if (p.unlockedPieces.indexOf(styleId) !== -1) return true;
    if (totalStars(p) >= st.unlockStars || p.coins >= st.cost) {
      if (totalStars(p) < st.unlockStars) p.coins -= st.cost;
      p.unlockedPieces.push(styleId);
      saveProfile(p);
      return true;
    }
    return false;
  }

  function calcElo(playerElo, oppElo, score) {
    const expected = 1 / (1 + Math.pow(10, (oppElo - playerElo) / 400));
    return Math.max(400, Math.round(playerElo + 28 * (score - expected)));
  }

  function unlockAchievement(profile, id) {
    if (!id || profile.achievements.indexOf(id) !== -1) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    profile.achievements.push(id);
    return def;
  }

  function recordMatchResult(profile, opts) {
    // opts: { outcome: 'win'|'loss'|'draw', mode, level, playClass, remainingPieces, plies, campaignLevelId }
    const newly = [];
    const oldElo = profile.elo;
    const oppElo = (opts.mode === 'ai' || opts.mode === 'campaign')
      ? (BOT_RATING[opts.level] || 1150)
      : profile.elo;

    if (opts.mode === 'ai' || opts.mode === 'campaign' || opts.mode === 'online') {
      const score = opts.outcome === 'win' ? 1 : (opts.outcome === 'draw' ? 0.5 : 0);
      profile.elo = calcElo(profile.elo, oppElo, score);
    }

    let coinsEarned = 0;
    let hintsEarned = 0;
    let starsEarned = 0;

    if (opts.outcome === 'win') {
      profile.wins++;
      profile.streak++;
      if (profile.streak > profile.bestStreak) profile.bestStreak = profile.streak;
      coinsEarned = opts.mode === 'online' ? 60 : (opts.level === 'hard' ? 50 : (opts.level === 'medium' ? 35 : 25));

      const a1 = unlockAchievement(profile, 'first-blood'); if (a1) newly.push(a1);
      if (profile.streak >= 3) { const a = unlockAchievement(profile, 'unbroken'); if (a) newly.push(a); }
      if (opts.remainingPieces >= 8) { const a = unlockAchievement(profile, 'flawless'); if (a) newly.push(a); }
      if ((opts.mode === 'ai' || opts.mode === 'campaign') && opts.level === 'medium') { const a = unlockAchievement(profile, 'tactician'); if (a) newly.push(a); }
      if ((opts.mode === 'ai' || opts.mode === 'campaign') && opts.level === 'hard') {
        const am = unlockAchievement(profile, 'tactician'); if (am) newly.push(am);
        const ag = unlockAchievement(profile, 'grandmaster'); if (ag) newly.push(ag);
      }
      if (opts.playClass === 'blitz') { const ab = unlockAchievement(profile, 'blitz-victor'); if (ab) newly.push(ab); }

      if (opts.mode === 'campaign' && opts.campaignLevelId) {
        const lvl = CAMPAIGN_LEVELS.find((l) => l.id === opts.campaignLevelId);
        starsEarned = (opts.remainingPieces >= 6) ? 3 : ((opts.remainingPieces >= 3 || (opts.plies || 999) <= 60) ? 2 : 1);
        const k = String(opts.campaignLevelId);
        const prev = Number(profile.campaignStars[k] || 0);
        if (prev === 0 && lvl) {
          coinsEarned += lvl.rewardCoins;
          hintsEarned += lvl.rewardHints;
        }
        if (starsEarned > prev) profile.campaignStars[k] = starsEarned;
        if (totalStars(profile) >= 10) { const ac = unlockAchievement(profile, 'campaign-half'); if (ac) newly.push(ac); }
      }
    } else if (opts.outcome === 'loss') {
      profile.losses++;
      profile.streak = 0;
      coinsEarned = 10;
    } else {
      profile.draws++;
      coinsEarned = 20;
    }

    if (opts.mode === 'online') {
      profile.onlineGames++;
      const ao = unlockAchievement(profile, 'online-duelist'); if (ao) newly.push(ao);
    }

    profile.coins += coinsEarned;
    profile.hints += hintsEarned;
    saveProfile(profile);
    return { deltaElo: profile.elo - oldElo, coinsEarned, hintsEarned, starsEarned, unlocked: newly };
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
    let coinsEarned = 0;
    if (profile.solvedPuzzles.indexOf(puzzleId) === -1) {
      profile.solvedPuzzles.push(puzzleId);
      const p = PUZZLES.find((x) => x.id === puzzleId);
      coinsEarned = (p && p.rewardCoins) || 40;
      profile.coins += coinsEarned;
    }
    if (profile.solvedPuzzles.length >= 3) {
      const a = unlockAchievement(profile, 'puzzle-hunter'); if (a) newly.push(a);
    }
    saveProfile(profile);
    return { coinsEarned, unlocked: newly };
  }

  const api = {
    PLAY_CLASSES,
    BOARD_SKINS,
    PIECE_STYLES,
    CAMPAIGN_LEVELS,
    DAILY_REWARDS,
    HINT_COST_COINS,
    ACHIEVEMENTS,
    PUZZLES,
    EMOTES,
    BOT_RATING,
    getDailyPuzzleIndex,
    loadProfile,
    saveProfile,
    totalStars,
    isLevelUnlocked,
    canClaimDaily,
    claimDaily,
    buyHintToken,
    consumeHint,
    unlockSkin,
    unlockPieceStyle,
    recordMatchResult,
    recordMoveStats,
    recordPuzzleSolved,
    unlockAchievement,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersFeatures = api;
})(typeof self !== 'undefined' ? self : this);
