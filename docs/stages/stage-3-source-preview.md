# Stage 3 read-only source preview

Status: PARTIAL. Desktop implementation and automated checks are ready for native acceptance. Android preview remains unavailable.

## Scope

Desktop users can enter a relative file path (for example README.md) on a Vault record registered from a public GitHub URL. The preview requests text from the GitHub Contents API on the fixed API host. It uses the default branch and does not save or execute the response. GitLab, Codeberg, private repositories, directory browsing, cloning, downloads and offline source storage remain outside this increment.

The request rejects redirects, has a 15-second timeout and limits streamed data to 64 KiB. Paths are validated before requests. Binary and invalid UTF-8 responses are rejected. GitHub may rate-limit unauthenticated requests. The desktop renderer displays text through React.

Android keeps existing Vault functionality. Preview is disabled until a native transport can reliably enforce redirect and streaming limits. No mobile request is made by the preview operation.

## Verification

Automated tests cover input boundaries, fixed host, response limits, invalid text, registration ownership and preload exposure. Run npm run verify, npm run build:mobile, npm run security:scan and npm audit --audit-level=high.

The audit reports three moderate minimatch/Expo entries. The suggested forced fix would downgrade Expo to a breaking version. These findings remain tracked for dependency review.

## Native acceptance

On Windows, start the desktop app, register a public GitHub repository, open Preview GitHub file and load README.md. Confirm text appears. Try ../README.md and a nonexistent file and confirm an error. Confirm the Vault record remains after restart and can be deleted. Network access and GitHub rate limits can affect the live check.

On Android, confirm the existing Vault and settings still work and the preview limitation is displayed. Run the native build workflow. Stage 3 remains partial until native acceptance and the remaining agreed source browsing scope are reviewed.

## CI evidence

GitHub Actions run 53148330739 on commit 599a038b0d75d331246f3347da4da66493c0ceb9 passed foundation, native Windows restart and Android native compilation. These jobs do not establish interactive preview acceptance. Stage 3 remains PARTIAL.
