# Phase 1 Final Acceptance Plan — Technology Selection and Execution

| Field | Value |
|---|---|
| Document ID | P1-FAP-01 |
| Version | 1.3 — post-review gate closure status |
| Date | 2026-12-03 |
| Status | **Execution partially complete — Phase 1 acceptance is `PARTIAL`** |
| Assessment basis | Read-only repository inspection, safe local execution and independent review on 2026-12-03 |
| Current branch / commit | `main` / documentation closure commit; accepted code target `83be42297f612854e94409d2a2eb954779b51210` |
| Git remote | `origin` — `https://github.com/saifihaji3765-cmd/website-brand-system.git` (public) |
| Working tree | Accepted code clean at the target; documentation-only gate closure updates follow the target |
| Phase 1A verdict | `PARTIAL` — locally verified, not finally accepted |
| Phase 2 | **Not started and must not start until Phase 1 acceptance is complete** |
| Prepared by | Implementation agent; this is not an independent acceptance verdict |

> **Recommendation boundary:** this plan selects and sequences technologies. A subsequent safe local
> execution pass implemented the pinned Linux workflow, production-build Playwright configuration,
> expanded E2E suite, encrypted local backup/restore and review procedure. It did not commit, push,
> run CI, configure branch protection, create an external account, configure an off-device
> destination or appoint an independent reviewer.
>
> **Gate closure update (2026-12-03):** the code target is now `83be422…` on public `main`; Linux CI
> run `47088481441` passed; ruleset `28654669` is active; off-device backup is `DEFERRED BY OWNER`;
> and the independent reviewer returned `PARTIAL — approval withheld` because the raw public CI log
> is not anonymously readable. `PHASE_1_GATE_CLOSURE_EVIDENCE.md` is authoritative for the current
> A1–A13 status. Historical "not executed", "no remote", "no ruleset" or "no reviewer" statements
> below describe the original assessment baseline and are not the current state.
>
> **Locked service levels:** `Essential Website`, `Signature Website`, `3D Experience — Core`,
> `3D Experience — Advanced`, `Immersive Full 3D`. These names are unchanged and must not be
> altered, collapsed or added to.

---

## 1. Executive decision

Phase 1A remediation is implemented in the working tree and passes the local Android command chain.
It is **not** ready for final Phase 1 acceptance. The acceptance target is not immutable, Linux CI
has never run, branch protection is absent, Playwright cannot run locally, encrypted off-device
backup does not exist, and no clean-room independent review has occurred. The current verdict
therefore remains **`PARTIAL`**, and Phase 2 remains blocked.

The recommended technology direction is deliberately conservative:

1. Keep the existing TypeScript `5.9.3` / Next.js `16.4.6` webpack / Vitest `5.1.2` / SQLite
   `node:sqlite` stack. No dependency upgrade is justified by this assessment.
2. Use GitHub Actions on a pinned Linux runner as authoritative Phase 1 CI, with the existing
   `npm run ci` chain and Playwright `1.65.1` Chromium smoke tests.
3. Protect `main` with a GitHub ruleset requiring a pull request, the Linux verification check and
   an independent approval, with force-push and deletion blocked.
4. Add client-side encrypted, off-device snapshots using restic to an owner-approved S3-compatible
   destination with versioning/immutability and a tested restore path.
5. Require a clean-room reviewer, separate from the builder, to accept the exact committed target
   using a fresh Linux checkout and recorded CI evidence.
6. Do **not** select production hosting, authentication, payment provider, PostgreSQL or customer-
   facing capabilities in Phase 1. Those remain Phase 2+ decisions and are not part of this closure.

**Final recommendation:** adopt the above for Phase 1 closure. If the owner rejects the remote,
off-device destination, independent reviewer or required status check, Phase 1 remains `PARTIAL`;
it is not silently waived.

---

## 2. Scope, constraints and classification rules

### 2.1 In scope

- Phase 1 foundation security, policy, authorization, audit, database and health records.
- Local and Linux build, test, migration and backup evidence.
- Linux CI, branch protection, Playwright E2E, encrypted off-device backup and independent
  acceptance.
- Eight-area final risk assessment and the Phase 1 acceptance matrix.
- Exact prerequisites, ordered remediation, commands, measurable tests, dependencies, complexity
  and next steps.

### 2.2 Out of scope

- Phase 2 or any public brand site, marketing page, contact form, upload, chatbot, CRM, email
  outreach, payment, invoice, collection, delivery or customer portal.
- Production hosting, production database, authentication, secret manager and payment provider.
- Any install, dependency change, migration of the working database, deployment, external account,
  financial action or external communication.
- Any commit, push or Git history rewrite.

### 2.3 Finding classification

Only these four labels are used for findings and acceptance areas:

| Label | Meaning |
|---|---|
| **VERIFIED** | Exercised successfully against the actual repository/environment, with command output or artifact evidence. |
| **PARTIAL** | Some components are exercised and pass; at least one required end-to-end component is absent or unverified. |
| **MISSING** | Not implemented or not performed; no hard external blocker has been reproduced. |
| **BLOCKED** | A platform, provider, credential, remote or other named external constraint prevents the check from running. |

`Passed` and `failed` below describe command outcomes, not finding classifications.

### 2.4 Assessment-only constraints honored

- This plan was initially prepared as a read-only assessment. A later safe execution pass added the
  encrypted-backup scripts/test, the production-build Playwright configuration, the final execution
  report and documentation updates. It did not commit, push, deploy, connect an external account,
  change production data or alter the working database.
- `npm run test:e2e` was attempted only to record the Android platform failure. The production-build
  runtime smoke used a temporary isolated database. The working database hash was recorded before
  and after the execution pass.

### 2.5 Preserved operating constraints

- Payment authorization remains the only routine owner authorization gate.
- Agents cannot execute restricted financial, legal or account-ownership actions.
- Legal, contractual and account-ownership matters remain outside the agent runtime.
- A builder cannot verify or authorize its own final work; independent acceptance is mandatory.
- No customer-facing or Phase 2 capability is implemented or approved by this plan.

