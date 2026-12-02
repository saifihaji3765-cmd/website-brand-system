# Phase 1A — Build Compatibility

| Field | Value |
|---|---|
| Document ID | P1A-02 |
| Version | 1.0 — Phase 1A |
| Date | 2026-12-02 |
| Status | Audit complete; remediation requires owner approval |
| Scope | Type-checking, production build, development server and quality-command compatibility on Android 13 / ARM64 / Termux |
| Evidence basis | Direct build probes on 2026-12-02 using the installed `toolbox/node_modules`; `TOOLCHAIN_AUDIT.md` |
| Related | `TOOLCHAIN_AUDIT.md`, `BROWSER_CAPABILITY_AUDIT.md`, `FOUNDATION_REMEDIATION_PLAN.md` |

> **Post-audit status (2026-12-02):** this audit describes the pre-remediation workspace. Phase 1
> then pinned TypeScript `5.9.3`, installed `typescript-eslint`, and passed type-check and
> `next build --webpack` in the real application. See `PHASE_1_IMPLEMENTATION_REPORT.md` and
> `BUILD_AND_CI_RUNBOOK.md`. The TypeScript 7 and Turbopack failures below remain accurate for
> those tools; they are no longer the selected Phase 1 build path.

> **Bottom line:** the Next.js 16 / React 19 / webpack toolchain can compile and serve this
> application shape on Android. The installed TypeScript 7 compiler cannot run on Android, so a
> TypeScript production build and `tsc --noEmit` currently fail. Turbopack also cannot run on
> Android ARM64. Neither failure is caused by React, Next.js, Tailwind, Three.js or the application
> design.

---

## 1. What was tested

Build probes were run in temporary App Router fixtures under
`/data/data/com.termux/files/usr/tmp/opencode/`. Each fixture linked the installed
`toolbox/node_modules` rather than installing a second dependency tree. The project itself was not
modified.

| Probe | App shape | Command | Result |
|---|---|---|---|
| A | TypeScript App Router app with `tsconfig.json` | `next build --webpack` | **Fails** at TypeScript compiler resolution |
| B | TypeScript-shaped app with `next.config.mjs` | `next build --webpack` | **Fails** with the same compiler error |
| C | App with TypeScript source but no `tsconfig.json` | `next build --webpack` | Next creates `tsconfig.json`, then **fails** at the TypeScript stage |
| D | TypeScript app | `next build` (default Turbopack) | **Fails** before compilation: Turbopack unsupported on `android/arm64` |
| E | TypeScript app | `next build --webpack --experimental-build-mode compile` | **Fails**; compile-only still invokes TypeScript |
| F | JavaScript/JSX App Router app | `next build --webpack` | **Passes**; compiled in 16.7 s; 3/3 static pages |
| G | JavaScript/JSX + Tailwind 4 | `next build --webpack` | **Passes**; compiled in 22.1 s; CSS emitted |
| H | JavaScript/JSX + Three/R3F/Drei/Motion/GSAP | `next build --webpack` | **Passes**; compiled in 44 s; 3/3 static pages |
| I | Built JavaScript app | `next dev --webpack` | **Passes**; HTTP 200; rendered `<h1>` |
| J | Built JavaScript app | `next start` | **Passes**; HTTP 200; rendered `<h1>` |

The JavaScript-only probes deliberately contain no TypeScript inputs. They prove the Next/webpack
path, including the native Tailwind packages, is viable. They do **not** prove a TypeScript
application builds.

---

## 2. Exact failure signatures

### 2.1 TypeScript 7 compiler

Any command that executes the installed TypeScript compiler fails immediately:

```text
Error: Unable to resolve @typescript/typescript-android-arm64.
Either your platform is unsupported, or you are missing the package on disk.
    at getExePath (.../node_modules/typescript/lib/getExePath.js:53:19)
    at .../node_modules/typescript/lib/tsc.js:6:13
```

The same error appears in:

- `tsc --version`
- `tsc --noEmit`
- `next build --webpack` once Next reaches its TypeScript stage
- `next build --webpack --experimental-build-mode compile`

### 2.2 Turbopack

