# Verification and acceptance

This page began as the Stage 1 preflight checklist. For current results and open gates, see the [Stage 1.5 report](../stages/stage-1.5-security-recovery.md). The hosted Windows foundation and restart checks and Android native debug compilation have passed on the security recovery branch. Owner manual Windows restart and Android emulator acceptance are pending; Stage 1 remains PARTIAL.

Run `npm ci --ignore-scripts`, `npm run verify`, `npm run build:mobile`, `npm run security:scan`, and `npm audit --json` after disk space is resolved. Retain outputs and exact Node/npm versions. The lockfile must remain unchanged by clean install. Review lifecycle scripts before any explicit execution.

Windows native checklist (automated startup, navigation, bridge policy and isolated theme restart passed; remaining owner manual checks are pending):

1. Launch the built shell with sandbox enabled and separate profile; verify Dashboard, every navigation item and both themes.
2. Restart and verify saved theme; test corrupted settings using only a disposable development copy and confirm a clear failure without overwriting it.
3. Inspect bridge keys; confirm renderer cannot access require/process/filesystem or generic IPC.
4. Exercise forged sender/subframe, wrong argument count, invalid theme, external navigation, popups, permission and remote fetch denials.
5. Record CSP/preload console errors, keyboard focus, narrow window, high DPI and both contrast themes. Test preference write failure without changing existing owner data.
6. Verify startup without backend/network. Ensure profile files are confined to the new path. No SQLite functionality is claimed.

Android gates: Expo dependency diagnostics and Android JS export passed. Hosted CI generated the Android native project and built a debug APK with Java 17. Owner emulator installation, navigation, themes, back behavior, status bar, accessibility and offline release launch remain pending. Follow the [Windows emulator checklist](android-emulator-stage-1.md). A real-device check has not run. Expo Go UI success must not be reported as native storage/Git acceptance. The CI APK is not published as a release artifact.

Hosted CI runs static/unit/bundle checks, Android JavaScript export, Windows Electron restart and Android native debug compilation. A passing CI build does not imply hands-on GUI or device acceptance. The [successful native build run](https://github.com/SUSI-BALAN/ATLAS-UNIFIED/actions/runs/53096936448) is recorded separately from the pending owner's emulator checks.
