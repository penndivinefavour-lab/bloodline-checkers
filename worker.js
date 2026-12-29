/* Web Worker: keeps AI search & hints off the main thread so animations stay smooth. */
importScripts('engine.js');

self.onmessage = function (e) {
  const { id, action, board, side, level, opts } = e.data;
  try {
    const t0 = Date.now();
    const result = self.CheckersEngine.bestMove(new Int8Array(board), side, level, opts || {});
    self.postMessage({ id, action: action || 'move', ok: true, result, elapsed: Date.now() - t0 });
  } catch (err) {
    self.postMessage({ id, action: action || 'move', ok: false, error: String(err && err.message || err) });
  }
};