The default Next.js 16 build selects Turbopack and fails before TypeScript is reached:

```text
Error: Turbopack is not supported on this platform (android/arm64) because native
bindings are not available. Only WebAssembly (WASM) bindings were loaded, and
Turbopack requires native bindings.

To build on this platform, use Webpack instead:
  next build --webpack
```

### 2.3 Next.js 16 configuration

A probe configuration containing an `eslint` key produced:

```text
⚠ `eslint` configuration in next.config.mjs is no longer supported.
⚠ Invalid next.config.mjs options detected:
⚠     Unrecognized key(s) in object: 'eslint'
```

ESLint must be run as a separate command in a Next 16 project. The unsupported key must not be
carried into the application configuration.

### 2.4 The `ignoreBuildErrors` trap

`typescript.ignoreBuildErrors: true` did not prevent Next from invoking the TypeScript compiler. It
only suppresses reported diagnostics after a compiler runs. On Android the compiler never starts,
so this setting is not a workaround. It must not be used to hide real type errors in CI.

---

## 3. Root causes

| Cause | Evidence | Consequence |
|---|---|---|
| TypeScript 7 is a native compiler distributed through platform packages | `getExePath.js` throws for `@typescript/typescript-android-arm64`; no Android package exists in the distribution | `tsc` and Next’s TypeScript stage cannot run |
| Next invokes the project TypeScript compiler for TypeScript-shaped apps | Failure occurs after “Running TypeScript …”; removing `tsconfig.json` causes Next to create one | A TypeScript app cannot complete a production build on Android as installed |
| Turbopack requires native bindings | Next reports only WASM bindings are available on `android/arm64` | Default `next build` fails; use `--webpack` on Android |
| Next 16 removed the `eslint` config key | Config validation warning | Lint must be a separate pipeline step |
| The lint ecosystem does not support TypeScript 7 | `typescript-eslint@8.74.0` peers require TypeScript `>=4.8.4 <6.1.0` | TypeScript 7 is not a viable local lint target either |

The TypeScript failure is a platform-package gap, not a `tsconfig` error, a Next.js bug, or a
React/Tailwind/Three.js compatibility problem.

---

## 4. What genuinely works on Android

| Capability | Evidence | Limits |
|---|---|---|
| Next.js 16 webpack compilation | JS-only build compiled in 16.7 s | No TypeScript type-check |
| Tailwind 4 CSS generation | CSS file emitted (`4,668` bytes) | `@tailwindcss/oxide-android-arm64` and `lightningcss-android-arm64` are present |
| React 19 UI bundling | JS-only build succeeded | No browser-level visual review yet |
| Three/R3F/Drei/Motion/GSAP bundling | 44 s build, 3/3 pages | No device-GPU 3D render test |
| Next dev server | HTTP 200, rendered page, ready in ~1.5 s | Development only |
| Next production server | HTTP 200 from `next start` | Local smoke only |
| Vitest | 1 test passed in 965 ms | No project suites |
| ESLint 10 | JavaScript fixture linted successfully | No TypeScript parser/plugin installed |
| Prettier | Format check ran and reported differences | No project formatting policy yet |
| Linkinator | Detected 404 link and image | Internal/local site only |
| axe-core via CDP | Detected critical `image-alt` violation | Local probe page; no route gate |
| Lighthouse via manual Chromium | Produced JSON; latest probe performance 0.85, accessibility 1.0 | Auto-launch broken; SwiftShader, not device performance |

---

## 5. Compatible toolchain options

### Option A — Pin a pure-JavaScript TypeScript 5.x release locally (recommended candidate)

`typescript@5.9.3` registry metadata shows:

- pure JavaScript distribution;
- `bin/tsc` delegates to `../lib/tsc.js`;
- no `optionalDependencies` and therefore no Android native package requirement;
- `engines.node: >=14.17`.

This is the leading candidate because:

- it removes the native Android binary dependency;
- `typescript-eslint@8.74.0` supports TypeScript `<6.1.0` and ESLint 10;
- Next.js 16.4.6 declares no TypeScript peer dependency that requires version 7;
- it keeps local type-checking and IDE feedback available.

