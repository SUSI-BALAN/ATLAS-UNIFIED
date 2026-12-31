# Stage 1 implementation plan

The initial workspace contained only the preserved Stage 0 ZIP and extracted pack. All eight Markdown documents and SOURCE_BASELINES.json were reviewed. No Git repository or ancestor repository exists. No applicable AGENTS.md was found. The user's current authorization permits independent local scaffolding; it does not permit remote creation, source transplantation or publication.

1. Preserve Stage 0 with SHA256 inventory; use original implementation only.
2. Establish npm workspaces, pure contracts/validation/security/tokens, and a reserved API boundary.
3. Build a local-only Electron shell with sandboxed preload, exact sender validation, restrictive CSP and isolated development profile.
4. Prepare Expo Android UI with explicit unavailable capability states.
5. Lock dependencies with lifecycle scripts disabled; review necessary binary installers separately.
6. Run typecheck, lint, security/unit tests, desktop build and Android JS export; attempt native verification only where supported.
7. Record exact results and open gates; stop before Stage 2.

Tool audit: Git 2.49.0.windows.1, Node 26.7.0, npm 11.11.0, Java/Javac 24.0.1, VS Code and ADB on PATH. Android SDK, sdkmanager and Gradle absent; ANDROID_HOME/ANDROID_SDK_ROOT unset. Node 24 remains the CI baseline candidate; local Node 26 evidence is recorded separately. No global tools/configuration will be changed.

Architecture paths follow the current request: apps/api replaces Stage 0's proposed services/research-api; packages/ui-tokens replaces design-tokens. No database or source downloader is implemented in Stage 1.
