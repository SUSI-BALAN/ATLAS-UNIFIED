# Dependency review — 2026-10-22

Dependencies are exact-pinned at the direct boundary and resolved in package-lock.json (648 package entries including the root/workspaces). Lifecycle scripts were disabled throughout installation and lockfile generation. The lockfile lists install scripts for esbuild 0.28.2 and optional fsevents 2.3.3; neither was executed. Electron 45 exposes a separate install-electron command. Its binary was not downloaded or launched. No TLS bypass, force install, audit fix or global install was used.

`npm audit --json` completed with exit 1: **15 high-severity affected package entries**, zero moderate/low/critical. These are propagated dependency findings from two underlying advisories, not 15 distinct vulnerabilities:

- braces <=3.0.3: stack-exhaustion denial of service with deeply nested patterns, GHSA-vfj7-8cjw-p6xm. Included through the Metro tooling chain.
- node-forge <=1.4.0: RSA signature verification accepts extra nested DigestAlgorithm elements, GHSA-86w9-cpqp-85rv. Included through Expo certificate tooling.

Registry queries returned braces 3.0.3 and node-forge 1.4.0 as their latest versions. No patched upgrade was available through these latest tags. npm's suggested Expo 44 downgrade is not compatible with the selected SDK 58 foundation and was not applied. Native/export tooling and distribution remain blocked pending a compatible advisory resolution and fresh audit. The raw report is npm-audit.json. No exploitability reduction is assumed merely because some affected paths are development tooling.

License metadata in the lockfile is an inventory aid only. Original source licensing and third-party redistribution notice verification remain OPEN. Source reuse has not occurred.
