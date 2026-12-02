# Phase 1A — Toolchain Audit

| Field | Value |
|---|---|
| Document ID | P1A-01 |
| Version | 1.0 — Phase 1A |
| Date | 2026-12-02 |
| Status | Audit complete; remediation requires owner approval |
| Scope | Android 13 / ARM64 / Termux development and build toolchain |
| Evidence basis | Direct commands and runtime probes on 2026-12-02; `toolbox/package.json`, `toolbox/package-lock.json`, installed package metadata |
| Related | `BUILD_COMPATIBILITY.md`, `BROWSER_CAPABILITY_AUDIT.md`, `FOUNDATION_REMEDIATION_PLAN.md`, `../CAPABILITY_MATRIX.md` |

> **Post-audit status (2026-12-02):** this is the historical Phase 1A audit of the pre-remediation
> workspace. Phase 1 was subsequently authorised and implemented. Current evidence is in
> `PHASE_1_IMPLEMENTATION_REPORT.md` and `BUILD_AND_CI_RUNBOOK.md`. Statements below about the
> workspace having no Git repository, no TypeScript parser or no working TypeScript compiler
> describe the pre-Phase 1 state and are superseded.

> **Evidence rule:** a package being installed is not evidence that its workload runs. Every
> “works” or “fails” statement below was exercised in this environment unless it is explicitly
> labelled as untested or inherited from prior Phase 0 evidence.

---

## 1. Scope and constraints

This audit answers one question: **can the proposed stack be built, type-checked, tested and
operated from this Android device, and what must change before Phase 1 implementation?**

Constraints applied during the audit:

- No packages installed or removed.
- TypeScript was not downgraded or replaced.
- `toolbox/package.json` and `toolbox/package-lock.json` were not rewritten.
- No application code or project configuration was created.
- No secrets were read, printed or stored.
- The four Phase 1A documents are the only new project files.

The workspace contains only documentation and a dependency sandbox. `toolbox/` is **not** the
application: it mixes runtime libraries (Next, React, Tailwind, Three) with research and audit
tools (Crawlee, Stagehand, Lighthouse, Linkinator). Build probes were therefore run in temporary
fixtures under `/data/data/com.termux/files/usr/tmp/opencode/` using the installed `node_modules`.
They do not modify the project.

---

## 2. Environment snapshot

| Resource | Observed value | Implication |
|---|---|---|
| OS | Android 13, kernel 4.19.191+, aarch64 | Native packages must ship Android ARM64 binaries |
| ABI | `arm64-v8a` | `android-arm64` is the required native target |
| Node.js | `v24.22.3` | Modern runtime; ESM, fetch, crypto and `node:sqlite` available |
| npm | `12.2.3` | Lockfile v3; installs are possible but were not performed |
| Python | `3.14.10` (venv) | AI/browser Python packages import; native-wheel fragility remains |
| Git | `2.56.1` | Available; the workspace is **not** a Git repository |
| Chromium | `158.0.8127.88` | Binary is `chromium-browser`, not `chromium` |
| Memory | 7.3 GiB total, ~2.9 GiB available | Builds and one Chromium are feasible; parallel browsers are constrained |
| Disk | 108 GB total, approximately 47–48 GB free (56–57% used) | Adequate for development; not a production backup plan |
| Shared storage | `~/storage/shared` absent | Off-device backup path is not currently enabled |
| Secrets | No `.env` files and no key patterns found in project text files | No credential exposure found in scope |

Commands used:

```bash
uname -a
node --version
npm --version
python3 --version
git --version
chromium-browser --version
getprop ro.product.cpu.abi
getprop ro.build.version.release
free -h
df -h .
```

---

## 3. Installed inventory

### 3.1 Resolved Node packages

`toolbox/package-lock.json` is lockfile version 3 with **807 package entries**. The declared
ranges and the lockfile root agree; no `package.json`/lockfile dependency mismatch was found.

