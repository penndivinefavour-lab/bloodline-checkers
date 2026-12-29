/* Bloodline Checkers — Free peer-to-peer online multiplayer via PeerJS (WebRTC) v3.0
   Adds auto-reconnect backoff, player profiles, chat/emotes, and timer/ruleset sync. */
(function (root) {
  'use strict';

  const PEER_PREFIX = 'bloodline-checkers-v1-';
  const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const CODE_LEN = 6;
  const CONNECT_TIMEOUT_MS = 18000;
  const PING_INTERVAL_MS = 5000;
  const MAX_RECONNECT_ATTEMPTS = 4;
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ];

  function randomCode() {
    const out = [];
    const buf = typeof crypto !== 'undefined' && crypto.getRandomValues
      ? crypto.getRandomValues(new Uint8Array(CODE_LEN))
      : null;
    for (let i = 0; i < CODE_LEN; i++) {
      const r = buf ? buf[i] : Math.floor(Math.random() * 256);
      out.push(CODE_ALPHABET[r % CODE_ALPHABET.length]);
    }
    return out.join('');
  }

  function parseRoomInput(raw) {
    if (!raw) return '';
    const str = String(raw).trim();
    const urlMatch = str.match(/[?&]room=([A-Za-z0-9_-]+)/i);
    const candidate = (urlMatch ? urlMatch[1] : str).toUpperCase().replace(/[^A-Z0-9]/g, '');
    return candidate.slice(0, CODE_LEN);
  }

  function isValidCode(code) {
    return /^[A-Z0-9]{4,10}$/.test(String(code || ''));
  }

  function getShareUrl(code) {
    if (!code) return '';
    try {
      const base = (typeof window !== 'undefined' && window.BLOODLINE_PUBLIC_URL)
        ? window.BLOODLINE_PUBLIC_URL
        : ((window.location && window.location.hostname === 'appassets.androidplatform.net')
          ? 'https://penndivinefavour-lab.github.io/bloodline-checkers/'
          : window.location.href);
      const u = new URL(base);
      u.search = '';
      u.hash = '';
      u.searchParams.set('room', code);
      return u.toString();
    } catch (_) {
      return '?room=' + encodeURIComponent(code);
    }
  }

  function getRoomFromLocation() {
    try {
      const u = new URL(window.location.href);
      const r = parseRoomInput(u.searchParams.get('room') || '');
      return isValidCode(r) ? r : '';
    } catch (_) {
      return '';
    }
  }

  function createClient() {
    const listeners = { status: [], message: [] };
    let peer = null;
    let conn = null;
    let state = 'idle';      // idle | creating | waiting | connecting | reconnecting | connected | disconnected | error
    let role = null;         // 'host' | 'guest' | null
    let code = '';
    let errorMsg = '';
    let pingMs = null;
    let pingTimer = null;
    let connectTimer = null;
    let reconnectTimer = null;
    let reconnectAttempts = 0;
    let closedByUser = false;

    function emit(event, payload) {
      for (const fn of listeners[event] || []) {
        try { fn(payload); } catch (_) { /* listener error */ }
      }
    }

    function snapshot() {
      return {
        state,
        role,
        code,
        error: errorMsg,
        ping: pingMs,
        reconnectAttempts,
        shareUrl: code ? getShareUrl(code) : '',
        connected: state === 'connected',
      };
    }

    function setState(next, extraError) {
      state = next;
      errorMsg = extraError !== undefined ? extraError : '';
      emit('status', snapshot());
    }

    function clearTimers() {
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
      if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    }

    function teardownPeer() {
      clearTimers();
      pingMs = null;
      if (conn) {
        try { conn.close(); } catch (_) {}
        conn = null;
      }
      if (peer) {
        try { peer.destroy(); } catch (_) {}
        peer = null;
      }
    }

    function startPing() {
      if (pingTimer) clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (conn && conn.open) send({ type: 'ping', t: Date.now() });
      }, PING_INTERVAL_MS);
    }

    function send(msg) {
      if (!conn || !conn.open) return false;
      try {
        conn.send(msg);
        return true;
      } catch (_) {
        return false;
      }
    }

    function friendlyError(err) {
      const type = err && err.type ? err.type : '';
      if (type === 'peer-unavailable') {
        return 'Room not found. Double-check the code and make sure your friend still has the room open.';
      }
      if (type === 'network' || type === 'server-error' || type === 'socket-error') {
        return 'Could not reach the free matchmaking server. Check your internet connection and try again.';
      }
      if (type === 'browser-incompatible') {
        return 'Your browser does not support WebRTC online play.';
      }
      if (type === 'unavailable-id') {
        return 'That room code is already in use. Trying another…';
      }
      return (err && err.message) ? String(err.message) : 'Connection error. Please try again.';
    }

    function scheduleGuestReconnect() {
      if (closedByUser || role !== 'guest' || !code) return;
      if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        setState('disconnected', 'Connection lost. Tap Reconnect to try again.');
        return;
      }
      reconnectAttempts++;
      const delay = Math.min(8000, 1200 * reconnectAttempts);
      setState('reconnecting', 'Reconnecting (' + reconnectAttempts + '/' + MAX_RECONNECT_ATTEMPTS + ')…');
      reconnectTimer = setTimeout(() => {
        if (closedByUser || state !== 'reconnecting') return;
        connectGuest(code, true);
      }, delay);
    }

    function bindConnection(c) {
      conn = c;
      c.on('open', () => {
        clearTimeout(connectTimer);
        clearTimeout(reconnectTimer);
        connectTimer = null;
        reconnectTimer = null;
        reconnectAttempts = 0;
        startPing();
        setState('connected');
      });

      c.on('data', (raw) => {
        if (!raw || typeof raw !== 'object') return;
        if (raw.type === 'ping') {
          send({ type: 'pong', t: raw.t });
          return;
        }
        if (raw.type === 'pong' && typeof raw.t === 'number') {
          pingMs = Math.max(0, Date.now() - raw.t);
          emit('status', snapshot());
          return;
        }
        if (raw.type === 'room_full') {
          closedByUser = true;
          teardownPeer();
          setState('error', 'That room already has two players.');
          return;
        }
        emit('message', raw);
      });

      c.on('close', () => {
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
        pingMs = null;
        conn = null;
        if (closedByUser) return;
        if (role === 'host' && peer && !peer.destroyed) {
          setState('disconnected', 'Opponent left or lost signal. Waiting for them to rejoin…');
        } else {
          scheduleGuestReconnect();
        }
      });

      c.on('error', (err) => {
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
        if (closedByUser) return;
        if (role === 'guest' && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          scheduleGuestReconnect();
          return;
        }
        setState('error', friendlyError(err));
      });
    }

    function ensurePeerLib() {
      if (typeof window.Peer !== 'function') {
        setState('error', 'Online library (PeerJS) failed to load. Reload the page and check your connection.');
        return false;
      }
      return true;
    }

    function createRoom(attempt) {
      const tries = attempt || 0;
      if (!ensurePeerLib()) return;
      closedByUser = false;
      reconnectAttempts = 0;
      teardownPeer();
      role = 'host';
      code = randomCode();
      setState('creating');

      let p;
      try {
        p = new window.Peer(PEER_PREFIX + code, {
          debug: 0,
          config: { iceServers: ICE_SERVERS },
        });
      } catch (err) {
        setState('error', friendlyError(err));
        return;
      }
      peer = p;

      p.on('open', () => {
        if (peer !== p) return;
        setState('waiting');
      });

      p.on('connection', (incoming) => {
        if (peer !== p) return;
        if (conn && conn.open) {
          incoming.on('open', () => {
            try { incoming.send({ type: 'room_full' }); } catch (_) {}
            setTimeout(() => { try { incoming.close(); } catch (_) {} }, 250);
          });
          return;
        }
        bindConnection(incoming);
      });

      p.on('disconnected', () => {
        if (closedByUser || peer !== p) return;
        if (conn && conn.open) return; // direct WebRTC channel is still live
        try { p.reconnect(); } catch (_) {}
      });

      p.on('error', (err) => {
        if (closedByUser || peer !== p) return;
        if (err && err.type === 'unavailable-id' && tries < 3) {
          createRoom(tries + 1);
          return;
        }
        setState('error', friendlyError(err));
      });
    }

    function connectGuest(target, isRetry) {
      if (!isRetry) reconnectAttempts = 0;
      closedByUser = false;
      if (conn) { try { conn.close(); } catch (_) {} conn = null; }
      if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
      if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
      role = 'guest';
      code = target;
      setState(isRetry ? 'reconnecting' : 'connecting',
        isRetry ? 'Reconnecting (' + reconnectAttempts + '/' + MAX_RECONNECT_ATTEMPTS + ')…' : '');

      let p;
      try {
        p = new window.Peer(undefined, {
          debug: 0,
          config: { iceServers: ICE_SERVERS },
        });
      } catch (err) {
        setState('error', friendlyError(err));
        return;
      }
      peer = p;

      connectTimer = setTimeout(() => {
        if (state === 'connecting' || state === 'reconnecting') {
          if (role === 'guest' && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            scheduleGuestReconnect();
          } else {
            closedByUser = true;
            teardownPeer();
            setState('error', 'Connection timed out. Check the room code or network firewall and try again.');
          }
        }
      }, CONNECT_TIMEOUT_MS);

      p.on('open', () => {
        if (peer !== p) return;
        const c = p.connect(PEER_PREFIX + target, { reliable: true, serialization: 'json' });
        bindConnection(c);
      });

      p.on('error', (err) => {
        if (closedByUser || peer !== p) return;
        if (isRetry && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          scheduleGuestReconnect();
          return;
        }
        clearTimers();
        setState('error', friendlyError(err));
      });
    }

    function joinRoom(rawInput) {
      if (!ensurePeerLib()) return;
      const target = parseRoomInput(rawInput);
      if (!isValidCode(target)) {
        setState('error', 'Enter a valid 6-character room code or paste the invite link.');
        return;
      }
      teardownPeer();
      connectGuest(target, false);
    }

    function reconnect() {
      if (!code || !role) return;
      if (role === 'guest') {
        reconnectAttempts = 0;
        connectGuest(code, false);
      } else if (role === 'host') {
        if (peer && !peer.destroyed) {
          try { peer.reconnect(); } catch (_) {}
          setState('waiting');
        } else {
          createRoom();
        }
      }
    }

    function leave() {
      closedByUser = true;
      reconnectAttempts = 0;
      teardownPeer();
      role = null;
      code = '';
      setState('idle');
    }

    function on(event, fn) {
      if (listeners[event]) listeners[event].push(fn);
      return () => {
        const arr = listeners[event];
        const i = arr.indexOf(fn);
        if (i >= 0) arr.splice(i, 1);
      };
    }

    return { createRoom, joinRoom, reconnect, send, leave, on, getState: snapshot };
  }

  const api = {
    createClient,
    parseRoomInput,
    isValidCode,
    getShareUrl,
    getRoomFromLocation,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CheckersOnline = api;
})(typeof self !== 'undefined' ? self : this);