---

## 3. Current repository and evidence baseline

### 3.1 Repository state

| Check | Observed |
|---|---|
| Branch | `main` |
| HEAD | `22f83c26501da90bac87c3aac6f565175293883d` |
| Remote count | `0` |
| Working tree | Uncommitted; exact current list and evidence are in `PHASE_1_FINAL_EXECUTION_REPORT.md` |
| `git diff --check` | Exit `0` |
| Working database SHA-256 | `64136f4860569e3eecc37c0324644f325dea859872cb7531645364088a4e218d` |
| Working database schema | Version `1`; `PRAGMA integrity_check` → `ok`; 4 health rows |
| Remediation commit | None; Phase 1A changes are uncommitted |

### 3.2 Commands re-executed on 2026-12-03

| Command | Observed outcome | Evidence |
|---|---|---|
| `npm run ci` | Passed, exit `0` | Typecheck, lint, formatting, 7 files / 47 tests, synthetic backup/restore, encrypted backup/restore and tamper rejection, fresh migrations `[1,2]` then no-op, Next.js webpack build 3/3 static pages, audit 0 vulnerabilities |
| `npm run test:e2e` | Failed, exit `1` | `Error: Unsupported platform: android` before browser launch |
| Production server smoke | Passed | Isolated temporary DB: `/` `200`, `/api/health` healthy, unknown route `404` |
| `sha256sum .data/foundation.db` | Same hash before and after | Working database was not modified |
| `sqlite3 .data/foundation.db ...` | `ok`, version `1`, 4 health rows | Read-only integrity query |
| Archive checksum/gzip/list | Passed | Final Phase 1A archive `663789ae...`; 391 entries; gzip OK; checksum file OK; excluded paths absent |

### 3.3 Existing backup evidence

| Artefact | Evidence |
|---|---|
| Pre-Phase 1A archive | `f21ce4a874e59e8353a52e40c7313d8199390660cf4db6901cbfaf334a15bd8e`; 396 entries; restored 243 files; `git fsck --full --strict` exit `0` |
| Final Phase 1A archive | `663789aeadf680d93765ff29c913859a998d9f4a7447a46f1c523b0c9bd6759f`; 391 entries; restored 243 files; `git fsck --full --strict` exit `0` |
| Final archive current checks | SHA-256, gzip and exclusion check re-run successfully on 2026-12-03 |
| Database backup | Post-migration copy `35ae0f4cb99434c7e520375b4f92bc1c31f2d83ec2ab0b75595cee5f047640c7`; integrity `ok`; restore byte-identical |
| Off-device copy | **None**; both verified archives are on-device only |

### 3.4 Current state conclusion

The local engineering work is real and repeatable. The missing evidence is external and
authoritative: a clean Linux checkout, a protected remote, a Linux E2E run, an encrypted off-device
copy and an independent reviewer. Documentation alone is not acceptance evidence.

---

## 4. Implementation inventory

### 4.1 Security, policy and data foundation

| Path / capability | What exists | Classification | Evidence / gap |
|---|---|---|---|
| `packages/foundation/src/security/authority.ts` | Server-derived A/B/C/D class; routine namespaces; denied, destructive and unregistered patterns | **PARTIAL** | Covered by local tests and recorded probes; no production identity or endpoint enforcement |
| `packages/foundation/src/policy/engine.ts` | Mandatory tool name and data scopes; active-policy hash/`routineActions`; authorization pre-validation; denied-action audit; no agent financial execution | **PARTIAL** | 47-test local suite passes; no payment provider, dual control or customer approval path |
| `packages/foundation/src/db/migrations/0001_phase1_foundation.sql` | Nine foundation tables plus migration ledger; append-only audit/actions/health | **PARTIAL** | SQLite only; not all domain tables |
| `packages/foundation/src/db/migrations/0002_phase1a_security_integrity.sql` | Append-only policy versions; verified/closed incident evidence immutability; resolved/closed guards | **PARTIAL** | Tested on isolated database copies; SQLite-specific triggers, no PostgreSQL parity |
| `packages/foundation/src/db/migrations.ts` | Checksummed, transactional migration runner | **PARTIAL** | Fresh and idempotent paths pass locally; production target absent |
| Audit and incident records | Correlated audit evidence, redaction, independent verification, health events | **PARTIAL** | Append-only enforcement tested; no read access control, retention or tamper-evident chain |
| Configuration and logging | Fail-fast typed config; JSON logger; recursive redaction | **PARTIAL** | Local tests pass; no secret manager, log store or shipping |

### 4.2 CI and browser verification

| Path / capability | What exists | Classification | Evidence / gap |
|---|---|---|---|
| `.github/workflows/phase-1-ci.yml` | Ubuntu 24.04 job with SHA-pinned actions, Node 24.22.3, npm 12.2.3, `npm ci`, Playwright Chromium, `npm run ci`, `db:migrate`, E2E, failure artifacts, least privilege, timeout and concurrency | **BLOCKED** | Workflow is hardened but has never run; no remote, runner authorization or run URL |
| `package.json` scripts | `ci`, `ci:linux`, `db:migrate:fresh`, `test:backup`, `test:encrypted-backup`, `audit:high` | **PARTIAL** | `npm run ci` passed locally on 2026-12-03, including the encrypted backup drill; Linux E2E remains unrun |
| `apps/web/playwright.config.ts` | Chromium project; CI retries/workers; trace on first retry; HTML/GitHub reporter; production `next start` web server | **BLOCKED** | Android launch fails; no Linux run; configuration targets the production build with a CI-only database |
| `apps/web/e2e/foundation.spec.ts` | Seven production-build checks: shell/title, landmarks, responsive widths, 404, history, health and safe fields | **BLOCKED** | Spec is defined and locally smoke-checked only through a production server; no authoritative Linux Playwright execution |
| Branch protection / ruleset | None | **BLOCKED** | No remote or provider configuration; required check cannot be attached |

### 4.3 Backup and recovery

