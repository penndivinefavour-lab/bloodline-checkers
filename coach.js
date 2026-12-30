/* Bloodline Checker — Grounded Offline Coaching Engine v7.0
   100% deterministic · Powered strictly by CheckersEngine (zero invented claims, zero paid APIs).
   Explains forced captures, max-capture chains, flying kings, promotion races, traps & move deltas. */
(function (root) {
  'use strict';

  function getE() {
    if (root.CheckersEngine) return root.CheckersEngine;
    if (typeof require === 'function') { try { return require('./engine.js'); } catch (_) {} }
    return null;
  }

  function formatMove(move, sz) {
    const E = getE();
    if (!move || !E) return '';
    const sep = move.captures && move.captures.length ? '×' : '–';
    if (move.path && move.path.length > 2) {
      return move.path.map((sq) => E.sqLabel(sq, sz)).join('×') + (move.promote ? '♛' : '');
    }
    return E.sqLabel(move.from, sz) + sep + E.sqLabel(move.to, sz) + (move.promote ? '♛' : '');
  }

  function classifyMoveDelta(deltaCp, isForcedOnly) {
    if (isForcedOnly) return { grade: 'forced', label: 'Forced', tone: 'neutral', summary: 'Only legal move available.' };
    if (deltaCp >= -12) return { grade: 'excellent', label: 'Excellent', tone: 'good', summary: 'Top engine move — preserves or builds maximum advantage.' };
    if (deltaCp >= -45) return { grade: 'strong', label: 'Strong', tone: 'good', summary: 'Solid choice close to the best line.' };
    if (deltaCp >= -110) return { grade: 'inaccuracy', label: 'Inaccuracy', tone: 'warn', summary: 'Gives up a small positional or tactical edge.' };
    if (deltaCp >= -220) return { grade: 'mistake', label: 'Mistake', tone: 'bad', summary: 'Drops noticeable material or lets the opponent seize tempo.' };
    return { grade: 'blunder', label: 'Blunder', tone: 'critical', summary: 'Major tactical drop — check opponent captures immediately.' };
  }

  function explainMoveChoice(board, side, move, bestResult, rulesetId, opts) {
    const E = getE();
    if (!E || !move) return null;
    const o = opts || {};
    const rs = E.getRuleset(rulesetId);
    const sz = rs.size;
    const adv = o.coachLevel === 'advanced';
    const shielded = o.shielded !== undefined ? o.shielded : -1;
    const legal = E.legalMoves(board, side, undefined, shielded, rs);
    const isForcedOnly = legal.length === 1;

    const bestScore = bestResult && typeof bestResult.score === 'number' ? bestResult.score : null;
    const chosenCand = bestResult && Array.isArray(bestResult.candidates)
      ? bestResult.candidates.find((c) => c.move.from === move.from && c.move.to === move.to && c.move.captures.length === move.captures.length)
      : null;

    let afterScore = chosenCand ? chosenCand.score : null;
    if (afterScore === null && bestScore !== null) {
      const nb = E.applyMove(board, move);
      afterScore = E.evaluate(nb, rs.id === 'bloodmoon', rs) * side;
      // Check immediate opponent recapture penalty
      const oppMs = E.legalMoves(nb, E.opponent(side), undefined, -1, rs);
      if (oppMs.length && oppMs[0].captures.length > 0) {
        const worstCap = Math.max(...oppMs.map((m) => m.captures.length));
        afterScore -= worstCap * 100;
      }
    }

    const delta = (bestScore !== null && afterScore !== null) ? Math.round(afterScore - bestScore) : 0;
    const cls = classifyMoveDelta(delta, isForcedOnly);
    const reasons = [];

    if (move.captures.length > 0) {
      const maxCap = Math.max(...legal.map((m) => m.captures.length));
      if (move.captures.length >= 2) {
        reasons.push(`Strong ${move.captures.length}-piece chain!`);
      } else if (maxCap > move.captures.length && !rs.maxCapture) {
        reasons.push(`An alternative jump captures ${maxCap} pieces instead of ${move.captures.length}.`);
      }
    }
    if (move.promote) {
      reasons.push(rs.flyingKing
        ? 'Promotes to a flying king — commands entire diagonals!'
        : 'Crowns a king — gains backward movement and capture power.');
    }

    const bestMove = bestResult && bestResult.move;
    if (bestMove && (cls.grade === 'mistake' || cls.grade === 'blunder' || cls.grade === 'inaccuracy')) {
      reasons.push(`Engine preferred ${formatMove(bestMove, sz)}${adv ? ` (${delta >= 0 ? '+' : ''}${delta} cp)` : ''}.`);
    }

    // Immediate hang warning
    const nb = E.applyMove(board, move);
    const oppCaps = E.legalMoves(nb, E.opponent(side), undefined, -1, rs).filter((m) => m.captures.length > 0);
    if (oppCaps.length > 0 && !isForcedOnly) {
      const biggest = oppCaps.reduce((a, b) => b.captures.length > a.captures.length ? b : a, oppCaps[0]);
      reasons.push(adv
        ? `Allows forced reply ${formatMove(biggest, sz)} capturing ${biggest.captures.length}.`
        : `Heads up: your opponent now has a forced capture (${biggest.captures.length} piece${biggest.captures.length > 1 ? 's' : ''}).`);
    }

    return {
      grade: cls.grade,
      label: cls.label,
      tone: cls.tone,
      delta,
      notation: formatMove(move, sz),
      bestNotation: bestMove ? formatMove(bestMove, sz) : null,
      text: reasons.length ? reasons.join(' ') : cls.summary,
    };
  }

  function explainPosition(board, side, rulesetId, opts) {
    const E = getE();
    if (!E || !board) return null;
    const o = opts || {};
    const rs = E.getRuleset(rulesetId);
    const sz = rs.size;
    const adv = o.coachLevel === 'advanced';
    const shielded = o.shielded !== undefined ? o.shielded : -1;
    const legal = E.legalMoves(board, side, undefined, shielded, rs);
    if (!legal.length) {
      return { tag: 'Game Over', tone: 'neutral', text: 'No legal moves remain for this side.' };
    }

    const caps = legal.filter((m) => m.captures.length > 0);
    if (caps.length) {
      const maxCap = Math.max(...caps.map((m) => m.captures.length));
      const minCap = Math.min(...caps.map((m) => m.captures.length));
      const bestCap = caps.find((m) => m.captures.length === maxCap);
      if (rs.maxCapture && maxCap >= 2) {
        return {
          tag: 'Max Capture Required',
          tone: 'warn',
          move: bestCap,
          text: `${rs.shortName} rules require taking the longest capture (${maxCap} pieces): try ${formatMove(bestCap, sz)}.`,
        };
      }
      if (maxCap > minCap) {
        return {
          tag: 'Multi-Jump Spotted',
          tone: 'good',
          move: bestCap,
          text: adv
            ? `Forced capture. ${formatMove(bestCap, sz)} takes ${maxCap} pieces vs a shorter ${minCap}-piece alternative.`
            : `You must capture! Look closely — one sequence grabs ${maxCap} pieces (${formatMove(bestCap, sz)}).`,
        };
      }
      if (caps.length === 1) {
        return {
          tag: 'Forced Capture',
          tone: 'warn',
          move: caps[0],
          text: `Only one forced capture is legal: ${formatMove(caps[0], sz)}.`,
        };
      }
      return {
        tag: 'Forced Capture',
        tone: 'warn',
        move: bestCap,
        text: `${caps.length} forced capture options are available (${formatMove(bestCap, sz)} is one of them).`,
      };
    }

    const promo = legal.find((m) => m.promote);
    if (promo) {
      return {
        tag: 'Crown Chance',
        tone: 'good',
        move: promo,
        text: rs.flyingKing
          ? `You can crown a flying king right now with ${formatMove(promo, sz)}!`
          : `Promotion available: ${formatMove(promo, sz)} crowns a new king.`,
      };
    }

    if (rs.flyingKing) {
      const hasKing = Array.from(board).some((p) => p === side * 2);
      if (hasKing) {
        const longMove = legal.find((m) => Math.abs(E.rowOf(m.to, sz) - E.rowOf(m.from, sz)) >= 3);
        if (longMove) {
          return {
            tag: 'Flying King Active',
            tone: 'info',
            move: longMove,
            text: adv
              ? `Flying kings dominate long diagonals — consider sweeping with ${formatMove(longMove, sz)}.`
              : `Your flying king can slide multiple empty squares diagonally (e.g. ${formatMove(longMove, sz)}).`,
          };
        }
      }
    }

    // Check if opponent threatens a capture if we pass
    const oppCaps = E.legalMoves(board, E.opponent(side), undefined, -1, rs).filter((m) => m.captures.length > 0);
    if (oppCaps.length) {
      const threat = oppCaps.reduce((a, b) => b.captures.length > a.captures.length ? b : a, oppCaps[0]);
      return {
        tag: 'Threat Watch',
        tone: 'bad',
        text: adv
          ? `Opponent eyes ${formatMove(threat, sz)} if left open — reinforce or escape the attacked square.`
          : `Careful: one of your pieces is under threat on ${E.sqLabel(threat.captures[0], sz)}.`,
      };
    }

    const center = legal.find((m) => {
      const c = E.colOf(m.to, sz);
      return c >= 2 && c <= sz - 3;
    });
    return {
      tag: 'Coach Tip',
      tone: 'info',
      move: center || legal[0],
      text: adv
        ? `${legal.length} legal quiet moves. Control the center files and protect your back rank.`
        : `No forced captures. Aim to control the middle squares and keep your back row guarded.`,
    };
  }

  function suggestMoveLabel(rulesetId) {
    const E = getE();
    const rs = E ? E.getRuleset(rulesetId) : null;
    if (!rs) return '';
    return rs.flyingKing ? 'Flying King Mode' : 'Short King Mode';
  }

  const api = {
    formatMove,
    classifyMoveDelta,
    explainMoveChoice,
    explainPosition,
    suggestMoveLabel,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BloodlineCoach = api;
})(typeof self !== 'undefined' ? self : this);
