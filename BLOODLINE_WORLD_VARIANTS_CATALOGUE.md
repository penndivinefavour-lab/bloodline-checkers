# Bloodline Checkers — World Draughts Variant Catalogue

**Research sources (accessed 2026-12-30):**
- FMJD Draughts Atlas — `https://www.fmjd.org/variants/` (30+ documented variants, 7 FMJD disciplines)
- FMJD / Sultan Ratrout, *A Guide to Checkers Families and Rules* (28 Sep 2018) — `https://www.fmjd.org/downloads/variants/Checkers_families_and_rules_28-9-2018.pdf`
- draughts.io variant descriptions — `https://draughts.io/` (feature/rules reference **only**; no branding or assets copied)

**Classification rule:** "Implemented" means playable in `engine.js` with deterministic tests. "Catalogued" means documented from the above sources but **not** implemented. Never claim catalogued variants are playable.

## 1. Implemented competitive rulesets

| # | Ruleset ID | Name / aliases | Origin | Board | Pieces | Men move | Men capture | King | Capture priority | Promotion in chain | Difficulty | Modes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `english` | English Draughts / American Checkers | UK & North America | 8×8 (dark sq.) | 12 | Forward diag. | Forward diag. | Short (1 step, 4 dirs) | Mandatory, any sequence | Stop & crown | Beginner | AI, 2P local, online (P2P), training, replay |
| 2 | `brazilian` | Brazilian Draughts / Damas | Brazil | 8×8 | 12 | Forward diag. | Both diag. | Flying diag. | Mandatory, maximum count | Continue as man; crown at end of turn | Intermediate | AI, 2P, online, training, replay |
| 3 | `russian` | Russian Draughts / Shashki / FMJD Classic 64 | Russia / FMJD 64 | 8×8 | 12 | Forward diag. | Both diag. | Flying diag. | Mandatory, any sequence | **Crown immediately & continue as flying king** | Intermediate | AI, 2P, online, training, replay |
| 4 | `international` | International Draughts / Polish / Dames | Netherlands / Poland / Worldwide (FMJD) | 10×10 | 20 | Forward diag. | Both diag. | Flying diag. | Mandatory, maximum count | Continue as man; crown at end of turn | Advanced | AI, 2P, online, training, replay |
| 5 | `italian` | Italian Draughts / Dama | Italy | 8×8 | 12 | Forward diag. | Forward diag.; **men cannot capture kings** | Short (1 step, 4 dirs) | Max count → king over man → max kings → first king encountered | Stop & crown | Advanced | AI, 2P, training, replay |
| 6 | `portuguese` | Portuguese / Spanish Draughts (Damas) | Iberian Peninsula | 8×8 | 12 | Forward diag. | Forward diag. | Flying diag. | Max count → **max kings captured** (tie-break) | Stop & crown | Advanced | AI, 2P, training, replay |
| 7 | `turkish` | Turkish Draughts / Dama | Turkey & Middle East | 8×8 (**all 64 squares**) | 16 | Forward + sideways orthogonal | Forward + sideways orthogonal | Flying orthogonal (rook-like) | Mandatory, maximum count | Continue as man; crown at end of turn; no 180° reversal between captures | Advanced | AI, 2P, training, replay |
| 8 | `thai` | Thai Draughts (Makhos) | Thailand | 8×8 | 8 | Forward diag. | Forward diag. | **Short-flying ("king halt")**: slides any distance but must land on the square immediately behind the victim | Mandatory, any sequence | Stop & crown | Intermediate | AI, 2P, training, replay |
| 9 | `frisian` | Frisian Draughts (Fries Dammen) | Friesland (Netherlands) | 10×10 | 20 | Forward diag. | **8 directions** (diagonal + orthogonal, dark squares only) | Flying diagonal; also captures orthogonally | Mandatory, max **value**: man=1, king=2 but < 2 men; king capture preferred on equal value; then max kings | Continue as man; crown at end of turn | Expert | AI, 2P, training, replay |
| 10 | `giveaway` | Giveaway Russian / Poddavki | Russia / International | 8×8 | 12 | Russian rules | Russian rules | Flying diag. | Mandatory, any sequence | Crown immediately & continue | Advanced | AI, 2P, training, replay |
| 11 | `bloodmoon` | Blood Moon | Bloodline original (ICON Studios) | 8×8 | 12 | English rules + Altars | Forward diag. | Short | Mandatory, any sequence | Stop & crown | Intermediate | AI, 2P, online, training, replay |