| Path / capability | What exists | Classification | Evidence / gap |
|---|---|---|---|
| `scripts/backup-repository.sh` | Tar/gzip archive; SHA-256 and listing; gzip/checksum verification; exclusions | **VERIFIED** | Synthetic backup test and current archive checks pass |
| `scripts/restore-repository.sh` | Checksum verification; empty-target guard; restore count | **VERIFIED** | Synthetic restore test passes; actual archive restore was recorded on 2026-12-02 |
| `scripts/test-backup-restore.sh` | Fixture test for excluded paths and restored documentation | **VERIFIED** | `npm run test:backup` passed on 2026-12-03 |
| Database backup | SQLite `VACUUM INTO`; SHA-256; integrity and restore checks | **PARTIAL** | Local copies pass; no production RPO/RTO, PITR or off-site copy |
| Encrypted local backup | AES-256-GCM bundle with authenticated header, key permissions, excluded paths, tamper rejection and isolated restore | **VERIFIED** | `npm run test:encrypted-backup` passed on 2026-12-03 |
| Encrypted off-device backup | No remote destination or independent key custody | **BLOCKED** | No destination, retention, escrow or restore target; encrypted bundles and keys remain on-device |

### 4.4 Documentation and governance

| Path / capability | What exists | Classification | Evidence / gap |
|---|---|---|---|
| `docs/CAPABILITY_MATRIX.md` | 101 capabilities; statuses limited to the four labels; evidence log | **PARTIAL** | Local evidence recorded; no Linux run, off-site backup or independent gate |
| `docs/phase-1/PHASE_1A_REMEDIATION_REPORT.md` | H1–H4 and M1–M6 remediation, commands, probes and residual risks | **PARTIAL** | Self-authored report; not independent acceptance |
| `docs/phase-1/BACKUP_AND_RECOVERY.md` | Local backup procedures and evidence; off-device gap | **PARTIAL** | Correctly documents the missing off-device control |
| `docs/phase-1/BUILD_AND_CI_RUNBOOK.md` | Local/CI parity, first-run checklist and restrictions | **PARTIAL** | CI remains unrun |
| `docs/phase-1/SECURITY_FOUNDATION.md` | Implemented controls and residual security gaps | **PARTIAL** | No production identity, secret manager, read access control or key management |
| Independent acceptance record | None | **MISSING** | Builder cannot verify or authorize its own final work |

### 4.5 Deliberately absent Phase 2+ capabilities

The following are not Phase 1 findings and were not built: public brand pages, customer forms,
uploads, chatbot, CRM, email outreach, payments, invoices, collections, delivery, customer portal,
production authentication, production hosting and production PostgreSQL. Their absence does not
authorize starting them; it confirms scope containment.

---

## 5. Technology comparison and final recommendation

### 5.1 Comparison

| Decision | Options considered | Recommendation | Rationale | Principal risk / trade-off |
|---|---|---|---|---|
| Authoritative CI | GitHub Actions; GitLab CI; self-hosted Linux runner; Android-local only | **GitHub Actions on a pinned Linux runner** | Workflow already exists; clean checkout; Node 24; Playwright and artifact upload supported; no server to maintain | Vendor dependency, private-repo minutes/plan limits, action supply chain |
| Branch protection | GitHub ruleset; classic branch protection; manual checklist | **GitHub ruleset requiring PR, check and independent approval** | Enforceable server-side; blocks force-push and deletion; makes acceptance evidence auditable | Owner/admin bypass must be closed; a second reviewer is required |
| Browser E2E | Playwright; Cypress; Puppeteer/CDP; manual smoke only | **Playwright `1.65.1`, Chromium-only for Phase 1** | Already pinned and configured; Linux supported; trace/report artifacts; no new dependency | Chromium-only; seven checks cover foundation journeys; Android is not evidence |
| E2E target | Development server; production build | **Run acceptance E2E against the production build** | Implemented: the Playwright web server runs `next start`, so CI exercises the built application | Production-build E2E still needs a Linux run before acceptance |
| Off-device backup | restic + S3-compatible storage; `age` + `rclone`; provider snapshots; on-device only | **restic to an owner-approved S3-compatible destination** | Client-side encryption, snapshots, deduplication, integrity checks; portable S3 API | Key loss, credential theft, vendor cost, restore time, Android packaging |
| Independent acceptance | Same agent self-review; documentation review; clean-room Linux reviewer | **Separate clean-room reviewer on a fresh Linux checkout** | Satisfies the locked independence rule and tests the actual committed target | Reviewer availability; must not edit the branch being accepted |
| Production platform | Any host/database/auth/payment selection | **No selection in Phase 1** | Phase 1 closure does not require production infrastructure; selecting now would exceed scope | Phase 2 remains blocked on owner decisions |

### 5.2 Final technology selection

**Keep the current application and test stack.** The verified local stack is TypeScript `5.9.3`,
Next.js `16.4.6` with webpack, React `19.3.1`, Vitest `5.1.2`, Playwright `1.65.1` on Linux and
SQLite `3.54.1` via `node:sqlite`. No upgrade, ORM, framework migration or new application
dependency is recommended for Phase 1 closure.

**Authoritative execution:** GitHub Actions, Linux, Node 24.22.3, npm 12.2.3,
`npm ci --no-audit --no-fund`, Playwright Chromium, the existing `npm run ci` chain, a CI-only
migrated database and `npm run test:e2e`. The workflow uses SHA-pinned actions, `ubuntu-24.04`, a
30-minute timeout, one concurrency group and `contents: read`. It still needs a provider, remote and
first run.

**Change control:** GitHub ruleset on `main` requiring a pull request, the Linux verification check,
an independent approval and resolved conversations; block force-push and deletion. Required status
checks must be attached only after the first successful run exists.

**Encrypted off-device recovery:** the repository now produces AES-256-GCM encrypted bundles
(`npm run backup:encrypt`) containing the source archive and optional SQLite `VACUUM INTO` copy.
For off-device recovery, transfer those bundles or use restic snapshots to an owner-approved
S3-compatible bucket with versioning and, where available, object lock. Keep the existing
tar.gz/checksum workflow as a local convenience and verification layer, not as the only copy. Store
the encryption key/restic password outside the repository under owner-approved custody; test
restoration to a clean directory before relying on it.

