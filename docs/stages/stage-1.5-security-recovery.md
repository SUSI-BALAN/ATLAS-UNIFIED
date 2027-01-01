# Stage 1.5 dependency security recovery

Date: 2027-01-01. Base revision: `19e7e3574a58b6ca9580f921c82c9b85c3828269`.

Status: **PARTIAL**. The revised lockfile has zero critical and zero high affected entries in both full and production npm audits. Three moderate affected entries remain. The owner passed the Windows native smoke, hosted Windows CI passed automated restart/theme persistence, and hosted Linux CI built the native Android debug app. Owner manual restart, Android emulator and real-device acceptance, and a compatible fix or release decision for the remaining vulnerabilities remain open. Stage 2 has not started.

## Changes

- Updated Expo within SDK 58 from 58.0.17 to 58.1.5 and React Native within 0.88 from 0.88.0 to 0.88.2. `expo install --check` reports dependencies up to date.
- Updated Vite from 8.3.5 to 8.4.6, ESLint from 10.13.0 to 10.17.0 and typescript-eslint from 8.72.0 to 8.79.0. Direct dependencies remain pinned.
- Regenerated the lockfile with npm 11 using package lock only installation and the non-forced `npm audit fix --package-lock-only`. Transitive updates include cross-spawn 7.1.2, ws 7.5.16 and node-forge 1.7.0. No dependency override or audit suppression was introduced.
- Application source, profiles, databases and the original stage reports were not edited.

## Audit evidence

| Audit | Before | After |
|---|---:|---:|
| Full | 23 total, 16 moderate, 5 high, 2 critical | 3 total, 3 moderate, 0 high, 0 critical |
| Production (`--omit=dev`) | 14 total, 8 moderate, 5 high, 1 critical | 3 total, 3 moderate, 0 high, 0 critical |

The before counts come from the owner's Windows PowerShell audit output. The after counts were reproduced in an isolated Linux checkout using the revised lockfile. These counts represent affected package entries, not distinct advisories. Fresh advisory data can change.

The remaining three entries are `minimatch`, `@expo/fingerprint` and `expo`. `@expo/fingerprint@0.22.0` requires `minimatch@^10.2.6`. At this check, the latest 10.x release was 10.2.6 and the advisory covered it. npm proposed a forced downgrade to Expo 52.0.49; that is incompatible with the SDK 58 foundation. These findings remain open for a compatible upstream fix or a separately reviewed supported change. Avoid processing attacker-controlled glob patterns in build inputs while the dependency is affected.

### Residual risk review on 2027-01-01

The two published `minimatch` advisories concern amplified pattern preprocessing (`GHSA-g3hv-75wg-m249`) and incorrect literal escaping (`GHSA-c859-jr93-m5j4`). The installed `@expo/fingerprint@0.22.0` builds ignore matchers in `build/utils/Path.js` with `{ dot: true }`, which leaves `optimizationLevel` at its default of 1. The first advisory describes an affected code path requiring `optimizationLevel >= 2`. Fingerprint's `build/Options.js` explicitly documents this distinction. A source search of fingerprint's build directory found no call to `minimatch.escape`, the function named in the second advisory. These observations narrow the identified fingerprint call paths; they do not establish that all Expo tooling or future inputs are safe. The installed versions remain affected in npm audit.

Disposition for local foundation development: keep the finding recorded, use trusted project configuration and bounded build input, and recheck for a supported Expo/fingerprint release before wider distribution. Do not force a major-version override or disable the audit. A public release remains blocked pending compatible remediation or an explicit, separately reviewed release risk decision.

## Verification on the isolated checkout

- Node 24.24.0, npm 11.21.3; clean `npm ci --ignore-scripts --no-audit` passed.
- `npm run verify` passed: typecheck, lint, 26 Vitest cases, desktop build and built-preload integration.
- `npm run build:mobile` passed with Android JavaScript export.
- `npm run security:scan`, `git diff --check` and `expo install --check` passed.
- Native Windows Electron and physical Android device testing were not available in this Linux checkout. The owner's earlier Windows screenshot and smoke PASS refer to the previous dependency set.

## Owner Windows verification on the updated branch

On 2027-01-01, the owner checked out `codex/stage-1-security-recovery` in `D:\newl\ATLAS UNIFIED` and supplied PowerShell output. The clean `npm.cmd ci --ignore-scripts` installed 593 packages. The bounded installer verified the official ZIP from its D: cache and installed Electron 45.0.0. `npm.cmd run verify` passed typecheck, lint, 26 Vitest tests, desktop build and preload integration. `npm.cmd run build:mobile` exported 593 JavaScript modules to a 1.5 MB Hermes bundle. `npm.cmd audit --audit-level=high` reported the same three moderate affected entries and no high or critical entries. `npm.cmd run test:desktop:smoke` printed PASS for native startup, renderer, sandbox preferences, isolated bridge, navigation, theme UI/IPC, CSP network denial and popup denial.

The smoke output also includes a ZodError from `theme:set` when the test intentionally sends an invalid theme and verifies rejection. The overall smoke result is PASS. This is owner-supplied console evidence; no Windows process was controlled from the isolated Linux checkout. The owner has not yet supplied manual restart/theme persistence or Android native device acceptance. Full `--omit=dev` audit on the updated branch was independently reproduced in the isolated checkout with three moderate entries, but was not included in this owner output.

