# Phase 1A — Foundation Remediation Plan

| Field | Value |
|---|---|
| Document ID | P1A-04 |
| Version | 1.1 — post-implementation status |
| Date | 2026-12-02 |
| Status | **APPROVED AND IMPLEMENTED — Phase 1 authorisation; CI run and independent acceptance pending** |
| Scope | Toolchain, repository, build, CI, browser and quality remediation before Phase 1 implementation |
| Evidence basis | `TOOLCHAIN_AUDIT.md`, `BUILD_COMPATIBILITY.md`, `BROWSER_CAPABILITY_AUDIT.md` |
| Related | `../CAPABILITY_MATRIX.md`, `../ARCHITECTURE_DECISIONS.md` (ADR-009), `../IMPLEMENTATION_ROADMAP.md` |

> **Status rule:** this document is retained as the approved remediation plan. Gates 1–4 and the
> local portion of Gate 3 were executed; Gate 5 (CI run) and Gate 7 (independent review) are not
> complete. Current evidence is in `PHASE_1_IMPLEMENTATION_REPORT.md`,
> `BUILD_AND_CI_RUNBOOK.md` and `BACKUP_AND_RECOVERY.md`. The original approval text below is
> historical.

---

## 1. Decision required

The owner is asked to approve, reject or amend:

1. **TypeScript remediation:** pin `typescript@5.9.3` in the local build sandbox and the future
   application package, rather than retaining TypeScript 7 for local builds.
2. **Build mode:** use `next build --webpack` on Android and in Phase 1 CI for parity; keep
   Turbopack out of the Android acceptance criteria.
3. **Lint support:** add `typescript-eslint@8.74.0` (or an owner-approved compatible version) and
   an ESLint flat configuration for TypeScript.
4. **Repository and backup:** create a verified backup, then initialise Git with a root ignore
   policy and a baseline commit.
5. **CI authority:** make Linux CI authoritative for type-check, production build, Playwright E2E,
   route-level axe and Lighthouse.
6. **Browser model:** adopt one local Chromium process with multiple pages/contexts, not five
   independent browsers; reserve five independent lanes for CI or a future approved device lab.
7. **Scope boundary:** keep `toolbox/` as a tool sandbox and create a separate application package
   when implementation starts; do not ship the toolbox dependency graph as the application.

Approval of this plan authorises the *sequence* below, not unapproved package changes outside it.
Any change to locked service levels, approval rules, proof policy or pricing remains out of scope.

---

## 2. Target toolchain

| Layer | Target | Basis |
|---|---|---|
| OS | Android 13 / ARM64 for local development | Verified environment |
| Node.js | 24.22.3 | Verified |
| npm | 12.2.3, lockfile v3 | Verified |
| TypeScript | **5.9.3 exact**, subject to verification | Pure-JS distribution; no Android native package; lint peer support |
| Next.js | 16.4.6, webpack builds | JS-only builds and dev/start verified |
| React / React DOM | 19.3.1 | Installed; bundled in probe |
| Tailwind CSS | 4.3.5 | Android oxide/lightningcss binaries present; build verified |
| UI / motion | Radix, Motion 14.14.0, GSAP 3.15.1 | Installed; bundled in probe |
| 3D | Three 0.187.0, R3F 9.8.2, Drei 10.7.9 | Installed; bundled in probe; runtime not device-verified |
| Lint | ESLint 10.16.0 + `typescript-eslint` 8.74.0 | ESLint 10 verified; TS parser missing |
| Format | Prettier 3.10.1 | Verified |
| Unit tests | Vitest 5.1.2 | Verified with probe |
| Local browser | Chromium 158 + Puppeteer Core 25.19.0 over CDP | Verified |
| Accessibility | axe-core 4.14.1 via CDP locally; `@axe-core/playwright` in CI | CDP verified; Playwright blocked locally |
| Performance | Lighthouse 13.6.0 with manual Chromium `--port` locally; CI runner | Verified workaround |
| HTTP research | Crawlee 3.18.2 `CheerioCrawler` | Verified |
| AI browser control | Stagehand 4.5.0 local browser / Browser Harness over CDP | Control plane verified; AI blocked by credentials |
| E2E | Playwright 1.65.1 on Linux CI | Blocked on Android |
| Hosting/edge | Outside Android; provider still unresolved | ADR-021 open |
| CI | Linux, Node 24, `npm ci` | No provider configured |