**It has not been installed or executed in this audit.** The recommendation is conditional on a
fixture build and a real-project type-check passing after an approved package change. If it fails,
fall back to Linux CI for authoritative type-checking rather than inventing a workaround.

### Option B — Linux CI authoritative, Android local tools only

Keep the Android device as an orchestration client:

- local: JavaScript build smoke, lint, format, unit tests, CDP browser smoke;
- CI: TypeScript type-check, production build, Playwright E2E, axe routes, Lighthouse budgets.

This is a valid fallback but gives slower feedback and does not satisfy “clean checkout builds
locally.” It also still needs a TypeScript version that the lint stack supports. TypeScript 7 is
not that version.

### Turbopack

Use `next build --webpack` on Android. Use webpack in CI as well during Phase 1 for build parity;
revisit Turbopack after its Android/native support and the project’s build reproducibility are
proven. Do not make Android support for Turbopack a Phase 1 dependency.

### Unsupported workarounds

| Workaround | Why rejected |
|---|---|
| `typescript.ignoreBuildErrors: true` | Does not prevent compiler invocation; hides real errors |
| Removing `tsconfig.json` | Next recreates it and still invokes TypeScript |
| Using `--experimental-build-mode compile` | Still invokes TypeScript |
| Bundling a fake Android TypeScript binary | Unsupported and unsafe |
| Replacing Next.js/React | The stack is not the problem; the compiler platform is |
| Claiming a successful TypeScript build from a JS-only probe | Would be false evidence |

---

## 6. Repeatable command matrix

“Current” means verified on 2026-12-02 with the installed dependency tree. “After remediation”
means the command is the intended gate once the approved package/config changes exist.

| Purpose | Android / Termux now | Linux CI target | Current result |
|---|---|---|---|
| Runtime check | `node --version && npm --version` | same | Works: Node 24.22.3 / npm 12.2.3 |
| Install reproducibly | `npm ci` (only after approval) | `npm ci` | Not run; lockfile is version 3 |
| Type-check | `npx tsc --noEmit` | `npx tsc --noEmit` | **Fails**: TS7 Android package missing |
| Lint JavaScript | `npx eslint <js-files>` with flat config | `npx eslint .` | Works for JS |
| Lint TypeScript | `npx eslint .` | `npx eslint .` | **Not covered**: no TypeScript parser installed |
| Format check | `npx prettier --check .` | same | Works; reports differences |
| Unit tests | `npx vitest run` | `npx vitest run` | Works with a probe suite |
| Dev server | `next dev --webpack` | `next dev` | Works; HTTP 200 |
| Build TypeScript app | `next build --webpack` | `next build --webpack` or webpack policy | **Fails** at TypeScript stage |
| Build JavaScript-only fallback | `next build --webpack` | same | Works; 3/3 static pages |
| Build with Turbopack | `next build` | `next build` | **Fails** on Android ARM64 |
| Production server | `next start` | `next start` | Works after a JS-only build |
| Browser smoke | Puppeteer/CDP against `chromium-browser` | Playwright/Puppeteer | Works locally; see browser audit |
| Playwright E2E | `npx playwright test` | `npx playwright test` | **Fails** on Android: `Unsupported platform: android` |
| Accessibility | axe-core injected through CDP | `@axe-core/playwright` | Works on a probe page; no route gate |
| Lighthouse | manual Chromium + `lighthouse <url> --port=<port>` | standard Lighthouse CI | Works with manual port; auto-launch fails |
| Link check | `npx linkinator <url> --recurse` | same | Works |
| Dependency audit | `npm audit --json` | `npm audit --audit-level=high` | 13 moderate, 0 high, 0 critical |

### 6.1 Current commands (no package changes)

```bash
# Versions and environment
node --version
npm --version
chromium-browser --version

# Type-check (expected to fail until TypeScript is remediated)
cd toolbox
npx tsc --noEmit

# Unit and formatting checks
npx vitest run
npx prettier --check .

# JavaScript-only production build
# (run in a JavaScript/JSX fixture, not a TypeScript app)
next build --webpack

# Development and production servers
next dev --webpack
next start
```

