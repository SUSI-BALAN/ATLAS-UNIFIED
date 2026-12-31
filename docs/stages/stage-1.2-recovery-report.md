# Stage 1.2 recovery report

**Final status: PARTIAL — 2026-10-22. Stage 1 native and security acceptance remain blocked. Stage 2 has not started.**

## Evidence and capacity

Read Stage 1.1 and the pre-existing Stage 1.2 evidence before continuing. Fresh verification is under `docs/testing/stage-1.2/recheck/`; earlier Stage 1.2 logs are retained, not presented as newly executed commands.

At this continuation C: had 32,187,760,640 bytes (29.98 GiB) available; D: had 17,732,943,872 bytes (16.52 GiB). The workspace remains `D:\newl\ATLAS UNIFIED`. The bounded Electron installer checks for at least 11 GiB before downloads, reserving 10 GiB plus working headroom. No cleanup or relocation occurred. Final capacity and hashes are in `recheck/final-state.json`.

## Electron recovery: installation PASS, native acceptance BLOCKED

The locked and installed npm version is **45.0.0**. Earlier Stage 1.2 diagnostics established that GitHub redirects and release-asset HEAD requests succeeded, the official Windows x64 archive was 158,223,852 bytes, and a bounded range request returned HTTP 206 with the expected byte range. The earlier unbounded downloader stalled at zero bytes. This narrows the problem to the download/transport path; it does not establish a precise proxy, TLS, or downloader defect. The Stage 1.1 curl Schannel failure is a separate diagnostic, not proof of the Node downloader cause.

The existing `scripts/install-electron-bounded.mjs` restricts the initial URL to the locked official Electron GitHub release, validates the redirected range-response origin, bounds request duration and artifact size, and uses Electron's bundled checksums. Earlier `electron-bounded-install.log` records successful range download and installation. The fresh invocation exited 0 using the cached official artifact; `electron.exe --version` exited 0 with **v45.0.0**. No second download was necessary. Final evidence independently hashes the cached ZIP and installed executable.

- Official archive: https://github.com/electron/electron/releases/download/v45.0.0/electron-v45.0.0-win32-x64.zip
- ZIP SHA-256: `ae53887a23bb640369c93dbd38c408a2af5c0deb86f2fa76c6c244cb444b7f47`
- Executable SHA-256: `8e84549b05d27d444da2957653200d1e0ac287eff0fc5722b92835b9e0821a59`
- Windows Authenticode inspection reports **NotSigned**; checksum verification is the provenance evidence, not an Authenticode success claim.

A fresh `npm run test:desktop:smoke` launched the actual Windows Electron process and application main bundle, then exited 1. `recheck/native.log` records GPU subprocess exit `-1073741515`, renderer `launch-failed 49`, and `ERR_FAILED (-2)` loading `atlas://app/index.html`, plus Chromium cache-sharing warnings. The main process starts; the renderer does not successfully load. Exact missing-library/policy attribution is unproven. Common VC runtime DLLs exist; that alone cannot establish loader compatibility. Process inspection through CIM returned access denied. No ACL, execution policy, sandbox, CSP, or antivirus changes were made.

Consequently native secure-preload execution, navigation, settings UI/persistence across restart, and successful startup are **NOT VERIFIED**. The smoke harness contains navigation, theme UI/IPC, bridge, security preference, CSP and popup checks, but did not reach them. Compiled-preload stub integration passed; it is not native sandbox evidence. Do not treat the successful version command as application acceptance. Next native diagnosis needs Windows loader/process evidence in an owner session with normal visibility, retaining the same security settings; no named missing DLL or protection bypass is recommended from these logs.

## All 15 high audit entries

Fresh full and `--omit=dev` audits both exit 1: **15 high, zero critical/moderate/low**. These are affected package entries propagated from two advisories, not 15 independent vulnerabilities. Installed/locked versions and dependency paths are recorded in `../testing/stage-1.2/dependencies.json`; fresh raw reports are in `recheck/audit.json` and `recheck/audit-production.json`.

