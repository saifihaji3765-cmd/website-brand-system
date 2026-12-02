# Build and CI Runbook — Phase 1

| Field | Value |
|---|---|
| Document ID | P1-BUILD-01 |
| Version | 1.0 |
| Date | 2026-12-02 |
| Status | Local Android verified; Linux CI defined but unexecuted |
| Repository | `/data/data/com.termux/files/home/website-brand` |
| Baseline commit | `f4d1c58` |
| Related | ADR-009, ADR-034, `PHASE_1_IMPLEMENTATION_REPORT.md` |

---

## 1. Supported environments

| Environment | Role | Status |
|---|---|---|
| Android 13 / ARM64 (Termux) | Local development, type-check, tests, webpack build, runtime smoke | Verified |
| Linux x86_64, Node 24 | Authoritative CI: clean install, type-check, build, Playwright E2E, audit | Workflow defined; no run |
| Production | Public hosting | Not selected, not in Phase 1 |

Android is not a production host, CI runner, TLS terminator, email sender or backup target.

---

## 2. Toolchain

| Tool | Version | Notes |
|---|---|---|
| Node.js | `24.22.3` | CI uses Node 24 |
| npm | `12.2.3` | Lockfile version 3 |
| TypeScript | `5.9.3` exact | Pure-JS distribution; no Android native package |
| Next.js | `16.4.6` | App Router |
| React / React DOM | `19.3.1` | — |
| webpack | Bundled with Next.js | `next build --webpack` |
| Vitest | `5.1.2` | Unit/integration |
| ESLint | `10.16.0` | With `typescript-eslint` `8.74.0` |
| Prettier | `3.10.1` | Formatting |
| Playwright | `1.65.1` | Linux CI only |
| SQLite | `3.54.1` | Through `node:sqlite` |

TypeScript, Next.js, React and test tooling are pinned exactly. `package-lock.json` is committed.
Do not mix TypeScript 7 locally with TypeScript 5.9.3 in CI.

---

## 3. First-time setup

```bash
cd /data/data/com.termux/files/home/website-brand
cp .env.example .env        # optional for local use; never commit .env
npm ci --no-audit --no-fund
```

If `npm ci` is unavailable because the lockfile changed deliberately:

```bash
npm install --no-audit --no-fund
```

Observed install warning on Android: the `esbuild` postinstall script is blocked by npm’s
`allowScripts` policy. `tsx` and the migration command still run. Do not approve install scripts
without reviewing them; record any approval.

---

## 4. Standard local commands

| Command | Purpose |
|---|---|
| `npm run typecheck` | Type-check web and foundation workspaces with TypeScript 5.9.3 |
| `npm run lint` | ESLint over the repository |
| `npm run format` | Write Prettier formatting |
| `npm run format:check` | Verify formatting without writing |
| `npm test` | Vitest unit/integration/migration/policy/audit/backup tests |
| `npm run test:backup` | Synthetic repository backup and restore drill |
| `npm run db:migrate` | Apply migrations to `DATABASE_PATH` |
| `npm run db:backup -- <file>` | Create a consistent SQLite copy with a SHA-256 checksum |
| `npm run build` | `next build --webpack` for `apps/web` |
| `npm run dev` | Next.js dev server with webpack |
| `npm start` | Start the production build |
| `npm run audit:high` | Fail on high or critical dependency advisories |
| `npm run test:e2e` | Playwright E2E; Linux only |
| `npm run ci` | Local chain: type-check, lint, format, tests, backup test, build |

### 4.1 Verified local sequence

```bash
npm run typecheck      # exit 0
npm run lint           # exit 0
npm run format:check   # all files match
npm test               # 7 files, 32 tests passed
npm run test:backup    # backup/restore test passed
npm run db:migrate     # applied [1], currentVersion 1
npm run build          # compiled, TypeScript passed, 3/3 static pages
npm run audit:high     # found 0 vulnerabilities
```

---

## 5. Environment configuration

| Variable | Required | Example | Notes |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development`, `test` or `production` |
| `APP_URL` | Yes for app runtime | `http://127.0.0.1:3000` | Must be `http` or `https` |
| `DATABASE_PATH` | Yes | `/absolute/path/.data/foundation.db` | Use an absolute path for the web app |
| `LOG_LEVEL` | No | `info` | `debug`, `info`, `warn`, `error` |

`.env.example` contains no secret. `.env` and `.env.*` are ignored except `.env.example`.

### 5.1 Relative database path warning

`next start --workspace @website-brand/web` runs with the working directory set to `apps/web`.
A relative `DATABASE_PATH=./.data/foundation.db` therefore points at
`apps/web/.data/foundation.db`, not the repository database. The health endpoint then reports
`schema-not-migrated`. Use an absolute path:

```bash
APP_URL=http://127.0.0.1:3100 \
DATABASE_PATH=/data/data/com.termux/files/home/website-brand/.data/foundation.db \
NODE_ENV=production \
npm run start --workspace @website-brand/web -- -p 3100
```

---

## 6. Migration procedure

```bash
export APP_URL=http://127.0.0.1:3000
export DATABASE_PATH=/absolute/path/.data/foundation.db
npm run db:migrate
```

Successful output:

```json
{"database":"/absolute/path/.data/foundation.db","applied":[1],"alreadyApplied":[],"currentVersion":1}
```

Re-running is a no-op and reports `alreadyApplied: [1]`.

Rules:

- Back up before migrating a database that contains data.
- Do not edit an applied migration; add a new version.
- Do not run migrations concurrently against the same SQLite file.
- A failed migration rolls back automatically; restore from backup if the database is damaged.
- Production PostgreSQL migration is not implemented.

