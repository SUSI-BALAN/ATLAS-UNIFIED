# Foundation architecture

The monorepo is an independent implementation, with npm workspaces and private packages. No original repository code or Git history was copied. Stage 0 documentation supplies behavioral constraints, not source-reuse permission.

Electron main owns a fixed workspace-local `.local/desktop-development` profile. A secure `atlas://app/index.html` origin serves only the built entry document and hashed JS/CSS assets. The renderer can request app information and read/change an enum theme; it cannot name files, spawn processes, invoke arbitrary channels or contact a backend. Theme preferences use exclusive temporary files and replacement within the development profile. Invalid stored preferences fail closed instead of overwriting unknown data. Directory links are rejected at startup; hostile concurrent filesystem mutation is not claimed solved.

React implements Dashboard, Research/Vault availability pages, navigation and dark/light Settings. These pages report missing features explicitly. The app has no database, importer, Git invocation, source execution, cloud connection or local server. The research API placeholder implements no endpoints. The future ResearchClient interface is versioned through RepositoryIdentity schemaVersion 1 and a discriminated Result; authentication remains undecided.

Expo has a separate Android development package ID, no requested storage/camera/microphone permissions and backup disabled. It consumes platform-neutral contracts and design tokens. Its themes are session-only. Metro/JavaScript export is separate from an Android binary build. Full Git, SAF, safe archive extraction, persistence and sync are deferred.

The user-requested apps/api and packages/ui-tokens names supersede the suggested Stage 0 services/research-api and design-tokens names. Database initialization is deliberately deferred rather than creating an empty SQLite file and calling persistence complete.

Dependency selection: npm registry reported Expo 58.0.17; the Expo blank template specified React 19.3.0 and React Native 0.88.0. Electron 45.0.0 and Vite 8.3.5 were registry latest at selection. TypeScript 5.9.3 was selected within typescript-eslint 8.72.0's declared range (latest TypeScript 7 was outside it). Local runtime is Node 26.7.0; CI targets Node 24 and has not executed.

Official references consulted: [Electron security](https://www.electronjs.org/docs/latest/tutorial/security) and [Expo SDK reference](https://docs.expo.dev/versions/latest/). The selected implementation follows Electron's isolation, sandbox, sender validation and custom-origin guidance. Expo documentation does not constitute real-device acceptance.
