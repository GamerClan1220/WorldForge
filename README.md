# WorldForge v3 — Creator Tools & Security Foundation

WorldForge is a browser-based 3D world creator/community prototype intended for GitHub Pages + Supabase.

## v3 additions
- Email verification UX, password-reset email flow, sign-out, and Supabase authenticator-app MFA enrollment/challenge controls.
- Creator script and local-script editors. Script execution uses an opaque-origin sandboxed iframe with a restrictive CSP (`connect-src 'none'`, `default-src 'none'`) and a tiny API (`WF.onStart`, `WF.onMessage`, `WF.log`). It has no DOM, network, storage, or account API access. Scripts are saved in project scene JSON.
- Community comments with 1,000-character limit and database RLS.
- Mobile-control field is now fetched with projects.
- Privacy-safe `public_profiles` view omits email.
- RPC execute permissions narrowed to authenticated users.

## Important limitations
This is a working foundation, not a finished game engine. Script API currently supports startup callbacks, message callbacks, and logging; it does not yet control parts, physics, UI, sounds, or networking. The sandbox is defense-in-depth, not a guarantee against all browser vulnerabilities. Add server-side moderation, stronger abuse throttling, backups, and security review before a public launch. Comments currently have author-delete support; moderator tooling/report queues are future work. Authenticator MFA requires configuring MFA in Supabase Auth and testing the challenge flow in your deployed app. Supabase handles passwords; WorldForge never stores plaintext passwords. Recovery codes are not issued by this frontend; users should retain their authenticator recovery method.

## Setup
1. Create a Supabase project and run `supabase_schema.sql` in SQL Editor (for a brand-new project; for an existing v2 deployment, review and apply the v3 additive section carefully rather than blindly recreating existing policies).
2. Copy `config.example.js` to `config.js`, add the project URL and anon/publishable key only.
3. In Supabase Auth settings, enable email confirmations and TOTP MFA; configure your GitHub Pages site URL and redirect URL.
4. Push all files to the root of a GitHub repository and enable Settings → Pages → Deploy from branch → main → /(root).
5. Test signup, email confirmation, password recovery, MFA enrollment and verification, project publish, comments, and script sandboxing.

Never put a Supabase `service_role` key, database password, or other secret in GitHub/browser code. Use HTTPS. Keep RLS enabled. GitHub Pages is static hosting; Supabase supplies auth and database.

## Script API
```js
WF.onStart(() => WF.log('World started'));
WF.onMessage(message => WF.log(message));
```
Game scripts are shared project code. Local scripts are intended for per-player local behavior and are stored separately. The current player runtime does not yet execute published scripts; the editor's Test buttons run the isolated preview only. Do not assume scripts affect live gameplay until the runtime integration milestone is implemented.
