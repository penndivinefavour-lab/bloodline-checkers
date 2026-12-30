# Bloodline Checker — Design System (`v7.0`)

## 1. Brand Identity
- **Official Name:** **Bloodline Checker** *(by ICON Studios)*
- **Primary Brand Logo:** `assets/brand_logo.png` (crimson stacked checker disc, champagne-gold beveled rim & crown on obsidian checkerboard).
- **Theme Accent Profiles (user-selectable in Settings):**
  1. **Bloodline Crimson & Gold *(default — matches uploaded logo)*:**
     - Dark Surfaces: `#090305` (bg), `#14070B` (surface), `#1A0A0F` (card), `#3B1822` (border), `#FAF4F2` (text)
     - Accents: `#C8233F` / `#E63B57` (crimson), `#E8C48B` (champagne gold)
     - Light Surfaces: `#F7F1F2` (bg), `#FFFFFF` (card), `#1B090E` (text), `#A31730` (deep crimson), `#9A6B22` (bronze gold)
  2. **Midnight Obsidian & Ice Cyan *(optional console accent)*:**
     - Dark Surfaces: `#080B10` (bg), `#111722` (surface), `#161E2C` (card), `#273448` (border), `#F4F1EA` (warm ivory text)
     - Accents: `#28B6D8` / `#5CD6F2` (ice cyan), `#E8C48B` (warm ivory-gold)
     - Light Surfaces: `#F1F5F8` (bg), `#FFFFFF` (card), `#101824` (text), `#0E7C98` (deep steel cyan)

## 2. Layout Architecture
- **Preferred:** Landscape console layout (`≥ 600px`: `74px` left navigation rail; `≥ 900px`: 3-zone match view with Left Rail / Center `1:1` Square Board / Right Live Move Log & Dock).
- **Fully Supported:** Mobile Portrait (`360–599px`) with bottom nav bar and exact `1:1` board.
- **Invariant:** `.board-stage` uses `container-type: size` and `.board-frame` uses `width: min(100cqw, 100cqh); height: min(100cqw, 100cqh);` — guaranteeing **zero board distortion** on both `8×8` AND `10×10` boards!

## 3. Accessibility & Clarity
- Custom inline SVG icon sprite (zero OS emoji inconsistency).
- Color-independent move cues: dots for quiet moves, thick ring for captures, dashed square for hints, crown icon for kings, shield outline for shielded pieces.
- Settings controls: **Reduced Motion**, **High Contrast**, **Master Volume**, **Graphics Quality (`Cinematic 3D` / `Balanced` / `Lite 2D`)**, and **Keyboard navigation** (`Arrow` keys + `Enter`/`Space` + `Escape`).
