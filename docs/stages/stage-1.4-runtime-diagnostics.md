# Stage 1.4 D-drive-only runtime diagnostics

**Final status: BLOCKED.** The D: runtime remains complete and checksum-valid, but its sandboxed GPU and renderer subprocesses cannot load. The approved `ALL APPLICATION PACKAGES` read/execute validation did not change the failure, so that ACL hypothesis is rejected. The exact DLL or loader restriction is still unidentified.

## D:-only storage configuration

All Stage 1.4 work after the D:-only instruction used `D:\newl\ATLAS UNIFIED` and project-owned D: directories. Initial D: free space was 16.48 GiB. After the byte-identical diagnostic runtime copy and all verification, D: retained **16.13 GiB**.

Project-scoped configuration is provided by `scripts/use-d-drive-development.cmd`:

| Purpose | D: location |
|---|---|
| npm cache | `.npm-cache` |
| Electron download cache | `.local\electron-cache` |
| Electron Builder cache | `.local\electron-builder-cache` |
| TEMP/TMP | `.local\tmp` |
| Fixtures | `.local\stage-1.4\fixtures` |
| Diagnostics | `.local\stage-1.4\diagnostics` and `docs\testing\stage-1.4` |
| Future Android SDK | `D:\Android\Sdk` |
| Future Gradle cache | `D:\Android\Gradle` |

The command script was executed successfully with `--print`; `docs/testing/stage-1.4/d-drive-environment.log` records the values. A PowerShell equivalent is also present, but Windows script execution policy prevented running it. The policy was not bypassed. The Android and Gradle locations are reserved configuration only: no SDK, Gradle distribution, emulator, build tools or external directories were installed or created.

The disposable C: runtime created before the D:-only instruction is no longer used. A verified, exact deletion was attempted, but the managed filesystem rejected modification outside the D: workspace. It remains at `%TEMP%\ATLAS_STAGE14_DIAGNOSTIC_20261022_1817` and requires owner cleanup. No subsequent command read, executed or wrote that copy.

## Verified Electron distribution on D:

The source executable remains:

`D:\newl\ATLAS UNIFIED\node_modules\electron\dist\electron.exe`

- Version: 45.0.0
- Executable SHA-256: `8e84549b05d27d444da2957653200d1e0ac287eff0fc5722b92835b9e0821a59`
- Official ZIP SHA-256: `ae53887a23bb640369c93dbd38c408a2af5c0deb86f2fa76c6c244cb444b7f47`
- Official ZIP files expected in `dist`: 73
- Installed `dist` files: 73
- Archive/member comparison differences: zero

The complete runtime was copied to `.local\stage-1.4\runtime-copy` for isolated D: testing. Source and copy each contain 73 files totaling 374,097,589 bytes, with no relative-path, size or SHA-256 differences. The original installation was not modified.

All inspected portable executables are x64: `electron.exe`, `d3dcompiler_47.dll`, `dxcompiler.dll`, `vulkan-1.dll`, `vk_swiftshader.dll`, `ffmpeg.dll` and `electron_wer.dll`. The machine type is `0x8664`. `d3dcompiler_47.dll` has a valid Microsoft signature. Other inspected files are unsigned as shipped in the checksum-verified Electron archive; that is not evidence of tampering.

These checks exclude an incomplete extraction, missing bundled Electron DLL or CPU-architecture mismatch.

## D: native reproduction

The isolated copy was launched with:

`D:\newl\ATLAS UNIFIED\.local\stage-1.4\runtime-copy\electron.exe D:\newl\ATLAS UNIFIED\scripts\stage-1.3-native-fixture.cjs renderer`

Working directory, profile, temporary files and logs were all on D:. Security settings remained `app.enableSandbox()`, `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false` and `webSecurity: true`.

At 2026-10-22T13:06:54.963Z the main process reached `app.whenReady()`. At 13:06:55.029Z it created the BrowserWindow and at 13:06:55.040Z renderer loading began. The GPU child then exited `-1073741515` (`0xC0000135`, `STATUS_DLL_NOT_FOUND`); the renderer reported `launch-failed`, exit 49, before HTML or preload execution. This exactly reproduces the original D: failure using a fresh D: copy and fresh D: profile.

Changing only userData from D: to C: in earlier evidence did not change the failure. Under the current restriction, no further C: comparison was performed.

## `ALL APPLICATION PACKAGES` ACL validation

No Electron distribution file is missing, and all inspected binaries share x64 architecture. The owner approved a temporary `ALL APPLICATION PACKAGES` (`S-1-15-2-1`) read/execute validation on `.local\stage-1.4\runtime-copy` only.

Before launch, `icacls /save` captured all 152 ACL records in `docs/testing/stage-1.4/runtime-copy-acl-before.txt`. Inspection of that saved baseline showed that the isolated runtime root already contained an explicit inheritable `ALL APPLICATION PACKAGES` read/execute ACE. The approved grant command completed successfully and the root ACE was verified before launch. The minimal test then ran from 2026-10-22T16:17:36.032Z through 16:17:40.353Z using only D: paths.

