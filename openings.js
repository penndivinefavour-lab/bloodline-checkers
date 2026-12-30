/* Bloodline Checker — Opening Academy & Flying King Variant Lessons v7.0
   Preserves all 6 original lessons & 120 English puzzles in puzzles.js untouched.
   Every opening step & lesson solution is programmatically verified against engine.js. */
(function (root) {
  'use strict';

  const VARIANT_LESSONS = [
    {
      id: 'vlesson-fk-1',
      ruleset: 'brazilian',
      title: 'Flying King Slide',
      level: 'Flying King',
      icon: '♛',
      goal: 'Slide your flying king diagonally from a1 all the way to h8!',
      hint: 'Tap a1, then jump straight across the empty long diagonal to h8.',
      board: (function () {
        const b = new Array(64).fill(0);
        b[7 * 8 + 0] = 2; // a1 Red flying king
        b[2 * 8 + 1] = -1; // decoy ivory piece
        return b;
      })(),
      turn: 1,
      solutionPath: [56, 7],
      summary: 'In Brazilian, Russian & International draughts, kings glide any number of empty squares along a diagonal.',
    },
    {
      id: 'vlesson-fk-2',
      ruleset: 'brazilian',
      title: 'Long-Range Capture',
      level: 'Flying King',
      icon: '⚔',
      goal: 'Capture the enemy piece on d4 from a1 and land deep on f6 or g7!',
      hint: 'Tap a1 — flying kings can strike from afar and land on any empty square past the victim.',
      board: (function () {
        const b = new Array(64).fill(0);
        b[7 * 8 + 0] = 2;  // a1
        b[4 * 8 + 3] = -1; // d4
        return b;
      })(),
      turn: 1,
      acceptAnyCapture: true,
      summary: 'A flying king attacks any unguarded enemy on the same diagonal and chooses any consecutive empty square beyond it.',
    },
    {
      id: 'vlesson-bwd-1',
      ruleset: 'brazilian',
      title: 'Backward Man Capture',
      level: 'Brazilian',
      icon: '↙',
      goal: 'Regular men capture backward too! Jump the enemy behind you on d4.',
      hint: 'Tap e5 and capture backward over d4 to c3.',
      board: (function () {
        const b = new Array(64).fill(0);
        b[3 * 8 + 4] = 1;  // e5 Red man
        b[4 * 8 + 3] = -1; // d4 Ivory man behind
        return b;
      })(),
      turn: 1,
      solutionPath: [28, 42],
      summary: 'In Brazilian, Russian & International rules, men move forward only — but capture both forward AND backward!',
    },
    {
      id: 'vlesson-max-1',
      ruleset: 'brazilian',
      title: 'Maximum Capture Rule',
      level: 'Brazilian',
      icon: '⚡',
      goal: 'Only the longest 2-piece capture is legal here — take it!',
      hint: 'Start from g3 (g3×e5×g7). The shorter 1-piece capture is forbidden in Brazilian rules.',
      board: (function () {
        const b = new Array(64).fill(0);
        b[2 * 8 + 1] = 1;  // b6
        b[3 * 8 + 2] = -1; // c5 (1-cap backward)
        b[5 * 8 + 6] = 1;  // g3
        b[4 * 8 + 5] = -1; // f4
        b[2 * 8 + 5] = -1; // f6
        return b;
      })(),
      turn: 1,
      solutionPath: [46, 28, 14],
      summary: 'Brazilian and International draughts strictly require choosing the capture sequence taking the MOST pieces.',
    },
    {
      id: 'vlesson-rus-1',
      ruleset: 'russian',
      title: 'Russian Mid-Chain Crown',
      level: 'Russian',
      icon: '👑',
      goal: 'Promote on d8 mid-jump and keep sweeping as a flying king!',
      hint: 'Start on b6 → d8 (instant flying king!) → land on f6, g5, or h4.',
      board: (function () {
        const b = new Array(64).fill(0);
        b[2 * 8 + 1] = 1;  // b6
        b[1 * 8 + 2] = -1; // c7
        b[1 * 8 + 4] = -1; // e7
        return b;
      })(),
      turn: 1,
      acceptAnyCapture: true,
      summary: 'Russian rules crown you the instant you touch the back row mid-jump — immediately unlocking flying-king captures!',
    },
    {
      id: 'vlesson-int-1',
      ruleset: 'international',
      title: 'International 10×10 Strike',
      level: '10×10',
      icon: '🌐',
      goal: 'Command the grand 10×10 board: capture backward with your man on e5!',
      hint: 'Tap e5 and capture the enemy piece diagonally behind you on f4 to g3.',
      board: (function () {
        const b = new Array(100).fill(0);
        b[5 * 10 + 4] = 1;  // e5
        b[6 * 10 + 5] = -1; // f4
        return b;
      })(),
      turn: 1,
      solutionPath: [54, 76],
      summary: 'International Draughts uses a 10×10 board (20 pieces per side), flying kings, backward man captures & max-capture.',
    },
  ];

  // Opening Academy: iconic starting moves verified directly against initialBoard(ruleset)
  const OPENINGS = [
    {
      id: 'op-eng-old-faithful',
      ruleset: 'english',
      name: 'Old Faithful',
      moves: 'c3–d4',
      from: 42, to: 35,
      level: 'Classic',
      idea: 'The most respected English Draughts opening. Claims the center diagonal immediately and prepares strong support behind d4.',
      replyNote: 'Watch for Ivory countering on b6–a5 or f6–e5.',
    },
    {
      id: 'op-eng-single-corner',
      ruleset: 'english',
      name: 'Single Corner',
      moves: 'a3–b4',
      from: 40, to: 33,
      level: 'Aggressive',
      idea: 'Opens the left flank rapidly, inviting sharp tactical exchanges and early back-row races.',
      replyNote: 'Keep your center file flexible so you are not cramped.',
    },
    {
      id: 'op-eng-cross',
      ruleset: 'english',
      name: 'Cross Opening',
      moves: 'e3–d4',
      from: 44, to: 35,
      level: 'Tactical',
      idea: 'Contests the heart of the board and creates immediate diagonal tension against Ivory’s central column.',
      replyNote: 'Prepare to recapture toward the center to maintain control.',
    },
    {
      id: 'op-eng-double-corner',
      ruleset: 'english',
      name: 'Double Corner',
      moves: 'g3–f4',
      from: 46, to: 37,
      level: 'Solid',
      idea: 'Develops calmly from the fortified right corner, keeping your home row guarded for a strong endgame.',
      replyNote: 'A favorite safe launch for learners and tournament veterans alike.',
    },
    {
      id: 'op-braz-central',
      ruleset: 'brazilian',
      name: 'Brazilian Central Drive',
      moves: 'c3–d4',
      from: 42, to: 35,
      level: 'Core',
      idea: 'Secures the vital central axis while respecting backward-capture tactics and future max-capture combinations.',
      replyNote: 'Always double-check if an opponent sacrifice forces a losing max-capture.',
    },
    {
      id: 'op-rus-wing',
      ruleset: 'russian',
      name: 'Russian Wing Press',
      moves: 'e3–f4',
      from: 44, to: 37,
      level: 'Dynamic',
      idea: 'A sharp dynamic launch aiming for rapid promotion threats — since Russian kings crown mid-capture!',
      replyNote: 'Do not leave gaps behind your center column.',
    },
    {
      id: 'op-int-grand-center',
      ruleset: 'international',
      name: 'Grand 10×10 Center',
      moves: 'd4–e5',
      from: 63, to: 54,
      level: 'Standard',
      idea: 'Claims central space on the 10×10 board, building the classic pyramid outpost that controls both flanks.',
      replyNote: 'Coordinate your rear rows early so no flying-king lanes open prematurely.',
    },
    {
      id: 'op-int-flank',
      ruleset: 'international',
      name: 'International Flank',
      moves: 'b4–c5',
      from: 61, to: 52,
      level: 'Positional',
      idea: 'Applies steady left-wing pressure while keeping the long diagonal closed against early shots.',
      replyNote: 'Look to reinforce behind c5 before pushing further.',
    },
  ];

  // Daily/Variant Flying-King Tactical Puzzles
  const VARIANT_PUZZLES = [
    {
      id: 'vp01',
      ruleset: 'brazilian',
      tier: 'medium',
      title: 'Long-Diagonal Snipe',
      goal: 'Use your flying king to strike across the diagonal!',
      hint: 'Tap a1 — you can capture d4 and land past it.',
      board: (function () { const b = new Array(64).fill(0); b[56] = 2; b[35] = -1; return b; })(),
      turn: 1,
      acceptAnyCapture: true,
      solutionLabel: 'a1×d4',
      coins: 45,
    },
    {
      id: 'vp02',
      ruleset: 'russian',
      tier: 'hard',
      title: 'Instant Crown Sweep',
      goal: 'Crown mid-chain on d8 and finish as a flying king!',
      hint: 'Start from b6 to capture c7 and sweep e7.',
      board: (function () { const b = new Array(64).fill(0); b[17] = 1; b[10] = -1; b[12] = -1; return b; })(),
      turn: 1,
      acceptAnyCapture: true,
      solutionLabel: 'b6×d8♛×f6+',
      coins: 60,
    },
    {
      id: 'vp03',
      ruleset: 'international',
      tier: 'medium',
      title: 'Grand 10×10 Double',
      goal: 'Take the mandatory 2-piece capture chain on the 10×10 board.',
      hint: 'Start your flying king on b2.',
      board: (function () { const b = new Array(100).fill(0); b[81] = 2; b[63] = -1; b[32] = -1; return b; })(),
      turn: 1,
      acceptAnyCapture: true,
      solutionLabel: 'b2×d4×b6+',
      coins: 55,
    },
  ];

  const api = { VARIANT_LESSONS, OPENINGS, VARIANT_PUZZLES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BloodlineOpenings = api;
})(typeof self !== 'undefined' ? self : this);