After fast-forwarding the branch from `318c4e7` to `9d2da4e` on 2027-01-01, the owner reported Java 24.0.1 as the active Windows runtime. A standalone ADB package, not a full Android SDK, showed a connected device `WCUKOBVG79BM69CY` as `unauthorized`; no ready emulator was listed. The device must approve the USB debugging prompt before real-device testing. The Windows emulator procedure now selects an `emulator-*` serial explicitly and uses a checksum-verified, session-only JDK 17 on D: for the Expo build. No Android native build or device UI result from this machine has been reported yet. A follow-up check showed that the detected `D:\NES\platform-tools-latest-windows` directory contains ADB but no `emulator\emulator.exe`. The previous path inference was incorrect; the Android checklist now requires both tools in a full SDK before attempting AVD commands. The device remained `unauthorized`.

## Owner manual interface screenshots

The owner supplied four screenshots on 2027-01-01 showing the Windows Dashboard, Research, Vault and Settings pages in the light theme. Navigation renders the expected Stage 1 availability messages, and the Settings page shows Light selected. These images support manual page rendering and theme selection. They do not show the application closing and reopening, so persistence across restart remains unverified. Screenshot evidence is held in the conversation and is not copied into the repository. The owner later supplied another light-theme Dashboard screenshot following the requested restart check. The image does not show the process closure, so restart persistence remains pending explicit confirmation.

## Automated Windows native restart check

`npm run test:desktop:restart` copies the built desktop artifacts into a unique directory under `.local`, launches the installed Electron executable three times, and checks Dark to Light to Dark persistence using the visible UI and narrow preload bridge. Its disposable profile is removed after the check. The normal `.local/desktop-development` profile is never opened by this test. The Windows GitHub Actions [foundation run](https://github.com/SUSI-BALAN/ATLAS-UNIFIED/actions/runs/53096558238) on commit `fe4622cb075354719f282af38af6e67d40a04db9` passed both `foundation` and `native-restart` jobs. This demonstrates persistence in the disposable CI profile, not the owner's separate development profile or hands-on interface acceptance.

The first CI attempt found that the bounded installer did not create `.local/tmp` on a fresh checkout. The installer now creates and verifies its bounded local cache and temporary directories before download. The later clean Windows run passed the installer and restart check. No production profile was changed.

## Android native compilation

The GitHub Actions [Android build run](https://github.com/SUSI-BALAN/ATLAS-UNIFIED/actions/runs/53096936448) on commit `76d7dd07dd8e75aa346c6add7cf68567b6f74121` passed all three jobs. Expo prebuild generated the Android project without adding dependencies, and Gradle `assembleDebug` completed in 6 minutes 57 seconds on a Linux runner with Java 17. This verifies native compilation. The CI log noted deprecated Gradle features that will need review before a Gradle 10 upgrade. No emulator launch or offline acceptance was performed in CI. Use the [Windows emulator checklist](../testing/android-emulator-stage-1.md) for hands-on acceptance.

## Windows verification after applying this branch

Use PowerShell in `D:\newl\ATLAS UNIFIED`. Inspect `git status --short --branch` first and preserve any local edits. After fetching and checking out the reviewed branch, the following commands replace generated `node_modules` and build output. They do not remove `.local` development data. A clean install removes the existing Electron binary because lifecycle scripts are disabled; the bounded installer restores the pinned runtime from the verified D: cache or official archive.

```powershell
Set-Location -LiteralPath 'D:\newl\ATLAS UNIFIED'
$ProjectRoot = (Get-Location).Path
$env:npm_config_cache = Join-Path $ProjectRoot '.npm-cache'
$env:electron_config_cache = Join-Path $ProjectRoot '.local\electron-cache'
$env:TEMP = Join-Path $ProjectRoot '.local\tmp'
$env:TMP = $env:TEMP
npm.cmd ci --ignore-scripts
node scripts/install-electron-bounded.mjs
npm.cmd run verify
npm.cmd run build:mobile
npm.cmd run security:scan
npm.cmd audit --audit-level=high
npm.cmd audit --omit=dev --audit-level=high
npm.cmd run test:desktop:smoke
npm.cmd run test:desktop:restart
```

The two high-threshold audit commands should exit successfully while still displaying the three moderate findings. Keep the full audit report for review. Before running the bounded installer, inspect its source and ensure D: has at least 11 GiB free. The installation checks the official archive checksum and retains the Electron sandbox. Manually check navigation and theme persistence across restart. Android native compilation and device acceptance remain separate gates.

## Decision

Keep Stage 1.5 PARTIAL until the owner's manual Windows restart and Android emulator and real-device checks are recorded. The moderate findings have a development-only risk disposition above, but a public release still requires compatible remediation or a separately reviewed release decision. Do not begin Stage 2 until Stage 1 acceptance is complete.

## Owner Android build evidence, 2027-01-01

The owner supplied a Windows PowerShell log with Temurin 17, a clean npm install, Android API 37 boot completed, and native Gradle BUILD SUCCESSFUL in 10m 55s. Expo selected Pixel_6 for the build. Installation output also reported an unauthorized physical phone and Metro reported an incompatible Expo Go version. The log therefore does not establish installation of the generated APK on the emulator. Owner screenshots show the Dashboard in light and dark colors. Native app identity, Settings navigation, Android Back, accessibility and offline launch still need confirmation. The physical phone remains unauthorized. Three moderate audit entries remain tracked. Build warnings include deprecated Gradle APIs and a missing optional expo-system-ui integration for automatic system appearance.

Use the explicit emulator APK installation procedure in the Android checklist or install the generated debug APK with adb targeting emulator-5554. Capture the result and complete the remaining checks before advancing.
