# WorldForge v5 Starter — Setup Guide

This package is a **website/UI starter and implementation blueprint**, not a finished production game platform. The Windows Client, Windows Studio, Android APK, iOS app, real-time multiplayer servers, and 3D game runtime are source/build projects that still need implementation and testing. The Drive buttons are intentionally disabled until real signed installers exist.

## 1. Back up your current project
1. Open your GitHub WorldForge repository.
2. Download a ZIP of the current repository or create a backup branch.
3. Keep a safe copy of your current `config.js` and `supabase_schema.sql`.

## 2. Replace the website files
1. Extract this ZIP on your computer.
2. Open the extracted `WorldForge_v5` folder.
3. Copy `index.html`, `css/`, `js/`, and `assets/` into the root of your GitHub repository.
4. Keep your existing `config.js` unchanged so your Supabase URL and publishable/anon key remain configured.
5. Keep your existing `supabase_schema.sql` unchanged. This UI starter does not require a database reset or migration.
6. If GitHub asks whether to replace `index.html`, choose replace. Upload the new `css` and `js` folders.

## 3. Publish with GitHub Pages
1. Commit the uploaded files to the branch configured for GitHub Pages (usually `main`).
2. In GitHub, open **Settings → Pages**.
3. Confirm deployment is set to your `main` branch and `/(root)` (or keep your existing Pages configuration).
4. Wait for deployment to finish, then open your GitHub Pages URL.
5. Test Home, Explore, game details, Drive, Settings, Account, and Help.

## 4. Settings
The FPS cap and master volume are saved as browser preferences in this starter. They are preference controls only; the FPS cap and volume are not yet connected to a native game runtime. High contrast, larger text, and reduced motion affect the website UI.

## 5. Client launch flow
The game detail page contains the intended Play flow. The button is deliberately not wired to a fake executable or unsafe custom protocol. When a real Client exists, implement a signed app-link/deep-link handoff that passes a validated game ID and launch token. The Client must independently validate the game and permissions.

## 6. Windows Client and Studio
The `clients/windows-client/` and `clients/windows-studio/` folders contain implementation notes. These are not compiled `.exe` installers. Build the native apps with a selected desktop framework, implement authentication and secure launch handoff, then code-sign and test the installers before enabling Drive downloads.

## 7. Android and iOS
The Android folder is a source-planning placeholder, not an APK. Android builds need a native Android project and signed release APK/AAB. The iOS folder is a source-planning placeholder, not an installable app file. iOS distribution must use Apple's supported signing and distribution process (such as TestFlight/App Store, subject to eligibility and review).

## 8. Multiplayer infrastructure
Supabase can continue handling accounts and community/project data. It is not, by itself, a dedicated authoritative real-time game server. Spleef and Hide & Seek need server processes, matchmaking/rooms, authoritative game state, synchronization, anti-cheat validation, and deployment/monitoring. Do not expose server secrets in website JavaScript.

## 9. Starter game scope
- Spleef: multiplayer arena, block state, round lifecycle, winner detection.
- Hide & Seek: teams, hide phase, seeker phase, round timer, win conditions.
- World Obby: 180 stages, nine difficulty bands, unique themes per section, checkpoints and progress.
- Mechanics Test: movement, camera, health, animation and input testing.

These are game specifications; this website package does not yet contain complete playable 3D implementations of those games.

## 10. Controls planned for the Client (not Studio)
Desktop: WASD or arrow keys to move, Space to jump, mouse capture for camera look, scroll wheel to zoom, Escape to release mouse.
Mobile: left virtual joystick to move, jump button, drag to rotate camera, two-finger pinch to zoom.
Character systems: idle, walk, run, jump, fall, land; health bar and game-controlled health updates.

## Security and keys
Only use the Supabase project URL and publishable/anon key in `config.js`. Never put a Supabase service-role key, database password, signing key, or game-server secret in website files or GitHub Pages.