| Package | Resolved version | Role | Build relevance |
|---|---:|---|---|
| `typescript` | 7.0.2 | Type checker | **Broken on Android** (native compiler package missing) |
| `next` | 16.4.6 | Application framework | Webpack builds work; Turbopack does not on Android |
| `react` | 19.3.1 | UI runtime | Installed |
| `react-dom` | 19.3.1 | UI runtime | Installed |
| `tailwindcss` | 4.3.5 | Styling | Android oxide/lightningcss binaries present; build verified |
| `@tailwindcss/postcss` | 4.3.5 | Styling integration | Build verified in a JS-only probe |
| `three` | 0.187.0 | 3D | Build verified; runtime 3D not tested |
| `@react-three/fiber` | 9.8.2 | React 3D renderer | Build verified |
| `@react-three/drei` | 10.7.9 | 3D helpers | Build verified |
| `motion` | 14.14.0 | Animation | Build verified |
| `gsap` | 3.15.1 | Animation | Build verified |
| `puppeteer-core` | 25.19.0 | CDP automation | Launch and connect verified |
| `playwright-core` | 1.65.1 | Browser automation | **Broken on Android** at platform check |
| `@playwright/test` | 1.65.1 | E2E runner | **Broken on Android** |
| `@axe-core/playwright` | 4.14.1 | Accessibility runner | Runner broken; `axe-core` itself works via CDP |
| `axe-core` | 4.14.1 | Accessibility engine | Installed transitively; works when injected via CDP |
| `crawlee` | 3.18.2 | Crawling | `CheerioCrawler` verified; browser crawler fails via Playwright |
| `@browserbasehq/stagehand` | 4.5.0 | AI browser control | Local browser verified with explicit Chromium path; AI actions need an LLM |
| `lighthouse` | 13.6.0 | Auditing | Verified only with manually launched Chromium and `--port` |
| `linkinator` | 8.1.0 | Link checking | Verified; detects broken links and images |
| `vitest` | 5.1.2 | Unit tests | Verified with a passing probe suite |
| `eslint` | 10.16.0 | Linting | Verified on JavaScript; no TypeScript parser installed |
| `prettier` | 3.10.1 | Formatting | Verified; reports formatting differences as expected |

`npm ls --depth=0` resolved the declared top-level packages. `npm audit` reported **13 moderate,
0 high and 0 critical** advisories. The audit command exits non-zero because moderate findings
exist; it is not a clean audit.

### 3.2 Python browser/AI inventory

| Package | Version | Status |
|---|---:|---|
| `browser-use` | 1.0.9 | Imports; agent requires an LLM provider |
| `browser-harness` | 0.1.13 | Attaches to a running Chromium over CDP; verified |
| `openai` | 3.61.0 | Installed; no key configured |
| `anthropic` | 2.15.0 | Installed; no key configured |
| `google-genai` | 2.34.0 | Installed; no key configured |
| `mcp` | 2.3.0 | Prior probe failed on a native `cryptography` symbol; not needed for this build audit |
| `pillow` | 12.3.0 | Installed; media tooling |

Browser Use 1.0.9 describes itself as “one persistent Python REPL on raw CDP” and does not depend
on Playwright. Its `browser-harness` component was verified against a locally launched Chromium.
The agent layer was not run because no LLM credentials are configured.

### 3.3 Global tools

| Tool | Version | Status |
|---|---:|---|
| `wrangler` | 4.169.1 | **Unsupported on Android**; fails in `workerd` platform detection |
| `chromium-browser` | 158.0.8127.88 | Works headless; `chromium` name is absent |
| `chromedriver` | present | Not exercised |
| `tar`, `rsync`, `gzip`, `zstd`, `sha256sum` | present | Available for backup |

---

## 4. What works

| Area | Evidence |
|---|---|
| Node runtime | `node --version` → `v24.22.3` |
| Next.js CLI | `next --version` → `Next.js v16.4.6`; `next build --help` works |
| Next.js webpack production build (JS-only app) | `next build --webpack` compiled and generated static pages; exit 0 |
| Tailwind 4 in that build | CSS emitted (`4,668` bytes) with `@tailwindcss/oxide-android-arm64` and `lightningcss-android-arm64` present |
| Core UI/3D libraries in that build | React 19, Three, R3F, Drei, Motion and GSAP bundled successfully; 44 s compile |
| Next.js development server | `next dev --webpack` served HTTP 200 with rendered `<h1>` |
| Next.js production server | `next start` served the built app with HTTP 200 |
| Unit tests | Vitest ran one probe suite: 1 file, 1 test passed |
| ESLint | Linted a JavaScript fixture with exit 0 |
| Prettier | Checked files and reported formatting differences; tool works |
| Linkinator | Scanned a local site and correctly reported 404 image/link failures |
| Crawlee HTTP crawling | `CheerioCrawler` fetched and parsed a local page |
| Browser CDP | Puppeteer connected to Chromium, navigated, typed, clicked, captured screenshots and read localStorage |
| Lighthouse | Produced a JSON audit against a manually launched Chromium via `--port` |
| axe-core via CDP | Injected `axe-core` and detected a critical `image-alt` violation |

