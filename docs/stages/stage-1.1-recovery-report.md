# Stage 1.1 recovery and security remediation

**Current decision: PARTIAL. Stage 1.1 is not complete.** On continuation, D: capacity recovered and the dependency environment, desktop build, Android JavaScript export and automated source/preload checks passed. Security acceptance remains blocked by 15 high-severity affected entries. Windows startup and Android native compilation remain NOT RUN. Stage 2 was not started.

## Continuation results — 2026-10-22

This section supersedes the initial blocked snapshot below; earlier findings are retained as history.

At continuation, C: had 32,173,191,168 bytes available and D: had **15,696,556,032 bytes (14.62 GiB)** available. No cleanup or relocation was performed by the agent. Dependencies were installed in the existing workspace with project-local npm cache, process-scoped `.local/tmp`, and lifecycle scripts disabled.

The first `npm.cmd ci --ignore-scripts` completed but warned of an invalid/damaged lockfile. Inspection found a phantom `node_modules/react-native` entry containing only `peer: true`, without version, integrity or resolved location. `npm install --package-lock-only --ignore-scripts --no-audit` left it unchanged. The exact pre-repair lockfile is preserved in `resume/package-lock-before.json`. Removed only that malformed entry; the real locked React Native 0.88.0 package remains under apps/mobile. No resolved package version was changed. A subsequent clean `npm ci --ignore-scripts --no-audit` installed 579 packages with exit 0 and **no damaged-lockfile warning**. One intermediate repair command failed due to shell quoting before making any edit; its accompanying install still used the old lockfile. The final clean-install log is authoritative.

### Current verification

| Command/check | Result and evidence under docs/testing/stage-1.1/resume |
|---|---|
| `npm.cmd ci --ignore-scripts --no-audit` | PASS, exit 0, `final-clean-install.log` |
| `npm.cmd run verify` | PASS, exit 0, `final-verify.log` |
| TypeScript / ESLint | PASS within verify |
| Vitest unit/security/schema tests | PASS, 26 tests |
| Desktop production build | PASS, renderer plus main/preload CJS artifacts |
| `npm.cmd run test:preload` | PASS, built-preload integration test; part of verify/CI |
| `node --test tests/preload.integration.test.mjs tests/portable.test.mjs` | PASS, 7 tests including six portable checks; `integration-portable.log` |
| `npm.cmd run build:mobile` | PASS, Android Hermes JavaScript export, 614 modules, 1.6 MB bundle; `mobile-export.log` |
| `npm.cmd run security:scan` | PASS within limited pattern scope; `source-scan.log` |
| `npm.cmd audit --json --fetch-timeout=15000 --fetch-retries=0` | FAIL security gate, exit 1, still 15 high affected entries; `npm-audit.json` |
| `node node_modules/electron/install.js` | Attempted after installer review; stalled at a zero-byte runtime ZIP, interrupted; no runtime installed |
| `curl.exe -I -L --max-time 20` against official Electron 45 Windows ZIP | FAIL, exit 35, Schannel SEC_E_NO_CREDENTIALS; `electron-network.log` |
| `npm.cmd run test:desktop:smoke` | NOT RUN: actual Electron runtime unavailable |
| Android Gradle/native/device acceptance | NOT RUN: Android SDK/toolchain unavailable |
| Git status/whitespace | Still unavailable: not a Git repository |

The compiled preload test executes the actual bundled preload against a restricted Electron stub, verifies only getInfo/getTheme/setTheme are exposed, checks the frozen API and exact IPC dispatch, and rejects extra module imports. It is not native sandbox enforcement evidence. `scripts/native-smoke.mjs` is prepared for a later actual Electron run; it checks startup, renderer, security preferences, Settings navigation and theme validation using only the isolated development profile. It has not executed.

Electron's reviewed installer uses bundled checksums and @electron/get, with extraction confined to its node_modules directory; the explicit download used `.local/electron-cache`. No TLS, checksum, sandbox or permission checks were disabled. The Schannel result belongs to the separate curl diagnostic and does not prove the stalled Node downloader's root cause. The interrupted zero-byte temporary artifact was left untouched. Lifecycle scripts remained disabled; esbuild worked through its platform package without globally enabling scripts. Metro emitted NO_COLOR/FORCE_COLOR precedence warnings, but export exited successfully.

### Remaining security decision

