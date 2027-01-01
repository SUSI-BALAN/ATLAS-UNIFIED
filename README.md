# ATLAS UNIFIED

Independent Stage 1 foundation for Windows Electron and Android Expo. **Current acceptance: PARTIAL.** The [Stage 1.5 security recovery report](docs/stages/stage-1.5-security-recovery.md) records zero critical and high dependency entries in the proposed lockfile, with three moderate entries still open. Portable checks, the owner-reported Windows native smoke, hosted Windows restart/theme persistence and native Android debug compilation pass on this branch. Owner manual restart and Android emulator and real-device acceptance remain pending. Earlier stage reports remain as historical evidence.

## Workspace

- `apps/desktop`: bundled React shell; Electron sandbox and narrow typed preload.
- `apps/mobile`: Android Expo shell with Dashboard and session-only theme settings.
- `apps/api`: reserved backend boundary, no running service.
- `packages/{contracts,validation,security,ui-tokens}`: portable shared modules.
- `docs`: architecture, security, evidence and acceptance gates.

## Development

Use Node 24.3 or newer within the supported engine range and npm 11.11.0, then:

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run verify
npm.cmd run build:mobile
npm.cmd run security:scan
```

Lifecycle scripts are disabled in `.npmrc`. The Electron runtime download is intentionally not automatic. Review the pinned `node_modules/electron/install.js` before executing it with a workspace-local `electron_config_cache`; do not disable certificate verification. Then `npm.cmd run desktop` builds and launches the desktop. `npm.cmd run mobile` starts Expo on localhost for development. Neither command publishes anything.

`npm.cmd run test:desktop:smoke` requires a built app and installed Electron runtime. It uses the separate development profile and temporarily exercises theme preferences, restoring the starting theme on success. The owner reported a Windows smoke PASS on the Stage 1.5 dependency update. A separate Windows CI job passed automated restart/theme persistence in a disposable profile. Manual acceptance of the owner's profile remains to be verified.

`npm.cmd run test:desktop:restart` checks theme persistence across separate Windows Electron processes using a disposable copy of the built app. It does not open the regular development profile. Build the desktop and install the pinned Electron runtime before running it.

`node --test tests/portable.test.mjs` runs dependency-free security and preservation checks while the local audit pack is present. CI runs the Vitest suite because the preserved audit pack is deliberately excluded from future Git staging.

See [Stage 1 report](docs/stages/stage-1-completion.md), [architecture](docs/architecture/foundation.md), [security](docs/security/foundation.md) and [acceptance procedure](docs/testing/acceptance.md).

For the next hands-on Android gate, follow the [Windows emulator checklist](docs/testing/android-emulator-stage-1.md). Android native compilation passes in CI, but emulator and real-device behavior and offline launch have not been accepted yet.

The historical Stage 1 work began without a Git repository; this project is now tracked on GitHub. Do not stage the Stage 0 ZIP/pack, local storage or environment files. Source reuse from Atlas/Nexus and public distribution remain gated.