TypeScript 5.9.3 has not been installed. Its distribution metadata is compatible with the intended
approach, but runtime compatibility must be proven before the pin becomes a committed decision.

---

## 3. Workstream A — Safety, backup and version control

### A1. Freeze and inventory

Before changing anything:

```bash
cd /data/data/com.termux/files/home/website-brand
find . -maxdepth 2 -path './toolbox/node_modules' -prune -o -path './toolbox/.venv' -prune -o -type f -print | sort
du -sh toolbox/node_modules toolbox/.venv
df -h .
```

Record the current state: no Git repository, no root `.gitignore`, no `.env` files, 925 MB
`node_modules`, 207 MB `.venv`, approximately 47 GB free.

### A2. Create and verify the pre-remediation backup

```bash
mkdir -p "$HOME/backups"
STAMP=$(date +%Y%m%d-%H%M%S)
tar \
  --exclude='toolbox/node_modules' \
  --exclude='toolbox/.venv' \
  --exclude='toolbox/storage' \
  --exclude='.next' \
  --exclude='node_modules' \
  -czf "$HOME/backups/website-brand-pre-phase1-$STAMP.tar.gz" .

sha256sum "$HOME/backups/website-brand-pre-phase1-$STAMP.tar.gz" \
  > "$HOME/backups/website-brand-pre-phase1-$STAMP.tar.gz.sha256"

tar -tzf "$HOME/backups/website-brand-pre-phase1-$STAMP.tar.gz" > "$HOME/backups/website-brand-pre-phase1-$STAMP.list"
wc -l "$HOME/backups/website-brand-pre-phase1-$STAMP.list"
```

Acceptance:

- archive checksum recorded;
- listing includes `docs/`, `toolbox/package.json`, `toolbox/package-lock.json` and the manifest;
- a restore test into a temporary directory succeeds;
- archive is copied off-device to an owner-approved destination;
- no secrets or `.env` files are present;
- backup is not committed.

Recommended off-device paths: shared storage after `termux-setup-storage`, `adb pull`, or an
owner-approved encrypted cloud destination. `~/storage/shared` is currently absent.

### A3. Initialise Git and the ignore policy

Only after A2 passes:

```bash
git init -b main
git config user.name "<owner-approved name>"
git config user.email "<owner-approved email>"
```

Create a root `.gitignore` containing at minimum:

```gitignore
node_modules/
toolbox/node_modules/
toolbox/.venv/
toolbox/storage/
.next/
out/
dist/
coverage/
*.tsbuildinfo
.env
.env.*
!.env.example
logs/
*.log
.DS_Store
playwright-report/
test-results/
lighthouse-report/
browser-profiles/
```

Then:

```bash
git add .
git status --short
git commit -m "chore: baseline Phase 0 architecture and Phase 1A audit"
```

Acceptance:

- `git status` is clean after the baseline commit;
- `node_modules`, `.venv`, build output and local profiles are absent from the index;
- no secret or credential appears in `git ls-files`;
- the backup checksum is recorded outside the repository;
- Git identity is set locally, not guessed.

### A4. Backup and rollback rule

Every package or config change after A3 must have:

1. a clean `git status`;
2. a known restore point;
3. an approved change record;
4. a verification command;
5. a rollback path (`git restore`, `git revert`, or restore from the verified archive).

Do not run destructive commands such as `git clean -fdx` or broad `rm -rf` without a verified
backup and explicit approval.

---

## 4. Workstream B — TypeScript and build

### B1. Prove the candidate compiler before changing the project

Because TypeScript 5.9.3 was not installed during the audit, test it first in an isolated temp
fixture or with an explicitly approved local install:

```bash
# Example only; do not run until the package change is approved.
npm install --save-dev --save-exact typescript@5.9.3
npx tsc --version
npx tsc --noEmit
```

Acceptance for the candidate:

- `tsc --version` reports `5.9.3`;
- `tsc --noEmit` reaches project diagnostics instead of platform resolution failure;
- no Android native package is requested;
- the test fixture contains real `.ts`/`.tsx` and a valid `tsconfig.json`;
- diagnostics are actionable and no `ignoreBuildErrors` is used.

### B2. Prove the Next.js build

In a temporary TypeScript App Router fixture first:

```bash
npx next build --webpack
```

Acceptance:

- compilation completes;
- Next’s TypeScript stage completes;
- static pages generate;
- no Turbopack invocation;
- build log is retained as evidence.

Then repeat on the real application once it exists.

### B3. Decide the TypeScript version policy

Recommended:

- pin **exact** `typescript@5.9.3` in the build sandbox and application package;
- use the same version in Linux CI;
- do not mix TypeScript 7 locally with TypeScript 5.9 in CI;
- do not add a fake Android binary or patch `getExePath.js`;
- record the decision in ADR-009 after verification.

If verification fails:

- do not downgrade blindly;
- keep TypeScript 5.9 as a test candidate only;
- make Linux CI authoritative for type-check and build;
- record the failed probe and the exact error;
- revisit when the lint ecosystem supports the installed compiler.

### B4. Build-mode policy

| Environment | Command | Reason |
|---|---|---|
| Android local | `next build --webpack` | Turbopack native bindings unavailable |
| CI Phase 1 | `next build --webpack` | Build parity with local; deterministic |
| CI later | `next build` (Turbopack) only after support and parity are proven | Do not mix modes silently |

### B5. Next.js configuration cleanup

When the application configuration is created:

- remove any `eslint` key from `next.config.*`; Next 16 rejects it;
- do not set `typescript.ignoreBuildErrors` as a workaround;
- keep lint, format and type-check as separate scripts;
- document any intentional Next experimental flags;
- do not add a config key merely because an older tutorial used it.

### B6. Application package boundary

`toolbox/package.json` mixes application libraries, browser tools and audit tools. That is acceptable
for a sandbox but unsafe as the production manifest.

Recommended:

- keep `toolbox/` for research/audit dependencies;
- create `app/` (or the approved application directory) with its own `package.json`,
  `package-lock.json`, `tsconfig.json`, Next config and scripts;
- never deploy the toolbox;
- do not let the app import from `toolbox/node_modules` by relative path;
- pin or lock all production dependencies;
- keep the app’s dependency graph smaller than the toolbox graph.

This is a Phase 1 implementation change after approval, not part of this audit.

---

## 5. Workstream C — Lint, format, tests and scripts

### C1. TypeScript lint support

Add a compatible TypeScript ESLint integration:

```bash
# Example only; requires approval.
npm install --save-dev --save-exact typescript-eslint@8.74.0
```

Create one flat ESLint configuration shared by the app and tool scripts (TypeScript + JavaScript,
ignores for generated output, no secrets rule set yet). Do not enable rules that require network
access.

Acceptance:

- `npx eslint .` exits 0 on the clean baseline;
- a deliberately bad TypeScript fixture produces a lint error;
- generated directories are ignored;
- the config does not parse secrets or environment files;
- the command is wired into CI.

### C2. Scripts

Add scripts to the application package (and, where useful, the toolbox):

```json
{
  "scripts": {
    "dev": "next dev --webpack",
    "build": "next build --webpack",
    "start": "next start",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "test": "vitest run",
    "test:watch": "vitest",
    "audit:high": "npm audit --audit-level=high",
    "browser:smoke": "node scripts/browser-smoke.mjs",
    "a11y:smoke": "node scripts/a11y-smoke.mjs"
  }
}
```

The browser/a11y scripts are future files; they must use the verified Chromium path and an isolated
profile. Do not add a script that pretends a Playwright test ran locally.

### C3. Formatting

Adopt Prettier as the single formatter. The probe confirmed it works and found unformatted fixture
files. Add a `.prettierignore` for generated output, lockfiles and vendored assets. Do not reformat
the entire repository in the same commit as a behavioural change.

### C4. Unit tests

Keep Vitest. Require:

- a smoke test in CI proving the runner works;
- domain tests for every Phase 1 module;
- ephemeral database tests once `FND-03` exists;
- no test may use real customer data or production credentials.

