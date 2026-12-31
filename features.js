/* Bloodline Checkers v5.0 — Features, Clear Easy/Medium/Hard Levels,
   Hint Economy, Daily Rewards, Skins, Replay Storage & 120-Puzzle Integration */
(function (root) {
  'use strict';

  const PROFILE_KEY = 'bloodline-profile-v5';
  const REPLAY_KEY = 'bloodline-replays-v5';
  const TOURNEY_KEY = 'bloodline-local-tourney-v7';

  const PLAY_CLASSES = [
    { id: 'brazilian',     name: 'Brazilian',     icon: '🇧🇷', desc: '8×8 · Flying kings · Max cap', timer: 0, ruleset: 'brazilian' },
    { id: 'russian',       name: 'Russian',       icon: '🇷🇺', desc: '8×8 · Flying kings · Mid-chain', timer: 0, ruleset: 'russian' },
    { id: 'international', name: 'Intl 10×10',    icon: '🌐', desc: '10×10 · 20 pieces · Flying king', timer: 0, ruleset: 'international' },
    { id: 'classic',       name: 'English',       icon: '♟', desc: '8×8 · Short kings', timer: 0, ruleset: 'english' },
    { id: 'italian',       name: 'Italian',       icon: '🇮🇹', desc: '8×8 · Short kings · Men can’t take kings', timer: 0, ruleset: 'italian' },
    { id: 'portuguese',    name: 'Portuguese',    icon: '🇵🇹', desc: '8×8 · Flying kings · Max, then kings', timer: 0, ruleset: 'portuguese' },
    { id: 'turkish',       name: 'Turkish',       icon: '🇹🇷', desc: '8×8 all squares · 16 pieces · Orthogonal', timer: 0, ruleset: 'turkish' },
    { id: 'thai',          name: 'Thai',          icon: '🇹🇭', desc: '8×8 · 8 pieces · King halts behind victim', timer: 0, ruleset: 'thai' },
    { id: 'frisian',       name: 'Frisian',       icon: '🇳🇱', desc: '10×10 · 8-way captures · Value priority', timer: 0, ruleset: 'frisian' },
    { id: 'giveaway',      name: 'Giveaway',      icon: '↺', desc: '8×8 · Russian moves · Lose all to win', timer: 0, ruleset: 'giveaway' },
    { id: 'bloodmoon',     name: 'Blood Moon',    icon: '◐', desc: 'Altars · Shield & Eclipse', timer: 0, ruleset: 'bloodmoon' },
    { id: 'blitz',         name: 'Blitz',         icon: '⚡', desc: 'English · Fast 45s clock', timer: 45, ruleset: 'english' },
  ];

  const RATED_VARIANTS = ['english', 'brazilian', 'russian', 'international', 'italian', 'portuguese', 'turkish', 'thai', 'frisian', 'giveaway', 'bloodmoon'];
  const DEFAULT_RATINGS = RATED_VARIANTS.reduce((o, id) => { o[id] = 1000; return o; }, {});

  const AI_TIERS = [
    { id: 'beginner',     name: 'Beginner',     rating: 650,  desc: 'Warm-up & learning' },
    { id: 'easy',         name: 'Easy',         rating: 850,  desc: 'Casual tactical play' },
    { id: 'intermediate', name: 'Intermediate', rating: 1080, desc: 'Steady multi-jump eye' },
    { id: 'advanced',     name: 'Advanced',     rating: 1280, desc: 'Strong positional play' },
    { id: 'expert',       name: 'Expert',       rating: 1480, desc: 'Deep tactical search' },
    { id: 'master',       name: 'Master',       rating: 1680, desc: 'Maximum engine strength' },
  ];

  const BOARD_SKINS = [
    { id: 'walnut-maple',   name: 'Walnut & Maple', swatch: ['#5c3824', '#dfc79e', '#C8233F'], unlockStars: 0, cost: 0 },
    { id: 'carrara-marble', name: 'Carrara Marble', swatch: ['#3c4352', '#e8eaf0', '#E8C48B'], unlockStars: 5, cost: 120 },
    { id: 'obsidian-slate', name: 'Obsidian Blood', swatch: ['#1a0b10', '#4a2430', '#D92A46'], unlockStars: 12, cost: 180 },
    { id: 'emerald-parlor', name: 'Emerald Parlor', swatch: ['#1f543d', '#e7e2cc', '#e7bd86'], unlockStars: 20, cost: 240 },
    { id: 'frosted-glass',  name: 'Frosted Glass',  swatch: ['#22384d', '#cbe0f0', '#67e8f9'], unlockStars: 10, cost: 160 },
    { id: 'minimal-mono',   name: 'Minimal Mono',   swatch: ['#2a2e38', '#e7eaef', '#94a3b8'], unlockStars: 0, cost: 0 },
  ];

  const PIECE_STYLES = [
    { id: 'resin',         name: 'Bloodline Crimson', desc: 'Blood-red & gold crown discs', unlockStars: 0, cost: 0 },
    { id: 'crimson',       name: 'Ruby & Pearl',      desc: 'Deep ruby & ivory pearl discs', unlockStars: 0, cost: 0 },
    { id: 'brushed-metal', name: 'Brushed Steel',     desc: 'Gunmetal & ice-cyan machined',  unlockStars: 6, cost: 140 },
    { id: 'ceramic',       name: 'Glazed Ceramic',    desc: 'Porcelain & burgundy lacquer',  unlockStars: 0, cost: 0 },
    { id: 'rune',          name: 'Royal Violet',      desc: 'Gold-rimmed etched discs',      unlockStars: 8, cost: 160 },
    { id: 'stone',         name: 'Obsidian Bronze',   desc: 'Matte slate & amber mineral',   unlockStars: 15, cost: 220 },
  ];

  const LEAGUE_TIERS = [
    { id: 'bronze',   name: 'Bronze',   minXp: 0,    color: '#c07a49' },
    { id: 'silver',   name: 'Silver',   minXp: 250,  color: '#b8c4d4' },
    { id: 'gold',     name: 'Gold',     minXp: 650,  color: '#e8c48b' },
    { id: 'platinum', name: 'Platinum', minXp: 1200, color: '#67e8f9' },
    { id: 'diamond',  name: 'Diamond',  minXp: 2000, color: '#93c5fd' },
    { id: 'champion', name: 'Champion', minXp: 3200, color: '#e63b57' },
  ];

  /* 15 Crystal-Clear Levels grouped into EASY (1-5), MEDIUM (6-10), HARD (11-15)
     Flying-king variants (Brazilian, Russian, International 10×10) lead every tier alongside Blood Moon & Blitz. */
  const CAMPAIGN_LEVELS = [
    { id: 1,  tier: 'easy',   stage: 1, name: 'Easy 1',   difficulty: 'easy',   ruleset: 'brazilian',     timer: 0,  rewardCoins: 35, rewardHints: 1, icon: '♟' },
    { id: 2,  tier: 'easy',   stage: 2, name: 'Easy 2',   difficulty: 'easy',   ruleset: 'russian',       timer: 0,  rewardCoins: 40, rewardHints: 0, icon: '♟' },
    { id: 3,  tier: 'easy',   stage: 3, name: 'Easy 3',   difficulty: 'easy',   ruleset: 'bloodmoon',     timer: 0,  rewardCoins: 50, rewardHints: 1, icon: '◐' },
    { id: 4,  tier: 'easy',   stage: 4, name: 'Easy 4',   difficulty: 'easy',   ruleset: 'blitz',         timer: 60, rewardCoins: 55, rewardHints: 0, icon: '⚡' },
    { id: 5,  tier: 'easy',   stage: 5, name: 'Easy 5',   difficulty: 'easy',   ruleset: 'brazilian',     timer: 0,  rewardCoins: 70, rewardHints: 1, icon: '★' },

    { id: 6,  tier: 'medium', stage: 1, name: 'Medium 1', difficulty: 'medium', ruleset: 'brazilian',     timer: 0,  rewardCoins: 65, rewardHints: 1, icon: '⚔' },
    { id: 7,  tier: 'medium', stage: 2, name: 'Medium 2', difficulty: 'medium', ruleset: 'bloodmoon',     timer: 0,  rewardCoins: 75, rewardHints: 0, icon: '◐' },
    { id: 8,  tier: 'medium', stage: 3, name: 'Medium 3', difficulty: 'medium', ruleset: 'blitz',         timer: 45, rewardCoins: 85, rewardHints: 1, icon: '⚡' },
    { id: 9,  tier: 'medium', stage: 4, name: 'Medium 4', difficulty: 'medium', ruleset: 'international', timer: 0,  rewardCoins: 95, rewardHints: 0, icon: '🌐' },
    { id: 10, tier: 'medium', stage: 5, name: 'Medium 5', difficulty: 'medium', ruleset: 'bloodmoon',     timer: 45, rewardCoins: 115, rewardHints: 2, icon: '★' },

    { id: 11, tier: 'hard',   stage: 1, name: 'Hard 1',   difficulty: 'hard',   ruleset: 'russian',       timer: 0,  rewardCoins: 110, rewardHints: 1, icon: '👑' },
    { id: 12, tier: 'hard',   stage: 2, name: 'Hard 2',   difficulty: 'hard',   ruleset: 'bloodmoon',     timer: 0,  rewardCoins: 125, rewardHints: 1, icon: '◐' },
    { id: 13, tier: 'hard',   stage: 3, name: 'Hard 3',   difficulty: 'hard',   ruleset: 'blitz',         timer: 45, rewardCoins: 140, rewardHints: 1, icon: '⚡' },
    { id: 14, tier: 'hard',   stage: 4, name: 'Hard 4',   difficulty: 'hard',   ruleset: 'international', timer: 30, rewardCoins: 160, rewardHints: 2, icon: '🔥' },
    { id: 15, tier: 'hard',   stage: 5, name: 'Hard 5',   difficulty: 'hard',   ruleset: 'bloodmoon',     timer: 45, rewardCoins: 220, rewardHints: 3, icon: '♛' },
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
  const BOT_RATING = { beginner: 650, easy: 850, intermediate: 1080, medium: 1150, advanced: 1280, expert: 1480, hard: 1450, master: 1680 };

  function getPuzzles() { return (root.CheckersPuzzles && root.CheckersPuzzles.PUZZLES) || []; }
  function getLessons() { return (root.CheckersPuzzles && root.CheckersPuzzles.LESSONS) || []; }
  function getVariantLessons() { return (root.BloodlineOpenings && root.BloodlineOpenings.VARIANT_LESSONS) || []; }
  function getOpenings() { return (root.BloodlineOpenings && root.BloodlineOpenings.OPENINGS) || []; }
  function getVariantPuzzles() { return (root.BloodlineOpenings && root.BloodlineOpenings.VARIANT_PUZZLES) || []; }

  function leagueForXp(xp) {
    const val = Math.max(0, Number(xp) || 0);
    let cur = LEAGUE_TIERS[0];
    for (const t of LEAGUE_TIERS) if (val >= t.minXp) cur = t;
    const idx = LEAGUE_TIERS.indexOf(cur);
    const next = LEAGUE_TIERS[idx + 1] || null;
    const pct = next ? Math.min(100, Math.round(((val - cur.minXp) / (next.minXp - cur.minXp)) * 100)) : 100;
    return { tier: cur, next, pct, xp: val };
  }
  function levelForXp(xp) { return Math.max(1, Math.floor(Math.sqrt((Number(xp) || 0) / 45)) + 1); }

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
      themeAccent: 'crimson',
      boardSkin: 'walnut-maple',
      pieceStyle: 'resin',
      unlockedSkins: ['walnut-maple', 'minimal-mono'],
      unlockedPieces: ['resin', 'crimson', 'ceramic'],
      playClass: 'brazilian',
      ruleset: 'brazilian',
      v72FlyingDefault: true,
      graphicsQuality: 'cinematic',
      board3D: false,
      evalBarOn: true,
      coachOn: true,
      coachLevel: 'beginner',
      adaptiveAI: false,
      adaptiveTierIdx: 1,
      recentResults: [],
      reducedMotion: false,
      highContrast: false,
      soundOn: true,
      musicOn: false,
      masterVolume: 0.85,
      hapticsOn: true,
      tourDone: false,
      elo: 1000,
      ratingsByVariant: Object.assign({}, DEFAULT_RATINGS),
      countryCode: '',
      xp: 0,
      coins: 120,
      hints: 3,
      dailyStreak: 0,
      lastDailyClaim: '',
      dailyHistory: [],
      campaignStars: {},
      wins: 0, losses: 0, draws: 0,
      streak: 0, bestStreak: 0,
      captures: 0, promotions: 0, multiJumps: 0, onlineGames: 0,
      solvedPuzzles: [],
      doneLessons: [],
      doneOpenings: [],
      achievements: [],
      recentMatches: [],
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY) || localStorage.getItem('bloodline-profile-v4');
      if (raw) {
        const parsed = JSON.parse(raw) || {};
        const p = Object.assign(defaultProfile(), parsed);
        // Safe v5 -> v7 migration: seed variant ratings & free starter items without losing progress
        if (!parsed.ratingsByVariant || typeof parsed.ratingsByVariant !== 'object') {
          p.ratingsByVariant = Object.assign({}, DEFAULT_RATINGS, { english: p.elo || 1000 });
        } else {
          // Seed any newly added variants without losing existing ratings
          RATED_VARIANTS.forEach((id) => { if (typeof p.ratingsByVariant[id] !== 'number') p.ratingsByVariant[id] = id === 'english' ? (p.elo || 1000) : 1000; });
        }
        if (typeof p.countryCode !== 'string') p.countryCode = '';
        // One-time upgrade so players who never left the old default get Flying Kings & backward man capture immediately
        if (!parsed.v72FlyingDefault) {
          if (!parsed.ruleset || parsed.ruleset === 'english' || parsed.playClass === 'classic') {
            p.playClass = 'brazilian';
            p.ruleset = 'brazilian';
          }
          p.v72FlyingDefault = true;
        }
        if (p.unlockedSkins.indexOf('minimal-mono') === -1) p.unlockedSkins.push('minimal-mono');
        if (p.unlockedPieces.indexOf('ceramic') === -1) p.unlockedPieces.push('ceramic');
        if (typeof p.xp !== 'number') p.xp = (p.wins * 45) + (p.solvedPuzzles.length * 15) + (p.doneLessons.length * 25);
        return p;
      }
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
    const rsId = (opts.ruleset && RATED_VARIANTS.indexOf(opts.ruleset) !== -1) ? opts.ruleset : 'english';
    if (!profile.ratingsByVariant) profile.ratingsByVariant = Object.assign({}, DEFAULT_RATINGS, { english: profile.elo || 1000 });
    RATED_VARIANTS.forEach((id) => { if (typeof profile.ratingsByVariant[id] !== 'number') profile.ratingsByVariant[id] = 1000; });
    const oldElo = profile.ratingsByVariant[rsId] || profile.elo || 1000;
    const oppElo = (opts.mode === 'ai' || opts.mode === 'campaign') ? (BOT_RATING[opts.level] || 1150) : oldElo;
    if (opts.mode !== 'local' && opts.mode !== 'puzzle') {
      const sc = opts.outcome === 'win' ? 1 : (opts.outcome === 'draw' ? 0.5 : 0);
      const nextElo = calcElo(oldElo, oppElo, sc);
      profile.ratingsByVariant[rsId] = nextElo;
      if (rsId === 'english') profile.elo = nextElo;
    }
    let coinsEarned = 0, hintsEarned = 0, starsEarned = 0, xpEarned = 0;
    if (opts.outcome === 'win') {
      profile.wins++; profile.streak++;
      if (profile.streak > profile.bestStreak) profile.bestStreak = profile.streak;
      coinsEarned = opts.mode === 'online' ? 60 : (opts.level === 'master' ? 75 : (opts.level === 'expert' || opts.level === 'hard' ? 50 : (opts.level === 'advanced' || opts.level === 'medium' || opts.level === 'intermediate' ? 35 : 25)));
      xpEarned = opts.mode === 'online' ? 70 : (opts.level === 'master' ? 90 : (opts.level === 'expert' || opts.level === 'hard' ? 65 : 40));
      ['first-blood'].forEach((id) => { const a = unlockAchievement(profile, id); if (a) newly.push(a); });
      if (profile.streak >= 3) { const a = unlockAchievement(profile, 'unbroken'); if (a) newly.push(a); }
      if (opts.remainingPieces >= 8) { const a = unlockAchievement(profile, 'flawless'); if (a) newly.push(a); }
      if (opts.level === 'medium' || opts.level === 'intermediate' || opts.level === 'advanced' || opts.level === 'hard' || opts.level === 'expert' || opts.level === 'master') { const a = unlockAchievement(profile, 'tactician'); if (a) newly.push(a); }
      if (opts.level === 'hard' || opts.level === 'expert' || opts.level === 'master') { const a = unlockAchievement(profile, 'grandmaster'); if (a) newly.push(a); }
      if (opts.playClass === 'blitz') { const a = unlockAchievement(profile, 'blitz-victor'); if (a) newly.push(a); }
      if (opts.mode === 'campaign' && opts.campaignLevelId) {
        const lvl = CAMPAIGN_LEVELS.find((l) => l.id === opts.campaignLevelId);
        starsEarned = (opts.remainingPieces >= 6) ? 3 : ((opts.remainingPieces >= 3 || (opts.plies || 999) <= 60) ? 2 : 1);
        const k = String(opts.campaignLevelId);
        const prev = Number(profile.campaignStars[k] || 0);
        if (prev === 0 && lvl) { coinsEarned += lvl.rewardCoins; hintsEarned += lvl.rewardHints; xpEarned += 25; }
        if (starsEarned > prev) profile.campaignStars[k] = starsEarned;
      }
    } else if (opts.outcome === 'loss') { profile.losses++; profile.streak = 0; coinsEarned = 10; xpEarned = 12; }
    else { profile.draws++; coinsEarned = 20; xpEarned = 24; }
    if (opts.mode === 'online') { profile.onlineGames++; const a = unlockAchievement(profile, 'online-duelist'); if (a) newly.push(a); }
    // Adaptive AI adjustment (transparent, rule-abiding tier shift only!)
    if (opts.mode === 'ai' && profile.adaptiveAI) {
      if (!Array.isArray(profile.recentResults)) profile.recentResults = [];
      profile.recentResults.push(opts.outcome === 'win' ? 1 : (opts.outcome === 'loss' ? -1 : 0));
      profile.recentResults = profile.recentResults.slice(-4);
      const sum = profile.recentResults.reduce((a, b) => a + b, 0);
      if (sum >= 2 && (profile.adaptiveTierIdx || 0) < AI_TIERS.length - 1) {
        profile.adaptiveTierIdx = (profile.adaptiveTierIdx || 1) + 1;
        profile.recentResults = [];
      } else if (sum <= -2 && (profile.adaptiveTierIdx || 0) > 0) {
        profile.adaptiveTierIdx = (profile.adaptiveTierIdx || 1) - 1;
        profile.recentResults = [];
      }
    }
    if (!Array.isArray(profile.recentMatches)) profile.recentMatches = [];
    profile.recentMatches.unshift({ date: todayKey(), mode: opts.mode, ruleset: rsId, outcome: opts.outcome, opp: opts.oppName || (opts.mode === 'online' ? 'Online Opponent' : (opts.level || 'AI')), deltaElo: (profile.ratingsByVariant[rsId] || oldElo) - oldElo });
    profile.recentMatches = profile.recentMatches.slice(0, 15);
    profile.xp = (profile.xp || 0) + xpEarned;
    profile.coins += coinsEarned; profile.hints += hintsEarned;
    saveProfile(profile);
    return { deltaElo: (profile.ratingsByVariant[rsId] || oldElo) - oldElo, coinsEarned, hintsEarned, starsEarned, xpEarned, unlocked: newly };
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
      profile.xp = (profile.xp || 0) + 18;
    }
    if (!Array.isArray(profile.dailyHistory)) profile.dailyHistory = [];
    const tk = todayKey();
    if (profile.dailyHistory.indexOf(tk) === -1) profile.dailyHistory.push(tk);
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
      profile.xp = (profile.xp || 0) + 25;
      saveProfile(profile);
      return 20;
    }
    return 0;
  }

  function recordOpeningDone(profile, opId) {
    if (!profile.doneOpenings) profile.doneOpenings = [];
    if (profile.doneOpenings.indexOf(opId) === -1) {
      profile.doneOpenings.push(opId);
      profile.xp = (profile.xp || 0) + 20;
      profile.coins += 20;
      saveProfile(profile);
      return 20;
    }
    return 0;
  }

  /* Match Replay Archive (last 20 finished matches, backwards-compatible with v5) */
  function loadReplays() {
    try {
      const r = JSON.parse(localStorage.getItem(REPLAY_KEY) || '[]');
      return Array.isArray(r) ? r.map((item) => Object.assign({ ruleset: 'english', size: 8, evals: [] }, item)) : [];
    } catch (_) { return []; }
  }
  function saveReplay(entry) {
    try {
      const list = loadReplays();
      list.unshift(Object.assign({ id: Date.now(), date: new Date().toLocaleDateString(), ruleset: 'english', size: 8, evals: [] }, entry));
      localStorage.setItem(REPLAY_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (_) {}
  }

  /* Honest Local/Offline Practice Tournament Bracket (clearly labelled local — zero fake live users) */
  function loadLocalTournament() {
    try { return JSON.parse(localStorage.getItem(TOURNEY_KEY) || 'null'); } catch (_) { return null; }
  }
  function createLocalTournament(rulesetId, playerName) {
    const rs = rulesetId || 'english';
    const bracket = {
      id: 'local-' + Date.now(),
      ruleset: rs,
      label: 'Local Cup (' + rs + ')',
      isLocal: true,
      round: 0, // 0=QF, 1=SF, 2=Final, 3=Done
      status: 'active',
      created: todayKey(),
      opponents: [
        { name: 'Practice AI · Easy', level: 'easy' },
        { name: 'Practice AI · Interm.', level: 'intermediate' },
        { name: 'Practice AI · Master', level: 'expert' },
      ],
      playerName: playerName || 'Player',
      history: [],
    };
    try { localStorage.setItem(TOURNEY_KEY, JSON.stringify(bracket)); } catch (_) {}
    return bracket;
  }
  function advanceLocalTournament(won) {
    const t = loadLocalTournament();
    if (!t || t.status !== 'active') return t;
    t.history.push({ round: t.round, opp: t.opponents[t.round].name, won: !!won });
    if (won) {
      t.round++;
      if (t.round >= t.opponents.length) t.status = 'champion';
    } else {
      t.status = 'eliminated';
    }
    try { localStorage.setItem(TOURNEY_KEY, JSON.stringify(t)); } catch (_) {}
    return t;
  }

  const api = {
    PLAY_CLASSES, RATED_VARIANTS, AI_TIERS, BOARD_SKINS, PIECE_STYLES, LEAGUE_TIERS, CAMPAIGN_LEVELS, DAILY_REWARDS,
    HINT_COST_COINS, ACHIEVEMENTS, EMOTES, BOT_RATING,
    getPuzzles, getLessons, getVariantLessons, getOpenings, getVariantPuzzles, getDailyPuzzleIndex,
    leagueForXp, levelForXp,
    loadProfile, saveProfile, totalStars, isLevelUnlocked,
    canClaimDaily, claimDaily, buyHintToken, consumeHint,
    unlockSkin, unlockPieceStyle, recordMatchResult, recordMoveStats,
    recordPuzzleSolved, recordLessonDone, recordOpeningDone, unlockAchievement,
    loadReplays, saveReplay,
    loadLocalTournament, createLocalTournament, advanceLocalTournament,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersFeatures = api;
})(typeof self !== 'undefined' ? self : this);
