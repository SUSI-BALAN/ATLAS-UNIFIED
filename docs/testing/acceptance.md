# Verification and acceptance

Run `npm ci --ignore-scripts`, `npm run verify`, `npm run build:mobile`, `npm run security:scan`, and `npm audit --json` after disk space is resolved. Retain outputs and exact Node/npm versions. The lockfile must remain unchanged by clean install. Review lifecycle scripts before any explicit execution.

Windows native checklist (all NOT RUN):

1. Launch the built shell with sandbox enabled and separate profile; verify Dashboard, every navigation item and both themes.
2. Restart and verify saved theme; test corrupted settings using only a disposable development copy and confirm a clear failure without overwriting it.
3. Inspect bridge keys; confirm renderer cannot access require/process/filesystem or generic IPC.
4. Exercise forged sender/subframe, wrong argument count, invalid theme, external navigation, popups, permission and remote fetch denials.
5. Record CSP/preload console errors, keyboard focus, narrow window, high DPI and both contrast themes. Test preference write failure without changing existing owner data.
6. Verify startup without backend/network. Ensure profile files are confined to the new path. No SQLite functionality is claimed.

Android gates (all NOT RUN): install a compatible Android SDK/JDK/Gradle toolchain in separately authorized locations; run Expo dependency diagnostics and Android JS export; create a development build; launch on an emulator and real device; exercise navigation, themes, back behavior, status bar, accessibility and offline launch. Expo Go UI success must not be reported as native storage/Git acceptance. No APK or installer is produced by Stage 1 configuration.

Hosted CI is NOT RUN until the owner authorizes a repository and publication. The Windows workflow runs static/unit/bundle checks including Android JS export; no fake Android-native PASS job is included.
