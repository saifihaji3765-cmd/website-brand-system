# Build and CI Runbook — Phase 1

| Field | Value |
|---|---|
| Document ID | P1-BUILD-01 |
| Version | 1.3 — Linux CI evidence recorded |
| Date | 2026-12-03 |
| Status | Local Android and production-build smoke verified; Linux CI run `47088481441` passed; branch ruleset active |
| Repository | `/data/data/com.termux/files/home/website-brand` |
| Baseline commit | `f4d1c58` |
| Related | ADR-009, ADR-034, `PHASE_1_IMPLEMENTATION_REPORT.md` |

---

## 1. Supported environments

| Environment | Role | Status |
|---|---|---|
| Android 13 / ARM64 (Termux) | Local development, type-check, tests, webpack build, runtime smoke | Verified |
| Linux x86_64, Node 24.22.3 | Authoritative CI: clean install, type-check, build, production Playwright E2E, audit | Run `47088481441` passed at `83be422…` |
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
| `npm run test:encrypted-backup` | AES-256-GCM encrypted bundle, tamper rejection and isolated restore drill |
| `npm run db:migrate` | Apply migrations to `DATABASE_PATH` |
| `npm run db:migrate:fresh` | Apply migrations twice to an isolated temporary database |
| `npm run db:backup -- <file>` | Create a consistent SQLite copy with a SHA-256 checksum |
| `npm run backup:keygen -- <key-file>` | Create a 32-byte mode-`0600` backup key outside the repository |
| `npm run backup:encrypt -- <key-file> <dir>` | Create an encrypted source/database bundle outside the repository |
| `npm run backup:decrypt -- <key-file> <bundle> <dir>` | Verify, decrypt and restore into an isolated directory |
| `npm run build` | `next build --webpack` for `apps/web` |
| `npm run dev` | Next.js dev server with webpack |
| `npm start` | Start the production build |
| `npm run audit:high` | Fail on high or critical dependency advisories |
| `npm run test:e2e` | Production-build Playwright E2E; Linux only |
| `npm run ci` | Chain: type-check, lint, format, tests, backup tests, isolated migrations, build, audit |
| `npm run ci:linux` | `npm run ci` plus an isolated `.data/ci.db` migration and production-build Playwright |

### 4.1 Verified local sequence

```bash
npm run ci             # exit 0 on 2026-12-03
npm test               # 7 files, 47 tests passed
npm run test:backup    # exit 0; excluded-path and restore assertions passed
npm run test:encrypted-backup # exit 0; tamper rejection and isolated restore passed
npm run db:migrate:fresh # applied [1,2], re-run no-op
npm run build          # compiled, TypeScript passed, 3/3 static pages
npm run audit:high     # found 0 vulnerabilities
```

`db:migrate:fresh` refuses to touch `.data/foundation.db`; it creates and removes a temporary
database. Use `db:migrate` only when intentionally upgrading a specific `DATABASE_PATH`.

A production-build runtime smoke used an isolated temporary database, not the working database:
`/` returned `200`, `/api/health` returned `{"status":"healthy","component":"web"}` and a 404 route
returned `404` with the expected not-found page. This smoke is not Playwright acceptance evidence.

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
{"database":"/absolute/path/.data/foundation.db","applied":[1,2],"alreadyApplied":[],"currentVersion":2}
```

Re-running is a no-op and reports `alreadyApplied: [1,2]`.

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
checkout pinned v4.2.2 SHA
  → Node 24.22.3 + npm cache (pinned setup-node v4.4.0 SHA)
  → pin npm 12.2.3
  → npm ci --no-audit --no-fund
  → record node/npm/tsc versions
  → npx playwright install --with-deps chromium
  → npm run ci
      → typecheck, lint, format, 47 tests, backup test, encrypted backup test,
        isolated fresh migration, production build, audit
  → npm run db:migrate        # CI-only .data/ci.db used by the web server
  → npm run test:e2e          # Playwright Chromium against `next start`
  → upload Playwright report/test-results on failure (pinned upload-artifact v4.6.2 SHA)
```

CI environment:

```yaml
CI: "true"
APP_URL: http://127.0.0.1:3000
DATABASE_PATH: ${{ github.workspace }}/.data/ci.db
```

Playwright starts `npm run start` through `apps/web/playwright.config.ts` and waits for
`http://127.0.0.1:3000`. The production build is created by `npm run ci`; the CI database is
migrated before E2E so `/api/health` can return `200`. The E2E web server is never the development
server and `reuseExistingServer` is disabled, so a green run cannot attach to the wrong process.

The workflow uses `ubuntu-24.04`, a 30-minute timeout, one concurrency group and
`contents: read` only. Action references are pinned to commit SHAs with version comments. The
workflow has no secrets.

