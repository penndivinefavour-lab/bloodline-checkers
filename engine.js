/* Bloodline Checker — Multi-Variant Draughts Rules & AI Engine v7.0
   Single source of truth for English, Brazilian, Russian, International (10x10), and Blood Moon.
   Fixes v6.0.0 chainsFrom() ghost-self blocking bug on loop captures.
   Works identically in Main Thread, Web Worker (importScripts), and Node.js. */
(function (root) {
  'use strict';

  const RED = 1;    // player 1 / host, moves up (row decreasing)
  const IVORY = -1; // player 2 / AI / guest, moves down (row increasing)
  const SIZE = 8;
  const BLOOD_ALTARS = [26, 28, 35, 37];

  /* ==================== CONFIGURATION-DRIVEN RULESETS ==================== */
  const RULESETS = {
    english: {
      id: 'english',
      name: 'English Draughts',
      shortName: 'English',
      size: 8,
      pieceRows: 3,
      backwardManCapture: false,
      flyingKing: false,
      maxCapture: false,
      removeCaptured: 'immediate',       // cleared during walk (English)
      promoteDuringChain: 'stop',        // promote and immediately end turn
      drawQuietPlies: 80,                // 40 moves without capture or man move
      competitive: true,
      desc: '8×8 · Short kings · Forward captures · Classic rules',
    },
    brazilian: {
      id: 'brazilian',
      name: 'Brazilian Draughts',
      shortName: 'Brazilian',
      size: 8,
      pieceRows: 3,
      backwardManCapture: true,
      flyingKing: true,
      maxCapture: true,
      removeCaptured: 'end',             // Turkish strike: ghost blocks until turn ends
      promoteDuringChain: 'end-of-turn', // only crowns if ending turn on back row
      drawQuietPlies: 40,                // 20 moves without capture or man move
      competitive: true,
      desc: '8×8 · Flying kings · Backward capture · Max capture',
    },
    russian: {
      id: 'russian',
      name: 'Russian Draughts',
      shortName: 'Russian',
      size: 8,
      pieceRows: 3,
      backwardManCapture: true,
      flyingKing: true,
      maxCapture: false,
      removeCaptured: 'end',
      promoteDuringChain: 'immediate-continue', // instant flying king mid-capture!
      drawQuietPlies: 30,                // 15 moves without capture or man move
      competitive: true,
      desc: '8×8 · Flying kings · Instant mid-chain promotion',
    },
    international: {
      id: 'international',
      name: 'International Draughts',
      shortName: 'International',
      size: 10,
      pieceRows: 4,
      backwardManCapture: true,
      flyingKing: true,
      maxCapture: true,
      removeCaptured: 'end',
      promoteDuringChain: 'end-of-turn',
      drawQuietPlies: 50,                // 25 moves without capture or man move
      competitive: true,
      desc: '10×10 · 20 pieces · Flying kings · Max capture',
    },
    italian: {
      id: 'italian',
      name: 'Italian Draughts',
      shortName: 'Italian',
      size: 8,
      pieceRows: 3,
      backwardManCapture: false,
      flyingKing: false,
      maxCapture: 'italian',
      manCannotCaptureKing: true,
      removeCaptured: 'end',
      promoteDuringChain: 'stop',
      drawQuietPlies: 80,
      competitive: true,
      desc: '8×8 · Short kings · Men cannot capture kings · Strict priority',
    },
    portuguese: {
      id: 'portuguese',
      name: 'Portuguese / Spanish Draughts',
      shortName: 'Portuguese',
      size: 8,
      pieceRows: 3,
      backwardManCapture: false,
      flyingKing: true,
      maxCapture: 'king-tiebreak',
      removeCaptured: 'end',
      promoteDuringChain: 'stop',
      drawQuietPlies: 40,
      competitive: true,
      desc: '8×8 · Flying kings · Max capture, then most kings',
    },
    turkish: {
      id: 'turkish',
      name: 'Turkish Draughts (Dama)',
      shortName: 'Turkish',
      size: 8,
      pieceRows: 2,
      fullBoard: true,
      orthogonal: true,
      backwardManCapture: false,
      flyingKing: true,
      maxCapture: true,
      noReverseInChain: true,
      removeCaptured: 'immediate',
      promoteDuringChain: 'end-of-turn',
      drawQuietPlies: 40,
      competitive: true,
      desc: '8×8 all squares · 16 pieces · Orthogonal · Flying kings',
    },
    thai: {
      id: 'thai',
      name: 'Thai Draughts (Makhos)',
      shortName: 'Thai',
      size: 8,
      pieceRows: 1,
      thaiSetup: true,
      backwardManCapture: false,
      flyingKing: true,
      kingHalt: true,
      maxCapture: false,
      removeCaptured: 'immediate',
      promoteDuringChain: 'stop',
      drawQuietPlies: 60,
      competitive: true,
      desc: '8×8 · 8 pieces · Flying kings land directly behind victim',
    },
    frisian: {
      id: 'frisian',
      name: 'Frisian Draughts',
      shortName: 'Frisian',
      size: 10,
      pieceRows: 4,
      backwardManCapture: true,
      orthogonalCapture: true,
      flyingKing: true,
      maxCapture: 'frisian',
      removeCaptured: 'end',
      promoteDuringChain: 'end-of-turn',
      drawQuietPlies: 50,
      competitive: true,
      desc: '10×10 · 8-way captures · Value priority · Flying kings',
    },
    giveaway: {
      id: 'giveaway',
      name: 'Giveaway Draughts (Poddavki)',
      shortName: 'Giveaway',
      size: 8,
      pieceRows: 3,
      backwardManCapture: true,
      flyingKing: true,
      maxCapture: false,
      removeCaptured: 'end',
      promoteDuringChain: 'immediate-continue',
      drawQuietPlies: 30,
      competitive: true,
      giveaway: true,
      desc: '8×8 · Russian movement · Win by losing all pieces',
    },
    bloodmoon: {
      id: 'bloodmoon',
      name: 'Blood Moon',
      shortName: 'Blood Moon',
      size: 8,
      pieceRows: 3,
      backwardManCapture: false,
      flyingKing: false,
      maxCapture: false,
      removeCaptured: 'immediate',
      promoteDuringChain: 'stop',
      drawQuietPlies: 80,
      competitive: false,
      customPowers: true,
      desc: '8×8 · Altars · Shield (1) & Eclipse Crown (3)',
    },
  };

  const RULESET_LIST = Object.values(RULESETS);

  function getRuleset(rulesetOrId) {
    if (!rulesetOrId) return RULESETS.english;
    if (typeof rulesetOrId === 'object' && rulesetOrId.size) return rulesetOrId;
    if (rulesetOrId === 'classic' || rulesetOrId === 'blitz') return RULESETS.english;
    return RULESETS[rulesetOrId] || RULESETS.english;
  }

  function sizeFromBoard(board, rs) {
    if (board && board.length === 100) return 10;
    if (board && board.length === 64) return 8;
    return rs ? rs.size : 8;
  }

  function initialBoard(rulesetId) {
    const rs = getRuleset(rulesetId);
    const sz = rs.size;
    const b = new Int8Array(sz * sz);
    const occupied = (r, c) => rs.fullBoard ? true : ((r + c) & 1) === 1;
    if (rs.thaiSetup) {
      // Thai Makhos: 8 men per side occupying the 4 dark squares of each of two central rows
      // (r=1,2 for Ivory; r=5,6 for Red), leaving two empty ranks between the armies.
      for (const r of [0, 1]) for (let c = 0; c < sz; c++) if ((r + c) & 1) b[r * sz + c] = IVORY;
      for (const r of [6, 7]) for (let c = 0; c < sz; c++) if ((r + c) & 1) b[r * sz + c] = RED;
    } else if (rs.fullBoard) {
      // Turkish Dama: 16 men per side fill the second and third rows from each side,
      // leaving the back rows empty (rows 1-2 for Ivory, rows 5-6 for Red on 8x8).
      for (const r of [1, 2]) for (let c = 0; c < sz; c++) b[r * sz + c] = IVORY;
      for (const r of [5, 6]) for (let c = 0; c < sz; c++) b[r * sz + c] = RED;
    } else {
      for (let r = 0; r < rs.pieceRows; r++) {
        for (let c = 0; c < sz; c++) if (occupied(r, c)) b[r * sz + c] = IVORY;
      }
      for (let r = sz - rs.pieceRows; r < sz; r++) {
        for (let c = 0; c < sz; c++) if (occupied(r, c)) b[r * sz + c] = RED;
      }
    }
    return b;
  }

  function sideOf(p) { return p > 0 ? RED : IVORY; }
  function isKing(p) { return Math.abs(p) === 2; }
  function rowOf(i, sz) { const s = sz || 8; return (i / s) | 0; }
  function colOf(i, sz) { const s = sz || 8; return i % s; }
  function playable(i, sz) { const s = sz || 8; return ((rowOf(i, s) + colOf(i, s)) & 1) === 1; }
  function isPlayableSquare(i, sz, rs) {
    const s = sz || 8;
    return (rs && rs.fullBoard) ? true : ((rowOf(i, s) + colOf(i, s)) & 1) === 1;
  }
  function opponent(side) { return -side; }

  const ALL_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  const ORTHO_DIRS = [[-1, 0], [0, -1], [0, 1], [1, 0]];
  const ALL_8_DIRS = ALL_DIRS.concat(ORTHO_DIRS);
  const FORWARD_MAN_DIRS = [[-1, -1], [-1, 1]];
  const FORWARD_IVORY_DIRS = [[1, -1], [1, 1]];
  const FORWARD_TURKISH_RED = [[-1, 0], [0, -1], [0, 1]];
  const FORWARD_TURKISH_IVORY = [[1, 0], [0, -1], [0, 1]];

  function quietDirsFor(piece, rs) {
    if (rs && rs.orthogonal) {
      if (piece === 1) return FORWARD_TURKISH_RED;
      if (piece === -1) return FORWARD_TURKISH_IVORY;
      return ORTHO_DIRS;
    }
    if (piece === 1) return FORWARD_MAN_DIRS;
    if (piece === -1) return FORWARD_IVORY_DIRS;
    return ALL_DIRS;
  }

  function captureDirsFor(piece, rs) {
    if (isKing(piece)) return rs && rs.orthogonal ? ORTHO_DIRS : ALL_DIRS;
    if (rs && rs.orthogonalCapture) return ALL_8_DIRS;
    if (rs && rs.backwardManCapture) return ALL_DIRS;
    return piece === 1 ? FORWARD_MAN_DIRS : FORWARD_IVORY_DIRS;
  }

  function moveDirsFor(piece, rs) {
    if (isKing(piece)) return rs && rs.orthogonal ? ORTHO_DIRS : ALL_DIRS;
    return quietDirsFor(piece, rs);
  }

  function isBackRow(r, side, sz) {
    return (side === RED && r === 0) || (side === IVORY && r === sz - 1);
  }

  function isShielded(idx, shielded) {
    if (shielded === null || shielded === undefined || shielded < 0) return false;
    if (Array.isArray(shielded)) return shielded.indexOf(idx) !== -1;
    return shielded === idx;
  }

  /* ==================== CAPTURE-CHAIN GENERATOR (SHORT + FLYING KINGS) ==================== */
  function chainsFrom(board, from, shielded, rulesetId) {
    const rs = getRuleset(rulesetId);
    const sz = sizeFromBoard(board, rs);
    const piece = board[from];
    if (!piece) return [];
    const side = sideOf(piece);
    const out = [];
    const startWasKing = isKing(piece);

    // v7.0.1: vacate the starting square so multi-jump loops are never blocked
    // by the moving piece's origin; `from` is also treated as an empty landing
    // square while the chain is in progress (only the initial walk occupies it).
    const baseBoard = board.slice();
    baseBoard[from] = 0;

    function walk(b, at, p, path, captured, capSet, stoppedByProm, atOrigin, lastDir) {
      if (captured.length >= sz * sz) return; // hard guard against pathological chains
      if (stoppedByProm) {
        out.push({ from, to: at, path: path.slice(), captures: captured.slice(), promote: true });
        return;
      }
      const r0 = rowOf(at, sz), c0 = colOf(at, sz);
      const kingNow = isKing(p);
      let extended = false;
      // While `atOrigin` is true the mover has not yet left `from`, so `from` is a
      // legal landing square for a loop capture; once it has moved, `from` is empty.
      const landingFree = (sq) => b[sq] === 0 || (atOrigin && sq === from);
      const canCaptureVictim = (sq) => {
        const v = b[sq];
        if (!v || sideOf(v) === side || capSet.has(sq) || isShielded(sq, shielded)) return false;
        if (rs.manCannotCaptureKing && !kingNow && isKing(v)) return false;
        return true;
      };
      // International/Brazilian/Portuguese/Frisian rules: captured pieces stay on
      // the board as blockers until the whole capture sequence ends. English,
      // Turkish and Thai remove each captured piece immediately.
      const deferRemoval = rs.removeCaptured === 'end';
      const kingDirs = rs.orthogonalCapture ? ALL_8_DIRS : (rs.orthogonal ? ORTHO_DIRS : ALL_DIRS);
      // Only kings fly. Frisian men capture in 8 directions but still make short
      // single jumps; letting a man use flying capture planes made opening
      // positions explode into huge/illegal orthogonal long captures.
      const useFlying = kingNow && (rs.orthogonalCapture || rs.orthogonal || rs.flyingKing);
      const dirs = useFlying ? kingDirs : captureDirsFor(p, rs);

      for (const [dr, dc] of dirs) {
        if (rs.noReverseInChain && lastDir && dr === -lastDir[0] && dc === -lastDir[1]) continue;
        if (useFlying) {
          // FLYING KING / ORTHOGONAL FLYING CAPTURE: slide along ray, find first victim,
          // land on any empty square beyond (or immediately behind for king-halt variants).
          let r = r0 + dr, c = c0 + dc;
          let mid = -1;
          while (r >= 0 && r < sz && c >= 0 && c < sz) {
            const sq = r * sz + c;
            const v = b[sq];
            if (v !== 0) {
              if (sideOf(v) === side || capSet.has(sq) || isShielded(sq, shielded)) break;
              if (rs.manCannotCaptureKing && !kingNow && isKing(v)) break;
              mid = sq;
              break;
            }
            r += dr; c += dc;
          }
          if (mid < 0) continue;
          let lr = rowOf(mid, sz) + dr, lc = colOf(mid, sz) + dc;
          while (lr >= 0 && lr < sz && lc >= 0 && lc < sz) {
            const land = lr * sz + lc;
            if (!landingFree(land)) break;
            extended = true;
            const nb = b;
            const restoreVal = nb[mid];
            if (!deferRemoval) nb[mid] = 0;
            capSet.add(mid);
            path.push(land);
            captured.push(mid);
            walk(nb, land, p, path, captured, capSet, false, false, [dr, dc]);
            captured.pop();
            path.pop();
            capSet.delete(mid);
            nb[mid] = restoreVal;
            if (rs.kingHalt) break; // Thai: king lands directly behind the captured piece
            lr += dr; lc += dc;
          }
        } else {
          // SHORT JUMP (men, short kings, short-flying men)
          const mr = r0 + dr, mc = c0 + dc;
          const lr = r0 + 2 * dr, lc = c0 + 2 * dc;
          if (mr < 0 || mr >= sz || mc < 0 || mc >= sz || lr < 0 || lr >= sz || lc < 0 || lc >= sz) continue;
          const mid = mr * sz + mc, land = lr * sz + lc;
          if (!canCaptureVictim(mid) || !landingFree(land)) continue;
          extended = true;

          const nb = b;
          const restoreVal = nb[mid];
          if (!deferRemoval) nb[mid] = 0;
          capSet.add(mid);

          let np = p;
          let stopNow = false;
          if (!kingNow && isBackRow(lr, side, sz)) {
            if (rs.promoteDuringChain === 'stop') {
              np = side * 2;
              stopNow = true;
            } else if (rs.promoteDuringChain === 'immediate-continue') {
              np = side * 2; // Russian / Giveaway: crown immediately & continue as flying king
            }
            // 'end-of-turn' (Brazilian / International / Frisian / Turkish): stays a man
          }

          path.push(land);
          captured.push(mid);
          walk(nb, land, np, path, captured, capSet, stopNow, false, [dr, dc]);
          captured.pop();
          path.pop();
          capSet.delete(mid);
          nb[mid] = restoreVal;
        }
      }

      if (!extended && captured.length > 0) {
        const endR = rowOf(at, sz);
        let promote = isKing(p) !== startWasKing;
        if (!startWasKing && rs.promoteDuringChain === 'end-of-turn' && isBackRow(endR, side, sz)) {
          promote = true;
        }
        out.push({
          from,
          to: at,
          path: path.slice(),
          captures: captured.slice(),
          promote,
        });
      }
    }

    walk(baseBoard, from, piece, [from], [], new Set(), false, true, null);
    return out;
  }

  /** Capture priority selection grounded in FMJD / national rules:
      - maximum: strictly the highest piece count (Brazilian, International, Turkish)
      - king-tiebreak: max count, then max captured kings (Portuguese / Spanish)
      - italian: max count → king must capture on count tie → max captured kings → first king
      - frisian: max count, then king over man, then max captured kings, then first king */
  function priorityScore(board, rs, m) {
    const n = m.captures.length;
    const k = m.captures.reduce((acc, sq) => acc + (isKing(board[sq]) ? 1 : 0), 0);
    const kingMover = isKing(board[m.from]) ? 1 : 0;
    let firstKing = 0;
    for (const sq of m.captures) if (isKing(board[sq])) { firstKing = -sq; break; }
    if (rs.maxCapture === 'king-tiebreak') return [n, k];
    // Frisian weighted value: man = 2 half-units, king = 3 half-units
    // (one king > one man, one king < two men; n kings = 2n - 0.5 men).
    if (rs.maxCapture === 'frisian') return [2 * n + k, kingMover, k, firstKing];
    if (rs.maxCapture === 'italian') return [n, kingMover, k, firstKing];
    return [n];
  }
  // Positive when `a` outranks `b`, negative when `b` outranks `a`.
  function comparePriority(board, rs, a, b) {
    const ka = priorityScore(board, rs, a), kb = priorityScore(board, rs, b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  }
  function filterCapturePriority(local, global, board, rs) {
    if (!local.length || !global.length) return local;
    let best = global[0];
    for (let i = 1; i < global.length; i++) {
      if (comparePriority(board, rs, global[i], best) > 0) best = global[i];
    }
    return local.filter((m) => comparePriority(board, rs, m, best) === 0);
  }

  /** Returns all legal moves for `side` under `rulesetId` (default: 'english').
      Enforces mandatory capture and ruleset-specific capture priority. */
  function legalMoves(board, side, restrictFrom, shielded, rulesetId) {
    const rs = getRuleset(rulesetId);
    const sz = sizeFromBoard(board, rs);
    const len = sz * sz;
    const captures = [];
    for (let i = 0; i < len; i++) {
      if (!board[i] || sideOf(board[i]) !== side) continue;
      if (restrictFrom !== undefined && i !== restrictFrom) continue;
      const cs = chainsFrom(board, i, shielded, rs);
      for (const m of cs) if (m.captures.length) captures.push(m);
    }
    if (captures.length) {
      if (!rs.maxCapture) return captures;
      // Compute global maximum priority across ALL of the mover's pieces
      let global = captures;
      if (restrictFrom !== undefined) {
        global = [];
        for (let i = 0; i < len; i++) {
          if (!board[i] || sideOf(board[i]) !== side) continue;
          for (const m of chainsFrom(board, i, shielded, rs)) if (m.captures.length) global.push(m);
        }
      }
      return filterCapturePriority(captures, global, board, rs);
    }

    const quiet = [];
    for (let i = 0; i < len; i++) {
      const p = board[i];
      if (!p || sideOf(p) !== side || (restrictFrom !== undefined && i !== restrictFrom)) continue;
      const r0 = rowOf(i, sz), c0 = colOf(i, sz);
      if (isKing(p) && rs.flyingKing) {
        for (const [dr, dc] of moveDirsFor(p, rs)) {
          let r = r0 + dr, c = c0 + dc;
          while (r >= 0 && r < sz && c >= 0 && c < sz) {
            const to = r * sz + c;
            if (board[to] !== 0) break;
            quiet.push({ from: i, to, path: [i, to], captures: [], promote: false });
            r += dr; c += dc;
          }
        }
      } else {
        for (const [dr, dc] of quietDirsFor(p, rs)) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= sz || c < 0 || c >= sz) continue;
          const to = r * sz + c;
          if (board[to]) continue;
          const promote = !isKing(p) && isBackRow(r, side, sz);
          quiet.push({ from: i, to, path: [i, to], captures: [], promote });
        }
      }
    }
    return quiet;
  }

  function applyMove(board, move) {
    const next = board.slice();
    const piece = next[move.from];
    next[move.from] = 0;
    for (const c of move.captures) next[c] = 0;
    next[move.to] = move.promote ? sideOf(piece) * 2 : piece;
    return next;
  }

  function countPieces(board) {
    let red = 0, ivory = 0, redKings = 0, ivoryKings = 0;
    for (let i = 0; i < board.length; i++) {
      const p = board[i];
      if (p === 1) red++;
      else if (p === 2) { red++; redKings++; }
      else if (p === -1) ivory++;
      else if (p === -2) { ivory++; ivoryKings++; }
    }
    return { red, ivory, redKings, ivoryKings };
  }

  function positionKey(board, side, rulesetId) {
    const rs = getRuleset(rulesetId);
    const sz = sizeFromBoard(board, rs);
    let s = (sz === 10 ? '10:' : '') + (side === RED ? 'R:' : 'I:');
    for (let r = 0; r < sz; r++) {
      for (let c = 0; c < sz; c++) {
        if (((r + c) & 1) || rs.fullBoard) {
          const p = board[r * sz + c];
          s += p === 0 ? '.' : (p === 1 ? 'r' : (p === 2 ? 'R' : (p === -1 ? 'w' : 'W')));
        }
      }
    }
    return s;
  }

  /* ==================== STATIC EVALUATION (8x8 + 10x10 + FLYING KINGS) ==================== */
  function evaluate(board, altarsBonus, rulesetId) {
    const rs = getRuleset(rulesetId);
    const sz = sizeFromBoard(board, rs);
    const mid = (sz - 1) / 2;
    let score = 0;
    let redCount = 0, ivoryCount = 0;
    const redKings = [], ivoryKings = [];
    const redPieces = [], ivoryPieces = [];
    const kingBase = rs.flyingKing ? 285 : 195;

    for (let i = 0; i < sz * sz; i++) {
      const p = board[i];
      if (!p) continue;
      const side = sideOf(p), r = rowOf(i, sz), c = colOf(i, sz);
      const king = isKing(p);
      let val = king ? kingBase : 100;

      if (side === RED) { redCount++; redPieces.push(i); if (king) redKings.push(i); }
      else { ivoryCount++; ivoryPieces.push(i); if (king) ivoryKings.push(i); }

      if (!king) {
        const advance = side === RED ? (sz - 1 - r) : r;
        val += advance * 5;
        if ((side === RED && r === sz - 1) || (side === IVORY && r === 0)) {
          val += (c >= 1 && c <= sz - 2) ? 14 : 9;
        }
        if ((side === RED && r === 1) || (side === IVORY && r === sz - 2)) val += 14;
      } else {
        const cd = Math.abs(mid - c) + Math.abs(mid - r);
        val += Math.round((sz - 1 - cd) * (rs.flyingKing ? 5 : 4));
        // Long diagonal control bonus for flying kings
        if (rs.flyingKing && (r === c || r + c === sz - 1)) val += 14;
        // Mobility bonus for flying kings (detects trapped kings!)
        if (rs.flyingKing) {
          let open = 0;
          for (const [dr, dc] of moveDirsFor(2, rs)) {
            let rr = r + dr, cc = c + dc;
            while (rr >= 0 && rr < sz && cc >= 0 && cc < sz && board[rr * sz + cc] === 0) {
              open++; rr += dr; cc += dc;
            }
          }
          val += open * 2;
        }
      }

      if (r >= 2 && r <= sz - 3 && c >= 2 && c <= sz - 3) val += 8;
      if (!king && (c === 0 || c === sz - 1)) val += 3;
      if (altarsBonus && sz === 8 && BLOOD_ALTARS.indexOf(i) !== -1) val += 9;

      score += side * val;
    }

    // Endgame king chase
    const total = redCount + ivoryCount;
    if (total <= 8 && redCount !== ivoryCount) {
      const adv = redCount > ivoryCount ? RED : IVORY;
      const chasers = adv === RED ? redKings : ivoryKings;
      const targets = adv === RED ? ivoryPieces : redPieces;
      if (chasers.length && targets.length) {
        let minDist = sz * 2;
        for (const k of chasers) {
          const kr = rowOf(k, sz), kc = colOf(k, sz);
          for (const t of targets) {
            const d = Math.abs(kr - rowOf(t, sz)) + Math.abs(kc - colOf(t, sz));
            if (d < minDist) minDist = d;
          }
        }
        score += adv * (sz * 2 - 2 - minDist) * 3;
      }
    }

    return rs.giveaway ? -score : score;
  }

  function orderMoves(moves, ttMoveKey, altarsBonus, sz) {
    const s = sz || 8;
    const mid = (s - 1) / 2;
    return moves.slice().sort((a, b) => {
      const ka = ttMoveKey && (a.from * s * s + a.to === ttMoveKey) ? 50000 : 0;
      const kb = ttMoveKey && (b.from * s * s + b.to === ttMoveKey) ? 50000 : 0;
      const sa = ka + a.captures.length * 1000 + (a.promote ? 220 : 0) +
        (mid - Math.abs(mid - colOf(a.to, s))) * 5 +
        (altarsBonus && s === 8 && BLOOD_ALTARS.indexOf(a.to) !== -1 ? 45 : 0);
      const sb = kb + b.captures.length * 1000 + (b.promote ? 220 : 0) +
        (mid - Math.abs(mid - colOf(b.to, s))) * 5 +
        (altarsBonus && s === 8 && BLOOD_ALTARS.indexOf(b.to) !== -1 ? 45 : 0);
      return sb - sa;
    });
  }

  const TT_CAP = 140000;
  let tt = new Map();
  let nodeCounter = 0;

  function normalizeShield(s, maxLen) {
    const cap = maxLen || 64;
    if (s === null || s === undefined) return -1;
    if (Array.isArray(s)) {
      const cleaned = s.filter((x) => Number.isInteger(x) && x >= 0 && x < cap);
      if (!cleaned.length) return -1;
      return cleaned.length === 1 ? cleaned[0] : cleaned;
    }
    return (Number.isInteger(s) && s >= 0 && s < cap) ? s : -1;
  }

  function shieldKey(s) {
    if (s === -1) return '-';
    if (Array.isArray(s)) return s.slice().sort((a, b) => a - b).join(',');
    return String(s);
  }

  function stripSquareFromShield(s, from) {
    if (s === -1) return -1;
    if (Array.isArray(s)) {
      const next = s.filter((x) => x !== from);
      if (!next.length) return -1;
      return next.length === 1 ? next[0] : next;
    }
    return s === from ? -1 : s;
  }

  /** Pure Blood Moon ability validator (strictly isolated to ruleset === 'bloodmoon'). */
  function validateAbility(board, ruleset, blood, shields, side, expectedTurn, kind, idx) {
    if (ruleset !== 'bloodmoon') return { ok: false, reason: 'not-bloodmoon' };
    if (side !== RED && side !== IVORY) return { ok: false, reason: 'bad-side' };
    if (side !== expectedTurn) return { ok: false, reason: 'wrong-turn' };
    if (kind !== 'shield' && kind !== 'eclipse') return { ok: false, reason: 'bad-kind' };
    if (!Number.isInteger(idx) || idx < 0 || idx >= 64) return { ok: false, reason: 'bad-index' };
    if (!board || !board[idx]) return { ok: false, reason: 'empty-square' };
    if (sideOf(board[idx]) !== side) return { ok: false, reason: 'not-owner' };
    const bk = side === RED ? 'red' : 'ivory';
    const charge = (blood && typeof blood[bk] === 'number') ? blood[bk] : 0;
    const curShield = (shields && typeof shields[bk] === 'number') ? shields[bk] : -1;
    if (kind === 'shield') {
      if (charge < 1) return { ok: false, reason: 'insufficient-blood' };
      if (curShield === idx) return { ok: false, reason: 'already-shielded' };
      return { ok: true };
    }
    if (charge < 3) return { ok: false, reason: 'insufficient-blood' };
    if (isKing(board[idx])) return { ok: false, reason: 'already-king' };
    const r = rowOf(idx, 8);
    if ((side === RED && r > 3) || (side === IVORY && r < 4)) return { ok: false, reason: 'not-front-half' };
    return { ok: true };
  }

  function quiesce(board, side, alpha, beta, qDepth, altarsBonus, oppShield, ownShield, rs) {
    nodeCounter++;
    const sz = sizeFromBoard(board, rs);
    const oSh = oppShield === undefined ? -1 : oppShield;
    const mSh = ownShield === undefined ? -1 : ownShield;
    const standPat = evaluate(board, altarsBonus, rs) * side;
    const moves = legalMoves(board, side, undefined, oSh, rs);
    // Giveaway: having no legal move is a WIN, not a loss.
    if (!moves.length) return rs.giveaway ? 99000 : -99000;
    if (!moves[0].captures.length || qDepth <= 0) return standPat;

    let best = -Infinity;
    for (const m of orderMoves(moves, 0, altarsBonus, sz)) {
      const nextOppShield = stripSquareFromShield(mSh, m.from);
      const val = -quiesce(applyMove(board, m), opponent(side), -beta, -alpha, qDepth - 1, altarsBonus, nextOppShield, -1, rs);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }
    return best;
  }

  function negamax(board, side, depth, alpha, beta, ply, deadline, altarsBonus, oppShield, ownShield, rs) {
    nodeCounter++;
    const sz = sizeFromBoard(board, rs);
    const oSh = oppShield === undefined ? -1 : oppShield;
    const mSh = ownShield === undefined ? -1 : ownShield;
    if ((nodeCounter & 2047) === 0 && Date.now() > deadline) {
      return evaluate(board, altarsBonus, rs) * side;
    }

    const moves = legalMoves(board, side, undefined, oSh, rs);
    if (!moves.length) return rs.giveaway ? 100000 - ply : -100000 + ply;

    const origAlpha = alpha;
    const sTag = (oSh !== -1 || mSh !== -1) ? ('|s:' + shieldKey(oSh) + ':' + shieldKey(mSh)) : '';
    const key = rs.id + '|' + positionKey(board, side, rs) + sTag;
    const hit = tt.get(key);
    let ttBest = 0;
    if (hit) {
      ttBest = hit.best || 0;
      if (hit.depth >= depth) {
        if (hit.flag === 0) return hit.score;
        if (hit.flag === 1 && hit.score >= beta) return hit.score;
        if (hit.flag === 2 && hit.score <= alpha) return hit.score;
      }
    }

    if (depth <= 0) {
      if (moves[0].captures.length > 0) {
        return quiesce(board, side, alpha, beta, rs.flyingKing ? 2 : 3, altarsBonus, oSh, mSh, rs);
      }
      return evaluate(board, altarsBonus, rs) * side;
    }

    let best = -Infinity, bestMoveKey = 0;
    for (const m of orderMoves(moves, ttBest, altarsBonus, sz)) {
      const nextOppShield = stripSquareFromShield(mSh, m.from);
      const val = -negamax(applyMove(board, m), opponent(side), depth - 1, -beta, -alpha, ply + 1, deadline, altarsBonus, nextOppShield, -1, rs);
      if (val > best) { best = val; bestMoveKey = m.from * sz * sz + m.to; }
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }

    const flag = best <= origAlpha ? 2 : (best >= beta ? 1 : 0);
    if (tt.size < TT_CAP) tt.set(key, { depth, score: best, flag, best: bestMoveKey });
    return best;
  }

  // 6-tier calibrated AI ladder (+ legacy 'hard' & 'hint' aliases)
  const AI_LEVELS = {
    beginner:     { maxDepth: 1, budget: 80,   noise: 95 },
    easy:         { maxDepth: 2, budget: 140,  noise: 48 },
    intermediate: { maxDepth: 4, budget: 300,  noise: 18 },
    medium:       { maxDepth: 5, budget: 420,  noise: 12 },
    advanced:     { maxDepth: 6, budget: 650,  noise: 5  },
    expert:       { maxDepth: 7, budget: 950,  noise: 0  },
    hard:         { maxDepth: 8, budget: 1100, noise: 0  },
    master:       { maxDepth: 9, budget: 1500, noise: 0  },
    hint:         { maxDepth: 6, budget: 550,  noise: 0  },
  };

  /** Choose a move for `side`. Options: { shielded, ownShielded, altarsBonus, budgetMs, ruleset } */
  function bestMove(board, side, level, opts) {
    const o = opts || {};
    const rs = getRuleset(o.ruleset);
    const sz = sizeFromBoard(board, rs);
    const oppShield = normalizeShield(o.shielded, board.length);
    const ownShield = normalizeShield(o.ownShielded, board.length);
    const altarsBonus = !!o.altarsBonus;
    tt = new Map(); nodeCounter = 0;

    const cfg = AI_LEVELS[level] || AI_LEVELS.medium;
    const budget = typeof o.budgetMs === 'number' ? o.budgetMs : cfg.budget;
    const rootMoves = orderMoves(legalMoves(board, side, undefined, oppShield, rs), 0, altarsBonus, sz);
    if (!rootMoves.length) return null;

    if (rootMoves.length === 1) {
      const sc = evaluate(applyMove(board, rootMoves[0]), altarsBonus, rs);
      return { move: rootMoves[0], score: sc * side, redScore: sc, depth: 1, nodes: 1, candidates: [{ move: rootMoves[0], score: sc * side }] };
    }

    const start = Date.now(), deadline = start + budget;
    let best = rootMoves[0], bestScore = -Infinity, completedDepth = 0;
    let ordered = rootMoves, lastCandidates = [];

    for (let depth = 1; depth <= cfg.maxDepth; depth++) {
      let alpha = -Infinity, currentBest = null, currentScore = -Infinity;
      const scored = [];
      let aborted = false;

      for (const m of ordered) {
        if (Date.now() > deadline && depth > 1) { aborted = true; break; }
        const nextOppShield = stripSquareFromShield(ownShield, m.from);
        const val = -negamax(applyMove(board, m), opponent(side), depth - 1, -Infinity, -alpha, 1, deadline, altarsBonus, nextOppShield, -1, rs);
        scored.push({ move: m, score: val });
        if (val > currentScore) { currentScore = val; currentBest = m; }
        if (val > alpha) alpha = val;
      }

      if (!aborted && currentBest) {
        scored.sort((a, b) => b.score - a.score);
        lastCandidates = scored.slice(0, 5);
        best = scored[0].move; bestScore = scored[0].score;
        completedDepth = depth;
        ordered = scored.map((x) => x.move);
        if (cfg.noise > 0) {
          const top = scored.filter((x) => x.score >= bestScore - cfg.noise);
          const pick = top[Math.floor(Math.random() * top.length)];
          best = pick.move; bestScore = pick.score;
        }
      }
      if (aborted || Date.now() >= deadline) break;
    }

    return { move: best, score: bestScore, redScore: bestScore * side, depth: completedDepth, nodes: nodeCounter, candidates: lastCandidates };
  }

  /** Fast static evaluation from RED's perspective (respects ruleset & board size). */
  function quickEval(board, side, rulesetId) {
    const rs = getRuleset(rulesetId);
    const score = evaluate(board, rs.id === 'bloodmoon', rs);
    const rMoves = side === RED ? legalMoves(board, RED, undefined, -1, rs).length : 0;
    const iMoves = side === IVORY ? legalMoves(board, IVORY, undefined, -1, rs).length : 0;
    return score + (rMoves - iMoves) * 1.5;
  }

  /** Grounded square notation for any board size (8x8: a1..h8, 10x10: a1..j10). */
  function sqLabel(idx, sz) {
    const s = sz || 8;
    return String.fromCharCode(97 + colOf(idx, s)) + (s - rowOf(idx, s));
  }

  const api = {
    RED, IVORY, SIZE, BLOOD_ALTARS, RULESETS, RULESET_LIST, AI_LEVELS,
    getRuleset, sizeFromBoard, initialBoard, legalMoves, chainsFrom, applyMove, countPieces, positionKey,
    evaluate, quickEval, bestMove, validateAbility, sqLabel,
    rowOf, colOf, sideOf, isKing, opponent, playable, isPlayableSquare,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersEngine = api;
})(typeof self !== 'undefined' ? self : this);
