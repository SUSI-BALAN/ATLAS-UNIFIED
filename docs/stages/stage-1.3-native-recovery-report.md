# Stage 1.3 native recovery report

**Final status: BLOCKED — 2026-10-22.** Electron's browser process starts and can reach readiness and construct a native `BrowserWindow`, but the first renderer subprocess cannot launch. The failure also occurs in a minimal disposable fixture, before ATLAS renderer or preload code executes. No safe application repair is supported by the evidence. The two dependency advisories remain unresolved release blockers. Stage 2 was not started.

## Exact boundary and root-cause analysis

The authoritative minimal fixture is `scripts/stage-1.3-native-fixture.cjs`, with `stage-1.3-fixture.html` and `stage-1.3-preload.cjs`. It uses a new `.local/stage-1.3/cjs-<phase>-<pid>` userData, sessionData and log tree for every invocation. It never opens Nexus SQLite or an existing application profile.

Environment and command:

- Working directory: `D:\newl\ATLAS UNIFIED`
- Binary: `D:\newl\ATLAS UNIFIED\node_modules\electron\dist\electron.exe`
- Electron: 45.0.0, Windows x64 archive and checksum previously verified
- Node wrapper command: `node node_modules/electron/cli.js scripts/stage-1.3-native-fixture.cjs <phase>`
- Windows: Windows 11/24H2 kernel build 26100.8875 x64. The legacy registry product-name field says Windows 10, while the kernel API reports Windows 11; build 26100 is the useful identity.
- Definitive run interval: 2026-10-22 12:37:08.237Z through 12:37:09.725Z

Ordered results:

| Phase | Exit | Boundary reached |
|---|---:|---|
| Electron executable `--version` | 0 | `v45.0.0` |
| CommonJS main readiness | 0 | `will-finish-launching`, `ready`, and `app.whenReady()` all reached |
| Native BrowserWindow | 0 | Window constructed with sandbox true, context isolation true, Node integration false, web security true |
| Local static HTML renderer | 1 | `did-start-loading`, then subprocess launch failure; HTML never completed |
| Restrictive sandboxed preload | 1 | Same renderer launch failure; no preload result or preload error event |
| Built ATLAS application | 1 | Same GPU/renderer failure and `ERR_FAILED (-2)` for `atlas://app/index.html` |

In the minimal renderer run, PID 9060 reached `app-ready` at 12:37:09.038Z, created the BrowserWindow at 12:37:09.083Z and began renderer loading at 12:37:09.091Z. The GPU subprocess then exited `-1073741515`, Chromium reported renderer `launch-failed` exit 49, and `loadFile` rejected with `ERR_FAILED (-2)`. Signed-to-unsigned conversion maps `-1073741515` to Windows status **0xC0000135 (`STATUS_DLL_NOT_FOUND`)**. Disabling GPU for one bounded diagnostic run did not change the GPU or renderer launch failure. It was not adopted as a fix.

This establishes the first real failure at **Chromium child-process launch**, before local HTML, preload, custom protocol, CSP, IPC, navigation or settings logic can run. Because the same failure occurs with an isolated profile and minimal HTML, the earlier cache-sharing warning is not the root cause. The ATLAS `atlas://` protocol and renderer bundle are also excluded as the first cause.

The leading cause is a Windows child-process loader/environment failure: a required DLL is unavailable to the sandboxed GPU/renderer child or child-process creation is constrained in this execution environment. The exact DLL is **not identified**, so GPU driver, security software, sandbox-token visibility and runtime dependency attribution remain hypotheses. Electron has read/execute permission; the file has no Zone.Identifier alternate stream; current Microsoft VC runtime DLLs are present; the main binary loads and reaches readiness. GPU inventory and Windows security product state were not readable from this execution context. No ACL, antivirus, execution-policy or sandbox change was made.

