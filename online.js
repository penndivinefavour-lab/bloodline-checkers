/* Bloodline Checker — Free peer-to-peer online multiplayer via PeerJS (WebRTC)
   Upgrades: 3s heartbeat, explicit `player_left` on close/pagehide, instant forfeit detection,
   auto-reconnect backoff, player profiles, chat/emotes, and ruleset sync. */
(function (root) {
  'use strict';

  const PEER_PREFIX = 'bloodline-checkers-v1-';
  const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const CODE_LEN = 6;
  const CONNECT_TIMEOUT_MS = 18000;
  const PING_INTERVAL_MS = 3000;
  const STALE_TIMEOUT_MS = 10000;
  const RECONNECT_GRACE_MS = 15000;
  const MAX_RECONNECT_ATTEMPTS = 4;
  const TURN_CFG_KEY = 'bloodline-turn-cfg-v1';
  const DEFAULT_ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ];

  function getTurnConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(TURN_CFG_KEY) || '{}');
      return {
        url: String(raw.url || '').trim(),
        username: String(raw.username || '').trim(),
        credential: String(raw.credential || '').trim(),
      };
    } catch (_) { return { url: '', username: '', credential: '' }; }
  }

  function isValidTurnUrl(u) {
    return /^turns?:[^\s]+$/i.test(String(u || '').trim());
  }

  function saveTurnConfig(cfg) {
    const c = {
      url: String((cfg && cfg.url) || '').trim(),
      username: String((cfg && cfg.username) || '').trim(),
      credential: String((cfg && cfg.credential) || '').trim(),
    };
    if (c.url && !isValidTurnUrl(c.url)) return { ok: false, error: 'TURN URL must start with turn: or turns:' };
    try {
      if (!c.url) localStorage.removeItem(TURN_CFG_KEY);
      else localStorage.setItem(TURN_CFG_KEY, JSON.stringify(c));
    } catch (_) {}
    return { ok: true, config: c };
  }

  function getIceServers() {
    const list = DEFAULT_ICE_SERVERS.slice();
    const t = getTurnConfig();
    if (t.url && isValidTurnUrl(t.url)) {
      const entry = { urls: t.url };
      if (t.username) entry.username = t.username;
      if (t.credential) entry.credential = t.credential;
      list.push(entry);
    }
    return list;
  }

  function randomCode() {
    const out = [];
    const buf = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(CODE_LEN)) : null;
    for (let i = 0; i < CODE_LEN; i++) out.push(CODE_ALPHABET[(buf ? buf[i] : Math.floor(Math.random() * 256)) % CODE_ALPHABET.length]);
    return out.join('');
  }

  function parseRoomInput(raw) {
    if (!raw) return '';
    const str = String(raw).trim();
    const urlMatch = str.match(/[?&]room=([A-Za-z0-9_-]+)/i);
    return (urlMatch ? urlMatch[1] : str).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
  }

  function isValidCode(code) { return /^[A-Z0-9]{4,10}$/.test(String(code || '')); }

  function getShareUrl(code) {
    if (!code) return '';
    try {
      const base = (typeof window !== 'undefined' && window.BLOODLINE_PUBLIC_URL)
        ? window.BLOODLINE_PUBLIC_URL
        : ((window.location && window.location.hostname === 'appassets.androidplatform.net')
          ? 'https://bloodline-checkers.pages.dev/'
          : window.location.href);
      const u = new URL(base);
      u.search = ''; u.hash = ''; u.searchParams.set('room', code);
      return u.toString();
    } catch (_) { return '?room=' + encodeURIComponent(code); }
  }

  function getRoomFromLocation() {
    try {
      const r = parseRoomInput(new URL(window.location.href).searchParams.get('room') || '');
      return isValidCode(r) ? r : '';
    } catch (_) { return ''; }
  }

  function createClient() {
    const listeners = { status: [], message: [] };
    let peer = null, conn = null;
    let state = 'idle', role = null, code = '', errorMsg = '';
    let pingMs = null, lastPongAt = 0, staleEmitted = false;
    let pingTimer = null, connectTimer = null, reconnectTimer = null;
    let reconnectAttempts = 0, closedByUser = false;

    const emit = (ev, p) => { for (const fn of listeners[ev] || []) { try { fn(p); } catch (_) {} } };
    const snapshot = () => ({ state, role, code, error: errorMsg, ping: pingMs, reconnectAttempts, shareUrl: code ? getShareUrl(code) : '', connected: state === 'connected' });
    const setState = (next, err) => { state = next; errorMsg = err !== undefined ? err : ''; emit('status', snapshot()); };

    function clearTimers() {
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    }

    function send(msg) {
      if (!conn || !conn.open) return false;
      try { conn.send(msg); return true; } catch (_) { return false; }
    }

    function teardownPeer() {
      clearTimers(); pingMs = null;
      if (conn) { try { conn.close(); } catch (_) {} conn = null; }
      if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
    }

    function startPing() {
      lastPongAt = Date.now();
      staleEmitted = false;
      if (pingTimer) clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (!conn || !conn.open) return;
        send({ type: 'ping', t: Date.now() });
        if (!staleEmitted && Date.now() - lastPongAt > STALE_TIMEOUT_MS) {
          staleEmitted = true;
          emit('message', { type: 'opponent_disconnected', reason: 'timeout' });
        }
      }, PING_INTERVAL_MS);
    }

    function friendlyError(err) {
      const t = err && err.type ? err.type : '';
      if (t === 'peer-unavailable') return 'Room not found. Make sure your friend still has the room open.';
      if (t === 'network' || t === 'server-error' || t === 'socket-error') return 'Could not reach matchmaking server. Check your internet.';
      if (t === 'browser-incompatible') return 'This browser does not support WebRTC online play.';
      if (t === 'unavailable-id') return 'Room code busy — retrying…';
      return (err && err.message) ? String(err.message) : 'Connection error.';
    }

    function scheduleGuestReconnect() {
      if (closedByUser || role !== 'guest' || !code) return;
      if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        emit('message', { type: 'opponent_disconnected', reason: 'reconnect_failed' });
        setState('disconnected', 'Connection lost. Tap Reconnect.');
        return;
      }
      reconnectAttempts++;
      setState('reconnecting', 'Reconnecting (' + reconnectAttempts + '/' + MAX_RECONNECT_ATTEMPTS + ')…');
      reconnectTimer = setTimeout(() => { if (!closedByUser && state === 'reconnecting') connectGuest(code, true); }, Math.min(6000, 1000 * reconnectAttempts));
    }

    function bindConnection(c) {
      conn = c;
      c.on('open', () => {
        if (conn !== c) return;
        clearTimeout(connectTimer); clearTimeout(reconnectTimer);
        connectTimer = null; reconnectTimer = null; reconnectAttempts = 0;
        staleEmitted = false;
        startPing();
        setState('connected');
      });
      c.on('data', (raw) => {
        if (conn !== c || !raw || typeof raw !== 'object') return;
        lastPongAt = Date.now();
        staleEmitted = false;
        if (raw.type === 'ping') { send({ type: 'pong', t: raw.t }); return; }
        if (raw.type === 'pong' && typeof raw.t === 'number') { pingMs = Math.max(0, Date.now() - raw.t); emit('status', snapshot()); return; }
        if (raw.type === 'room_full') { closedByUser = true; teardownPeer(); setState('error', 'That room already has two players.'); return; }
        emit('message', raw);
      });
      c.on('close', () => {
        if (conn !== c) return;
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
        pingMs = null; conn = null;
        if (closedByUser) return;
        emit('message', { type: 'opponent_disconnected', reason: 'disconnect' });
        if (role === 'host' && peer && !peer.destroyed) setState('disconnected', 'Opponent disconnected — waiting to reconnect…');
        else scheduleGuestReconnect();
      });
      c.on('error', (err) => {
        if (conn !== c) return;
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
        if (closedByUser) return;
        if (role === 'guest' && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) scheduleGuestReconnect();
        else setState('error', friendlyError(err));
      });
    }

    // Notify opponent cleanly if user closes tab / refreshes / navigates away
    if (typeof window !== 'undefined') {
      const notifyLeave = () => { if (conn && conn.open) send({ type: 'player_left', reason: 'left' }); };
      window.addEventListener('pagehide', notifyLeave);
      window.addEventListener('beforeunload', notifyLeave);
    }

    function ensurePeerLib() {
      if (typeof window.Peer !== 'function') { setState('error', 'PeerJS library missing. Reload and try again.'); return false; }
      return true;
    }

    function createRoom(attempt) {
      if (!ensurePeerLib()) return;
      closedByUser = false; reconnectAttempts = 0; teardownPeer();
      role = 'host'; code = randomCode(); setState('creating');
      let p;
      try { p = new window.Peer(PEER_PREFIX + code, { debug: 0, config: { iceServers: getIceServers() } }); }
      catch (err) { setState('error', friendlyError(err)); return; }
      peer = p;
      p.on('open', () => { if (peer === p && (state === 'creating' || state === 'idle')) setState('waiting'); });
      p.on('connection', (inc) => {
        if (peer !== p) return;
        const activeAlive = conn && conn.open && !staleEmitted && (Date.now() - lastPongAt <= STALE_TIMEOUT_MS);
        if (activeAlive) {
          inc.on('open', () => { try { inc.send({ type: 'room_full' }); } catch (_) {} setTimeout(() => { try { inc.close(); } catch (_) {} }, 250); });
          return;
        }
        if (conn) { try { conn.close(); } catch (_) {} conn = null; }
        bindConnection(inc);
      });
      p.on('disconnected', () => { if (!closedByUser && peer === p && state !== 'connected' && !(conn && conn.open)) { try { p.reconnect(); } catch (_) {} } });
      p.on('error', (err) => {
        if (closedByUser || peer !== p) return;
        if (err && err.type === 'unavailable-id' && (attempt || 0) < 3) { createRoom((attempt || 0) + 1); return; }
        setState('error', friendlyError(err));
      });
    }

    function connectGuest(target, isRetry) {
      if (!isRetry) reconnectAttempts = 0;
      closedByUser = false;
      if (conn) { try { conn.close(); } catch (_) {} conn = null; }
      if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
      if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
      role = 'guest'; code = target;
      setState(isRetry ? 'reconnecting' : 'connecting', isRetry ? 'Reconnecting (' + reconnectAttempts + '/' + MAX_RECONNECT_ATTEMPTS + ')…' : '');
      let p;
      try { p = new window.Peer(undefined, { debug: 0, config: { iceServers: getIceServers() } }); }
      catch (err) { setState('error', friendlyError(err)); return; }
      peer = p;
      connectTimer = setTimeout(() => {
        if (state === 'connecting' || state === 'reconnecting') {
          if (role === 'guest' && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) scheduleGuestReconnect();
          else { closedByUser = true; teardownPeer(); setState('error', 'Connection timed out.'); }
        }
      }, CONNECT_TIMEOUT_MS);
      p.on('open', () => { if (peer === p) bindConnection(p.connect(PEER_PREFIX + target, { reliable: true, serialization: 'json' })); });
      p.on('error', (err) => {
        if (closedByUser || peer !== p) return;
        if (isRetry && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) scheduleGuestReconnect();
        else { clearTimers(); setState('error', friendlyError(err)); }
      });
    }

    function joinRoom(rawInput) {
      if (!ensurePeerLib()) return;
      const target = parseRoomInput(rawInput);
      if (!isValidCode(target)) { setState('error', 'Enter a valid 6-character room code or invite link.'); return; }
      teardownPeer(); connectGuest(target, false);
    }

    function reconnect() {
      if (!code || !role) return;
      if (role === 'guest') { reconnectAttempts = 0; connectGuest(code, false); }
      else if (peer && !peer.destroyed) { try { peer.reconnect(); } catch (_) {} setState('waiting'); }
      else createRoom();
    }

    function leave() {
      if (conn && conn.open) send({ type: 'player_left', reason: 'left' });
      closedByUser = true; reconnectAttempts = 0; teardownPeer();
      role = null; code = ''; setState('idle');
    }

    function on(event, fn) {
      if (listeners[event]) listeners[event].push(fn);
      return () => { const i = listeners[event].indexOf(fn); if (i >= 0) listeners[event].splice(i, 1); };
    }

    return { createRoom, joinRoom, reconnect, send, leave, on, getState: snapshot };
  }

  const api = {
    createClient, parseRoomInput, isValidCode, getShareUrl, getRoomFromLocation,
    getTurnConfig, saveTurnConfig, isValidTurnUrl, getIceServers,
    RECONNECT_GRACE_MS, STALE_TIMEOUT_MS,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersOnline = api;
})(typeof self !== 'undefined' ? self : this);