`npm run ci:linux` mirrors the CI sequence locally. It migrates `.data/ci.db`, not the working
database, before running production-build E2E.


### 8.2 First-run checklist

1. Create or select an owner-approved Git remote.
2. Push `main` and open the workflow run.
3. Confirm every step passes on a clean checkout.
4. Record the run URL, commit SHA, duration and result in the Phase 1 report or evidence log.
5. Configure branch protection to require the CI job for merges.
6. Confirm fork pull requests receive no secrets. The current workflow uses no secrets and reads
   repository contents only.

### 8.3 Status

**The workflow has run.** GitHub Actions run `47088481441` (workflow `Phase 1 CI`, job
`Linux verification`) completed `success` at `83be42297f612854e94409d2a2eb954779b51210` on
`ubuntu-24.04`. The public job page/API confirms `7 passed` Playwright; the raw job log is not
anonymously readable, so exact log lines remain unverified by the independent reviewer. Do not
describe a different SHA or a later run as green without its own run URL and evidence.

---

## 9. Playwright and E2E

The Chromium suite contains seven production-build checks:

1. The foundation shell returns `200`, renders the heading `Website Brand System` and the
   placeholder text, and has the expected title.
2. The document has `lang="en"`, a `main` landmark and exactly one level-1 heading.
3. The shell remains readable at 375×667 and 1280×720 without horizontal overflow.
4. An unknown route returns `404` with the expected not-found page.
5. Browser back/forward navigation preserves the shell and not-found pages.
6. `/api/health` returns `200` with `status: healthy` and `component: web`.
7. `/api/health` exposes only `component`, `observedAt` and `status`; it does not expose database
   paths, stack traces or configuration.

The runner starts `npm run start` after `npm run build`, with `NODE_ENV=production`, an absolute
`DATABASE_PATH` and `reuseExistingServer: false`. When `DATABASE_PATH` is unset, the config defaults
to `.data/e2e.db`, not the working database. Tests use role/landmark selectors and deterministic
route checks; there are no arbitrary sleeps.

Android limitation:

```text
Error: Unsupported platform: android
```

Playwright cannot initialise on Android. Do not attempt to install Linux browsers on the device.
Use the CDP/Puppeteer local path for manual browser checks; it is not a substitute for CI E2E.

Status: production-build smoke verified locally with `curl`; the Playwright suite passed on Linux
CI with the public annotation `7 passed (3.0s)`. Local Android execution remains unsupported and is
not claimed as E2E evidence.

---

## 10. Encrypted backup

Create the key outside the repository and never commit or paste it into a shell transcript:

```bash
npm run backup:keygen -- /secure/path/website-brand-backup.key
chmod 600 /secure/path/website-brand-backup.key
```

Create an encrypted bundle containing the source archive and, when `DATABASE_PATH` is set, a
consistent SQLite copy:

```bash
DATABASE_PATH=/absolute/path/.data/foundation.db \
  npm run backup:encrypt -- /secure/path/website-brand-backup.key /secure/backups
```

Restore into a new, empty directory outside the repository:

```bash
npm run backup:decrypt -- \
  /secure/path/website-brand-backup.key \
  /secure/backups/website-brand-backup-<timestamp>.tar.gz.enc \
  /secure/restore-drill
```

The restore command verifies the encrypted checksum, decrypts with AES-256-GCM authenticated
encryption, verifies the source SHA-256, restores the repository archive and copies the database for
integrity checking. It never writes to the working database. `npm run test:encrypted-backup`
proves the round trip, excluded paths and tamper rejection locally.

The encrypted artifact is still on-device. The owner **DEFERRED** a separate off-device backup
service on 2026-12-03; no account, bucket, charge or upload exists. Independent key custody,
retention, RPO/RTO and a remote restore drill remain unresolved. Do not claim disaster recovery.

---

## 11. Dependency audit

```bash
npm run audit:high
# found 0 vulnerabilities
```

The gate fails on high or critical findings. Do not run `npm audit fix --force` without reviewing
the diff, lockfile and backup. Record any accepted advisory with an expiry and owner.

---

## 12. Troubleshooting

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
| `key file permissions must not allow group or other access` | Backup key is readable by group/others | `chmod 600 <key-file>` and verify custody |
| `authentication failed` on restore | Wrong key or modified encrypted file | Stop; locate the correct key or restore another verified copy |
| Webpack cache warnings | Android/WASM snapshot limitation | Ignore; build exit code is authoritative |
| `npm ci` fails after lockfile change | Lockfile out of sync | Run `npm install`, review the diff, commit the lockfile |

---

## 13. Rollback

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

## 14. Recording evidence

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