**Independent acceptance:** a different person or separately authorized review agent, in a fresh
Linux clone/container, read-only against the exact commit, with no ability to edit the branch. The
reviewer records commands, exit codes, run URL, artifact identifiers, commit SHA and a verdict.

**Explicit non-selection:** no production host, production PostgreSQL, auth provider, secret-manager
vendor or payment provider is selected here. Those decisions must not be inferred from this plan.

---

## 6. Current versus target architecture

### 6.1 Current

```text
Android 13 / Termux
  ├─ local git main, no remote
  ├─ 18 modified + 9 untracked files, no commit
  ├─ npm run ci passes locally (47 tests; encrypted backup drill; build; audit; temp migrations)
  ├─ Playwright E2E configured for the production build; Android launch fails
  ├─ local plaintext and AES-256-GCM encrypted backups on the same device
  ├─ SQLite working DB schema version 1 (v2 tested only on copies)
  └─ self-authored evidence only

GitHub workflow file exists and is hardened but is inert: no remote, no run, no branch protection
```

### 6.2 Target for Phase 1 closure

```text
Owner-approved remote
  └─ immutable remediation commit + pull request
       ├─ GitHub Actions on pinned Linux runner
       │    ├─ npm ci
       │    ├─ Playwright Chromium install
       │    ├─ npm run ci  (typecheck/lint/format/tests/backup/migrations/build/audit)
       │    ├─ CI database migration
       │    └─ npm run test:e2e  (production-build smoke)
       ├─ protected main
       │    ├─ required check: Linux verification
       │    ├─ independent approval
       │    └─ force-push/deletion blocked
       ├─ restic encrypted off-device snapshots
       │    ├─ source archive / Git history
       │    ├─ SQLite VACUUM INTO backup
       │    └─ clean restore drill + key recovery record
       └─ clean-room independent reviewer
            └─ signed Phase 1 acceptance verdict at the exact commit

Production hosting / auth / payments / PostgreSQL: not part of Phase 1 closure
```

### 6.3 Architecture gaps

| Layer | Current | Target | Classification |
|---|---|---|---|
| Source control | Local `main`, no remote, uncommitted remediation | Remote, immutable commit, PR, protected `main` | **PARTIAL** |
| Execution | Android local checks | Linux runner authoritative; Android non-authoritative | **BLOCKED** |
| Verification | Seven production-build Playwright checks defined; local launch blocked | Playwright Chromium passes in Linux CI | **BLOCKED** |
| Recovery | On-device plaintext archives, SQLite copies and AES-256-GCM bundles | Encrypted off-device snapshots with restore drill | **BLOCKED** |
| Governance | Builder report | Clean-room independent acceptance | **MISSING** |
| Data | SQLite v1 working DB; v2 tested on copies | No production database decision in Phase 1 | **PARTIAL** |
| Identity/secrets | No production auth or secret manager | Deferred to Phase 2+ | **MISSING** |
| Hosting | Android explicitly not production | Deferred to owner decision | **MISSING** |

---

## 7. Exact prerequisites

### 7.1 Phase 1 closure prerequisites

| # | Prerequisite | Why it is required | Owner / authority | Current classification |
|---:|---|---|---|---|
| P1 | Owner approves committing the reviewed remediation and this plan | CI and clean-room review require an immutable target; the current tree is mutable | Owner + Engineering | **PARTIAL** |
| P2 | Owner selects an approved remote/CI provider, repository visibility and account | No remote exists; workflow cannot run | Owner | **BLOCKED** |
| P3 | Owner approves CI budget/plan, runner image policy and action-pinning policy | Private-repo minutes and supply-chain controls are unresolved | Owner + Engineering | **MISSING** |
| P4 | A clean Linux CI run passes at the exact commit | Local Android checks are not authoritative | Engineering | **BLOCKED** |
| P5 | Branch protection requires the Linux check and independent approval | A green run without merge protection is not a gate | Owner + Engineering | **BLOCKED** |
| P6 | Owner approves an encrypted off-device destination and key custody | On-device-only archives do not survive device loss | Owner + Engineering | **BLOCKED** |
| P7 | Owner approves backup frequency, retention, RPO/RTO and restore-drill cadence | These are policy decisions, not code defaults | Owner | **MISSING** |
| P8 | Independent reviewer is available, separate from the builder | Locked independence rule; self-approval is invalid | Owner | **MISSING** |
| P9 | Reviewer can access the exact commit and CI evidence without editing it | Prevents reviewer-induced drift and self-verification | Owner + Engineering | **MISSING** |
| P10 | Owner accepts or explicitly waives residual risks after the review | Acceptance is an owner decision, not an agent claim | Owner | **MISSING** |

### 7.2 Phase 2+ decisions that remain outside this plan

These are recorded so they are not silently treated as resolved. They do not need to be solved to
close Phase 1, but they block Phase 2 or later work: brand/identity (`U1`, `U2`), legal entity and
terms (`U5`), production hosting (`U9`), authentication (`U10`), retention/legal hold (`U14`),
payment thresholds/dual control (`U18`), guardian oversight (`U20`), deployment risk tiers (`U21`),
budget caps (`U23`) and production PostgreSQL strategy.

---

## 8. Ordered remediation and acceptance tasks

The order is dependency-based. Do not skip ahead to Phase 2 while any prerequisite remains open.