Windows Application and Windows Error Reporting queries found no `electron.exe` Application Error/WER entry in the six-hour window and no matching `Report.wer` in the two-day WER locations. Therefore there is no event-log faulting module or exception record to report. The child exit recorded by Electron is the only concrete native exception code. Evidence is in `docs/testing/stage-1.3/windows-crash-evidence.log` and the `cjs-fixture-*.log` files.

Electron logging used documented command-line switches (`enable-logging`, `log-file`, `log-level`) directed into each isolated fixture log directory. Lifecycle JSON captures exact boundaries and `child-process-gone` details. Evidence files contain no tokens. Account names and SIDs from the ACL check were replaced with a redacted result in `electron-acl.log`.

## Fixes implemented

No product/runtime fix was applied because no change to ATLAS code can repair the proven minimal child-process loader failure. The only additions are the bounded diagnostic fixture, its static HTML and restricted preload, this report and Stage 1.3 evidence. A temporary ESM control fixture was discarded after showing an entry-format-specific readiness stall; ATLAS's built main and the authoritative fixture both use CommonJS.

The existing Electron profile, CSP, sandbox, context isolation, certificate verification and IPC checks remain unchanged. No downgrade, forced dependency update, DLL replacement, system setting change or security exception was attempted.

## Electron 45 compatibility and security configuration

