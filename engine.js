/* Bloodline Checkers — rules & AI engine v3.0
   Supports Classic English Draughts + optional Blood Moon shielded pieces.
   Works both in the page and inside a Web Worker (importScripts). */
(function (root) {
  'use strict';

  const RED = 1;    // player 1 / host, moves up (row decreasing)
  const IVORY = -1; // player 2 / AI / guest, moves down (row increasing)
  const SIZE = 8;

  // 4 symmetric middle-rank dark squares that act as Blood Moon Altars in variant mode.
  // c5 (26), f4 (37), e5 (28), d4 (35) — actually let's verify dark squares: (r+c)&1 === 1
  // r=3 (row 5): (3,0)=24, (3,2)=26 (c5), (3,4)=28 (e5), (3,6)=30
  // r=4 (row 4): (4,1)=33, (4,3)=35 (d4), (4,5)=37 (f4), (4,7)=39
  const BLOOD_ALTARS = [26, 28, 35, 37];

  function initialBoard() {
    const b = new Int8Array(64);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) if ((r + c) & 1) b[r * 8 + c] = IVORY;
    }
    for (let r = 5; r < 8; r++) {
      for (let c = 0; c < 8; c++) if ((r + c) & 1) b[r * 8 + c] = RED;
    }
    return b;
  }

  function sideOf(p) { return p > 0 ? RED : IVORY; }
  function isKing(p) { return Math.abs(p) === 2; }
  function rowOf(i) { return i >> 3; }
  function colOf(i) { return i & 7; }
  function playable(i) { return ((rowOf(i) + colOf(i)) & 1) === 1; }
  function opponent(side) { return -side; }

  function dirsFor(piece) {
    if (piece === 1) return [[-1, -1], [-1, 1]];       // red man
    if (piece === -1) return [[1, -1], [1, 1]];        // ivory man
    return [[-1, -1], [-1, 1], [1, -1], [1, 1]];       // king
  }

  function isShielded(idx, shielded) {
    if (shielded === null || shielded === undefined || shielded < 0) return false;
    if (Array.isArray(shielded)) return shielded.indexOf(idx) !== -1;
    return shielded === idx;
  }

  // All capture chains for a single piece, starting at `from`.
  function chainsFrom(board, from, shielded) {
    const piece = board[from];
    if (!piece) return [];
    const side = sideOf(piece);
    const out = [];

    function walk(b, at, p, path, captured, promoted) {
      if (promoted) { // promotion ends the turn in American/English checkers
        out.push({ from, to: at, path: path.slice(), captures: captured.slice(), promote: true });
        return;
      }
      let extended = false;
      for (const [dr, dc] of dirsFor(p)) {
        const mr = rowOf(at) + dr, mc = colOf(at) + dc;
        const lr = rowOf(at) + 2 * dr, lc = colOf(at) + 2 * dc;
        if (mr < 0 || mr > 7 || mc < 0 || mc > 7 || lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
        const mid = mr * 8 + mc, land = lr * 8 + lc;
        const victim = b[mid];
        if (!victim || sideOf(victim) === side || b[land] !== 0) continue;
        if (isShielded(mid, shielded)) continue;
        extended = true;
        const nb = b.slice();
        nb[mid] = 0;
        let np = p;
        let prom = false;
        if (!isKing(p) && ((side === RED && lr === 0) || (side === IVORY && lr === 7))) {
          np = side * 2;
          prom = true;
        }
        nb[land] = np;
        path.push(land);
        captured.push(mid);
        walk(nb, land, np, path, captured, prom);
        captured.pop();
        path.pop();
      }
      if (!extended) {
        out.push({
          from,
          to: at,
          path: path.slice(),
          captures: captured.slice(),
          promote: isKing(p) !== isKing(board[from]),
        });
      }
    }

    walk(board, from, piece, [from], [], false);
    return out;
  }

  /** Returns all legal moves for `side` (mandatory capture enforced).
      Optional `shielded` can be a square index or array of protected squares (Blood Moon mode). */
  function legalMoves(board, side, restrictFrom, shielded) {
    const captures = [];
    for (let i = 0; i < 64; i++) {
      if (board[i] && sideOf(board[i]) === side && (restrictFrom === undefined || i === restrictFrom)) {
        const cs = chainsFrom(board, i, shielded);
        for (const m of cs) if (m.captures.length) captures.push(m);
      }
    }
    if (captures.length) return captures;

    const quiet = [];
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p || sideOf(p) !== side || (restrictFrom !== undefined && i !== restrictFrom)) continue;
      for (const [dr, dc] of dirsFor(p)) {
        const r = rowOf(i) + dr, c = colOf(i) + dc;
        if (r < 0 || r > 7 || c < 0 || c > 7) continue;
        const to = r * 8 + c;
        if (board[to]) continue;
        const promote = !isKing(p) && ((side === RED && r === 0) || (side === IVORY && r === 7));
        quiet.push({ from: i, to, path: [i, to], captures: [], promote });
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
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p === 1) red++;
      else if (p === 2) { red++; redKings++; }
      else if (p === -1) ivory++;
      else if (p === -2) { ivory++; ivoryKings++; }
    }
    return { red, ivory, redKings, ivoryKings };
  }

  function positionKey(board, side) {
    let s = side === RED ? 'R:' : 'I:';
    for (let i = 0; i < 64; i++) {
      if ((i & 7) === 0 || true) {
        const r = i >> 3, c = i & 7;
        if ((r + c) & 1) {
          const p = board[i];
          s += p === 0 ? '.' : (p === 1 ? 'r' : (p === 2 ? 'R' : (p === -1 ? 'w' : 'W')));
        }
      }
    }
    return s;
  }

  /** Rich static evaluation from RED's perspective (positive = Red better). */
  function evaluate(board, altarsBonus) {
    let score = 0;
    let redCount = 0, ivoryCount = 0;
    const redKings = [], ivoryKings = [];
    const redPieces = [], ivoryPieces = [];

    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p) continue;
      const side = sideOf(p), r = rowOf(i), c = colOf(i);
      const king = isKing(p);
      let val = king ? 195 : 100;

      if (side === RED) { redCount++; redPieces.push(i); if (king) redKings.push(i); }
      else { ivoryCount++; ivoryPieces.push(i); if (king) ivoryKings.push(i); }

      if (!king) {
        const advance = side === RED ? (7 - r) : r;
        val += advance * 5;
        // Back-row guard (keeps opponents from easy promotions)
        if ((side === RED && r === 7) || (side === IVORY && r === 0)) {
          val += (c >= 1 && c <= 6) ? 14 : 9;
        }
        // Promotion threat bonus
        if ((side === RED && r === 1) || (side === IVORY && r === 6)) val += 14;
      } else {
        // Active centralized kings dominate
        const cd = Math.abs(3.5 - c) + Math.abs(3.5 - r);
        val += Math.round((7 - cd) * 4);
      }

      // Center control for all pieces
      if (r >= 2 && r <= 5 && c >= 2 && c <= 5) val += 8;
      // Edge safety / penalty (edges restrict mobility slightly for kings, protect men)
      if (!king && (c === 0 || c === 7)) val += 3;

      // In Blood Moon variant, standing near/on altar tiles is mildly valuable
      if (altarsBonus && BLOOD_ALTARS.indexOf(i) !== -1) val += 9;

      score += side * val;
    }

    // Endgame king chase: when ahead in material with kings, close distance to opponent pieces
    const total = redCount + ivoryCount;
    if (total <= 8 && redCount !== ivoryCount) {
      const adv = redCount > ivoryCount ? RED : IVORY;
      const chasers = adv === RED ? redKings : ivoryKings;
      const targets = adv === RED ? ivoryPieces : redPieces;
      if (chasers.length && targets.length) {
        let minDist = 16;
        for (const k of chasers) {
          const kr = rowOf(k), kc = colOf(k);
          for (const t of targets) {
            const d = Math.abs(kr - rowOf(t)) + Math.abs(kc - colOf(t));
            if (d < minDist) minDist = d;
          }
        }
        score += adv * (14 - minDist) * 3;
      }
    }

    return score;
  }

  function orderMoves(moves, ttMoveKey, altarsBonus) {
    return moves.slice().sort((a, b) => {
      const ka = ttMoveKey && (a.from * 64 + a.to === ttMoveKey) ? 50000 : 0;
      const kb = ttMoveKey && (b.from * 64 + b.to === ttMoveKey) ? 50000 : 0;
      const sa = ka + a.captures.length * 1000 + (a.promote ? 180 : 0) +
        (3.5 - Math.abs(3.5 - colOf(a.to))) * 5 +
        (altarsBonus && BLOOD_ALTARS.indexOf(a.to) !== -1 ? 45 : 0);
      const sb = kb + b.captures.length * 1000 + (b.promote ? 180 : 0) +
        (3.5 - Math.abs(3.5 - colOf(b.to))) * 5 +
        (altarsBonus && BLOOD_ALTARS.indexOf(b.to) !== -1 ? 45 : 0);
      return sb - sa;
    });
  }

  const TT_CAP = 140000;
  let tt = new Map();
  let nodeCounter = 0;

  function normalizeShield(s) {
    if (s === null || s === undefined) return -1;
    if (Array.isArray(s)) {
      const cleaned = s.filter((x) => Number.isInteger(x) && x >= 0 && x < 64);
      if (!cleaned.length) return -1;
      return cleaned.length === 1 ? cleaned[0] : cleaned;
    }
    return (Number.isInteger(s) && s >= 0 && s < 64) ? s : -1;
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

  /** Pure Blood Moon ability validator (shared by client, remote handler, and tests). */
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
    // kind === 'eclipse'
    if (charge < 3) return { ok: false, reason: 'insufficient-blood' };
    if (isKing(board[idx])) return { ok: false, reason: 'already-king' };
    const r = rowOf(idx);
    if ((side === RED && r > 3) || (side === IVORY && r < 4)) {
      return { ok: false, reason: 'not-front-half' };
    }
    return { ok: true };
  }

  function quiesce(board, side, alpha, beta, qDepth, altarsBonus, oppShield, ownShield) {
    nodeCounter++;
    const oSh = oppShield === undefined ? -1 : oppShield;
    const mSh = ownShield === undefined ? -1 : ownShield;
    const standPat = evaluate(board, altarsBonus) * side;
    const moves = legalMoves(board, side, undefined, oSh);
    if (!moves.length) return -99000;
    const isForcedCap = moves[0].captures.length > 0;
    if (!isForcedCap || qDepth <= 0) return standPat;

    let best = -Infinity;
    for (const m of orderMoves(moves, 0, altarsBonus)) {
      // Opponent's shield (oSh) protects during this turn and expires when this move ends.
      // Current mover's own shield (mSh) protects against the opponent's reply on the next ply.
      const nextOppShield = stripSquareFromShield(mSh, m.from);
      const val = -quiesce(applyMove(board, m), opponent(side), -beta, -alpha, qDepth - 1, altarsBonus, nextOppShield, -1);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }
    return best;
  }

  function negamax(board, side, depth, alpha, beta, ply, deadline, altarsBonus, oppShield, ownShield) {
    nodeCounter++;
    const oSh = oppShield === undefined ? -1 : oppShield;
    const mSh = ownShield === undefined ? -1 : ownShield;
    if ((nodeCounter & 2047) === 0 && Date.now() > deadline) {
      return evaluate(board, altarsBonus) * side;
    }

    const moves = legalMoves(board, side, undefined, oSh);
    if (!moves.length) return -100000 + ply;

    const origAlpha = alpha;
    const sTag = (oSh !== -1 || mSh !== -1) ? ('|s:' + shieldKey(oSh) + ':' + shieldKey(mSh)) : '';
    const key = positionKey(board, side) + sTag;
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
        return quiesce(board, side, alpha, beta, 3, altarsBonus, oSh, mSh);
      }
      return evaluate(board, altarsBonus) * side;
    }

    let best = -Infinity;
    let bestMoveKey = 0;
    const ordered = orderMoves(moves, ttBest, altarsBonus);
    for (const m of ordered) {
      const nextOppShield = stripSquareFromShield(mSh, m.from);
      const val = -negamax(applyMove(board, m), opponent(side), depth - 1, -beta, -alpha, ply + 1, deadline, altarsBonus, nextOppShield, -1);
      if (val > best) {
        best = val;
        bestMoveKey = m.from * 64 + m.to;
      }
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }

    const flag = best <= origAlpha ? 2 : (best >= beta ? 1 : 0);
    if (tt.size < TT_CAP) tt.set(key, { depth, score: best, flag, best: bestMoveKey });
    return best;
  }

  /** Choose a move for `side`. level: 'easy' | 'medium' | 'hard' | 'hint'.
      Options: { shielded, ownShielded, altarsBonus, budgetMs } */
  function bestMove(board, side, level, opts) {
    const o = opts || {};
    const oppShield = normalizeShield(o.shielded);
    const ownShield = normalizeShield(o.ownShielded);
    const altarsBonus = !!o.altarsBonus;
    tt = new Map();
    nodeCounter = 0;

    const cfg = {
      easy:   { maxDepth: 2, budget: 140, noise: 48 },
      medium: { maxDepth: 5, budget: 420, noise: 12 },
      hard:   { maxDepth: 8, budget: 1100, noise: 0 },
      hint:   { maxDepth: 7, budget: 650, noise: 0 },
    }[level] || { maxDepth: 5, budget: 420, noise: 12 };

    const budget = typeof o.budgetMs === 'number' ? o.budgetMs : cfg.budget;
    const rootMoves = orderMoves(legalMoves(board, side, undefined, oppShield), 0, altarsBonus);
    if (!rootMoves.length) return null;

    if (rootMoves.length === 1) {
      return {
        move: rootMoves[0],
        score: evaluate(applyMove(board, rootMoves[0]), altarsBonus) * side,
        redScore: evaluate(applyMove(board, rootMoves[0]), altarsBonus),
        depth: 1,
        nodes: 1,
      };
    }

    const start = Date.now();
    const deadline = start + budget;
    let best = rootMoves[0], bestScore = -Infinity, completedDepth = 0;
    let ordered = rootMoves;

    for (let depth = 1; depth <= cfg.maxDepth; depth++) {
      let alpha = -Infinity;
      let currentBest = null, currentScore = -Infinity;
      const scored = [];
      let aborted = false;

      for (const m of ordered) {
        if (Date.now() > deadline && depth > 1) { aborted = true; break; }
        // Root oppShield applies to `side`'s current move and expires afterward.
        // Root ownShield protects `side`'s piece against the opponent's immediate reply at ply 1.
        const nextOppShield = stripSquareFromShield(ownShield, m.from);
        const val = -negamax(applyMove(board, m), opponent(side), depth - 1, -Infinity, -alpha, 1, deadline, altarsBonus, nextOppShield, -1);
        scored.push({ move: m, score: val });
        if (val > currentScore) { currentScore = val; currentBest = m; }
        if (val > alpha) alpha = val;
      }

      if (!aborted && currentBest) {
        best = currentBest;
        bestScore = currentScore;
        completedDepth = depth;
        scored.sort((a, b) => b.score - a.score);
        ordered = scored.map((x) => x.move);
        if (cfg.noise > 0) {
          const top = scored.filter((x) => x.score >= bestScore - cfg.noise);
          const pick = top[Math.floor(Math.random() * top.length)];
          best = pick.move;
          bestScore = pick.score;
        }
      }
      if (aborted || Date.now() >= deadline) break;
    }

    return {
      move: best,
      score: bestScore,
      redScore: bestScore * side,
      depth: completedDepth,
      nodes: nodeCounter,
    };
  }

  /** Fast static red-perspective evaluation in centipawn-like units. */
  function quickEval(board, side) {
    const score = evaluate(board, false);
    // Small bonus for side to move having more legal captures or mobility
    const rMoves = side === RED ? legalMoves(board, RED).length : 0;
    const iMoves = side === IVORY ? legalMoves(board, IVORY).length : 0;
    return score + (rMoves - iMoves) * 1.5;
  }

  const api = {
    RED, IVORY, SIZE, BLOOD_ALTARS,
    initialBoard, legalMoves, applyMove, countPieces, positionKey,
    evaluate, quickEval, bestMove, validateAbility,
    rowOf, colOf, sideOf, isKing, opponent, playable,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersEngine = api;
})(typeof self !== 'undefined' ? self : this);