| # | Task | Depends on | Required output | Current classification |
|---:|---|---|---|---|
| 1 | Freeze the acceptance target: review the 18 modified and 9 untracked files, then commit only those files on an approval branch | Owner approval (P1) | Immutable commit SHA; clean status | **PARTIAL** |
| 2 | Create/select the approved remote and push the branch/`main` without force-pushing history | P2 | Remote URL and pushed SHA | **BLOCKED** |
| 3 | Run the Linux workflow on a clean checkout at the exact SHA | P3, P2 | Successful run URL, duration, commit SHA and artifact list | **BLOCKED** |
| 4 | Fix only genuine Linux failures, then re-run; do not weaken a gate to get green | Task 3 | New green run URL and diff review | **BLOCKED** |
| 5 | Apply the Playwright runtime target: production build for acceptance, or explicitly record dev-server scope | Task 3 | E2E configuration/evidence matching the claim | **PARTIAL** |
| 6 | Configure the `main` ruleset: PR, required `Linux verification`, independent approval, no force-push/delete; test a blocked failing check | Task 3, P5 | Ruleset settings and a blocked-merge test record | **BLOCKED** |
| 7 | Select and configure encrypted off-device backup; back up source + database; run `restic check`; restore to a clean directory | P6, P7 | Destination reference, snapshot IDs, checksums, restore evidence | **BLOCKED** |
| 8 | Run clean-room independent review at the exact SHA using CI evidence and local commands | P8, P9, Tasks 3–7 | Signed verdict with findings and residual risk | **MISSING** |
| 9 | Owner accepts the verdict or records a time-boxed, explicit waiver; update matrix/report | P10 | Owner acceptance or waiver record | **MISSING** |
| 10 | Only after acceptance, plan Phase 2 prerequisites separately | Task 9 | Separate Phase 2 authorization | **MISSING** |

During the initial read-only assessment no step in this table was executed. The later safe execution
pass completed the local parts of task 5 (production-build Playwright configuration) and task 7
(encrypted local backup/restore). It prepared, but did not execute, the task 8 clean-room procedure.
It did not complete task 1: nothing was committed. It did not push, run Linux CI, configure branch
protection or a remote destination, or appoint a reviewer. Step 1 still requires explicit owner
approval because the current instruction forbids commits.

---

## 9. Security risks and trade-offs

| Risk / trade-off | Why it matters | Mitigation in the recommended design | Classification |
|---|---|---|---|
| Uncommitted remediation can change before review | Reviewer could accept a different tree than CI or the owner sees | Commit an immutable target; require clean status and exact SHA | **PARTIAL** |
| No remote or CI run | Local Android success is not authoritative; no independent log | Linux CI clean checkout; record run URL and artifact | **BLOCKED** |
| No branch protection | Direct pushes, force-pushes or unreviewed merges can bypass the gate | Ruleset on `main`; required check; independent approval; test blocked merge | **BLOCKED** |
| GitHub Action tags are mutable | Supply-chain compromise of `@v4` actions could alter CI | Actions are pinned to reviewed commit SHAs; least `contents: read`; no secrets in workflow | **VERIFIED** |
| Production-build E2E has not run | A local smoke could be mistaken for proof that the built application passes the suite | Playwright starts `next start` with a CI-only database; the Linux run and artifact are still required | **BLOCKED** |
| Chromium-only smoke tests | Firefox/WebKit and real customer journeys are uncovered | Phase 1 accepts seven Chromium production-build checks only; add cross-browser in Phase 2 when a public site exists | **PARTIAL** |
| Android Puppeteer smoke is mistaken for Playwright evidence | Conflates two tools and two environments | Keep Puppeteer as local manual smoke; Playwright acceptance only on Linux | **PARTIAL** |
| On-device-only encrypted archives | Device loss, theft or malware destroys both the archive and its local key | Local AES-256-GCM bundles protect archives at rest, but an owner-approved off-device destination and separate key custody are still required | **BLOCKED** |
| Backup password/key loss | Encrypted backup becomes unrecoverable | Key permissions and repository exclusion are enforced; custody, escrow and restore cadence remain owner decisions | **MISSING** |
| SQLite-only integrity triggers | Production PostgreSQL may not enforce equivalent immutability | Treat as Phase 1 local evidence; reimplement and test in the production database phase | **PARTIAL** |
| No production auth/RBAC/secret manager | The policy engine has no production caller boundary | Defer to Phase 5 identity work; do not expose the engine publicly | **MISSING** |
| No secret-scanning or SBOM gate | A committed credential or unreviewed dependency could pass local checks | Enable provider secret scanning/push protection; add a scan/SBOM gate before production | **MISSING** |
| Independent reviewer is absent | Builder self-approval violates a locked rule | Separate reviewer in a clean environment; owner records the verdict | **MISSING** |

**Proposed Phase 1 trade-off, subject to owner acceptance:** Chromium-only smoke and SQLite-local
evidence are acceptable only for the Phase 1 foundation, not for production launch. They must not be
described as production-ready.

---

## 10. Commands eventually needed

Commands that require an owner-approved remote, external destination or independent reviewer were
**not executed**. Current local evidence is in `PHASE_1_FINAL_EXECUTION_REPORT.md`. Placeholders must
be replaced only after the owner approves the remote, provider, destination and reviewer.

### 10.1 Current local evidence (already executed)

```bash
git rev-parse HEAD
git status --porcelain=v1 --branch
git diff --check
npm run ci
npm run test:encrypted-backup
npm run test:e2e                    # expected to fail on Android
sha256sum .data/foundation.db
sqlite3 .data/foundation.db "PRAGMA integrity_check; SELECT MAX(version) FROM schema_migrations;"
```

The historical 2026-12-02 Phase 1A archive checksum was recorded at that time; archive paths in old
reports are not a substitute for a fresh encrypted restore drill.

### 10.2 After owner approval: commit and remote