### C5. Dependency audit

Current state: **13 moderate, 0 high, 0 critical**. All findings are in the Crawlee dependency
chain; `crawlee` is a direct dependency and the advisory fix path is a semver-major change.

Rules:

- gate CI at `--audit-level=high`;
- review the 13 moderate advisories before launch;
- do not run `npm audit fix` or `npm audit fix --force` without a diff review and backup;
- record accepted risk and expiry;
- re-run after any dependency change;
- never expose audit tokens or registry credentials in logs.

---

## 6. Workstream D — CI and quality gates

### D1. CI provider and repository

No CI provider or remote exists. Select one only after repository initialisation and owner approval.
The pipeline contract is provider-neutral; GitHub Actions is a reference implementation, not an
approved vendor decision.

### D2. Required pipeline

```text
checkout
  → Node 24 + npm cache
  → npm ci
  → npm run typecheck
  → npm run lint
  → npm run format:check
  → npm run test
  → npm run build
  → Playwright E2E (once journeys exist)
  → axe critical routes (once routes exist)
  → Lighthouse budgets (once budgets exist)
  → Linkinator against preview (once preview exists)
  → npm audit --audit-level=high
  → upload evidence artifacts
```

### D3. Merge policy

- red CI blocks merge;
- no builder self-approval for the final release;
- type-check, build, E2E, accessibility and performance failures cannot be waived by the builder;
- `ignoreBuildErrors` is forbidden;
- tests requiring provider keys run only in protected contexts;
- PRs from forks receive no production secrets;
- artifacts have retention and access controls.

### D4. CI browser setup

Linux CI may install Playwright browsers:

```bash
npx playwright install --with-deps chromium
```

The Android device must not be used to download or run those browsers. CI may also run Lighthouse
and axe with standard runners, subject to rate limits and test URLs.

---

## 7. Workstream E — Browser lanes

### E1. Local browser harness

Implement the verified local pattern:

- explicit `chromium-browser` executable path;
- `--headless=new`, `--no-sandbox`, `--disable-dev-shm-usage` where required by the environment;
- unique temporary `--user-data-dir` per job;
- local CDP port per process;
- Puppeteer Core attach;
- navigation, DOM, interaction, screenshot, console and header capture;
- deterministic shutdown and orphan cleanup.

### E2. Lane model

| Lane | Local Android | Linux CI |
|---|---|---|
| Static HTTP research | Crawlee `CheerioCrawler` | same |
| Rendered page / screenshot | one Chromium, up to five pages | multiple workers |
| Accessibility | axe-core via CDP | `@axe-core/playwright` |
| Performance | Lighthouse manual `--port` | Lighthouse CI |
| Authenticated session | explicit persistent profile only | encrypted test account |
| AI browser agent | disabled until provider approved | protected environment |

Local concurrency starts at one browser process. Two processes were verified; five were not. Use
a queue, backpressure, per-job timeout and memory guard. Do not label pages as independent
browsers.

### E3. Browser security rules

- no logged-in personal profile;
- no downloads by default;
- no CAPTCHA/paywall/auth bypass;
- respect robots and terms;
- isolate profiles and wipe them after use;
- block local file access except explicit fixtures;
- capture evidence privately;
- never commit screenshots containing customer data or tokens;
- scan for secrets before publishing reports.

### E4. AI browser control

Stagehand local control works with an explicit Chromium path. Browser Harness works over
`BU_CDP_URL`. Both AI layers remain off until:

- an LLM provider is selected;
- spend caps and kill switch exist;
- prompt-injection controls exist;
- data-handling policy is approved;
- test data is synthetic or approved;
- no customer data enters prompts without consent.

---

## 8. Workstream F — Documentation and evidence discipline

After each approved change:

1. Update the relevant audit document with the command and output.
2. Update `docs/CAPABILITY_MATRIX.md` only when the evidence meets the status rules.
3. Link the evidence artifact from the capability row or §20.
4. Record the date and environment.
5. Remove stale claims rather than leaving contradictory notes.
6. Re-run the probe before carrying a `VERIFIED` status forward.

