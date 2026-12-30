# Bloodline Checker v7.0 — Automated Test & QA Results

**Test Date:** 2026-12-30  
**Environment:** Termux Android Linux (`node v26.15.1`, `chromium-browser 159.0.8154.112`)

---

## 1. JavaScript Syntax Verification (`node --check`)
All **13** JavaScript modules passed with exit code `0`:
- `engine.js` — **PASS**
- `coach.js` — **PASS**
- `openings.js` — **PASS**
- `puzzles.js` — **PASS**
- `features.js` — **PASS**
- `audio.js` — **PASS**
- `scene3d.js` — **PASS**
- `hero3d.js` — **PASS**
- `supabase.js` — **PASS**
- `online.js` — **PASS**
- `worker.js` — **PASS**
- `app.js` — **PASS**
- `sw.js` — **PASS**

---

## 2. Deterministic Rules & AI Unit Suite (`scratch/v7_engine_tests.js`)
**Result: `19 passed, 0 failed`**

| Test Case | Result |
|---|---|
| Initial board sizes & piece counts (all 5 rulesets) | **PASS** |
| Opening move counts (English `7`, Brazilian `7`, Russian `7`, Intl `9`) | **PASS** |
| **Bug #1 Fix:** 4-capture diamond loop returning to start (`44` / `65`) in all variants | **PASS** |
| English: men cannot capture backward | **PASS** |
| English: short king has exactly 4 quiet moves from `(4,3)` | **PASS** |
| English: no max-capture requirement (both 1-cap & 2-cap legal) | **PASS** |
| English: promotion stops capture chain immediately | **PASS** |
| Flying King: long-distance quiet moves along all 4 diagonals (`13` from `(4,3)`) | **PASS** |
| Flying King: long-distance capture with multiple landing squares | **PASS** |
| Flying King: blocked by friendly piece & adjacent second opponent | **PASS** |
| Flying King: Turkish strike ghost victim blocks re-jumping same piece | **PASS** |
| Flying King: exact ghost ray-blocking check on returning loop | **PASS** |
| Brazilian: backward man capture + strict max-capture + end-of-turn promo | **PASS** |
| Russian: instant mid-chain promotion to flying king & continue jumping | **PASS** |
| International `10×10`: backward man capture, flying king, max-capture, `10:` key prefix | **PASS** |
| Blood Moon: `validateAbility()` rejects non-bloodmoon & invalid states | **PASS** |
| Blood Moon: AI respects shielded opponent pieces | **PASS** |
| Regression: **All 120 existing puzzles** + 6 original lessons legal in English | **PASS** |
| AI Legality: **All 6 AI tiers × all 5 rulesets** (`30` checks) return legal moves + `candidates` | **PASS** |

---

## 3. Opening Academy & Variant Lessons Verification
**Result: `PASS`**
- **6/6** Variant Lessons (`vlesson-fk-1` .. `vlesson-int-1`) verified legal under their exact target ruleset.
- **8/8** Openings (`op-eng-old-faithful` .. `op-int-flank`) verified legal from `initialBoard(ruleset)`.
- **3/3** Variant Puzzles (`vp01` .. `vp03`) verified legal.
- `BloodlineCoach.explainPosition()` verified returning grounded text for `international` `10×10`.

---

## 4. Headless Chromium End-to-End Browser QA & Screenshots
- **Console Errors:** `0` (`[]`)
- **Home (`390×844`):** `title: "Bloodline Checker"`, `league: "Bronze · Lv.1"`, `classes: 6`, `overflow: false` — **PASS**
- **Levels (`390×844`):** `aiTiers: 6`, `levelCards: 5`, `overflow: false` — **PASS**
- **Training (`390×844`):** All 6 tabs verified (`Lessons (6)`, `Flying King (6)`, `Openings (8)`, `Easy (40)`, `Medium (40)`, `Hard (40)`). Fixed tab truncation after first visual inspection (`flex: 0 0 auto`). — **PASS**
- **Rank (`390×844`):** `vrTiles: 4`, `cupVisible: true`, `overflow: false`. Fixed `"Sign in"` wrapping (`white-space: nowrap`). — **PASS**
- **International `10×10` Portrait (`390×844`):** `100` squares, `40` pieces, `325×325` (**exact `ratio: 1.000`**), Coach tip visible (`"Coach Tip"`), no overflow. — **PASS**
- **International `10×10` Landscape 3-Zone (`960×520`):** `385×385` (**exact `ratio: 1.000`**), live `MOVE LOG` updated (`1. d4-e5`), Coach classified move (`"EXCELLENT — Top engine move"`), AI responded seamlessly (`i7→j6`). — **PASS**
- **Theme Accent Switch (`Midnight Ice Cyan`):** Fixed `:root` variable alias mismatch (`--blood`, `--card`, `--card-hi`, `--border`) after first visual inspection.

---

## 5. Known Verification Limits (Honest Disclosures)
- **WebGL Hardware Pixels:** Headless Termux Chromium has no GPU/SwiftShader (`webgl: false`). The `scene3d.js` `10×10` WebGL path was verified statically/syntactically and needs a quick on-device spot-check after APK install.
- **Two-Device Real-World P2P Multiplayer:** Requires two separate devices/networks (and optional TURN relay behind strict carrier NATs). Not claimed tested across separate networks in this headless run.