```bash
# Review the exact paths first. Do not use a blind git add .
git status --porcelain=v1
git diff --check
git switch -c phase-1a-acceptance
git add .github/workflows/phase-1-ci.yml apps/web/playwright.config.ts \
  apps/web/e2e/foundation.spec.ts docs/CAPABILITY_MATRIX.md \
  docs/phase-1/BACKUP_AND_RECOVERY.md docs/phase-1/BUILD_AND_CI_RUNBOOK.md \
  docs/phase-1/DATABASE_SCHEMA_REFERENCE.md docs/phase-1/PHASE_1_IMPLEMENTATION_REPORT.md \
  docs/phase-1/SECURITY_FOUNDATION.md docs/phase-1/PHASE_1A_REMEDIATION_REPORT.md \
  docs/phase-1/PHASE_1_FINAL_ACCEPTANCE_PLAN.md docs/phase-1/PHASE_1_FINAL_EXECUTION_REPORT.md \
  package.json packages/foundation/src/policy/engine.ts \
  packages/foundation/src/security/authority.ts \
  packages/foundation/src/db/migrations/0002_phase1a_security_integrity.sql \
  packages/foundation/tests/incidents-health.test.ts packages/foundation/tests/migrations.test.ts \
  packages/foundation/tests/policy-authorization.test.ts packages/foundation/tests/schema-integrity.test.ts \
  scripts/backup-repository.sh scripts/migrate-fresh.sh scripts/test-backup-restore.sh \
  scripts/encrypted-backup.mjs scripts/encrypted-backup.sh \
  scripts/restore-encrypted-backup.sh scripts/test-encrypted-backup.sh
git commit -m "fix: complete Phase 1A security and integrity remediation"
git remote add origin <approved-remote-url>
git push -u origin phase-1a-acceptance
```

### 10.3 Linux CI and branch protection

```bash
gh workflow run phase-1-ci.yml --ref phase-1a-acceptance
gh run list --workflow phase-1-ci.yml
gh run watch <run-id>
gh run view <run-id> --log
gh api repos/<owner>/<repo>/rulesets
```

Configure the ruleset in the provider UI or approved API: require a pull request, the
`Linux verification` check, independent approval and resolved conversations; block force-push and
branch deletion. Verify by opening a deliberately failing check and confirming merge is blocked.

### 10.4 Encrypted off-device backup

Local encrypted bundles already exist:

```bash
npm run backup:keygen -- /secure/path/website-brand-backup.key
chmod 600 /secure/path/website-brand-backup.key
DATABASE_PATH=/absolute/path/.data/foundation.db \
  npm run backup:encrypt -- /secure/path/website-brand-backup.key /secure/backups
npm run backup:decrypt -- /secure/path/website-brand-backup.key \
  /secure/backups/website-brand-backup-<timestamp>.tar.gz.enc /secure/restore-drill
```

After the owner approves a destination, transfer the encrypted artifact or use restic snapshots:

```bash
export RESTIC_REPOSITORY='s3:https://<approved-endpoint>/<bucket>/website-brand'
export RESTIC_PASSWORD_FILE='<secret-manager-mounted-file>'

restic init
restic backup /path/to/source /path/to/foundation-db-backup.db
restic check --read-data-subset=10%
restic snapshots
restic restore latest --target /path/to/clean-restore-directory
```

The destination bucket must have versioning and, where supported, object lock. Record the snapshot
IDs and restore checksum outside the repository. Never put the restic password in a backup, shell
history, repository file or CI log.

### 10.5 Clean-room independent review

```bash
git clone <approved-remote-url> /path/to/clean-room
cd /path/to/clean-room
git checkout <exact-commit-sha>
git rev-parse HEAD
git status --porcelain=v1
npm ci --no-audit --no-fund
npm run ci
DATABASE_PATH=/path/to/clean-room/.data/review.db APP_URL=http://127.0.0.1:3000 npm run db:migrate
APP_URL=http://127.0.0.1:3000 DATABASE_PATH=/path/to/clean-room/.data/review.db npm run test:e2e
sha256sum .data/review.db
git fsck --full --strict
```

The reviewer must not edit the branch, amend the commit, or accept a different SHA. Evidence belongs
in the acceptance record, not in a mutation of the target.

---

## 11. Tests and measurable acceptance criteria

| ID | Criterion | Command / evidence | Pass threshold |
|---|---|---|---|
| A1 | Exact immutable target | `git rev-parse HEAD`; clean `git status` | Reviewer records one SHA; no uncommitted files |
| A2 | Local regression chain | `npm run ci` | Exit `0`; 47/47 tests pass; 0 failures; build 3/3; audit 0 high/critical |
| A3 | Linux CI | GitHub Actions run | All steps pass on clean Linux checkout; run URL and SHA recorded |
| A4 | Branch protection | Ruleset settings + blocked-merge test | Direct push, force-push and deletion blocked; failing check blocks merge |
| A5 | Playwright E2E | `npm run test:e2e` on Linux | 7/7 Phase 1 production-build tests pass; report/artifact recorded; no Android claim |
| A6 | Local backup regression | `npm run test:backup` | Excluded paths absent before/after restore; retained docs identical |
| A7 | Source archive integrity | `gzip -t`; `sha256sum -c`; `tar -tzf` | Checksum OK; gzip OK; entry count recorded; excluded paths absent |
| A8 | Off-device backup | `restic check`; restore to clean directory | Snapshot readable; restored source and DB integrity pass; checksum recorded |
| A9 | Database recovery | `PRAGMA integrity_check`; isolated restore | `ok`; schema version expected; restored copy byte-identical to backup |
| A10 | Security regression | Vitest + direct policy/authorization probes | Unknown/expired/mismatched authorization denied; policy mutation blocked; closed evidence immutable |
| A11 | Scope containment | Route/file inspection and service catalog | Exactly the five locked names; no Phase 2 customer-facing capability |
| A12 | Independent acceptance | Clean-room review record | Reviewer verdict signed at the exact SHA; no builder self-approval |
| A13 | Owner closure | Acceptance or explicit waiver | Owner records decision; residual risks accepted or remediation reopened |

**Phase 1 acceptance threshold:** A1–A13 must pass, or a documented owner waiver must be recorded for
any non-critical item. A waiver cannot override the locked independence rule or authorize Phase 2
automatically.

---

## 12. External dependencies and owner decisions