Specific corrections already required by the Phase 1A evidence:

- `QA-04` is no longer “CDP injection unbuilt”; axe injection is verified, but route coverage and
  the blocking gate are still missing.
- `QA-03` has a verified CDP interaction path but no application journeys or CI runner.
- The matrix must not imply five independent browsers.
- Lighthouse evidence must say “manual Chromium `--port`” and “SwiftShader”.
- TypeScript 5.9.3 must remain “candidate” until executed.

---

## 9. Exact implementation sequence

### Gate 0 — Approval

Owner approves this plan, the package-change list, the backup destination and the CI target. No
commands from Gate 1 onward run before that approval.

### Gate 1 — Backup and repository

1. Create archive and checksum.
2. Verify archive listing and restore into a temp directory.
3. Copy archive off-device.
4. `git init -b main`.
5. Set local Git identity.
6. Add root `.gitignore`.
7. Verify no secrets or dependency trees are staged.
8. Baseline commit.

**Exit:** verified backup + clean repository + baseline commit.

### Gate 2 — TypeScript candidate

1. Approve the exact TypeScript version.
2. Install TypeScript 5.9.3 with the lockfile update.
3. Run `npx tsc --version`.
4. Run `tsc --noEmit` on a TypeScript fixture.
5. Run `next build --webpack` on a TypeScript fixture.
6. Record output and diff.
7. Roll back if the candidate cannot type-check or build.

**Exit:** candidate verified, or CI-only fallback formally selected.

### Gate 3 — Lint and scripts

1. Add `typescript-eslint` and flat config.
2. Run `eslint .` on the baseline.
3. Add `typecheck`, `lint`, `format:check`, `test`, `build`, `audit:high` scripts.
4. Add Prettier ignore policy.
5. Verify each script locally.

**Exit:** every script has a recorded result; TypeScript lint is real.

### Gate 4 — Application boundary

1. Create the application package/directory.
2. Add its own manifest, lockfile, TypeScript config and Next config.
3. Pin the approved TypeScript version.
4. Add the minimum app shell required for build verification.
5. Run local type-check and webpack build.
6. Do not add brand claims, pricing, or proof content yet.

**Exit:** clean app build on Android with the approved toolchain.

### Gate 5 — CI

1. Select provider and repository remote.
2. Add the pipeline contract from §6.
3. Install Playwright browsers only in CI.
4. Run type-check, lint, format, tests and build.
5. Add E2E, axe and Lighthouse jobs when the app has routes.
6. Verify red builds block merge.
7. Upload evidence artifacts.

**Exit:** green CI on a clean checkout; no local-only claims.

### Gate 6 — Browser and QA harness

1. Add local browser smoke script.
2. Add a11y smoke script.
3. Add Lighthouse manual-port script.
4. Add queue, concurrency cap and cleanup.
5. Verify one-page, five-page and two-process limits.
6. Add CI Playwright/axe/Lighthouse equivalents.
7. Record artifacts and limitations.

**Exit:** local smoke and CI gates both exist; no five-browser claim.

### Gate 7 — Phase 1 exit review

1. Re-run every command in the matrix.
2. Update evidence dates.
3. Reconcile capability statuses.
4. Confirm no locked decisions were changed.
5. Obtain independent approval.
6. Only then start brand-site implementation.

---

## 10. Required installation changes

| Change | Why | Approval |
|---|---|---|
| `typescript` 7.0.2 → 5.9.3 exact | Removes missing Android native compiler dependency; aligns with lint peer range | Required |
| Add `typescript-eslint` 8.74.0 | TypeScript linting is currently unavailable | Required |
| Add/refresh app package dependencies | Separate application from toolbox; lock runtime graph | Required |
| Install Playwright browsers in Linux CI only | Local Playwright is hard-blocked | Required at CI setup |
| No Chromium install on Android | Verified system binary already exists | Not needed |
| No Wrangler/workerd local install | Unsupported on Android; use CI if Cloudflare is selected | Not approved |
| No AI provider keys yet | Budget/data policy unresolved | Separate later approval |

Do not install a “TypeScript Android binary” from an unofficial source. Do not downgrade unrelated
packages to make the compiler work.