---

## 5. What fails

| Probe | Exact result | Classification |
|---|---|---|
| `node toolbox/node_modules/typescript/bin/tsc --version` | `Error: Unable to resolve @typescript/typescript-android-arm64` | Hard platform gap |
| `next build --webpack` with a TypeScript app | Same TypeScript compiler error | Blocked by TypeScript |
| `next build` (default bundler) | `Turbopack is not supported on this platform (android/arm64)` | Hard platform gap |
| `next build --webpack --experimental-build-mode compile` | Still invokes the TypeScript compiler and fails | Not a workaround |
| `playwright-core` launch | `Error: Unsupported platform: android` during registry setup | Hard platform gap |
| `playwright-core.chromium.connectOverCDP(...)` | Same eager platform failure at import | Playwright cannot be used even as an attach client |
| `Crawlee` `PlaywrightCrawler` | Fails through `playwright-core` | Blocked by Playwright |
| Lighthouse auto-launch | `chromeFinder[getPlatform(...)] is not a function` | `chrome-launcher` lacks Android support |
| Lighthouse auto-launch with `CHROME_PATH` | Same failure | Env var does not bypass platform lookup |
| `wrangler --version` | `Unsupported platform: android arm64 LE` in `workerd` | Hard platform gap |
| Stagehand `localBrowser.launch()` without a path | `Chrome launching is not supported on android` | Auto-discovery gap |
| Stagehand `observe` / `extract` | `An LLM was not configured during Stagehand initialization` | Missing provider credential |
| `typescript-eslint` | Not installed | TypeScript linting is not covered |

---

## 6. Root-cause analysis

### 6.1 TypeScript 7 is a native compiler with per-platform packages

`typescript@7.0.2` declares optional dependencies for Windows, Linux, macOS, FreeBSD, NetBSD,
OpenBSD, AIX, Solaris, Loong64, MIPS, PPC64, RISC-V and S390x. There is **no
`@typescript/typescript-android-arm64`** package. `lib/getExePath.js` resolves a platform package
and `lib/tsc.js` executes the native binary. On Android the resolution throws before any
type-checking happens.

This is not a configuration error and cannot be fixed with a compiler flag. The installed
TypeScript 7 package is not usable as a CLI on this device.

### 6.2 Next.js invokes TypeScript when a project is TypeScript-shaped

Next.js 16.4.6 compiles successfully with its WebAssembly SWC bindings (the build log says
“using WASM bindings”). The failure occurs at Next’s TypeScript stage, which shells out to the
project’s `tsc`. `typescript.ignoreBuildErrors: true` did **not** prevent the compiler from being
invoked; it only suppresses reported diagnostics. Removing `tsconfig.json` causes Next to create
one and then invoke TypeScript as soon as TypeScript source files are present.

The JS-only probe app succeeds because it contains no TypeScript inputs, so Next does not need the
native compiler. That isolates the blocker: **webpack can build the app; TypeScript 7 cannot run.**

### 6.3 Turbopack requires native bindings

Turbopack uses platform-specific native bindings. Only WASM bindings are available on
`android/arm64`, and Turbopack refuses to run with WASM-only bindings. Next’s own error message
says to use `next build --webpack`. This is a hard local limitation until Turbopack ships Android
ARM64 binaries.

### 6.4 Playwright rejects Android before any browser is contacted

`playwright-core` computes a default browser cache directory during module initialization and
throws `Unsupported platform: android`. Because the check is eager, even `connectOverCDP()` to an
already-running Chromium fails. This is not a browser-binary problem; it is a platform gate in
Playwright itself. Playwright must run on Linux CI or another supported OS.

### 6.5 Lighthouse’s launcher has no Android entry

Lighthouse delegates Chrome discovery to `chrome-launcher@1.2.3`, whose platform map has no
`android` key. `CHROME_PATH` does not bypass that lookup. Pointing Lighthouse at a manually
launched Chromium with `--port=...` works and is the supported local path.

