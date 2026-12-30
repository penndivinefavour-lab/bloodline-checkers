/* Web Worker: keeps AI search, hints, Coach analysis & post-game evals off the main thread. */
importScripts('engine.js');

self.onmessage = function (e) {
  const { id, action, board, side, level, opts } = e.data;
  try {
    const t0 = Date.now();
    const E = self.CheckersEngine;
    const o = opts || {};
    const rs = o.ruleset || 'english';
    const b = new Int8Array(board);
    if (action === 'eval') {
      const score = E.quickEval(b, side, rs);
      self.postMessage({ id, action: 'eval', ok: true, result: { redScore: score }, elapsed: Date.now() - t0 });
      return;
    }
    const result = E.bestMove(b, side, action === 'analyze' ? (level || 'intermediate') : level, Object.assign({}, o, { ruleset: rs }));
    self.postMessage({ id, action: action || 'move', ok: true, result, elapsed: Date.now() - t0 });
  } catch (err) {
    self.postMessage({ id, action: action || 'move', ok: false, error: String(err && err.message || err) });
  }
};
