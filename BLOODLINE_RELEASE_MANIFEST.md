# Bloodline Checker v7.0 — Release Manifest & Parity Checklist

**Status:** **READY FOR REVIEW — NOT YET PUSHED OR DEPLOYED**  
**Current Live Production:**
- **GitHub Pages:** `v6.0.0` (`dc24617`) — `https://penndivinefavour-lab.github.io/bloodline-checkers/`
- **GitHub Release / APK:** `v6.0.0` — `https://github.com/penndivinefavour-lab/bloodline-checkers/releases/tag/v6.0.0`
- **Cloudflare Pages:** `v5.0.0` *(awaiting user Cloudflare dashboard login or manual upload of `BloodlineCheckers.zip`)* — `https://bloodline-checkers.pages.dev/`

---

## Exact Web & Android APK File Parity List (v7.0)
Every file below is listed in **all three** synchronization manifests:
1. `sw.js` (`CACHE_NAME = 'bloodline-checker-v7.0.0'`)
2. `.github/workflows/deploy-pages.yml` (GitHub Pages)
3. `.github/workflows/build-apk.yml` (Android WebView APK `assets/www/`)

### Core HTML / CSS / Manifest
- `index.html`
- `style.css`
- `manifest.json` (`"orientation": "any"`)
- `sw.js`

### JavaScript Modules (13)
- `engine.js` *(v7.0 multi-variant rules & 6-tier AI)*
- `coach.js` *(NEW — grounded offline Coach)*
- `openings.js` *(NEW — Opening Academy & Flying King variant lessons)*
- `puzzles.js` *(120 verified English puzzles + 6 original lessons, untouched)*
- `features.js` *(variant Elo, XP, leagues, adaptive AI, local cup, skins)*
- `audio.js` *(procedural wood/foley Web Audio + master volume `GainNode`)*
- `scene3d.js` *(dynamic `8×8` & `10×10` Three.js tabletop engine)*
- `hero3d.js` *(PBR 3D levitating hero piece with 2D fallback)*
- `supabase.js` *(optional auth, cloud sync, updates, open rooms)*
- `online.js` *(PeerJS P2P, reconnect grace, TURN config, Ready/Draw)*
- `worker.js` *(off-thread AI, hints, Coach evals, `ruleset` aware)*
- `app.js` *(single source of truth controller, keyboard nav, replay workstation)*

### Static Assets & Offline Libraries
- `vendor/peerjs.min.js`
- `vendor/three.min.js` (`r149`)
- `icons/` (`icon.svg`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png`)
- `assets/brand_logo.png` *(user's uploaded crimson & gold logo)*
- `assets/art/` (`wood_*.jpg`, `marble_*.jpg`, `obsidian_*.jpg`)
- `assets/fonts/` (`Inter-Regular/Medium/SemiBold/Bold.woff2`)

---

## Pre-Release Actions Required Before Publishing `v7.0.0`
1. **Explicit Approval to Push:** Pushing `main` triggers both `deploy-pages.yml` and `build-apk.yml`.
2. **Android Version & Release Tag Bump (on approval):**
   - Bump `android/app/build.gradle`: `versionCode 700`, `versionName "7.0.0"`.
   - Bump `.github/workflows/build-apk.yml`: `tag_name: v7.0.0`, `name: Bloodline Checker v7.0.0`.
   - Bump `supabase.js`: `APP_VERSION = '7.0.0'`.
3. **Android Signing Key Decision:**
   - Current repo has **no permanent keystore secret** (`KEYSTORE_B64`). CI uses an ephemeral keystore per run, meaning users upgrading from `v6.0.0` APK must uninstall first **unless** a permanent `KEYSTORE_B64` secret is approved and configured.
   - **No signing key or GitHub Secret was created or modified in this task.**
4. **Cloudflare Pages Update:**
   - Upload the freshly built `/sdcard/Download/BloodlineCheckers.zip` in Cloudflare Pages dashboard (or connect GitHub repo `main`) so `https://bloodline-checkers.pages.dev/` catches up from `v5.0.0` to `v7.0.0`.
