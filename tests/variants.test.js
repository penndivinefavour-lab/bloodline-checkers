/* Bloodline Checkers — Variant Catalogue, Flags & Features Test Suite
   Run: node tests/variants.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const E = require('../engine.js');
const V = require('../variants.js');
const Flags = require('../flags.js');
const F = require('../features.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); console.log('PASS', name); pass++; }
  catch (e) { console.log('FAIL', name, '—', e.message); fail++; }
}

const ROOT = path.join(__dirname, '..');
const PLAYABLE_IDS = ['english', 'brazilian', 'russian', 'international', 'italian', 'portuguese', 'turkish', 'thai', 'frisian', 'giveaway', 'bloodmoon'];
const EXPECTED_BOARD = { international: 10, frisian: 10 };

t('catalogue has 11 playable rulesets + 3 honest experimental concepts', () => {
  assert.strictEqual(V.VARIANTS.length, 14);
  const playable = V.list({ playableOnly: true });
  assert.strictEqual(playable.length, 11);
  assert.deepStrictEqual(playable.map((v) => v.id), PLAYABLE_IDS);
  assert.deepStrictEqual(V.list({ filter: 'experimental' }).map((v) => v.id), ['bloodmoon', 'fog', 'duck', 'flick']);
  for (const id of ['fog', 'duck', 'flick']) assert.strictEqual(V.getVariant(id).playable, false);
});

t('every playable variant matches the engine ruleset and real starting position', () => {
  for (const id of PLAYABLE_IDS) {
    const v = V.getVariant(id), rs = E.getRuleset(id);
    assert.strictEqual(rs.id, id, id + ' engine ruleset');
    assert.strictEqual(v.board, rs.size, id + ' board size');
    const b = E.initialBoard(id);
    const c = E.countPieces(b);
    assert.strictEqual(v.pieces, c.red, id + ' pieces per side');
    assert.strictEqual(c.red, c.ivory, id + ' symmetric setup');
    assert.strictEqual(v.board, EXPECTED_BOARD[id] || 8, id + ' expected board size');
  }
});

t('previewHTML renders the exact starting grid for 8×8, 10×10 and concepts', () => {
  for (const v of V.VARIANTS) {
    const html = V.previewHTML(v.id, 80);
    const cells = (html.match(/<i class="v-sq /g) || []).length;
    assert.strictEqual(cells, v.board * v.board, v.id + ' preview cell count');
    assert.ok(html.includes('--vb:' + v.board), v.id + ' grid dimension variable');
    if (v.playable) {
      const b = E.initialBoard(v.id);
      let occupied = 0, rendered = 0;
      for (const p of b) if (p) occupied++;
      rendered = (html.match(/ p-(red|ivory)/g) || []).length;
      assert.strictEqual(rendered, occupied, v.id + ' preview piece count');
    }
  }
  assert.ok(V.previewHTML('international', 80).includes('--vb:10'));
  assert.ok(V.previewHTML('frisian', 80).includes('--vb:10'));
});

t('filters and search return grounded counts', () => {
  assert.strictEqual(V.list({ filter: '10x10' }).length, 2);
  assert.deepStrictEqual(V.list({ filter: '10x10' }).map((v) => v.id), ['international', 'frisian']);
  assert.strictEqual(V.list({ filter: 'flying-kings' }).length, 8);
  assert.deepStrictEqual(V.list({ query: 'frisian' }).map((v) => v.id), ['frisian']);
  assert.deepStrictEqual(V.list({ query: 'shashki' }).map((v) => v.id), ['russian']);
  assert.deepStrictEqual(V.list({ query: 'türkiye' }).map((v) => v.id), ['turkish']);
  assert.strictEqual(V.list({ query: 'zzzz-no-match' }).length, 0);
});

t('play formats are gated honestly per variant', () => {
  const byId = Object.fromEntries(V.PLAY_FORMATS.map((f) => [f.id, f]));
  const english = V.getVariant('english'), fog = V.getVariant('fog'), thai = V.getVariant('thai');
  assert.strictEqual(byId.ai.available(english), true);
  assert.strictEqual(byId.local.available(thai), true);
  assert.strictEqual(byId.daily.available(english), true);
  assert.strictEqual(byId.daily.available(thai), false);
  assert.strictEqual(byId.public.available(english), false);
  assert.strictEqual(byId.ai.available(fog), false);
});

t('country selector: 30 unique ISO alpha-2 codes with local SVG flags', () => {
  assert.strictEqual(Flags.COUNTRIES.length, 30);
  const seen = new Set();
  for (const c of Flags.COUNTRIES) {
    assert.ok(/^[a-z]{2}$/.test(c.code), 'alpha-2 code ' + c.code);
    assert.ok(!seen.has(c.code), 'duplicate ' + c.code);
    seen.add(c.code);
    const f = path.join(ROOT, 'assets', 'flags', c.code + '.svg');
    assert.ok(fs.existsSync(f), 'missing flag file ' + c.code);
    const svg = fs.readFileSync(f, 'utf8');
    assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'), 'svg wrapper ' + c.code);
  }
});

t('flag helpers normalize, validate and never guess location', () => {
  assert.strictEqual(Flags.normalize('BR'), 'br');
  assert.strictEqual(Flags.normalize('xx'), '');
  assert.strictEqual(Flags.normalize(null), '');
  assert.strictEqual(Flags.isValidCode('tr'), true);
  assert.strictEqual(Flags.isValidCode('zz'), false);
  assert.strictEqual(Flags.nameOf('ke'), 'Kenya');
  assert.strictEqual(Flags.label(''), 'Prefer not to say');
  assert.strictEqual(Flags.label('not-a-code'), 'Prefer not to say');
  assert.strictEqual(Flags.flagPath('JP'), 'assets/flags/jp.svg');
  assert.ok(Flags.flagHTML('').includes('flag-none'));
  assert.ok(Flags.flagHTML('br').includes('assets/flags/br.svg'));
  // Every region code advertised by a variant must have a local flag.
  for (const v of V.VARIANTS) for (const code of (v.regionCodes || [])) {
    assert.ok(Flags.isValidCode(code), v.id + ' region code ' + code + ' has flag');
  }
});

t('features recognise every ruleset for play classes, ratings and campaigns', () => {
  for (const id of PLAYABLE_IDS) {
    assert.ok(F.RATED_VARIANTS.includes(id), 'rated variant ' + id);
  }
  const classes = F.PLAY_CLASSES;
  const ids = classes.map((c) => c.id);
  assert.strictEqual(new Set(ids).size, ids.length, 'unique play class ids');
  for (const c of classes) {
    const rs = E.getRuleset(c.ruleset);
    assert.ok(PLAYABLE_IDS.includes(rs.id), 'play class ' + c.id + ' → ' + rs.id);
  }
  for (const lvl of F.CAMPAIGN_LEVELS) {
    const rs = E.getRuleset(lvl.ruleset);
    assert.ok(PLAYABLE_IDS.includes(rs.id), 'campaign level ' + lvl.id + ' ruleset');
  }
  // Every playable variant can receive an independent local rating update.
  for (const id of PLAYABLE_IDS) {
    const p = F.loadProfile();
    assert.strictEqual(p.countryCode, '');
    const before = Object.assign({}, p.ratingsByVariant);
    F.recordMatchResult(p, { outcome: 'win', mode: 'ai', level: 'easy', ruleset: id, playClass: id === 'english' ? 'classic' : id, remainingPieces: 4, plies: 40 });
    assert.ok(p.ratingsByVariant[id] > before[id], id + ' rating should rise after a win');
    if (id !== 'english') assert.strictEqual(p.ratingsByVariant.english, before.english, id + ' must not alter English rating');
  }
});

t('service worker precaches the new scripts and every local flag', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(/bloodline-checker-v7\.1\.\d+/.test(sw));
  assert.ok(sw.includes("'./variants.js'"));
  assert.ok(sw.includes("'./flags.js'"));
  for (const c of Flags.COUNTRIES) assert.ok(sw.includes("'./assets/flags/" + c.code + ".svg'"), 'SW flag ' + c.code);
});

console.log('\nRESULT: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