Fresh registry queries still return braces 3.0.3 and node-forge 1.4.0, both within the affected ranges documented below. No patched dependency version, override, force fix, major downgrade or risk acceptance was applied. All 15 high findings remain OPEN. Working builds do not meet the user's Stage 1.1 completion criterion while this required security gate fails.

### Current changed files and preservation

- Modified `package-lock.json`: removed only the malformed unresolved peer placeholder, preserving all real resolved versions.
- Modified `package.json`: added test:preload and test:desktop:smoke; verify now includes the compiled-preload check.
- Modified `.github/workflows/foundation.yml`: documents the added automated preload gate.
- Added `tests/preload.integration.test.mjs` and `scripts/native-smoke.mjs`.
- Updated this report and README; added continuation evidence and artifact hashes under `docs/testing/stage-1.1/resume/`.
- Generated project node_modules, caches, temporary files and desktop/mobile bundles. No user-data cleanup was performed.

Stage 0 preservation tests passed again. Original app implementation files, workspace manifests and `.npmrc` were not changed. Production MongoDB, original repositories, Nexus SQLite and completed downloads were not accessed. No commit, push, deployment, migration or Stage 2 work occurred. `final-state.json` records artifact hashes and available D: capacity after verification (15,178,792,960 bytes). Its baseline comparison was captured before the final README/report documentation update.

## Initial blocked snapshot (historical)

## Initial evidence and installation root cause

Reviewed Stage 1 completion, manifests, lockfile, npm configuration, prior audit, build/security scripts, tests, workflow and preload source. The previous recorded command `npm install --ignore-scripts` failed with **ENOSPC during dependency extraction**. The prior terminal evidence also showed secondary EPERM/ENOTEMPTY cleanup warnings. There is no evidence of a failed package lifecycle script: lifecycle execution was disabled.

The original `.npm-cache/_logs/2026-10-22T07_09_25_014Z-debug-0.log` is no longer present. Therefore its exact bytes cannot be revalidated today. The ENOSPC diagnosis is supported by the Stage 1 report and prior session terminal output, and current low D: capacity is independently confirmed. The particular failed package/write path, historical peak usage and reason that log disappeared are not confirmed. npm log rotation is plausible, not proven. Do not reinterpret the earlier default C: npm-cache EPERM as the final install failure: the install used the project cache on D:.

Current `node_modules` contains only five regular files totaling 302,040 bytes, and required tool executables are absent. No installed package version is inferred from this incomplete directory; vulnerability versions below are **locked** versions.

## Disk and storage investigation

Initial `node:fs.statfsSync` measurements:

| Location | Available bytes | Approximate available |
|---|---:|---:|
| C: | 31,694,323,712 | 29.52 GiB |
| D: / project workspace | 448,983,040 | 428.18 MiB |

Project-owned generated data, measured without following links:

| Directory | Regular-file bytes | Classification |
|---|---:|---|
| `.npm-cache` | 635,417,029 | Re-downloadable cache and diagnostic logs; deletion requires approval |
| `node_modules` | 302,040 | Incomplete generated dependencies; deletion/replacement deferred |
| Workspace app node_modules | Absent | No recovery value |
| Desktop/mobile dist, desktop dist-electron | Absent | No build artifacts to reclaim |
| `.local` | Absent | No development profile exists |

These are logical file sizes, not NTFS allocated-space measurements. Later measurements may differ due to small audit/cache writes. Effective npm cache is `D:\newl\ATLAS UNIFIED\.npm-cache`; `ignore-scripts=true`. TEMP and TMP point to `%LOCALAPPDATA%\Temp` on C:. The former default npm cache location is `%LOCALAPPDATA%\npm-cache`; it was not scanned or changed. No global npm setting was changed.

Even hypothetical removal of the measured project cache and dependencies would yield only about 1.01 GiB free. **No files were deleted.** Source/configuration, lockfile, Stage 0 ZIP and extracted pack, existing evidence, credentials, databases and repositories are protected. Cache logs may be useful evidence and should be retained before any later approved cache cleanup.

Planning estimate, not measured build consumption: budget approximately 2–4 GiB for dependency extraction/cache growth, 0.5–1 GiB for an Electron download/extraction, and 1–2 GiB for Metro/build temporary files and outputs. Require a conservative **8 GiB free working-space target** before retrying the complete workflow. Exact peak usage remains unmeasured. Android SDK/Gradle/emulator provisioning is additional and excluded from this budget.