---

## 11. Required project changes

| Change | Owner | Gate |
|---|---|---|
| Root `.gitignore` and Git baseline | Engineering | 1 |
| Verified backup and restore record | Engineering | 1 |
| Exact TypeScript pin and lockfile update | Engineering | 2 |
| TypeScript ESLint config | Engineering | 3 |
| Package scripts and Prettier policy | Engineering | 3 |
| Separate application package | Engineering | 4 |
| Next config without `eslint` key | Engineering | 4 |
| CI pipeline and branch protection | Engineering + owner | 5 |
| Local browser/a11y/Lighthouse harness | Engineering | 6 |
| Capability matrix evidence update | Engineering | 6–7 |
| ADR-009 resolution | Owner + engineering | 2–7 |

---

## 12. Android limitations to record, not hide

- TypeScript 7 native compiler has no Android ARM64 package.
- Turbopack has no Android native bindings.
- Playwright cannot initialise on Android, including `connectOverCDP`.
- `@axe-core/playwright` and Crawlee’s `PlaywrightCrawler` inherit that block.
- Lighthouse’s auto-launch lacks an Android platform entry; manual `--port` is required.
- Wrangler/`workerd` is unsupported on Android.
- Only one Chromium process is comfortable locally; two were tested, five were not.
- WebGL uses SwiftShader; do not claim real-device GPU performance.
- Android background limits can kill long research jobs.
- Android is not a production host, TLS terminator, backup target or email sender.
- AI browser agents require provider credentials, spend controls and a data policy.

---

## 13. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| TypeScript 5.9.3 does not build Next 16 as expected | Medium | High | Fixture first; CI-only fallback; record exact failure |
| Local/CI toolchain divergence | Medium | High | Same Node/TS/npm versions; `npm ci`; webpack parity |
| Package change breaks the lockfile | Medium | Medium | Backup, clean Git, review lock diff, rollback |
| CI is never configured | High | High | Gate 5 before application work; no merge without CI |
| Browser concurrency exhausts memory | Medium | Medium | One process default; queue; two-process cap; monitor |
| AI keys leak or costs run away | Medium | High | No keys in repo; protected env; spend caps; approval |
| Moderate dependency advisories become exploitable | Medium | Medium | Review Crawlee chain; gate high/critical; plan upgrade |
| Backup is never tested | Medium | High | Restore listing + checksum + off-device copy |
| SwiftShader results are mistaken for device performance | High | Medium | Label every result; require device lab for claims |
| Five-lane design is overclaimed | Medium | High | Say “five pages in one browser”; CI/device lab for isolation |
| Brand/pricing decisions leak into implementation | Low | High | Locked-decision review at every gate |

---

## 14. Rollback plan

| Change | Rollback |
|---|---|
| Git baseline | `git restore` / `git revert` to baseline commit |
| TypeScript pin | Restore previous `package.json`/lockfile and `npm ci` |
| Lint packages | Remove config and packages, restore lockfile |
| Next config | Restore previous config; no data migration involved |
| Application scaffold | Remove only the new package after confirming path; backup first |
| CI | Disable workflow; repository content unaffected |
| Browser harness | Kill processes by port/profile; remove temp profiles |

Never roll back by deleting the only backup. Never use `npm audit fix --force` as a rollback.

---

## 15. Phase 1 exit criteria

Phase 1 is complete only when:

- [ ] verified backup exists, restores, and is stored off-device;
- [ ] Git repository exists with a clean baseline and ignore policy;
- [ ] approved TypeScript compiler runs and type-checks;
- [ ] `next build --webpack` passes on the application;
- [ ] TypeScript lint passes;
- [ ] unit tests, formatting and dependency audit are scripted;
- [ ] Linux CI is authoritative and green;
- [ ] local browser smoke, axe and Lighthouse commands are documented and repeatable;
- [ ] Playwright/axe/Lighthouse CI gates are defined;
- [ ] capability matrix reflects only exercised evidence;
- [ ] no locked decision, price, proof claim or brand placeholder was silently changed;
- [ ] independent approval is recorded.

Until these are true, the project remains in Phase 1A remediation, not application implementation.
