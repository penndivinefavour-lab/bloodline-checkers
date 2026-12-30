# Bloodline Checker — Draughts Rules Engine Specification (`v7.0`)

## 1. Empirical Audit of Prior `v6.0.0` Engine (`engine.js`)

Running deterministic audits against `v6.0.0` (`6830203`) uncovered:

1. **VERIFIED ENGLISH DRAUGHTS BUG #1 — Ghost Self-Piece Blocking in `chainsFrom()` (`engine.js:69–78`):**
   - `chainsFrom()` executed `nb[mid] = 0; nb[land] = np;` **without clearing `nb[at] = 0;`**.
   - Repro (diamond loop): King at `44` (`5,4`), enemies at `35`, `19`, `21`, `37` → Expected 4-capture loop `44→26→12→30→44`; **actual `v6.0.0` stopped at 3 captures** because `b[44]` still held the king's own ghost!
   - **Fix in `v7.0`:** Clear `nb[at] = 0;` on every jump step (`from` is vacated immediately during multi-capture loops!).
2. **VERIFIED COUPLING — Hardcoded `8×8` & English-Only Rules:**
   - `engine.js` hardcoded `SIZE = 8`, `Int8Array(64)`, `mr/mc/lr/lc <= 7`, adjacent 1-step king movement, forward-only man capture, no maximum-capture filter, and immediate promotion ending the turn.
   - `app.js` hardcoded `(from + idx) / 2` jump midpoint math (breaks flying kings and `10×10`).
3. **VERIFIED PUZZLE SENSITIVITY (all 120 existing puzzles audited):**
   - `120 / 120` legal under English Draughts (`english`).
   - **`2` puzzles** (`e008 Clean Sweep 8`, `m022 Zigzag Storm 22`) have a solution capturing `1` piece while a `2`-piece jump exists — they **must stay tagged `ruleset: 'english'`** (they would break if max-capture were blindly enabled!).
   - **`37 / 120` puzzles** have a Red man facing a backward capture (would change legality under International/Brazilian/Russian!).
   - **`101 / 120` puzzles** contain a King (would gain flying range under International/Brazilian/Russian!).
   - **Conclusion:** Existing 6 lessons and 120 puzzles MUST remain tagged `english` and preserved intact!

---

## 2. Official Draughts Variants Comparison

| Rule Property | **English** (`english`) | **Brazilian** (`brazilian`) | **International** (`international`) | **Russian** (`russian`) | **Blood Moon** (`bloodmoon`) |
| --- | --- | --- | --- | --- | --- |
| Board Size | `8×8` (`32` dark) | `8×8` (`32` dark) | `10×10` (`50` dark) | `8×8` (`32` dark) | `8×8` (`32` dark) |
| Pieces / Side | `12` (rows 0–2, 5–7) | `12` (rows 0–2, 5–7) | `20` (rows 0–3, 6–9) | `12` (rows 0–2, 5–7) | `12` (rows 0–2, 5–7) |
| Man Quiet Move | Forward 1 | Forward 1 | Forward 1 | Forward 1 | Forward 1 |
| Man Capture | **Forward only** | **Forward & Backward** | **Forward & Backward** | **Forward & Backward** | Forward only |
| King Range | Short (1 step) | **Flying (any dist)** | **Flying (any dist)** | **Flying (any dist)** | Short (1 step) |
| King Capture | Adjacent jump | **Flying jump (any empty landing)** | **Flying jump (any empty landing)** | **Flying jump (any empty landing)** | Adjacent jump |
| Mandatory Capture | Yes | Yes | Yes | Yes | Yes |
| **Max Capture (Majority)** | **No** (any capture) | **Yes (strict max)** | **Yes (strict max)** | **No** (any capture) | No |
| Victim Removal Timing | Immediate (`nb[mid]=0`) | **End of turn (ghost blocks)** | **End of turn (ghost blocks)** | **End of turn (ghost blocks)** | Immediate |
| Mid-Chain Promotion | Promote & **end turn** | Only if **ending** on back row | Only if **ending** on back row | **Instant king & continue** | Promote & end turn |
| Draw Quiet Limit | `40` moves (`80` ply) | `20` moves (`40` ply) king-only | `25` moves (`50` ply) king-only | `15` moves (`30` ply) king-only | `40` moves (`80` ply) |
| Special Powers | None | None | None | None | Altars (`+1 Blood`), Shield (`1`), Eclipse (`3`) |

*(Planned future config slots documented in architecture: Italian `italian`, Portuguese `portuguese`, Turkish `turkish`, Thai `thai`, Frisian `frisian`, Giveaway `giveaway` — cleanly extensible via `RULESETS` config without rewriting the core move generator.)*

---

## 3. Flying King Specification

For any ruleset with `flyingKing: true`:
1. **Quiet moves:** Scan all 4 diagonal rays `(±1, ±1)` step `1, 2, ...` while in-bounds and `board[sq] === 0`. Stop immediately at any occupied square (friendly or enemy).
2. **Captures:** Scan all 4 diagonal rays `(±1, ±1)`:
   - Skip empty squares.
   - First non-empty square: if friendly OR already inside `capturedSet` (ghost piece!), **stop ray immediately** (cannot jump own piece, cannot jump same victim twice, cannot jump two adjacent victims!).
   - If uncaptured opponent: scan every consecutive empty square immediately behind it (`land = mid + k*dir`, stopping at any occupied square — **note:** the starting square `from` was vacated so returning to `from` IS allowed if no ghost victim blocks it!).
   - Each valid landing square spawns a recursive continuation branch with `capturedSet.add(mid)`.
3. **Russian mid-capture promotion (`promoteDuringChain: 'immediate-continue'`):** If a man lands on the back row while continuing a capture chain, it becomes a **flying king immediately** and continues jumping in all 4 diagonal directions with flying range!
4. **Brazilian / International promotion (`promoteDuringChain: 'end-of-turn'`):** If a man lands on the back row mid-jump and another man capture exists, it **remains a man** for the rest of the chain and **does NOT crown** unless its final landing square at the end of the turn is the back row!
5. **Captured-piece removal timing (`removeCaptured: 'end'`):** Captured squares stay tracked in `capturedSet` (acting as impassable blockers — the "Turkish strike" rule) until the chain ends, at which point `applyMove()` clears every square in `move.captures`.

---

## 4. Blood Moon Isolation Rule
- Blood Moon (`bloodmoon`) is **NOT** silently mixed into `brazilian`, `russian`, or `international`.
- Online competitive rooms exchange `{ ruleset, boardSize }` inside `start` and `state_sync` and validate moves against the **exact agreed ruleset**.
- Ratings are tracked **independently per competitive ruleset** (`ratings.english`, `ratings.brazilian`, `ratings.russian`, `ratings.international`).
