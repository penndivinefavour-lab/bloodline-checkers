# Bloodline Checkers — Rules & AI Engine Specification (`engine.js`)

**Engine version:** v7.1.0 (`engine.js`, 857 lines)  
**Runtime compatibility:** Main thread (`window.BloodlineEngine`), Web Worker (`importScripts`), and Node.js (`module.exports`).

---

## 1. Board Representation & Coordinate Geometry

- **Square encoding:** Flat `Int8Array(size * size)` where `size` is `8` (64 squares) or `10` (100 squares).
- **Piece values:**
  - `RED = 1` (man), `2` (king) — moves up (row decreasing toward row `0`).
  - `IVORY = -1` (man), `-2` (king) — moves down (row increasing toward row `size - 1`).
  - `0` — empty square.
- **Playable squares:**
  - Standard diagonal rulesets: dark squares where `((row + col) & 1) === 1`.
  - Turkish (`fullBoard: true`): all 64 squares are playable.
- **Geometry safety:** `sizeFromBoard(board, rs)` derives board width (`10` if `board.length === 100`, `8` if `64`, else `rs.size`), and `initialBoard(rulesetId)` allocates `rs.size * rs.size` so board size never mismatches the active ruleset.
- **Legacy aliases:** `getRuleset('classic')` and `getRuleset('blitz')` resolve to `RULESETS.english`.

---

## 2. Implemented Rulesets (11 Total)

| Ruleset ID | Board | Pieces / side | Movement & Capture | King Type | Capture Priority (`maxCapture`) | Victim Removal | Chain Promotion | Quiet-Ply Draw |
|---|---|---|---|---|---|---|---|---|
| `english` | 8×8 | 12 | Forward diag. | Short (1 step) | `false` (any capture) | `immediate` | `stop` | 80 |
| `brazilian` | 8×8 | 12 | Forward move, 4-dir diag. capture | Flying diag. | `true` (max count) | `end` | `end-of-turn` | 40 |
| `russian` | 8×8 | 12 | Forward move, 4-dir diag. capture | Flying diag. | `false` (any capture) | `end` | `immediate-continue` | 30 |
| `international` | 10×10 | 20 | Forward move, 4-dir diag. capture | Flying diag. | `true` (max count) | `end` | `end-of-turn` | 50 |
| `italian` | 8×8 | 12 | Forward diag.; men cannot capture kings | Short (1 step) | `italian`: `[count, kingMover, kingsCaptured, firstKing]` | `end` | `stop` | 80 |
| `portuguese` | 8×8 | 12 | Forward diag. | Flying diag. | `king-tiebreak`: `[count, kingsCaptured]` | `end` | `stop` | 40 |
| `turkish` | 8×8 (all 64) | 16 (rows 1–2 / 5–6) | Orthogonal forward + sideways; no 180° reversal | Flying orthogonal | `true` (max count) | `immediate` | `end-of-turn` | 40 |
| `thai` | 8×8 | 8 (rows 0–1 / 6–7 dark) | Forward diag. | Flying diag., `kingHalt` (lands directly behind victim) | `false` (any capture) | `immediate` | `stop` | 60 |
| `frisian` | 10×10 | 20 | Forward diag. move; 8-way (diag. + ortho.) capture | Flying diag. + ortho. capture | `frisian`: `[2*count + kingsCaptured, kingMover, kingsCaptured, firstKing]` | `end` | `end-of-turn` | 50 |
| `giveaway` | 8×8 | 12 | Russian movement & capture | Flying diag. | `false` (any capture) | `end` | `immediate-continue` | 30 |
| `bloodmoon` | 8×8 | 12 | English rules + Blood Altars (`[26, 28, 35, 37]`) | Short (1 step) | `false` (any capture) | `immediate` | `stop` | 80 |

---

## 3. Capture Chain Mechanics

1. **Loop-to-origin support:** `chainsFrom()` tracks an `atOrigin` flag so a piece vacating its starting square can legally return to that same square later in a multi-capture loop.
2. **End-of-turn victim blocking (`removeCaptured: 'end'`):** Captured pieces remain as blockers on the board during the capture walk (`captured` set), preventing jumping the same piece twice or sliding through it until the turn completes.
3. **Blood Moon abilities (`customPowers: true`):**
   - `BLOOD_ALTARS = [26, 28, 35, 37]` grant Blood Points / bonus evaluation.
   - `validateAbility()` validates Shield (cost `1`) and Eclipse Crown (cost `3`).
4. **Giveaway objective (`giveaway: true`):** Evaluation (`evaluate()`) and terminal scores (`quiesce()` / `alphabeta()`) invert sign so losing all pieces or having no legal moves is a win (`99000` / `100000 - ply`).
