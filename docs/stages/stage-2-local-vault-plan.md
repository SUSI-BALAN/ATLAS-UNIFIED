# Stage 2 proposed plan: local Vault

Status: PROPOSED. Implementation waits for Stage 1 acceptance in the Stage 1.5 report. This plan does not authorize a release or migration of existing repositories.

## Scope

Build a small local metadata vault for Windows and Android. Store user-created records with an ID, title, optional description and timestamps. This stage does not clone repositories, execute source code, access arbitrary folders, connect accounts or synchronize devices.

## Design and security

1. Define versioned portable record schemas and a repository interface in the shared packages. Validate input at each platform boundary.
2. Evaluate the existing stack's supported SQLite options for Electron and Expo. Review license, native build compatibility, maintenance and current audits before choosing dependencies. Keep storage adapters platform specific.
3. Use a new app-owned development database on each platform. Never open or migrate existing Atlas/Nexus databases. Use transactions and versioned migrations with explicit failure handling.
4. Expose only fixed validated desktop IPC operations. Keep database paths and queries in the Electron main process. Use parameterized queries. Keep Android access inside the application sandbox.
5. Add list, create, edit and delete flows with clear errors and confirmation for deletion. Show local-only status and preserve existing navigation and themes.

## Acceptance

- Test schema validation, duplicate IDs, empty titles, persistence across restart, migration from an older fixture and rollback on failure.
- Test platform adapters against disposable databases. Verify desktop IPC rejects invalid senders and payloads.
- Run typecheck, lint, Vitest, desktop build and preload tests, Android native build and dependency audits. Document remaining findings.
- Exercise create, edit, delete and restart on Windows and Android. Check offline launch and keyboard/accessibility behavior. Record actual results and any failures.
- Update the stage report with evidence and keep the next stage gated until criteria pass.

## Dependencies

Stage 1 native acceptance and the recorded security disposition must be reviewed first. Repository import, online Research, backend, authentication and sync are later stages.