---

## 7. Build and runtime smoke

```bash
npm run build
APP_URL=http://127.0.0.1:3100 \
DATABASE_PATH=/absolute/path/.data/foundation.db \
NODE_ENV=production \
npm run start --workspace @website-brand/web -- -p 3100
```

Expected build output:

```text
▲ Next.js 16.4.6 (webpack)
✓ Compiled successfully
  Running TypeScript ...
  Finished TypeScript ...
✓ Generating static pages (3/3)

Route (app)
┌ ○ /
├ ○ /_not-found
└ ƒ /api/health
```

Smoke:

```bash
curl -sS http://127.0.0.1:3100/api/health
# {"status":"healthy","component":"web","observedAt":"..."}
curl -sS http://127.0.0.1:3100/ | grep -o '<h1>[^<]*</h1>'
# <h1>Website Brand System</h1>
```

Android webpack warning:

```text
<w> [webpack.cache.PackFileCacheStrategy] Caching failed for pack: Error: Unable to snapshot resolve dependencies
```

This is non-fatal on Android/WASM and does not fail the build. Do not suppress diagnostics or add
`typescript.ignoreBuildErrors`.

---

## 8. Linux CI

Workflow: `.github/workflows/phase-1-ci.yml`.

### 8.1 Steps

```text
checkout
  → Node 24 + npm cache
  → npm ci --no-audit --no-fund
  → npm run typecheck
  → npm run lint
  → npm run format:check
  → npm test
  → npm run test:backup
  → npm run db:migrate
  → npm run build
  → npx playwright install --with-deps chromium
  → npm run test:e2e
  → npm run audit:high
  → upload Playwright report on failure
```

CI environment:

```yaml
NODE_ENV: test
APP_URL: http://127.0.0.1:3000
DATABASE_PATH: ${{ github.workspace }}/.data/ci.db
```

Playwright starts the dev server through `apps/web/playwright.config.ts` and waits for
`http://127.0.0.1:3000`. The database is migrated before E2E so `/api/health` can return `200`.

### 8.2 First-run checklist

1. Create or select an owner-approved Git remote.
2. Push `main` and open the workflow run.
3. Confirm every step passes on a clean checkout.
4. Record the run URL, commit SHA, duration and result in the Phase 1 report or evidence log.
5. Configure branch protection to require the CI job for merges.
6. Confirm fork pull requests receive no secrets. The current workflow uses no secrets and reads
   repository contents only.

### 8.3 Status

**The workflow has not run.** There is no remote or CI provider configuration. Do not describe CI as
green until a run URL exists.

---

## 9. Playwright and E2E

Defined smoke tests:

1. The foundation shell renders the heading `Website Brand System` and the placeholder text.
2. `/api/health` returns `200` with `status: healthy` and `component: web`.

Android limitation:

```text
Error: Unsupported platform: android
```

Playwright cannot initialise on Android. Do not attempt to install Linux browsers on the device.
Use the CDP/Puppeteer local path for manual browser checks; it is not a substitute for CI E2E.

---

## 10. Dependency audit

```bash
npm run audit:high
# found 0 vulnerabilities
```

The gate fails on high or critical findings. Do not run `npm audit fix --force` without reviewing
the diff, lockfile and backup. Record any accepted advisory with an expiry and owner.

---

## 11. Troubleshooting

| Symptom | Cause | Action |
|---|---|---|
| `Unable to resolve @typescript/typescript-android-arm64` | TypeScript 7 native compiler on Android | Use pinned TypeScript 5.9.3 |
| `Turbopack is not supported on this platform (android/arm64)` | Turbopack native bindings absent | Use `--webpack` |
| `Module not found: Can't resolve './*.js'` in foundation | TypeScript ESM specifiers under webpack | Keep `extensionAlias` and `transpilePackages` in `next.config.mjs` |
| Health returns `503` with `schema-not-migrated` | Database path has no schema | Set absolute `DATABASE_PATH` and run `npm run db:migrate` |
| `ConfigurationError: DATABASE_PATH is required` | Missing environment | Set `APP_URL` and `DATABASE_PATH` |
| `Migration checksum mismatch` | Applied migration file was edited | Restore the original file; add a new migration |
| `audit_events is append-only` | Attempted update/delete | Correct the workflow; never bypass the trigger |
| `Unsupported platform: android` from Playwright | Local E2E attempt | Run E2E in Linux CI only |
| Webpack cache warnings | Android/WASM snapshot limitation | Ignore; build exit code is authoritative |
| `npm ci` fails after lockfile change | Lockfile out of sync | Run `npm install`, review the diff, commit the lockfile |

---

## 12. Rollback

| Change | Rollback |
|---|---|
| Source regression | `git revert <commit>` or restore the verified archive |
| Local uncommitted change | `git restore <path>` |
| Migration problem | Restore the pre-migration database backup; do not delete the only backup |
| Dependency problem | Restore `package.json` and `package-lock.json`, then `npm ci` |
| CI workflow problem | Disable the workflow; repository content is unaffected |
| Build output problem | Delete `.next` and rebuild; build output is not source |

Never use `git clean -fdx` or broad deletion without a verified backup.

---

## 13. Recording evidence

For each accepted change record:

- date and environment,
- exact command,
- exit code,
- relevant output,
- artifact path or CI run URL,
- commit SHA,
- reviewer.

Update `../CAPABILITY_MATRIX.md` only when an exercised command or test supports the new status.
Documentation, package presence or a workflow file alone is not verification.