### 6.6 Wrangler depends on `workerd`, which has no Android build

`wrangler@4.169.1` fails while loading `workerd` with `Unsupported platform: android arm64 LE`.
Cloudflare Workers local development is therefore unavailable on this device. This does not block
the Next.js stack, but it rules out a Workers-first local workflow.

### 6.7 The lint stack is incomplete for TypeScript

ESLint 10.16.0 works, but no TypeScript parser/plugin is installed. `typescript-eslint@8.74.0`
supports ESLint 10 and TypeScript `>=4.8.4 <6.1.0`. That is another reason TypeScript 7 is not a
viable local target: the current lint ecosystem does not support it.

---

## 7. Package and lockfile state

- `toolbox/package.json` has only a placeholder `test` script. There are no `typecheck`, `build`,
  `lint`, `format`, `browser` or `a11y` scripts.
- All dependency declarations use caret ranges (`^`). The lockfile pins exact versions, but a
  fresh non-`ci` install could move within those ranges.
- The root `package.json` and lockfile dependency blocks match.
- `toolbox/node_modules` is approximately **925 MB**; `toolbox/.venv` is approximately **207 MB**.
  Neither should be committed.
- `npm audit` is not clean: 13 moderate advisories. No high or critical advisories were reported.
  Do not run `npm audit fix` without approval; it can change the lockfile and runtime behaviour.
- `toolbox/package.json` uses `"type": "commonjs"`. This is acceptable for the tool sandbox, but
  the application should have its own package boundary rather than inheriting the toolbox’s
  mixed runtime/tool dependency graph.

---

## 8. Repository, secrets and backup state

| Check | Result |
|---|---|
| Git repository | **None**: `fatal: not a git repository` |
| Root `.gitignore` | **None** (only `toolbox/.venv/.gitignore`) |
| `.env` files | None found |
| Key-like patterns in project text files | None found |
| Git identity | `user.name` and `user.email` are unset |
| CI configuration | None |
| Backup tools | `tar`, `rsync`, `gzip`, `zstd`, `sha256sum` available |
| Off-device storage | `~/storage/shared` is absent; no cloud backup is configured |

There is currently no version-control rollback point. A verified backup must precede `git init`
and any package change.

Recommended backup shape (not executed in this audit):

```bash
mkdir -p "$HOME/backups"
STAMP=$(date +%Y%m%d-%H%M%S)
tar \
  --exclude='toolbox/node_modules' \
  --exclude='toolbox/.venv' \
  --exclude='toolbox/storage' \
  -czf "$HOME/backups/website-brand-pre-phase1-$STAMP.tar.gz" .
sha256sum "$HOME/backups/website-brand-pre-phase1-$STAMP.tar.gz" \
  > "$HOME/backups/website-brand-pre-phase1-$STAMP.tar.gz.sha256"
```

The archive must be copied off-device (shared storage after `termux-setup-storage`, `adb pull`, or
an owner-approved cloud destination) and a restore listing must be verified before proceeding.

---

## 9. Quality command inventory

These are the commands that are meaningful today. “Works” means the command ran and produced the
stated result; it does not mean the project has tests or an application.

| Purpose | Command | Current result |
|---|---|---|
| Runtime versions | `node --version && npm --version` | Works |
| Type check | `cd toolbox && npx tsc --noEmit` | **Fails**: native TypeScript package missing |
| Production build (TS app) | `cd toolbox && npx next build --webpack` | **Fails** at TypeScript stage |
| Production build (JS-only probe) | `next build --webpack` in a JS-only App Router fixture | Works |
| Turbopack build | `cd toolbox && npx next build` | **Fails**: Turbopack unsupported |
| Dev server | `next dev --webpack` in a JS-only fixture | Works; HTTP 200 |
| Production server | `next start` after a JS-only build | Works; HTTP 200 |
| Unit tests | `npx vitest run` | Works with a probe suite |
| Lint (JS) | `npx eslint src/plain.js` | Works |
| Lint (TS) | `npx eslint .` | Not covered; no TypeScript parser |
| Format check | `npx prettier --check .` | Works; reports differences |
| Link check | `npx linkinator <url> --recurse --format json` | Works; detects 404s |
| Dependency audit | `npm audit --json` | 13 moderate, 0 high/critical |
| Lighthouse | manual Chromium + `lighthouse <url> --port=<port>` | Works |
| Browser smoke | Puppeteer/CDP launch + navigate + screenshot | Works |
| Accessibility | axe-core injected via Puppeteer/CDP | Works on a probe page |

