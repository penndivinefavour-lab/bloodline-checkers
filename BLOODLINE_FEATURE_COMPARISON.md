# Bloodline Checker — Feature Comparison vs. Draughts.io

> **Reference:** [draughts.io](https://draughts.io/) (publicly observable features and published rules only; zero copied source code, assets, icons, or trade dress).

| Feature | What It Does | Why It's Useful | Interaction | Infrastructure | Bloodline Implementation & Differentiator |
| --- | --- | --- | --- | --- | --- |
| **Multi-Variant Lobby** | Lets players choose ruleset before play | Serves English, Brazilian, Russian & International players fairly | Horizontal ruleset selector before Play / Online | Local engine config (`engine.js`) | **5 playable rulesets** (`english`, `brazilian`, `russian`, `international`, `bloodmoon`) + `blitz` time control, all driven by one config table |
| **AI Difficulty Ladder** | Structured bot progression | Smooth learning curve instead of jumping Easy → Hard | 6-tier selector + optional Adaptive toggle | Web Worker (`worker.js`) | **6 measured tiers** (`Beginner`, `Easy`, `Intermediate`, `Advanced`, `Expert`, `Master`) + transparent **Adaptive AI** that adjusts depth/noise from real results |
| **Online Private Rooms** | Shareable code / invite link | Play friends immediately with zero signup | Create / Join 6-char code + link + Ready Up | PeerJS WebRTC + optional TURN | **Ready Up**, **Offer Draw**, **15s reconnect grace**, **seq + hash validation**, **active match persistence** |
| **Public Matchmaking** | Auto-pair with random opponent | Instant competitive play | Queue by ruleset + casual/rated + time | Supabase `open_rooms` (RLS) | Honest optional queue backed by `open_rooms` — clearly shows offline/unconfigured state until Supabase is connected (no fake users) |
| **Board & Piece Studio** | Custom boards & pieces | Personal expression & readability | Collection grid + live preview + equip | Local CSS/Three.js PBR materials | **6+ board themes** (Walnut, Marble, Obsidian Blood, Emerald, Frosted Glass, Minimal Mono) & **4+ piece materials** + 3D preview |
| **Player Profile & Stats** | Tracks Elo, wins, streaks | Long-term motivation | Profile dashboard with variant ratings | `localStorage` + optional Supabase | **Separate Elo rating per competitive ruleset** (`english`, `brazilian`, `russian`, `international`), win %, best streak, XP & level |
| **Saved Games & Replay** | Step through completed matches | Review mistakes & learn | Scrub bar, speed control, flip, jump-to-move | `localStorage` archive (last 20) | Saves **exact ruleset, board size, starting board, timestamps, players, & eval curve** — analyzes with the matching ruleset! |
| **Game Analysis & Eval** | Shows position advantage | Understand turning points | Eval bar + blunder/inaccuracy flags | Local engine (`worker.js`) | **Grounded local analysis** (zero paid AI APIs): flags Excellent / Strong / Inaccuracy / Mistake / Blunder with real centipawn delta |
| **Interactive Coach** | In-game & post-game tips | Accelerates beginner-to-club growth | Toggle Coach + Beginner/Advanced + Hint | Local engine (`coach.js`) | **Bloodline Coach**: detects forced captures, max-capture alternatives, hanging pieces, promotions, & flying-king threats offline |
| **Lessons & Openings** | Guided interactive drills | Structured mastery | Play real legal moves on board | `puzzles.js` + `openings.js` | Preserves **6 existing lessons + 120 puzzles**, adds **Flying King & Max-Capture lessons** + **Opening Academy** courses |
| **Daily Puzzles & Streaks** | 1 featured tactic daily | Daily retention habit | Solve daily card, keep streak | Deterministic date seed + `localStorage` | Categorized puzzles (double jump, triple jump, flying king, promotion, endgame, max-cap) + streak history |
| **XP, Levels & Leagues** | Tiered progression ladder | Visible reward for improvement | XP bar, stage map, Bronze→Champion tiers | Local profile + optional Supabase | Original **Bloodline Ranks** (no island artwork copied): Bronze → Silver → Gold → Platinum → Diamond → Champion |
| **Tournaments** | Brackets & standings | Community competition | Register, track rounds/standings | Supabase tables (optional) | Local bracket manager + Supabase schema hooks; **never fabricates fake live participants** |
| **Accessibility** | Inclusive play | Comfortable for every player | Settings toggles | CSS + ARIA + keyboard nav | Reduced motion, High contrast, Volume slider, keyboard board navigation, color-independent shape cues |
| **Web + Android Parity** | Single coherent game | Same UI/rules everywhere | Cloudflare + GH Pages + APK | Shared source + CI asset parity | Single source tree copied identically to Web, GH Pages, and APK `assets/www` |

## What Bloodline Does Uniquely
- **Blood Moon Variant:** Middle-rank altars (`+1 Blood`) powering tactical **Shield (1)** & **Eclipse Crown (3)** — kept strictly isolated from competitive standard rulesets!
- **True Offline Three.js r149 PBR 3D Hero & Tabletop** with automatic zero-error 2D fallback.
- **Zero Paid API Requirement:** Engine, AI, Coaching, Analysis, Lessons, Puzzles, and Audio all run 100% locally offline.