[Electron's official 45 breaking-change documentation](https://www.electronjs.org/docs/latest/breaking-changes) removes the `events`, `timers` and `url` shims plus `Buffer`, `setImmediate` and `clearImmediate` from sandboxed preload scripts. The built ATLAS preload requires only `electron`, exposes a frozen three-method bridge, and contains none of the removed shims or globals. It is compatible by source/bundle inspection, and the compiled-preload integration test passes. Native execution remains unverified because the renderer cannot launch.

The application retains:

- `app.enableSandbox()` and `sandbox: true`
- `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`
- fixed preload bridge methods only: `getInfo`, `getTheme`, `setTheme`
- schema validation for settings and sender/frame/origin validation for IPC
- deny-by-default permissions, popup denial and navigation blocking
- restrictive CSP with no network connections

Electron 45 also statically links ANGLE; absent `libEGL.dll`/`libGLESv2.dll` files in this distribution are expected and are not evidence of corruption. The official release page documents the Windows renderer launch-failure reporting used here: https://releases.electronjs.org/release/v45.0.0.

## Security advisory disposition

Fresh npm metadata still reports braces 3.0.3 and node-forge 1.4.0 as their latest releases. Fresh `npm audit` returns 15 high affected entries, zero critical/moderate/low. No compatible fix has appeared.

### GHSA-vfj7-8cjw-p6xm — braces, high

- Vulnerable implementation: `braces@3.0.3`, affected through `micromatch@4.0.8 -> metro-file-map@0.87.1`, propagating across the Expo/Metro/React Native audit graph.
- Classification: installed under the production dependency graph, but observed use is Metro file discovery/build tooling. No `braces` or `micromatch` code appears in the generated desktop main/preload/renderer or Android JavaScript export.
- Exploit prerequisite: attacker-controlled, deeply nested brace/glob patterns must reach the vulnerable parser, causing stack exhaustion/denial of service.
- Exposure: ATLAS has no application API accepting glob/brace patterns. Repository/build configuration remains an input to trusted build tooling, so malicious repository/config content is still a build-agent risk.
- Mitigation: treat repository and Metro configuration as trusted build input; do not feed user-supplied patterns into Metro/micromatch; keep builds bounded and isolated. Existing source and output searches confirm no application route and no shipped bundle match.
- Decision: unresolved. GitHub lists no patched version: https://github.com/advisories/GHSA-vfj7-8cjw-p6xm. Release remains blocked rather than suppressing the advisory.

### GHSA-86w9-cpqp-85rv — node-forge, high

- Vulnerable implementation: `node-forge@1.4.0`, reached from `expo -> @expo/cli` directly and through `@expo/code-signing-certificates@0.0.7`.
- Classification: installed in the production dependency graph because Expo is direct, but the affected use is Expo CLI/code-signing build tooling. It is absent from the generated desktop artifacts and Android JavaScript export.
- Exploit prerequisite: an attacker must supply a malicious RSA PKCS#1 v1.5 signature structure to affected node-forge verification, which may accept extra nested DigestAlgorithm elements.
- Exposure: ATLAS application source exposes no certificate/signature-verification operation. Exposure remains when affected Expo tooling is asked to validate untrusted signed artifacts or certificates.
- Mitigation: do not use this affected path as the sole authenticity decision for releases; retain independent official-source hashes/signatures and trusted inputs. This mitigates workflow risk but does not patch verification.
- Decision: unresolved. GitHub lists no patched version: https://github.com/advisories/GHSA-86w9-cpqp-85rv. Release remains blocked.

npm's proposed Expo 44.0.6 and React Native 0.72.17 changes are incompatible major downgrades from Expo 58 / React Native 0.88. Boolean parent `fixAvailable` fields do not prove a patched compatible leaf. No override, forced audit fix or advisory suppression was used.

## Regression results

| Check | Result | Evidence |
|---|---|---|
| Typecheck | PASS | `stage-1.3/typecheck.log` |
| Lint | PASS after diagnostic preload lint annotation | `stage-1.3/lint-final.log` |
| Unit/security/schema tests | PASS, 26/26 | `stage-1.3/unit.log` |
| Integration/preservation | PASS, 7/7 | `stage-1.3/integration.log` |
| Desktop build | PASS | `stage-1.3/desktop-build.log` |
| Android JavaScript export | PASS, 614 modules, 1.6 MB Hermes bundle | `stage-1.3/mobile-export.log` |
| Source security scan | PASS within documented pattern scope | `stage-1.3/security-scan.log` |
| Dependency audit | FAIL, 15 high | `stage-1.3/npm-audit.json` |
| Electron executable/readiness/BrowserWindow | PASS | `stage-1.3/cjs-fixture-ready.log`, `cjs-fixture-window.log` |
| Minimal renderer/preload | FAIL at child-process launch | `stage-1.3/cjs-fixture-renderer.log`, `cjs-fixture-preload.log` |
| ATLAS native startup | FAIL at same boundary | `stage-1.3/atlas-native.log` |
| Native preload/navigation/settings acceptance | NOT RUN past boundary | Renderer never initializes |
| Stage 0 data-preservation checks | PASS | `stage-1.3/integration.log` |

The initial Stage 1.3 lint run failed only because the diagnostic CommonJS fixture and preload use Electron's required CommonJS loaders; scoped explanatory ESLint annotations corrected the diagnostic files without changing application behavior. Final lint passes.

Package manifest and lockfile hashes remain `0af37b16d7bbe941125eb054c2711c706c492357550ba642e3d4de60628db320` and `b6d91987e8c4f8d2fce00683103b008f05eef476d5e28856a6e5c5f5b1017313`. D: ended with about 16.5 GiB free. No existing project/profile data was deleted.

## Remaining blockers and stop decision

Native acceptance cannot proceed until the missing child-process DLL or execution restriction is identified in a normal owner desktop context. The next evidence should be a Windows loader trace or Microsoft Process Monitor capture filtered to the verified `electron.exe`, focusing on the renderer/GPU child at process creation and `NAME NOT FOUND` DLL loads. It must use a fresh disposable profile and retain all Electron security settings. If security software records the block, use its read-only event/history evidence; do not add an exclusion without a separate owner decision.

Computer-use initialization instructions were inspected for GUI acceptance, but its required `node_repl` control surface was not available in this session. Terminal-native processes still established the boundary; interactive visual acceptance remains NOT RUN.

Both security advisories also remain open with no compatible patched release. These independent native and dependency gates make the final Stage 1.3 result **BLOCKED**.

Original repositories, production MongoDB, Nexus SQLite, user repositories, protected files and Stage 0 documentation were not modified. No commit, push, deploy, migration, SDK install or Stage 2 work occurred.
