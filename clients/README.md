# WorldForge Clients

- Universal browser/PWA player client: `ios-client/` (cross-device; the legacy folder name remains for compatibility).
- Android APK: `downloads/WorldForge_Android_Client.apk` (preserved from the previous project; not rebuilt by this update).
- Native Windows Client installer source: `windows/client/`.
- Native Windows Studio installer source: `windows/studio/`.

This update adds a Supabase-backed online foundation: client account sign-in, published-world loading, cloud library saves, private multiplayer session membership, and Realtime player-position broadcasts. Read `WORLD_FORGE_ONLINE_SETUP.md` and run `worldforge_online_migration.sql` before testing online features.

The Windows `.exe` installers are built by GitHub Actions or locally on Windows; prebuilt `.exe` files are not included. The Studio is currently an early editor shell, not the complete final Studio. Multiplayer movement is a prototype and is not yet server-authoritative for competitive gameplay.