---

## 10. Evidence ledger

| # | Probe | Result |
|---:|---|---|
| 1 | `tsc --version` using TypeScript 7.0.2 | `Unable to resolve @typescript/typescript-android-arm64` |
| 2 | `next build` default | Turbopack unsupported on `android/arm64` |
| 3 | `next build --webpack` with `tsconfig.json` | TypeScript compiler error |
| 4 | `next build --webpack` with no TypeScript inputs | Compiled; 3/3 static pages generated |
| 5 | `next build --webpack --experimental-build-mode compile` | Still fails on TypeScript |
| 6 | Tailwind 4 JS-only production build | Compiled; CSS emitted |
| 7 | Three/R3F/Drei/Motion/GSAP JS-only production build | Compiled in 44 s |
| 8 | `next dev --webpack` | HTTP 200, rendered page |
| 9 | `next start` | HTTP 200, rendered page |
| 10 | Vitest probe | 1 file, 1 test passed |
| 11 | ESLint JS probe | Exit 0 |
| 12 | Prettier probe | Reported formatting differences |
| 13 | Linkinator probe | Detected 404 image and link |
| 14 | Crawlee `CheerioCrawler` | Page fetched and parsed |
| 15 | Crawlee browser crawler | Fails through `playwright-core` |
| 16 | Puppeteer launch/connect | Navigation, form input, click, screenshot, localStorage |
| 17 | Playwright launch and `connectOverCDP` | `Unsupported platform: android` |
| 18 | Lighthouse manual `--port` | JSON produced; perf 0.85 / a11y 1.0 on fixed probe |
| 19 | Lighthouse auto-launch | `chromeFinder[getPlatform(...)] is not a function` |
| 20 | axe-core via CDP | Critical `image-alt` violation detected |
| 21 | Stagehand local with explicit Chromium path | Navigation, title and `h1` read |
| 22 | Stagehand without executable path | `Chrome launching is not supported on android` |
| 23 | Stagehand `observe`/`extract` | `An LLM was not configured...` |
| 24 | Browser Harness via `BU_CDP_URL` | Attached, navigated, read `h1` |
| 25 | `wrangler --version` | `Unsupported platform: android arm64 LE` |
| 26 | `npm audit` | 13 moderate, 0 high, 0 critical |
| 27 | Git repository check | No repository; no root ignore file |

---

## 11. Limits of this audit

- No package was installed, so the TypeScript 5.x recommendation is **not yet runtime-verified**.
  Its distribution is pure JavaScript (no platform-specific optional dependencies; `bin/tsc`
  requires `lib/tsc.js`), but compatibility with this project’s types must be proven in the
  remediation step.
- Build probes used small JS-only fixtures, not the real application.
- 3D libraries were bundled but not rendered on a device GPU.
- Browser concurrency was tested at two processes and five tabs, not five independent browsers.
- AI browser agents were not exercised end-to-end because no provider keys exist.
- Lighthouse and WebGL results use SwiftShader software rendering and are not real-device
  performance signals.
- `npm audit` results depend on the registry state on the audit date.
- No CI provider is configured, so Linux-only commands are documented but not executed here.

---

## 12. Conclusion

The device is a viable **development and orchestration client** for this stack, but not a complete
build environment for the proposed TypeScript application as installed.

The single blocking chain is:

```
TypeScript 7 native compiler
  → no android-arm64 package
  → tsc cannot run
  → Next.js cannot type-check or complete a TypeScript production build
```

Everything else in the web build path that was tested works: Node 24, Next 16 webpack compilation
with WASM SWC, Tailwind 4 with Android native packages, React 19, Three/R3F/Drei, Motion, GSAP,
the dev server and the production server.

The recommended remediation is to pin a pure-JavaScript TypeScript 5.x release locally, add the
missing TypeScript lint support, keep Linux CI authoritative for type-check/build/E2E, and retain
CDP/Puppeteer as the local browser harness. The exact sequence and approval gates are in
`FOUNDATION_REMEDIATION_PLAN.md`. No change should be made until the owner approves that plan.
