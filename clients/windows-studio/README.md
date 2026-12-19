# Windows WorldForge Studio

Native Windows Studio source is in `windows/studio/`. The current starter editor includes a 3D viewport, Explorer, basic part creation/deletion, editable position/name properties, and JSON project export. Build it on Windows with `npm install` then `npm run dist`, or use `.github/workflows/windows-installers.yml`.

This is an early Studio foundation, not the complete creator experience. Block scripting, local scripts, animation, advanced selection/move tools, cloud projects, publish flow, and client preview integration remain to be built. The installer `.exe` is built by CI; it is not included in this source ZIP.
