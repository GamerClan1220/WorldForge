# Windows WorldForge Client

Native Windows Client source is in `windows/client/`. It packages the cross-device player runtime as an Electron desktop application and includes an NSIS installer configuration. Build it on Windows with `npm install` then `npm run dist`, or use `.github/workflows/windows-installers.yml`.

The current online client supports Supabase account sign-in, published-world loading, cloud library saves, and authenticated Realtime multiplayer position broadcasts after the online SQL migration is applied. The Windows installer `.exe` is built by CI; it is not included in this source ZIP.