**Draw rules:** English 80 quiet plies; Brazilian 40; Russian 30 (endgame 3 kings vs 1 king: 15-move limit per FMJD guide); International 50 quiet plies plus FMJD threefold repetition / official 25-move king-endgame principles; Italian/Portuguese/Turkish/Thai/Frisian use position repetition and no-progress limits documented in `BLOODLINE_RULES_ENGINE_SPEC.md`.

## 2. Experimental game modes (not official competitive standards)

| Mode | Concept | Status |
|---|---|---|
| Fog of War Checkers | Only nearby squares visible through fog; hidden information | Experimental — planned |
| Duck Checkers | A neutral "duck" piece moves after each turn to block a square | Experimental — planned |
| Flick Checkers | Aim, power and flick to knock opponent pieces off the board | Experimental — planned |

These are **gameplay experiences**, not national or FMJD rulesets, and are labelled "Experimental" everywhere in the UI.

## 3. Additional established variants — catalogued only (not implemented)

| Variant | Origin | Board | Pieces | Distinctive rules |
|---|---|---|---|---|
| Canadian Draughts | Canada / Québec | 12×12 | 30 | International rules on 12×12 |
| Sri Lankan Dam | Sri Lanka | 12×12 | 30 | Mirrored Canadian setup |
| South African Dumm | South Africa | 14×14 | 42 | International rules on 14×14 |
| Ivorian / Paraguayan Dames | Côte d'Ivoire / Paraguay | 10×10 | 20 | Mirrored International setup |
| Filipino Derecha | Philippines | 8×8 | 12 | Mirrored Brazilian setup, lined board |
| Mozambican | Mozambique | 8×8 | 12 | Max capture, mixed starter, huffing |
| Swazi (Mswati) | Eswatini | 8×8 | 12 | Max capture, crown during chain, huffing |
| Amer. Pool / Swedish / Norwegian | N. America / Scandinavia | 8×8 | 12 | Flying kings, any capture, 3 kings vs 1 must win in 13 moves |
| Bashni (Towers) | Russia | 8×8 | 12 | Captured pieces stack under the capturer |
| Jamaican | Jamaica | 8×8 | 12 | Flying kings, any capture, mirrored board |
| Ghanaian Damii / Nigerian Drafts | Ghana / Nigeria | 10×10 | 20 | Flying kings, any capture, huffing enforced |
| German / Swedish Dame | Germany / Sweden | 8×8 | 12 | Flying kings, any capture, crown & stop |
| Czech Dama | Czechia | 12×12 | 12 | Flying kings, king-capture mandatory |
| Slovak Dama | Slovakia | 8×8 | 8 | Flying kings, huffing, blocked = draw |
| Malaysian / Singaporean Dam Haji | Malaysia / Singapore | 12×12 | 30 | Flying kings, huffing, king-capture priority |
| Indonesian Dam Blas | Indonesia | 10×10 | 20 | Forward men, flying kings, max capture, huffing |
| Argentinian Damas | Argentina | 8×8 | 12 | Spanish rules with king-halt |
| Myanmar Kyar | Myanmar | 8×8 | 12 | Flying kings, max capture |
| Moroccan / Algerian Dama | Morocco / Algeria | 8×8 | 12 | Spanish-family rules |
| Arab Dama | Arab world | 8×8 | 16 | Turkish-family orthogonal rules; warning optional |
| Greek Ntama | Greece | 8×8 | 16 | Turkish-family but king-halt |
| Armenian Tama | Armenia | 8×8 | 16 | Orthogonal + diagonal movement, orthogonal capture |
| Adigha PhèkIèn | Caucasus | 8×8 | 16 | Turkish-family; pieces removed at end of capture |
| Ossetian Keny | Ossetia | 8×8 | 16 | Turkish-family; king may reverse mid-capture |
| Dameo | Netherlands (Freeling) | 8×8 | 18 | Orthogonal captures, linear movement, stacking-free |
| Bashni / Column Draughts / Emergo / Yoté / Zamma | Various | Varies | Varies | Stacking / placement / special systems |

> **Honesty note:** Only the 11 rulesets in Section 1 are playable in this build. Section 3 is a research catalogue for future expansion.

## 4. Variant selection taxonomy

- **Ruleset** determines board size and legal movement (never independent).
- **Board size** is derived: 8×8 or 10×10 (from selected ruleset).
- **Play format** is orthogonal: Play vs AI, Two players on one device, Private online match, Public matchmaking (when configured), Rated / Casual match, Tournament, Training, Daily puzzle, Practice challenge.
- Unsupported combinations are impossible by construction: `legalMoves()` reads `sizeFromBoard(board, rs)` and `initialBoard()` derives dimensions from `rs.size`; UI guards reject mismatched `ruleset` + board size.
