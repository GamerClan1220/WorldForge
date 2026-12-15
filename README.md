# WorldForge v4 — GitHub Pages + Supabase starter

WorldForge is a browser-based 3D world-builder/community prototype. GitHub Pages hosts the website; Supabase supplies accounts and the database.

## What changed in v4

- Added **Import JSON** beside Export JSON in Studio. Imports a WorldForge JSON export (up to 2 MB / 500 parts) and validates part types and vectors before loading.
- Publishing now keeps the returned project ID and updates that same project on subsequent Publish clicks instead of creating a duplicate each time in the same Studio session.
- Fixed the sign-in MFA prompt so it asks for the authenticator code instead of immediately trying to verify an empty code.
- Tightened script-preview lifecycle: each run has a unique message ID, listeners are removed when the preview ends, and the preview iframe is removed after 2.5 seconds.
- Added clearer setup/configuration files.

## Important: what is and is not finished

This is a substantial prototype, not a production Roblox replacement. Three.js renders and edits real 3D parts. Studio supports inserting/selecting/editing/deleting/duplicating parts, and JSON export/import. Worlds can be published to Supabase, explored, reacted to, and commented on when the database is configured.

The script editor is **preview-only** and still has a tiny API (`WF.onStart`, `WF.onMessage`, `WF.log`). It does not yet control 3D objects, player movement, physics, sounds, or live multiplayer gameplay. The iframe sandbox is defense-in-depth, not a guarantee against all browser vulnerabilities; do not invite public users to run untrusted scripts as if this were a hardened execution platform. Comments have basic RLS, not full moderation/reporting. MFA needs end-to-end testing in your own Supabase project. Anonymous project views are not counted by the current SQL function.

## Part A — Put WorldForge on GitHub (phone or computer)

1. Download and unzip `WorldForge_v4_GitHub_Starter.zip`.
2. Open [GitHub](https://github.com/) and sign in or create a free account.
3. Tap/click **+** (top-right) → **New repository**.
4. Name it `WorldForge`.
5. Choose **Public** (GitHub Free supports Pages for public repositories), optionally add a README, then choose **Create repository**.
6. Open the new empty repository. Choose **Add file → Upload files**.
7. Open the unzipped `WorldForge_v4` folder on your device. Upload the *contents inside that folder*, not the outer folder itself. You should see `index.html`, `config.js`, `config.example.js`, `supabase_schema.sql`, and `README.md` at the top level of the GitHub repository.
8. Scroll down and choose **Commit changes**.
9. In the repository, open **Settings → Pages**.
10. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
11. Set **Branch** to `main` and folder to `/(root)`, then press **Save**.
12. Wait a few minutes. Refresh Settings → Pages and open **Visit site**. Your address should look like `https://YOUR-GITHUB-USERNAME.github.io/WorldForge/`.

**Important:** GitHub Pages sites are public. Do not upload passwords, database passwords, private keys, or a Supabase secret/service_role key. The `index.html` file must be in the repository root for the `/(root)` setting.

## Part B — Create the Supabase backend (the name is Supabase)

1. Open [Supabase](https://supabase.com/) and create a free account.
2. In the Supabase dashboard choose **New project**.
3. Pick an organization, enter a project name such as `WorldForge`, create a strong database password, choose a nearby region, and create the project. Save the database password somewhere private; WorldForge's browser does not need it.
4. Wait until the project finishes provisioning.
5. In the project dashboard open **SQL Editor** → **New query**.
6. On your device, open the `supabase_schema.sql` file from this ZIP, select all, copy it, and paste it into the SQL Editor.
7. Press **Run**. This bundled SQL is intended for a **brand-new Supabase project**. If you already ran the v2 or v3 WorldForge SQL in this database, stop here—do not rerun the whole file. An additive migration should be prepared for your existing database instead.
8. In Supabase open **Project Settings → API Keys** (or the project's **Connect** dialog). Copy the **Project URL** and the **Publishable key**. A publishable key usually begins `sb_publishable_`. Older projects may show the legacy `anon` key; it is the low-privilege browser key, but use the publishable key when available.
9. In your GitHub repository open `config.js`, press the pencil/edit button, and replace the two placeholder values:

   ```js
   window.WORLDFORGE_CONFIG = {
     supabaseUrl: "https://YOUR-PROJECT-REF.supabase.co",
     supabaseAnonKey: "sb_publishable_YOUR_PUBLIC_KEY"
   };
   ```

10. Press **Commit changes**. Wait for GitHub Pages to redeploy, then refresh your website.

**Never use the Supabase Secret key (`sb_secret_...`) or legacy `service_role` key in `config.js`.** Those keys bypass normal row-level security and must stay on a trusted server. The browser needs only the Project URL and publishable key; database access is restricted by Supabase RLS policies.

## Part C — Configure email sign-in and redirects

1. In Supabase open **Authentication → URL Configuration**.
2. Set **Site URL** to your exact GitHub Pages URL, for example `https://YOUR-GITHUB-USERNAME.github.io/WorldForge/`.
3. Add that same URL to **Redirect URLs**. Add a wildcard for the project path if the dashboard accepts it, e.g. `https://YOUR-GITHUB-USERNAME.github.io/WorldForge/**`.
4. Open **Authentication → Providers → Email** and make sure Email is enabled. For real users, leave email confirmation enabled.
5. In **Authentication → Multi-Factor Authentication**, enable the TOTP authenticator factor if you want users to enroll in authenticator-app 2-step verification.
6. For a public launch, configure a reliable custom SMTP/email provider in Supabase. Default email sending is intended for testing and has restrictions.
7. Return to WorldForge, create an account, check your email, confirm it, then sign in. Test password reset and MFA enrollment with a test account before inviting anyone else.

## Part D — Quick test checklist

- [ ] Home and Explore load, including demo cards if Supabase is not configured.
- [ ] Create account → email confirmation → sign in works.
- [ ] Studio opens on a desktop-sized screen.
- [ ] Add, select, move/rotate/scale, duplicate, and delete a part.
- [ ] Export JSON, then Import JSON and check that the world returns.
- [ ] Publish a world; check Explore and open its detail page.
- [ ] Add a comment and test heart/star reactions while signed in.
- [ ] Test MFA with an authenticator app.
- [ ] Test the site on a phone; Studio should be hidden and mobile controls appear only when enabled.

## Troubleshooting

- **Website shows a 404:** confirm repository name and URL, and that `index.html` is at repository root; check Settings → Pages deployment status.
- **Website loads but auth says connect Supabase:** check that `config.js` has the correct Project URL and publishable key, with quotes and commas intact. Then wait for Pages to redeploy and hard-refresh.
- **Email confirmation returns to a broken page:** check the exact Site URL and Redirect URL entries in Supabase Auth URL Configuration.
- **Publish/comments/reactions fail:** confirm you ran the SQL in the right Supabase project and inspect the error toast. If this database already has an older WorldForge schema, do not rerun the full SQL file.
- **A script test doesn't change the world:** expected in this version. The script runner is a safe-ish log/event preview only; it is not yet connected to the 3D game engine.

## Current architecture

- **GitHub Pages:** static HTML/CSS/JavaScript hosting.
- **Supabase Auth:** email/password identities, email confirmation, password reset, optional TOTP MFA.
- **Supabase Postgres + RLS:** profiles, projects, reactions, daily view RPC, comments.
- **Three.js:** in-browser 3D viewport and world rendering.

GitHub Pages cannot run a private server process. When WorldForge needs trusted game servers, authoritative physics, moderation automation, or secure script execution, add Supabase Edge Functions or a separate backend. Never put server secrets in this repository.
