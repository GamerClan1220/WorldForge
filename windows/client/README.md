# WorldForge Windows Client

This is the Electron source project for a native Windows player-client installer. It packages the existing browser player into a desktop window and serves its files from a loopback-only local HTTP server so ES modules and the service worker do not need `file://` access.

Build on Windows (or in the included GitHub Actions workflow):

```powershell
cd windows/client
npm install
npm run dist
```

The installer is written to `windows/client/dist/WorldForge-Client-Setup-0.2.0.exe` after a successful Windows build. This repository currently contains installer source, not a prebuilt `.exe`. The client uses the Supabase project configured in the root `config.js`.
