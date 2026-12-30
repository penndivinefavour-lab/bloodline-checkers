/* Bloodline Checkers v5.0 — Supabase Client (Auth, Cloud Sync, Player Count, Leaderboard & Push Updates)
   Zero heavy SDK bundle — uses plain REST/Auth fetch so it works identically on Web AND Android APK.
   Paste your free Supabase Project URL & public `anon` key below (or set them in Settings → Cloud Sync). */
(function (root) {
  'use strict';

  const APP_VERSION = '5.0.0';
  const CFG_KEY = 'bloodline-supabase-cfg-v1';
  const SESSION_KEY = 'bloodline-supabase-session-v1';

  // Default config (empty until user adds their free Supabase URL + public anon key)
  const DEFAULT_URL = '';
  const DEFAULT_ANON_KEY = '';

  function getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        url: (saved.url || window.SUPABASE_URL || DEFAULT_URL || '').replace(/\/+$/, ''),
        anonKey: (saved.anonKey || window.SUPABASE_ANON_KEY || DEFAULT_ANON_KEY || '').trim(),
      };
    } catch (_) {
      return { url: DEFAULT_URL, anonKey: DEFAULT_ANON_KEY };
    }
  }

  function saveConfig(url, anonKey) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify({
        url: String(url || '').trim().replace(/\/+$/, ''),
        anonKey: String(anonKey || '').trim(),
      }));
    } catch (_) {}
  }

  function isConfigured() {
    const c = getConfig();
    return Boolean(c.url && c.anonKey && /^https:\/\//.test(c.url));
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (_) { return null; }
  }
  function saveSession(s) {
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (_) {}
  }

  // Parse Supabase OAuth / Magic Link hash tokens on page load
  function consumeAuthCallback() {
    try {
      if (!window.location.hash || !window.location.hash.includes('access_token=')) return null;
      const params = new URLSearchParams(window.location.hash.slice(1));
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (!access_token) return null;
      const session = { access_token, refresh_token, expires_at: Date.now() + (Number(params.get('expires_in') || 3600) * 1000) };
      saveSession(session);
      window.history.replaceState({}, '', window.location.pathname + window.location.search);
      return session;
    } catch (_) { return null; }
  }

  async function req(path, opts) {
    const cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) throw new Error('Supabase not configured yet.');
    const sess = getSession();
    const headers = Object.assign({
      apikey: cfg.anonKey,
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + (sess && sess.access_token ? sess.access_token : cfg.anonKey),
    }, (opts && opts.headers) || {});
    const res = await fetch(cfg.url + path, Object.assign({}, opts, { headers }));
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
    if (!res.ok) throw new Error((data && (data.msg || data.message || data.error_description)) || ('HTTP ' + res.status));
    return { data, headers: res.headers };
  }

  /* ---------- Auth: Email OTP / Magic Link & Google OAuth ---------- */
  async function sendEmailOtp(email) {
    const redirectTo = window.location.hostname === 'appassets.androidplatform.net'
      ? 'https://bloodline-checkers.pages.dev/'
      : window.location.origin + window.location.pathname;
    await req('/auth/v1/otp', {
      method: 'POST',
      body: JSON.stringify({ email: String(email || '').trim(), create_user: true, options: { emailRedirectTo: redirectTo } }),
    });
    return true;
  }

  async function verifyEmailOtp(email, token) {
    const { data } = await req('/auth/v1/verify', {
      method: 'POST',
      body: JSON.stringify({ email: String(email || '').trim(), token: String(token || '').trim(), type: 'email' }),
    });
    if (data && data.access_token) {
      saveSession({ access_token: data.access_token, refresh_token: data.refresh_token, user: data.user, expires_at: Date.now() + ((data.expires_in || 3600) * 1000) });
      return data.user;
    }
    throw new Error('Invalid code');
  }

  function getGoogleOAuthUrl() {
    const cfg = getConfig();
    if (!cfg.url) return '';
    const redirectTo = encodeURIComponent(window.location.origin + window.location.pathname);
    return `${cfg.url}/auth/v1/authorize?provider=google&redirect_to=${redirectTo}`;
  }

  async function getUser() {
    const sess = getSession();
    if (!sess || !sess.access_token) return null;
    try {
      const { data } = await req('/auth/v1/user');
      if (data && data.id) {
        sess.user = data;
        saveSession(sess);
        return data;
      }
    } catch (_) {
      saveSession(null);
    }
    return null;
  }

  async function signOut() {
    try { await req('/auth/v1/logout', { method: 'POST' }); } catch (_) {}
    saveSession(null);
  }

  /* ---------- Cloud Sync, Player Count & Leaderboard ---------- */
  async function syncProfile(localProfile) {
    const sess = getSession();
    if (!isConfigured() || !sess || !sess.user) return false;
    const u = sess.user;
    await req('/rest/v1/profiles?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        id: u.id,
        display_name: localProfile.name || (u.email ? u.email.split('@')[0] : 'Player'),
        elo: localProfile.elo || 1000,
        wins: localProfile.wins || 0,
        losses: localProfile.losses || 0,
        draws: localProfile.draws || 0,
        stars: Object.values(localProfile.campaignStars || {}).reduce((a, b) => a + (Number(b) || 0), 0),
        coins: localProfile.coins || 0,
        hints: localProfile.hints || 0,
        puzzles_solved: (localProfile.solvedPuzzles || []).length,
        app_version: APP_VERSION,
        platform: window.location.hostname === 'appassets.androidplatform.net' ? 'android' : 'web',
        last_seen_at: new Date().toISOString(),
      }),
    });
    return true;
  }

  async function fetchLeaderboard(limit) {
    if (!isConfigured()) return [];
    const { data } = await req(`/rest/v1/profiles?select=display_name,elo,wins,stars&order=elo.desc&limit=${limit || 20}`);
    return Array.isArray(data) ? data : [];
  }

  async function fetchTotalPlayers() {
    if (!isConfigured()) return null;
    const { headers } = await req('/rest/v1/profiles?select=id&limit=1', { headers: { Prefer: 'count=exact' } });
    const range = headers.get('content-range') || '';
    const m = range.match(/\/(\d+)/);
    return m ? Number(m[1]) : null;
  }

  /* ---------- Remote Update Checker & Announcements ---------- */
  function isNewerVersion(remote, current) {
    const a = String(remote || '').split('.').map(Number);
    const b = String(current || '').split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      if ((a[i] || 0) > (b[i] || 0)) return true;
      if ((a[i] || 0) < (b[i] || 0)) return false;
    }
    return false;
  }

  async function checkForUpdate() {
    if (!isConfigured()) return null;
    try {
      const { data } = await req('/rest/v1/app_releases?select=version,notes,apk_url,created_at&order=created_at.desc&limit=1');
      const latest = Array.isArray(data) && data[0];
      if (latest && isNewerVersion(latest.version, APP_VERSION)) return latest;
    } catch (_) {}
    return null;
  }

  async function fetchAnnouncement() {
    if (!isConfigured()) return null;
    try {
      const { data } = await req('/rest/v1/announcements?select=id,title,message,cta_label,cta_url&active=eq.true&order=created_at.desc&limit=1');
      return Array.isArray(data) && data[0] ? data[0] : null;
    } catch (_) {}
    return null;
  }

  const api = {
    APP_VERSION,
    getConfig,
    saveConfig,
    isConfigured,
    getSession,
    consumeAuthCallback,
    sendEmailOtp,
    verifyEmailOtp,
    getGoogleOAuthUrl,
    getUser,
    signOut,
    syncProfile,
    fetchLeaderboard,
    fetchTotalPlayers,
    checkForUpdate,
    fetchAnnouncement,
  };

  root.BloodlineSupabase = api;
})(typeof self !== 'undefined' ? self : this);