**B:** [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), braces <=3.0.3: deeply nested patterns can exhaust the stack. **F:** [GHSA-86w9-cpqp-85rv](https://github.com/advisories/GHSA-86w9-cpqp-85rv), node-forge <=1.4.0: malformed RSA signature structures can be accepted. Both advisory pages were checked live and list no patched release. Fresh registry queries still return braces 3.0.3 and node-forge 1.4.0.

| Package | Installed/locked | Relationship | Propagation / risk |
|---|---|---|---|
| @expo/cli | 58.1.14 | Transitive | B through Metro; F through certificates/forge |
| @expo/code-signing-certificates | 0.0.7 | Transitive | F through node-forge |
| @expo/metro | 58.0.0 | Transitive | B through Metro family |
| @expo/metro-config | 58.0.16 | Transitive | B through @expo/metro |
| @react-native/community-cli-plugin | 0.88.0 | Transitive | B through metro |
| @react-native/virtualized-lists | 0.88.0 | Transitive | B propagated through react-native |
| braces | 3.0.3 | Transitive | B vulnerable implementation |
| expo | 58.0.17 | Direct mobile | B/F through CLI and Metro |
| metro | 0.87.1 | Transitive | B through file-map/config/worker |
| metro-config | 0.87.1 | Transitive | B through metro |
| metro-file-map | 0.87.1 | Transitive | B through micromatch |
| metro-transform-worker | 0.87.1 | Transitive | B through metro |
| micromatch | 4.0.8 | Transitive | B through braces |
| node-forge | 1.4.0 | Transitive | F vulnerable implementation |
| react-native | 0.88.0 | Direct mobile | B through CLI/virtualized-lists dependency graph |

**Compatible fixes: none established for any of these entries. Updates applied: none.** npm suggests Expo 44.0.6 or React Native 0.72.17 for many paths: incompatible major downgrades from Expo 58 / RN 0.88. Boolean `fixAvailable: true` on certificate/config/worker entries does not demonstrate a compatible patched leaf package. No forced audit fix, override, major downgrade, or unreviewed vendoring was applied. Manifest and lockfile hashes were preserved.

Remaining risks are OPEN, not accepted. Untrusted patterns can affect build-tool availability; affected signature verification cannot be relied on for distribution authenticity. These packages remain in the production dependency graph even where their usual purpose is build/development tooling. Successful Android export does not prove absence from the shipped bundle or runtime unreachability. Await patched compatible leaf releases or a supported same-SDK path that removes the dependency, then verify installation and all gates again.

## Fresh verification

| Check | Status | Evidence in recheck/ |
|---|---|---|
| Typecheck | PASS | verify.log |
| ESLint | PASS | verify.log |
| Unit/security/schema tests | PASS, 26 tests | verify.log |
| Desktop production build | PASS | verify.log |
| Built-preload integration | PASS | verify.log; integration.log |
| Combined preload/portable integration | PASS, 7 tests, including Stage 0 preservation | integration.log |
| Android JavaScript export | PASS, 614 modules, 1.6 MB Hermes bundle | mobile.log |
| Source security scan | PASS within pattern scope | scan.log |
| Locked Electron installation/version | PASS | electron-install.log; final-state.json |
| Real Windows application smoke | FAIL / acceptance BLOCKED | native.log |
| Full / production npm audit | FAIL, 15 high each | audit.json; audit-production.json |
| Android native build/device | NOT RUN | prerequisites below |

## Android prerequisites and location recommendation

Java and javac are on PATH; Java reports **24.0.1**. `JAVA_HOME`, `ANDROID_HOME`, and `ANDROID_SDK_ROOT` are unset. `adb`, `sdkmanager`, and `gradle` were not found on PATH; `%LOCALAPPDATA%\Android\Sdk` does not exist. No native Gradle project is present under the mobile source outside dependencies. These checks establish missing configured prerequisites, not an exhaustive search of every disk for SDK copies. Java 24 compatibility with a future generated Gradle/Android plugin combination is not established.

Recommend the standard **`C:\Users\susib\AppData\Local\Android\Sdk`** for a future minimal SDK, keeping the project on D: and protecting its reserve. C: currently offers more headroom. Select platform/build-tools/NDK and a compatible JDK only after checking the generated Expo 58 native project's actual requirements. Start with command-line tools and required device-build components; defer emulator/system images until more capacity is available. Allow additional space for Gradle caches and native build output, which can still consume D: space.

[Android's official installation guidance](https://developer.android.com/studio/install) should be used when provisioning. No Android Studio, SDK, emulator, system image, JDK, or large native component was installed; no licenses were accepted automatically. Native Android acceptance remains pending.

## Preservation and completion boundary

This continuation added the report and fresh evidence, refreshed generated build outputs, and exercised only the workspace development Electron profile. Existing Stage 1.2 installer and smoke scripts were retained without modification. No dependency, application-source or security-setting change was needed or justified. The workspace has no Git repository; no Git initialization or commit was performed.

Stage 0 portable preservation checks passed. Original repositories, SQLite databases, production services/data, and completed downloads were not accessed or modified; external data were not independently hashed. No project deletion, relocation, cleanup, forced upgrade, commit, push, deployment, migration, or Stage 2 work occurred.

Overall PARTIAL reflects recovered and verified Electron installation plus passing automated builds/tests. Completion still requires a successful protected Windows renderer launch and an acceptable resolution of the two open dependency advisories.