The browser process reached `app.whenReady()`, created the secure BrowserWindow and started renderer loading. At 16:17:39.699Z the GPU child exited `-1073741515` (`0xC0000135`); at 16:17:39.722Z the renderer reported `launch-failed`, exit 49. HTML and preload did not begin. The process exited 1. Evidence is in `acl-validation-result.json`, `acl-validation-renderer-lifecycle.jsonl` and `acl-validation-renderer-stderr.log`.

The initial full-tree `icacls /restore` returned Windows error 1300. A targeted fallback briefly removed the package ACE, but comparison with the saved baseline showed that the ACE predated this test. It was reinstated exactly. A final full-tree `icacls /save` produced 152 records with zero differences from the baseline and the same SHA-256, `fa4c87d43fea2cb1eeaa98f19b28b92c67cf051a2a9d88d2f397c6a6296b636a`. This verifies restoration of the original ACL. The original Electron installation and all other directories were untouched.

The exact DLL filename is still not identified. The evidence now supports the following bounded statement:

1. Electron's files are present and verified.
2. The unsandboxed browser process loads them.
3. Sandboxed native children cannot launch and return a loader failure.
4. Explicit AppContainer-readable access on the isolated runtime does not resolve the failure.

The next evidence-based diagnostic is a short Microsoft Process Monitor trace of one reproduction, stored on D:, filtered to the Electron browser/GPU/renderer PIDs and Process Create, Process Exit, Load Image, `NAME NOT FOUND`, `PATH NOT FOUND` and `ACCESS DENIED`. This is required to identify the actual DLL search failure or code-integrity restriction; ProcMon is not currently installed or authorized for download/elevation.

## Windows diagnostics

Microsoft Process Monitor is not installed or on PATH. It was not downloaded because doing so requires separate authorization; any future PML/CSV trace must be stored under the D: diagnostic directory.

Read-only CodeIntegrity review found no Electron-related event in the reproduction window. Enabled AppLocker logs contain zero records. Windows Application and WER evidence remains empty for Electron. No Defender exclusion, AppLocker change, CodeIntegrity change, certificate bypass, driver change or Windows configuration change was attempted.

## Dependency security

Fresh registry checks still return braces 3.0.3 and node-forge 1.4.0. Fresh npm audit returns 15 high affected entries, zero critical/moderate/low.

- [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm): braces <=3.0.3, no patched release. Chain: `expo -> @expo/metro -> metro-file-map -> micromatch -> braces`. Exploitation requires attacker-controlled deeply nested patterns reaching build/file-matching tooling. It is absent from generated desktop and Android JavaScript bundles, but remains a build-input denial-of-service risk.
- [GHSA-86w9-cpqp-85rv](https://github.com/advisories/GHSA-86w9-cpqp-85rv): node-forge <=1.4.0, no patched release. Chains: `expo -> @expo/cli -> node-forge` and `@expo/code-signing-certificates -> node-forge`. Exploitation requires malicious RSA PKCS#1 v1.5 signature structures reaching the affected verifier. It is absent from generated application bundles, but affected Expo signing/tooling must not be the sole authenticity decision.

Removing either leaf independently is incompatible with its parent dependency. npm's Expo 44 and React Native 0.72 suggestions are major downgrades incompatible with this Expo 58 / React Native 0.88 foundation. Replacing Expo/Metro or certificate tooling would be a major platform change, not a safe Stage 1 remediation. No override, forced upgrade, suppression or false audit cleanup was applied. Both advisories remain release-blocking.

## Verification

| Check | Result |
|---|---|
| D: capacity and project-scoped paths | PASS |
| Official ZIP checksum and installed member list | PASS |
| D: diagnostic copy hashes | PASS |
| Binary architecture | PASS, inspected files x64 |
| Main process readiness | PASS |
| BrowserWindow creation | PASS |
| Isolated runtime ACL baseline capture/restore | PASS, 152 records and identical SHA-256 |
| `ALL APPLICATION PACKAGES` RX validation | FAIL as a repair; native failure unchanged |
| GPU subprocess | FAIL, `0xC0000135` |
| Renderer subprocess/local HTML | FAIL, launch exit 49 |
| Native secure preload | NOT RUN; renderer never starts |
| Native navigation/settings | NOT RUN; renderer never starts |
| Typecheck | PASS |
| Lint | PASS |
| Unit tests | PASS, 26/26 |
| Integration/preservation | PASS, 7/7 |
| Desktop build | PASS |
| Android JavaScript export | PASS, 614 modules and 1.6 MB Hermes bundle |
| Source security scan | PASS within documented pattern scope |
| npm audit | FAIL, 15 high from two unpatched advisories |

## Modifications and protection status

Added D:-scoped environment helpers, extended the diagnostic fixture to accept a caller-specified D: profile root, created the project-owned byte-identical D: runtime copy, and added Stage 1.4 evidence. Application source, dependency manifests, lockfile, existing Electron runtime, existing profiles, original repositories, MongoDB, SQLite data, downloaded repositories and Stage 0–1.3 documentation remain unchanged.

No commit, push, deploy, SDK installation, global configuration, forced dependency change, security bypass or Stage 2 work occurred.

Stage 1.4 remains **BLOCKED** because the approved permission validation did not repair GPU/renderer launch, native preload/navigation/settings acceptance is not possible, the exact loader failure still requires a bounded ProcMon trace, and both high-severity advisories remain unpatched.
