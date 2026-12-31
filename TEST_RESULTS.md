# Bloodline Checkers v7.1.0 — Verification & Test Results

**Commit baseline:** `a592952` (`feat(ui): cinematic title sequence, world-variants flow, flags and 7.1.0 web polish`)  
**Verified on:** Linux runtime (Node.js + headless Chromium 131 via CDP)

---

## 1. Automated Syntax & Unit Tests

### JavaScript Syntax (`node --check`)
All `.js` files in the root and `tests/` pass `node --check` with 0 errors:
- `app.js`, `audio.js`, `coach.js`, `engine.js`, `features.js`, `flags.js`, `hero3d.js`, `online.js`, `openings.js`, `puzzles.js`, `scene3d.js`, `supabase.js`, `sw.js`, `variants.js`, `worker.js`
- `tests/engine.test.js`, `tests/variants.test.js`

### Engine Test Suite (`node tests/engine.test.js`)
**Result: 16 passed, 0 failed**
1. Syntax and all 11 rulesets registered
2. Initial board geometry and piece counts
3. English / American Checkers: forward-only man capture, short king, mandatory capture
4. Brazilian: backward man capture, flying king, max capture, crown at end of turn
5. Russian: immediate mid-chain promotion to flying king
6. International: 10×10, max capture, backward man capture, crown at end of turn
7. Italian: men cannot capture kings; short kings; king over man on count tie
8. Portuguese / Spanish: forward men, flying kings, max kings tie-break
9. Turkish (Dama): 16 pieces, all 64 squares, orthogonal forward+sideways, flying orthogonal king, max capture
10. Thai: 8 pieces, forward men, king-halt landing directly behind victim
11. Frisian: 10×10, 8-direction man capture, value-based priority
12. Turkish setup uses second and third rows (back rows empty)
13. Giveaway: Russian movement with reversed win objective
14. Capture loop returning to origin square (all flying rulesets)
15. AI `bestMove` returns legal move for every ruleset
16. Board size never mismatches ruleset

### Variants, Flags & Service Worker Suite (`node tests/variants.test.js`)
**Result: 9 passed, 0 failed**
1. Catalogue has 11 playable rulesets + 3 honest experimental concepts
2. Every playable variant matches the engine ruleset and real starting position
3. `previewHTML` renders the exact starting grid for 8×8, 10×10 and concepts
4. Filters and search return grounded counts
5. Play formats are gated honestly per variant
6. Country selector: 30 unique ISO alpha-2 codes with local SVG flags
7. Flag helpers normalize, validate and never guess location
8. Features recognise every ruleset for play classes, ratings and campaigns
9. Service worker precaches the new scripts and every local flag (`bloodline-checker-v7.1.0`)

---

## 2. Asset & Reference Integrity

- **Service Worker (`sw.js`):** 66 precached assets verified present on disk (`missing: []`).
- **HTML references (`index.html`):** 22 asset references checked; 21 local files present on disk, with only `/apk` (the external download route) intentionally non-local.

---

## 3. Headless Browser UI Verification (Chromium 131, 390×844)

- **Cinematic Title Sequence (`#cinemaIntro`):** Renders cleanly on fresh `localStorage` with `Enter the Table` CTA and non-overlapping floating pieces (`cinema-intro.png`, `cinema-intro2.png`).
- **Home & Tour Dismissal:** Entering the table and dismissing `#tourModal` lands cleanly on `view-home` (`home-fresh.png`).
- **World Variants & Match Cinema:** Selecting `english` → `ai` triggers `#matchCinema` (`EXHIBITION MATCH CRIMSON vs IVORY · English Draughts · 8×8`, `game-matchcinema.png`).
- **WebGL fallback:** Headless Chromium without GPU falls back cleanly to the 2D hero/board renderer (`Active hero engine: 2D · 2D fallback active`).

---

## 4. Known Constraints

- **APK signing key:** No `KEYSTORE_B64` or `apksigner` is available in this runtime; no APK was rebuilt or signed.
- **Online backend:** Supabase is optional/unconfigured in this build; online features report their unconfigured state honestly.