Non-destructive recommendation: the owner can make sufficient D: capacity available, or authorize a new isolated project workspace on C:, whose observed capacity appears adequate for JavaScript/desktop tooling. Do not relocate the existing workspace or point node_modules at unrelated locations automatically. Changing only the npm cache to C: would leave package extraction on the nearly full D: volume. Once adequate capacity exists, use workspace-local `.npm-cache` and `.local/tmp` on that volume, with process-scoped TEMP/TMP; no such environment change or directory relocation was performed now.

## Vulnerability investigation

Fresh full `npm audit --json --fetch-timeout=15000 --fetch-retries=0` returned exit 1 with **15 high, 0 critical, 0 moderate and 0 low** affected entries. These propagate from two underlying advisories:

- **B:** [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm), CVE-2026-93687. braces <=3.0.3; nested brace parsing can exhaust the stack and terminate a process. Published patched version: none. Current registry latest: 3.0.3.
- **F:** [GHSA-86w9-cpqp-85rv](https://github.com/advisories/GHSA-86w9-cpqp-85rv), CVE-2026-85393. node-forge <=1.4.0; RSA signature verification accepts malformed nested algorithm structures. Published patched version: none. Current registry latest: 1.4.0.

The advisory pages were checked live. Risk disposition: **OPEN, not accepted**. For B, avoid untrusted glob patterns and repository-controlled build configuration, but this is not a demonstrated fix. For F, do not rely on the affected tooling for signature authenticity or signed distribution. Runtime reachability and bundle inclusion have not been proven because no build exists.

| Affected package | Locked version | Direct/transitive | Finding path |
|---|---|---|---|
| @expo/cli | 58.1.14 | Transitive | B and F through Metro/certificates |
| @expo/code-signing-certificates | 0.0.7 | Transitive | F |
| @expo/metro | 58.0.0 | Transitive | B |
| @expo/metro-config | 58.0.16 | Transitive | B |
| @react-native/community-cli-plugin | 0.88.0 | Transitive | B |
| @react-native/virtualized-lists | 0.88.0 | Transitive | B propagated through react-native |
| braces | 3.0.3 | Transitive | B, actual vulnerable implementation |
| expo | 58.0.17 | Direct mobile dependency | B and F |
| metro | 0.87.1 | Transitive | B |
| metro-config | 0.87.1 | Transitive | B |
| metro-file-map | 0.87.1 | Transitive | B through micromatch |
| metro-transform-worker | 0.87.1 | Transitive | B |
| micromatch | 4.0.8 | Transitive | B through braces |
| node-forge | 1.4.0 | Transitive | F, actual vulnerable implementation |
| react-native | 0.88.0 | Direct mobile dependency | B |

Exact propagated affected ranges, installed-manifest presence, package paths and npm fix suggestions are retained in [inspection.json](../testing/stage-1.1/inspection.json) and [vulnerability-table.md](../testing/stage-1.1/vulnerability-table.md). Parent-package ranges are audit propagation ranges, not independent new advisories.

**Production versus development:** none of these 15 lock entries is marked dev-only. Expo and React Native are direct mobile production dependencies, bringing CLI/Metro/certificate tooling into the production dependency graph. Much of the vulnerable functionality serves development/build tooling, but that does not justify reclassifying it as excluded production code. Root Electron, Vite, TypeScript, ESLint and Vitest are devDependencies and are not named in these 15 findings. That is not proof that packaged Electron or rendered applications are secure. No successful bundle analysis exists.

## Compatibility and dependency changes

**Applied dependency updates: none.** All original manifests and package-lock.json are unchanged. The lockfile is version 3; every workspace/root dependency declaration and package version matches its lock entry. This structural check does not replace npm ci or peer-resolution/build validation.

Expo SDK 58 pins this foundation to React 19.3.0 / React Native 0.88.0. Registry metadata confirms React Native requires React ^19.3.0; its @types/react peer accepts the selected 19.3.0. Node 26.7.0 satisfies the queried Expo/React Native engine ranges and Electron 45's >=22.12 requirement. For CI Node 24, select at least 24.3 for Expo/React Native. These declarations do not prove runtime compatibility. Pure shared packages do not introduce Electron/Node imports into mobile code.

Audit suggestions include Expo **44.0.6** and React Native **0.72.17**, major downgrades incompatible with the selected SDK/runtime pair. Generic `fixAvailable: true` on some transitive parents is not evidence of a compatible patch for B or F. No forced fix, major change, override, legacy-peer-deps bypass or speculative vendored patch was applied.

Minimal update recommendation: wait for compatible patched braces/node-forge versions or supported same-SDK dependency releases that remove those paths; update only the necessary parent/lock resolution and test clean installation, schema/security suite, desktop build and Android export before accepting it. There is presently **no tested minimal security update to recommend as a completed repair**.

## Commands and results

| Command/check | Result |
|---|---|
| `node scripts/recovery-inspect.mjs` | PASS: manifest/lock structural consistency; records disk, dependency and policy evidence |
| `node --test tests/portable.test.mjs` | PASS: 6 tests, 0 failed, including Stage 0 hashes |
| `npm.cmd run security:scan` | PASS within its limited application-source pattern scope |
| `node --check scripts/recovery-inspect.mjs` | PASS: syntax only |
| `node --check scripts/build-electron.mjs` | PASS: syntax only, not build execution |
| `node --check scripts/security-scan.mjs` | PASS: syntax only |
| Initial unbounded audit refresh | Interrupted after stalling; no result accepted |
| `npm.cmd audit --json --fetch-timeout=15000 --fetch-retries=0` | FAIL security gate: exit 1, 15 high findings |
| `npm.cmd audit --omit=dev --json --fetch-timeout=15000 --fetch-retries=0` | First attempt timed out; bounded retry completed with exit 1 and the same 15 high entries |
| `npm.cmd view braces version --fetch-timeout=10000 --fetch-retries=0` | PASS query: 3.0.3, still affected |
| Equivalent node-forge version query | PASS query: 1.4.0, still affected |
| Registry metadata queries for pinned Expo, React Native and Electron | PASS query: engine/peer metadata examined; not a build |
| `npm.cmd ci --ignore-scripts` | NOT RUN: disk capacity gate blocks replacement/extraction |
| `npm.cmd run typecheck` / `npm.cmd run lint` | NOT RUN: confirmed required executables absent |
| `npm.cmd test` | NOT RUN: Vitest absent; schema/security suite remains unexecuted |
| Integration tests | NOT RUN: no distinct integration-test script or runtime suite is currently defined |
| `npm.cmd run build` / `npm.cmd run build:mobile` | NOT RUN: Vite/Expo absent and installation blocked |
| Electron preload | Source reviewed: three fixed invoke channels, no generic API; compiled/runtime validation NOT RUN |
| `git status --short` / `git diff --check` | Unavailable: workspace is not a Git repository; no Git repo initialized |

Lifecycle policy remains `ignore-scripts=true`. Lockfile marks esbuild 0.28.2 and optional fsevents 2.3.3 as having install scripts; no scripts executed. Electron 45 uses an explicit install-electron command. Its installer source/runtime is not installed and was not executed. No new installation warnings or failed package scripts exist in this phase because installation was deliberately not attempted.

## Native acceptance

Windows Electron startup **NOT RUN**: electron.exe and renderer/preload bundles are absent. Android compile/device/Expo Go **NOT RUN**: SDK default location absent, sdkmanager/Gradle absent, Android environment variables unset; Java and ADB alone are insufficient. JavaScript success would not establish native acceptance. Hosted CI remains NOT RUN.

## Changed files and preservation

Added `scripts/recovery-inspect.mjs`, this report, and evidence under `docs/testing/stage-1.1/` (inspection JSON, full and production audit attempts, stderr logs, table, portable-test/source-scan logs, template query and preservation comparison). npm metadata/audit queries also updated project-local cache/log files. No application source, manifest, lockfile, npm policy or original Stage 1 report was edited.

All **51 files** listed in the prior foundation hash inventory remained byte-identical when checked; `preservation.json` records the comparison. All 10 Stage 0 pack/ZIP hashes passed again. No original Atlas/ATLAS-NEXUS repository, MongoDB, Nexus SQLite, completed download, unrelated application or VM was accessed or modified. Those external data stores were not independently hashed; the claim is non-access, not an unperformed backup audit.

No cleanup, global configuration change, move, Git reset/clean/init/commit/push, migration, deployment or publication occurred. Recovery remains blocked until safe disk capacity and an approved security resolution permit a working dependency environment and all required automated gates to pass.
