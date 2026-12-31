/* Bloodline Checkers — Country / Region Selector (Stage 5)
   Stores ISO 3166-1 alpha-2 codes only, locally. Local SVG flags, no network calls,
   no geolocation, no IP lookup. "Prefer not to say" is the default. */
(function (root) {
  'use strict';

  const COUNTRIES = [
    { code: 'ar', name: 'Argentina' },
    { code: 'au', name: 'Australia' },
    { code: 'br', name: 'Brazil' },
    { code: 'ca', name: 'Canada' },
    { code: 'cn', name: 'China' },
    { code: 'eg', name: 'Egypt' },
    { code: 'fr', name: 'France' },
    { code: 'de', name: 'Germany' },
    { code: 'gr', name: 'Greece' },
    { code: 'in', name: 'India' },
    { code: 'it', name: 'Italy' },
    { code: 'jp', name: 'Japan' },
    { code: 'ke', name: 'Kenya' },
    { code: 'kr', name: 'South Korea' },
    { code: 'mx', name: 'Mexico' },
    { code: 'nl', name: 'Netherlands' },
    { code: 'ng', name: 'Nigeria' },
    { code: 'no', name: 'Norway' },
    { code: 'pl', name: 'Poland' },
    { code: 'pt', name: 'Portugal' },
    { code: 'ru', name: 'Russia' },
    { code: 'sa', name: 'Saudi Arabia' },
    { code: 'es', name: 'Spain' },
    { code: 'se', name: 'Sweden' },
    { code: 'th', name: 'Thailand' },
    { code: 'tr', name: 'Türkiye' },
    { code: 'ua', name: 'Ukraine' },
    { code: 'gb', name: 'United Kingdom' },
    { code: 'us', name: 'United States' },
    { code: 'za', name: 'South Africa' },
  ];

  const CODE_RE = /^[a-z]{2}$/;
  const byCode = new Map(COUNTRIES.map((c) => [c.code, c]));

  function isValidCode(code) { return typeof code === 'string' && CODE_RE.test(code) && byCode.has(code); }
  function normalize(code) { const c = String(code || '').toLowerCase(); return isValidCode(c) ? c : ''; }
  function nameOf(code) { const c = normalize(code); return c ? byCode.get(c).name : 'Prefer not to say'; }
  function flagPath(code) { const c = normalize(code); return c ? 'assets/flags/' + c + '.svg' : ''; }
  function flagHTML(code, cls) {
    const c = normalize(code);
    if (!c) return '<span class="flag flag-none ' + (cls || '') + '" aria-hidden="true">◎</span>';
    return '<img class="flag ' + (cls || '') + '" src="' + flagPath(c) + '" alt="" width="22" height="15" loading="lazy">';
  }
  /** Privacy-respecting display label: never guesses location from IP/timezone/locale. */
  function label(code) {
    const c = normalize(code);
    return c ? nameOf(c) : 'Prefer not to say';
  }

  const api = { COUNTRIES, isValidCode, normalize, nameOf, flagPath, flagHTML, label };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BloodlineFlags = api;
})(typeof self !== 'undefined' ? self : this);
