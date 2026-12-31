/* Bloodline Checkers — World Draughts Variant Catalogue (v7.1)
   Single source of truth for the game-selection experience.
   Ruleset determines board size, legal movement and capture priority; board size
   and play formats are derived from the selected ruleset and never chosen blindly. */
(function (root) {
  'use strict';

  function E() { return root.CheckersEngine || (typeof require === 'function' ? require('./engine.js') : null); }

  const VARIANTS = [
    {
      id: 'english',
      name: 'English / American Checkers',
      shortName: 'English',
      aliases: ['English Draughts', 'American Checkers', 'Straight Checkers'],
      region: 'United Kingdom & North America',
      regionCodes: ['gb', 'us'],
      board: 8,
      pieces: 12,
      category: 'competitive',
      difficulty: 'Beginner',
      tags: ['8x8', 'short-kings', 'beginner-friendly', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Forward only — men cannot capture backwards or capture kings differently.',
      king: 'Short king: one square diagonally in any of the four directions.',
      capture: 'Mandatory capture; any legal sequence may be chosen (no maximum rule).',
      promotion: 'Crowns on the back rank; the move ends immediately (does not continue as a king).',
      summary: 'The classic 8×8 game on dark squares. Forward-only men, short-range kings, forced captures and back-row crowning.',
      note: 'English Draughts and American Checkers are the same ruleset — shown here under both names, not duplicated.',
      drawRule: '80 quiet plies (40 moves each without capture or man move).',
    },
    {
      id: 'brazilian',
      name: 'Brazilian Draughts',
      shortName: 'Brazilian',
      aliases: ['Damas Brasileiras'],
      region: 'Brazil',
      regionCodes: ['br'],
      board: 8,
      pieces: 12,
      category: 'competitive',
      difficulty: 'Intermediate',
      tags: ['8x8', 'flying-kings', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Forward and backward diagonally (adjacent short jump).',
      king: 'Flying king: slides any distance along a clear diagonal.',
      capture: 'Mandatory; the sequence capturing the greatest number of pieces is compulsory.',
      promotion: 'A man stays a man during a capture chain and is crowned only if it ends on the back rank.',
      summary: 'International-style speed on an 8×8 board: flying kings, backward man captures and maximum-capture enforcement.',
      note: 'Men move forward only, but capture in both diagonal directions.',
      drawRule: '40 quiet plies (20 moves each without capture or man move).',
    },
    {
      id: 'russian',
      name: 'Russian Draughts',
      shortName: 'Russian',
      aliases: ['Shashki', 'FMJD Classic 64'],
      region: 'Russia & CIS',
      regionCodes: ['ru'],
      board: 8,
      pieces: 12,
      category: 'competitive',
      difficulty: 'Intermediate',
      tags: ['8x8', 'flying-kings', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Forward and backward diagonally.',
      king: 'Flying king: slides any distance along a clear diagonal.',
      capture: 'Mandatory; any legal capture sequence may be chosen (no maximum rule).',
      promotion: 'A man reaching the back rank mid-capture is crowned immediately and continues capturing as a flying king.',
      summary: 'Fast 8×8 flying-king draughts with instant mid-chain promotion and free choice among captures.',
      note: 'Any capture is legal; the longest capture is not compulsory.',
      drawRule: '30 quiet plies (15 moves each without capture or man move).',
    },
    {
      id: 'international',
      name: 'International Draughts',
      shortName: 'International',
      aliases: ['Polish Draughts', 'Dames', 'FMJD Standard 100'],
      region: 'Netherlands, Poland & Worldwide (FMJD)',
      regionCodes: ['nl', 'pl'],
      board: 10,
      pieces: 20,
      category: 'competitive',
      difficulty: 'Advanced',
      tags: ['10x10', 'flying-kings', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Forward and backward diagonally.',
      king: 'Flying king: slides and captures along clear diagonals.',
      capture: 'Mandatory; maximum-capture rule — you must take the most pieces.',
      promotion: 'A man reaching the back rank mid-capture continues as a man and is crowned at the end of the move.',
      summary: 'The official 10×10 FMJD discipline: 20 pieces per side, flying kings and strict maximum capture.',
      note: 'Captured pieces remain on the board as blockers until the capture sequence ends.',
      drawRule: '50 quiet plies (25 moves each without capture or man move) plus repetition and official endgame limits.',
    },
    {
      id: 'italian',
      name: 'Italian Draughts',
      shortName: 'Italian',
      aliases: ['Dama Italiana'],
      region: 'Italy',
      regionCodes: ['it'],
      board: 8,
      pieces: 12,
      category: 'competitive',
      difficulty: 'Advanced',
      tags: ['8x8', 'short-kings', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Forward only; a man may never capture a king.',
      king: 'Short king: one square diagonally in any of the four directions.',
      capture: 'Mandatory with strict priority: most pieces → a king must capture on a tie → most kings → first king captured.',
      promotion: 'Crowns on the back rank; the move ends immediately.',
      summary: 'A tactical 8×8 variant with short kings and men that cannot capture kings, governed by strict capture priority.',
      note: 'The capture-priority ladder makes king safety and sacrifice timing unusually important.',
      drawRule: '80 quiet plies; repetition rules apply.',
    },
    {
      id: 'portuguese',
      name: 'Portuguese / Spanish Draughts',
      shortName: 'Portuguese',
      aliases: ['Damas Portuguesas', 'Damas Españolas', 'Spanish Draughts'],
      region: 'Portugal, Spain & Latin America',
      regionCodes: ['pt', 'es'],
      board: 8,
      pieces: 12,
      category: 'competitive',
      difficulty: 'Advanced',
      tags: ['8x8', 'flying-kings', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Forward only — men cannot capture backwards.',
      king: 'Flying king: moves and captures any distance diagonally in any direction.',
      capture: 'Mandatory; maximum quantity first, then most kings captured as the tie-break.',
      promotion: 'A man reaching the back rank on a capture stops there and is crowned at the end of the move.',
      summary: 'Forward-capturing men and flying kings with the quantity-then-quality capture law.',
      note: 'If two maximum-length lines tie, the one capturing more kings is compulsory.',
      drawRule: '40 quiet plies (20 moves each without capture or man move).',
    },
    {
      id: 'turkish',
      name: 'Turkish Draughts',
      shortName: 'Turkish',
      aliases: ['Dama', 'Turkish Checkers', 'Türkiye', 'Turkey'],
      region: 'Turkey & Middle East',
      regionCodes: ['tr'],
      board: 8,
      pieces: 16,
      category: 'competitive',
      difficulty: 'Advanced',
      tags: ['8x8', 'flying-kings', 'competitive'],
      menMove: 'One square straight forward or sideways (orthogonal).',
      menCapture: 'Forward or sideways; never backward. Captured pieces are removed immediately.',
      king: 'Flying rook-like king: slides any empty distance along rows and columns.',
      capture: 'Mandatory; maximum-capture rule. A king may not reverse 180° between jumps.',
      promotion: 'A man reaching the back rank during a capture finishes as a man and is crowned where it stops.',
      summary: 'Draughts played on all 64 squares with 16 pieces per side, orthogonal movement and rook-like flying kings.',
      note: 'Every square is used; the back ranks start empty in the official setup.',
      drawRule: 'Third repetition or a blocked one-piece endgame.',
    },
    {
      id: 'thai',
      name: 'Thai Draughts',
      shortName: 'Thai',
      aliases: ['Makhos', 'Mak-hot'],
      region: 'Thailand',
      regionCodes: ['th'],
      board: 8,
      pieces: 8,
      category: 'competitive',
      difficulty: 'Intermediate',
      tags: ['8x8', 'flying-kings', 'beginner-friendly', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Forward only, one short jump.',
      king: 'Long-range sliding king whose capture must stop on the square immediately behind the victim.',
      capture: 'Mandatory; any capture sequence may be chosen. Captured pieces are removed immediately.',
      promotion: 'A man reaching the back rank is crowned; if it happens mid-capture the move ends there.',
      summary: 'The Thai national game: only 8 pieces per side, forward men and a flying king that must halt directly behind each captured piece.',
      note: 'The forced landing rule changes tactics completely — kings cannot choose a deeper landing square.',
      drawRule: '60 quiet plies; repetition rules apply.',
    },
    {
      id: 'frisian',
      name: 'Frisian Draughts',
      shortName: 'Frisian',
      aliases: ['Fries Dammen'],
      region: 'Friesland, Netherlands',
      regionCodes: ['nl'],
      board: 10,
      pieces: 20,
      category: 'competitive',
      difficulty: 'Expert',
      tags: ['10x10', 'flying-kings', 'competitive'],
      menMove: 'One square diagonally forward.',
      menCapture: 'Jump one enemy in any of 8 directions (diagonal and orthogonal).',
      king: 'Flying king: moves diagonally; captures at range in all 8 directions.',
      capture: 'Mandatory weighted value: man = 1, king = 1.5 (one king beats one man, two men beat one king); king must capture on equal value.',
      promotion: 'A man reaching the back row mid-capture stays a man and is crowned only if it ends on the back row.',
      summary: 'International-style 10×10 draughts with 8-direction captures and the unique weighted capture priority.',
      note: 'Men jump short; kings capture at range in all 8 directions. Captured pieces remain until the sequence ends.',
      drawRule: 'Repetition and official Frisian endgame rules apply (no automatic quiet-move draw in this engine).',
    },
    {
      id: 'giveaway',
      name: 'Giveaway Draughts',
      shortName: 'Giveaway',
      aliases: ['Poddavki', 'Reverse Draughts'],
      region: 'Russia & International',
      regionCodes: ['ru'],
      board: 8,
      pieces: 12,
      category: 'competitive',
      difficulty: 'Advanced',
      tags: ['8x8', 'flying-kings', 'competitive'],
      menMove: 'Russian rules: men move diagonally forward.',
      menCapture: 'Russian rules: men capture forward and backward.',
      king: 'Flying king (Russian promotion rules).',
      capture: 'Mandatory capture; any legal sequence may be chosen.',
      promotion: 'Russian-style immediate promotion continues as a flying king.',
      summary: 'Russian movement with the winning objective reversed: lose all your pieces or leave yourself with no legal move.',
      note: 'This is the Poddavki/Reverse game — not the English Giveaway variant. Objective: get rid of your own pieces.',
      drawRule: '30 quiet plies; repetition rules apply.',
    },
    {
      id: 'bloodmoon',
      name: 'Blood Moon',
      shortName: 'Blood Moon',
      aliases: ['Bloodline Original'],
      region: 'Bloodline Checkers Original',
      regionCodes: [],
      board: 8,
      pieces: 12,
      category: 'original',
      difficulty: 'Intermediate',
      tags: ['8x8', 'short-kings', 'beginner-friendly', 'experimental'],
      menMove: 'English rules on dark squares.',
      menCapture: 'English rules — forward only.',
      king: 'Short English king.',
      capture: 'English mandatory capture; any sequence.',
      promotion: 'English promotion. Middle altars grant Blood; spend 1 for Shield or 3 for Eclipse Crown.',
      summary: 'Bloodline\'s signature fantasy ruleset: classic English checkers plus glowing altars, shields and the Eclipse Crown.',
      note: 'An original Bloodline mode, not a national or FMJD standard.',
      drawRule: '80 quiet plies; repetition rules apply.',
    },
    // Experimental experiences — deliberately separated from official rulesets.
    {
      id: 'fog',
      name: 'Fog of War Checkers',
      shortName: 'Fog of War',
      aliases: ['Experimental Mode'],
      region: 'Experimental Concept',
      regionCodes: [],
      board: 8,
      pieces: 12,
      category: 'experimental',
      difficulty: 'Experimental',
      tags: ['8x8', 'short-kings', 'experimental'],
      menMove: 'English movement hidden under fog.',
      menCapture: 'English captures hidden under fog.',
      king: 'Short English king.',
      capture: 'English mandatory capture; hidden information.',
      promotion: 'English promotion.',
      summary: 'An experimental hidden-information experience: only squares near your pieces are revealed, so scouting and memory matter.',
      note: 'Experimental gameplay concept — not an official draughts standard and not yet playable.',
      playable: false,
      drawRule: 'Not implemented yet.',
    },
    {
      id: 'duck',
      name: 'Duck Checkers',
      shortName: 'Duck',
      aliases: ['Experimental Mode'],
      region: 'Experimental Concept',
      regionCodes: [],
      board: 8,
      pieces: 12,
      category: 'experimental',
      difficulty: 'Experimental',
      tags: ['8x8', 'short-kings', 'beginner-friendly', 'experimental'],
      menMove: 'English movement with a neutral duck blocking a square.',
      menCapture: 'English captures; the duck can be captured or moved.',
      king: 'Short English king.',
      capture: 'English mandatory capture; the duck relocates after each turn.',
      promotion: 'English promotion.',
      summary: 'A light-hearted experimental mode where a neutral duck wanders the board and blocks the square it lands on.',
      note: 'Experimental gameplay concept — not an official draughts standard and not yet playable.',
      playable: false,
      drawRule: 'Not implemented yet.',
    },
    {
      id: 'flick',
      name: 'Flick Checkers',
      shortName: 'Flick',
      aliases: ['Experimental Mode'],
      region: 'Experimental Concept',
      regionCodes: [],
      board: 8,
      pieces: 12,
      category: 'experimental',
      difficulty: 'Experimental',
      tags: ['8x8', 'beginner-friendly', 'experimental'],
      menMove: 'Aim, power and flick a physical piece across the board.',
      menCapture: 'Knock opponent pieces off the board.',
      king: 'Crowned pieces carry extra weight and win collisions.',
      capture: 'Physics-driven collisions; compulsory capture rules do not apply.',
      promotion: 'Reach the far edge to crown.',
      summary: 'An arcade experimental concept: flick your pieces to knock opponents off the board instead of making formal jumps.',
      note: 'Experimental gameplay concept — not an official draughts standard and not yet playable.',
      playable: false,
      drawRule: 'Not implemented yet.',
    },
  ];

  const FILTERS = [
    { id: 'all', label: 'All' },
    { id: '8x8', label: '8×8' },
    { id: '10x10', label: '10×10' },
    { id: 'short-kings', label: 'Short Kings' },
    { id: 'flying-kings', label: 'Flying Kings' },
    { id: 'beginner-friendly', label: 'Beginner Friendly' },
    { id: 'competitive', label: 'Competitive' },
    { id: 'experimental', label: 'Experimental' },
  ];

  // Play formats are offered for a selected ruleset. `available:false` entries are
  // shown honestly as unavailable when the backend / content does not exist.
  const PLAY_FORMATS = [
    { id: 'ai', label: 'Play vs AI', icon: 'bot', note: 'Six calibrated levels', available: (v) => !!v.playable },
    { id: 'local', label: 'Two Players · Same Device', icon: 'users', note: 'Pass & play', available: (v) => !!v.playable },
    { id: 'online', label: 'Private Online Match', icon: 'online', note: 'P2P room code · ruleset synced', available: (v) => !!v.playable },
    { id: 'training', label: 'Training Academy', icon: 'train', note: 'Lessons, openings & 120 puzzles', available: (v) => !!v.playable },
    { id: 'daily', label: 'Daily Puzzle', icon: 'puzzle', note: 'English 8×8 puzzle series', available: (v) => v.id === 'english' },
    { id: 'rated', label: 'Rated Ladder', icon: 'rank', note: 'Local per-variant ELO · global board needs Supabase', available: (v) => !!v.playable, offline: true },
    { id: 'tournament', label: 'Practice Cup', icon: 'crown', note: 'Offline 3-round bracket vs AI', available: (v) => !!v.playable, offline: true },
    { id: 'public', label: 'Public Matchmaking', icon: 'online', note: 'Needs Supabase (not configured)', available: () => false, offline: true },
  ];

  const PLAY_FORMAT_IDS = ['ai', 'local', 'online', 'training', 'daily', 'rated', 'casual', 'tournament', 'public'];

  function normalizeVariant(v) { return Object.assign({ playable: true }, v); }
  const V = VARIANTS.map(normalizeVariant);

  function list(opts) {
    const o = opts || {};
    let out = V.slice();
    if (o.filter && o.filter !== 'all') {
      if (o.filter === 'experimental') out = out.filter((v) => v.category === 'experimental' || v.tags.indexOf('experimental') !== -1);
      else out = out.filter((v) => v.tags.indexOf(o.filter) !== -1 || (o.filter === 'competitive' && v.category === 'competitive'));
    }
    if (o.query) {
      const q = String(o.query).trim().toLowerCase();
      if (q) {
        out = out.filter((v) => [v.name, v.shortName, v.region, v.aliases.join(' '), v.summary, v.id].join(' ').toLowerCase().indexOf(q) !== -1);
      }
    }
    if (o.playableOnly) out = out.filter((v) => v.playable);
    return out;
  }

  function getVariant(id) {
    return V.find((v) => v.id === id) || V[0];
  }

  /** Accurate board preview as an HTML grid (used by the variant catalogue & cards).
      The grid is generated from the engine's real initialBoard for playable rulesets,
      so the number of rows/columns and piece placement are always exact. */
  function previewHTML(id, size) {
    const v = getVariant(id);
    const px = size || 96;
    const sz = v.board;
    const engine = E();
    let b = null;
    if (engine && v.playable) {
      try { b = engine.initialBoard(v.id); } catch (_) { b = null; }
    }
    if (!b) {
      // Experimental previews use an accurate board shell with a mode watermark.
      b = new Array(sz * sz).fill(0);
      if (v.id === 'fog') {
        for (let i = 0; i < 16; i++) b[i] = i % 3 === 0 ? -1 : 0;
      } else if (v.id === 'duck') {
        b[18] = -1; b[45] = 1; b[27] = 3; // 3 = duck marker
      } else if (v.id === 'flick') {
        for (let i = 0; i < 8; i++) { b[i * 8 + (i % 8)] = -1; b[63 - i * 8 - (i % 8)] = 1; }
      }
    }
    const dark = (r, c) => v.id === 'turkish' ? true : (((r + c) & 1) === 1);
    let html = '<div class="variant-board' + (sz === 10 ? ' sz10' : '') + '" style="--vb:' + sz + ';width:' + px + 'px;height:' + px + 'px" role="img" aria-label="' + v.name + ' ' + sz + ' by ' + sz + ' starting position">';
    for (let r = 0; r < sz; r++) for (let c = 0; c < sz; c++) {
      const i = r * sz + c, p = v.playable ? b[i] : 0;
      let cls = 'v-sq ' + (dark(r, c) ? 'dark' : 'light');
      if (!v.playable && b[i]) cls += b[i] < 0 ? ' ph-ivory' : ' ph-red';
      if (v.playable && p) cls += p > 0 ? ' p-red' : ' p-ivory';
      if (p && Math.abs(p) === 2) cls += ' p-king';
      html += '<i class="' + cls + '"></i>';
    }
    html += '</div>';
    return html;
  }

  function regionLabel(v) {
    if (v.regionCodes && v.regionCodes.length) return v.regionCodes.map((c) => c.toUpperCase()).join(' · ');
    return v.category === 'original' ? 'ORIGINAL' : 'EXP';
  }

  const api = { VARIANTS: V, FILTERS, PLAY_FORMATS, PLAY_FORMAT_IDS, list, getVariant, previewHTML, regionLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BloodlineVariants = api;
})(typeof self !== 'undefined' ? self : this);
