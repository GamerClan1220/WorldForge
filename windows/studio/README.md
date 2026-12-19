# WorldForge Windows Studio

This is the first native Windows Studio shell and editor foundation. It currently provides a 3D viewport, Explorer list, basic part creation/deletion, transform/name properties, and JSON project export. It is not yet the full Studio: block scripting, local scripts, animation timeline, save-to-cloud, publishing, and multiplayer test tools remain future work.

Build on Windows (or in the included GitHub Actions workflow):

```powershell
cd windows/studio
npm install
npm run dist
```

The installer is written to `windows/studio/dist/WorldForge-Studio-Setup-0.2.0.exe` after a successful Windows build. This repository currently contains installer source, not a prebuilt `.exe`.