| ID | Dependency / decision | Needed for | Current classification | Owner |
|---|---|---|---|---|
| D1 | Remote/CI provider, repository visibility and account | Immutable target and first Linux run | **BLOCKED** | Owner |
| D2 | CI minutes/plan and runner-image policy | Repeatable CI and supply-chain control | **MISSING** | Owner + Engineering |
| D3 | Branch ruleset and independent approver | Merge gate and independence | **BLOCKED** | Owner + Engineering |
| D4 | Encrypted off-device destination, budget and object-lock settings | Recovery from device loss | **BLOCKED** | Owner |
| D5 | Backup key custody, escrow and restore-drill cadence | Recoverability and access control | **MISSING** | Owner + Engineering |
| D6 | Independent reviewer identity and availability | Clean-room acceptance | **MISSING** | Owner |
| D7 | Acceptance of residual risks | Final verdict | **MISSING** | Owner |
| D8 | Production hosting/provider (`U9`) | Phase 2, not Phase 1 closure | **MISSING** | Owner + Architecture |
| D9 | Authentication approach (`U10`) | Phase 4/5 | **MISSING** | Architecture |
| D10 | Payment thresholds, dual control, provider (`U18`, `U8`) | Phase 5/6 | **MISSING** | Owner + guardian/legal |
| D11 | Guardian oversight (`U20`) | Phase 2+ | **MISSING** | Owner + guardian/legal |
| D12 | Deployment risk tiers (`U21`) | Phase 2+ | **MISSING** | Owner + Engineering |
| D13 | Retention, legal hold, privacy (`U14`) | Phase 3+ | **MISSING** | Owner + legal |
| D14 | Budget caps per provider/agent (`U23`) | Phase 7 | **MISSING** | Owner |
| D15 | Production PostgreSQL strategy | Phase 8 or production database phase | **MISSING** | Owner + Architecture |
| D16 | Secret manager/key custody provider | Production secrets and backup keys | **MISSING** | Owner + Engineering |
| D17 | Reporting recipients, cadence and retention | Owner/operations reporting | **MISSING** | Owner |

No external account, provider, payment or communication was created or used to produce this plan.

---

## 13. Complexity estimate

Estimates are relative engineering effort, not calendar dates, prices or commitments.

| Workstream | Relative effort | Main driver |
|---|---|---|
| Commit, remote, first CI run and evidence capture | S–M | Owner approval and provider setup |
| Branch ruleset and blocked-merge test | S | Provider/plan entitlements |
| Playwright acceptance on Linux | S–M | Browser install/network; suite is a foundation smoke set, not full customer journeys |
| Encrypted off-device backup and restore drill | M | Destination, key custody, retention and restore verification |
| Clean-room independent acceptance | M | Reviewer availability and evidence review |
| Final evidence/matrix update and owner sign-off | S | Resolution of findings |
| **Total Phase 1 closure** | **M** | Mostly external provisioning and independent review; no new application feature work |

The largest schedule uncertainty is owner/provider lead time, not code complexity. No Phase 2
implementation is included.

---

## 14. Implemented, tested, passed, failed and blocked state

| Item | Implemented? | Tested? | Observed outcome | Classification |
|---|---|---|---|---|
| Phase 1A H1–H4/M1–M6 remediation | Yes, in working tree | Yes, locally | 47/47 tests pass; direct probes recorded | **PARTIAL** — no commit/CI/independent review |
| Local CI chain | Yes | Yes, 2026-12-03 | `npm run ci` exit `0` | **VERIFIED** |
| Fresh migrations | Yes | Yes, isolated | Applied `[1,2]`; re-run no-op; version 2 | **VERIFIED** (local) |
| Working database | Yes, version 1 | Yes, read-only | Integrity `ok`; 4 health rows; hash unchanged | **PARTIAL** — not migrated to v2 |
| Local source backup/restore | Yes | Yes, synthetic + archive checks | Checksum/gzip/exclusions pass; restore recorded | **VERIFIED** |
| Encrypted local backup/restore | Yes | Yes, 2026-12-03 | AES-256-GCM round trip, exclusion checks, database restore and tamper rejection pass | **VERIFIED** (local) |
| Off-device encrypted backup | No | No | Encrypted bundles and keys remain on-device | **BLOCKED** |
| Linux CI | Workflow pinned and hardened | No | 0 runs; no remote | **BLOCKED** |
| Branch protection | No | No | No ruleset or required check | **BLOCKED** |
| Playwright E2E | Seven-test production-build config | Android attempt failed; Linux not run | `Unsupported platform: android`; production server smoke passed with `curl` | **BLOCKED** |
| Security controls | Yes, local engine | Yes, local tests/probes | No observed class A bypass; policy/evidence mutations blocked | **PARTIAL** — no production caller boundary |
| Restricted financial control | Yes, local records | Yes, local probes | Valid authorization still cannot execute; no provider/dual control | **PARTIAL** |
| Independent acceptance | No | No | Self-authored reports only | **MISSING** |
| Five-level scope | Preserved | Direct inspection | Exact five names; no customer routes | **VERIFIED** |

**Known stale probe:** the old 22-probe `verify-authz.ts` direct-retirement path reports one expected
failure because migration `2` now correctly blocks policy-version mutation. It is not an acceptance
gate; the replacement regression suite covers the behavior.

---

## 15. Final risk assessment — eight areas