### 6.2 Commands after remediation

```bash
# Install exactly what the lockfile records
npm ci

# Type-check and lint
npx tsc --noEmit
npx eslint .
npx prettier --check .

# Tests and build
npx vitest run
npx next build --webpack

# Local browser and accessibility smoke
node scripts/browser-smoke.mjs
node scripts/a11y-smoke.mjs

# Local performance audit (external Chromium required)
chromium-browser --headless=new --no-sandbox --disable-dev-shm-usage \
  --remote-debugging-port=9223 --user-data-dir="$TMP/lh-profile" about:blank &
npx lighthouse http://127.0.0.1:3000 --port=9223 --output=json \
  --output-path="$TMP/lighthouse.json" --chrome-flags="--headless=new --no-sandbox"

# Link and dependency checks
npx linkinator http://127.0.0.1:3000 --recurse
npm audit --audit-level=high
```

`scripts/browser-smoke.mjs` and `scripts/a11y-smoke.mjs` are planned project scripts, not existing
files. They must be created only after approval and must use an isolated profile.

---

## 7. CI build contract

The CI contract recommended for Phase 1:

| Stage | Command | Must pass before merge |
|---|---|---|
| Install | `npm ci` | Yes |
| Type-check | `npx tsc --noEmit` | Yes |
| Lint | `npx eslint .` | Yes |
| Format | `npx prettier --check .` | Yes |
| Unit tests | `npx vitest run` | Yes |
| Production build | `npx next build --webpack` | Yes |
| Browser E2E | `npx playwright test` | Yes once journeys exist |
| Accessibility | axe on critical routes | Yes once routes exist |
| Performance | Lighthouse budgets | Yes once budgets are approved |
| Dependency audit | `npm audit --audit-level=high` | Yes; moderate findings reviewed, not auto-fixed |
| Link check | Linkinator against preview | Yes once preview exists |

The CI runner must be Linux. Android is not the authoritative build or E2E environment. CI
artifacts should include the build output, test reports, Lighthouse JSON, axe results and
screenshots, with retention and access controls.

---

## 8. Android versus CI responsibilities

| Responsibility | Android device | Linux CI / other environment |
|---|---|---|
| Edit code, inspect UI, run dev server | Yes | Yes |
| JavaScript build smoke | Yes | Yes |
| TypeScript type-check | Only after a compatible compiler is installed and proven | Authoritative |
| TypeScript production build | Candidate after remediation | Authoritative |
| Turbopack | **No** | Yes when supported |
| Playwright E2E | **No** | Yes |
| axe route gate | CDP probe only | Full route gate |
| Lighthouse | Manual Chromium workaround | Standard runner |
| Real-device performance/3D claims | **No** | Device lab required |
| Production hosting | **No** | Managed host required |

---

## 9. Acceptance criteria for build remediation

Phase 1 build remediation is complete only when all of these are recorded:

1. A verified backup exists and has been restored/listed.
2. A Git repository exists with an ignore policy that excludes `node_modules`, `.venv`, build
   output, local storage, logs and secrets.
3. The approved TypeScript version runs `tsc --version` and `tsc --noEmit` on a TypeScript
   fixture.
4. `next build --webpack` succeeds on that fixture with the approved TypeScript version.
5. The real application (when created) passes the same commands.
6. `next build` with Turbopack is explicitly out of scope on Android; no document claims it works.
7. ESLint runs on TypeScript with an installed parser/plugin, or the gap is explicitly recorded.
8. Unit tests, formatting and dependency audit commands are wired into scripts and CI.
9. CI is green on a clean checkout and blocks merge on failure.
10. No `ignoreBuildErrors`, fake binary, or unsupported platform shim is used.

---

## 10. Limits of this audit

- The TypeScript 5.9.3 recommendation is metadata-based and **not runtime-verified**.
- Build probes used small fixtures, not the final application.
- Tailwind and 3D libraries were bundled, not visually verified on a device GPU.
- CI commands are documented, not executed, because no CI provider or repository exists.
- Lighthouse and WebGL results use SwiftShader software rendering.
- Dependency audit results reflect the registry on 2026-12-02 and can change.
