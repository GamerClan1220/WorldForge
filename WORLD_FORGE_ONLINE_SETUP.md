# WorldForge Online foundation — setup

## 1. Apply the database migration

1. Open the existing WorldForge Supabase project.
2. Open **SQL Editor** and create a new query.
3. Paste the complete contents of `worldforge_online_migration.sql` and run it.
4. This is an additive migration. It creates `worldforge_*` tables and policies and does not replace `profiles`, existing auth policies, or the existing schema. It drops/recreates only policies with its own `worldforge_*` names so it can be rerun.
5. Do not put a Supabase `service_role` or secret key in GitHub. The existing root `config.js` should contain only the public publishable/anon key.

## 2. Publish the website/client files

Upload the updated repository files to GitHub, keeping the root `config.js` and existing Supabase project values. The PWA client reads `../config.js` and uses the same Supabase Auth project as the website.

## 3. Test accounts and community worlds

- Open the Client → Profile, create an account with email/password/username, and verify email if the Supabase project requires it.
- The account must be signed in to save community worlds or join multiplayer.
- The Home screen loads rows from `worldforge_worlds` with `status='published'`.
- Published content must follow `WORLD_CONTENT_FORMAT.md` (v1). There is not yet a Studio Publish button; publishing a world currently requires an authenticated database/API workflow.

## 4. Multiplayer security model

The database RPC `worldforge_join_world_session` checks that the player is signed in and that the world is published (or owned by that player), then adds the user to a session. Private Realtime topics use `worldforge:session:<uuid>` and RLS checks membership before channel access. The browser broadcasts player positions; it does not get direct write access to session membership tables.

This is an authenticated multiplayer prototype, not a fully authoritative anti-cheat server. Do not use client-reported movement, scores, inventory, or win conditions as trusted competitive results. Server-side simulation/validation, abuse throttling, moderation, and stale-session cleanup are still required.

## 5. Build Windows installers

The repository includes source projects under `windows/client` and `windows/studio` plus `.github/workflows/windows-installers.yml`.

- On a Windows computer, run `npm install` then `npm run dist` inside each project folder.
- Or push a tag named `worldforge-v0.2.0` (or use GitHub Actions → Build WorldForge Windows Installers → Run workflow) to build both Windows x64 NSIS installers. Download the resulting workflow artifacts.

The repository contains installer source, not prebuilt `.exe` files. The Studio is an early editor shell with a 3D viewport, Explorer, basic part editing and JSON export; scripting, timeline, cloud save, publish, and full Studio workflows are not finished yet.