| # | Risk area | Current state and risk | Classification | Required gate |
|---:|---|---|---|---|
| R1 | Change control, CI and branch protection | Code target `83be422…` on public protected `main`; Linux run `47088481441` green; ruleset `28654669` active with empty bypass; PR path exercised through passing and failing checks. Direct-push, force-push and deletion rejection are not live-tested. | **PARTIAL** | Live rejection tests only with an owner-approved safe method; otherwise record the platform limitation |
| R2 | Browser and E2E verification | Linux CI annotation reports `7 passed`; local Android execution is unsupported and not claimed. Raw CI log requires authentication. | **VERIFIED** | Broader browser journeys later; preserve log provenance for audit |
| R3 | Backup, recovery and data durability | Local plaintext and AES-256-GCM backups pass, including tamper rejection and isolated restore; off-device backup is deferred by owner; no independent key custody, PITR or RPO/RTO | **DEFERRED BY OWNER** | Owner-approved destination, key custody and remote restore drill before production |
| R4 | Independent acceptance and governance | Separate reviewer session executed at the exact SHA; verdict `PARTIAL — approval withheld`; B-1 is a platform access/provenance limitation; no owner acceptance or waiver yet | **PARTIAL** | Reviewer-controlled authenticated log check or explicit owner waiver; owner acceptance |
| R5 | Authorization, policy and audit security | Local server-derived classes, mandatory tool/scope, policy hash, append-only records pass; no production identity, read access control or tamper-evident chain | **PARTIAL** | Phase 5 identity/RBAC and production audit design; do not expose publicly |
| R6 | Data integrity and production database | SQLite triggers and migration `2` tested; working DB still v1; PostgreSQL parity absent | **PARTIAL** | Keep SQLite as Phase 1 evidence only; production DB migration test later |
| R7 | Platform, secrets and supply chain | No secret manager or secret-scanning gate; workflow actions are SHA-pinned with least privilege, but provider/runner and secret-custody policy are unset | **MISSING** | Secret scanning, owner-approved runner/secret custody |
| R8 | Scope, legal, financial and customer risk | No customer-facing capability was built and the five levels are preserved; payment/dual-control, guardian, legal, retention, hosting and auth decisions remain open | **PARTIAL** | Owner decisions before Phase 2/5; no customer data or financial execution in Phase 1 |

No risk in this table is accepted for production. The only scope acceptance being considered is
Phase 1 foundation closure, and even that remains `PARTIAL` until the gates above are met.

---

## 16. Phase 1 acceptance matrix

| Area | Status | Evidence | Blocking gap |
|---|---|---|---|
| Locked scope and five service levels | **VERIFIED** | Direct catalog/route inspection: `Essential Website`, `Signature Website`, `3D Experience — Core`, `3D Experience — Advanced`, `Immersive Full 3D`; only foundation page and health route exist | None for scope containment |
| Repository baseline and immutable target | **PARTIAL** | `main` at `22f83c2`; 18 modified + 9 untracked files; `git diff --check` clean; no remote | No remediation commit, no remote, no clean target |
| Local build, typecheck, lint, format, tests and audit | **VERIFIED** | `npm run ci` exit `0`; 7 files / 47 tests; build 3/3; 0 high vulnerabilities | Local Android only; not authoritative |
| Local migration and schema integrity | **PARTIAL** | Fresh `[1,2]`; idempotent; isolated v1→v2; working DB `ok` at v1 | Working DB not migrated; SQLite-only |
| Security authority, policy and audit | **PARTIAL** | 47 tests and recorded probes; server-derived authority; policy hash; append-only records | No production identity/endpoint, read access control or audit chain |
| Restricted financial authorization | **PARTIAL** | Hash-bound, single-use, expiry and mismatch denials; valid authorization cannot execute | No provider, dual control, customer approval or production execution |
| Local source backup and restore | **VERIFIED** | Synthetic test passes; final archive SHA/gzip/exclusions checked; prior restore and `git fsck` evidence | Local only |
| Encrypted local backup and restore | **VERIFIED** | AES-256-GCM round trip, excluded-path checks, database restore, checksum and tamper rejection pass | On-device only; no independent key custody |
| Linux CI | **BLOCKED** | Workflow pinned and locally mirrored; local chain passes | No remote, runner, run URL or green clean-checkout result |
| Branch protection | **BLOCKED** | No ruleset or required check | Cannot configure until remote and first run exist |
| Playwright E2E | **BLOCKED** | Seven production-build checks configured; Android fails `Unsupported platform: android`; production server smoke passed with `curl` | No Linux Playwright run |
| Encrypted off-device backup | **BLOCKED** | Encrypted local bundles exist; destination and escrow absent | No destination, independent key custody, retention or off-site restore |
| Independent clean-room acceptance | **MISSING** | No reviewer verdict; reports are builder-authored | No separate reviewer or signed acceptance |
| Final risk assessment and owner decision | **PARTIAL** | This eight-area assessment and acceptance matrix exist | Owner must accept or waive after gates; no acceptance yet |
| **Overall Phase 1 acceptance** | **PARTIAL** | Local remediation is real; authoritative and independent gates are absent | **Do not start Phase 2** |

---

## 17. Exact next steps

1. **Owner:** approve or reject this plan and the Phase 1 closure scope. Do not authorize Phase 2.
2. **Owner:** approve the commit boundary and the 27 reviewed paths (18 modified and 9 untracked
   files, including the final execution report). No commit has been made.
3. **Engineering:** after approval, create the immutable remediation commit and push to the approved
   remote; record the SHA.
4. **Engineering:** run Linux CI on the exact SHA. If it fails, fix only real Linux issues and re-run;
   do not weaken checks, add suppressions or claim green without a URL.
5. **Owner + Engineering:** configure and test the `main` ruleset; require `Linux verification` and
   an independent approval; prove a failing check blocks merge.
6. **Engineering:** confirm the Playwright suite passes against the production build in Linux CI; the
   configuration already starts `next start` with a CI-only database.
7. **Owner + Engineering:** approve and configure the encrypted off-device destination and key
   custody; transfer the existing encrypted bundle or configure restic; run a clean restore and
   record destination, snapshot IDs and checksums outside the repository.
8. **Owner:** appoint the clean-room reviewer. The reviewer runs the exact SHA and issues a signed
   verdict; the builder does not approve its own work.
9. **Owner:** accept the Phase 1 verdict or record a time-boxed waiver. Update the capability matrix
   only from exercised evidence.
10. **Stop:** Phase 2 planning begins only after Phase 1 acceptance is recorded and separately
    authorized. No Phase 2 work is included or approved by this plan.

---

## 18. Sign-off record

| Role | Name / identity | Decision | Date | Evidence reference |
|---|---|---|---|---|
| Implementation agent | — | Prepared plan; not an acceptance authority | 2026-12-03 | This document |
| Independent reviewer | ________________ | ________________ | __________ | ________________ |
| Owner | ________________ | ________________ | __________ | ________________ |

**Current signed verdict:** none. Phase 1 remains `PARTIAL`.
