# Phase 1A Security and Integrity Remediation Report

| Field | Value |
|---|---|
| Document ID | P1A-RR-01 |
| Version | 1.0 |
| Date | 2026-12-02 |
| Status | **PHASE 1A REMEDIATION COMPLETE — VERDICT: PARTIAL** |
| Scope | H1–H4 and M1–M6 remediation, regression tests, local verification, migration/restore drills, CI/E2E assessment |
| Starting commit | `22f83c26501da90bac87c3aac6f565175293883d` |
| Final commit | `22f83c26501da90bac87c3aac6f565175293883d` (no remediation commit; changes are in the working tree) |
| Environment | Android 13 / ARM64, Node `v24.22.3`, npm `12.2.3`, TypeScript `5.9.3`, Next.js `16.4.6` (webpack), SQLite `3.54.1` |
| Pre-change backup | `website-brand-phase1a-pre-20261202T230051.tar.gz`; SHA-256 `f21ce4a874e59e8353a52e40c7313d8199390660cf4db6901cbfaf334a15bd8e` |
| Phase 2 | **NOT STARTED** |

> **Verdict rule:** local remediation is proven by tests and direct probes. Authoritative Linux CI
> and Playwright E2E are not proven because no remote runner or credentials exist and Playwright
> cannot launch on Android. Phase 1A is therefore `PARTIAL`, not accepted, and Phase 2 remains
> blocked.

---

## 1. Executive summary

Phase 1A repaired the four high-severity authority and authorization defects and the six
medium-severity policy, evidence, action-classification and backup/CI defects found during
independent review. The changes are fail-closed and are covered by 47 Vitest tests plus direct
database and policy probes.

Local verification passed: type-check, lint, formatting, 47 tests, repository backup/restore,
isolated fresh migrations, production build and `npm audit` (0 vulnerabilities). Migration `2`
upgrades a version-1 copy in place without touching the working database. A version-2 backup
passes `PRAGMA integrity_check` and restores byte-for-byte. The source archive verifies and restores.

Two verification gates remain blocked:

1. **Linux CI:** `.github/workflows/phase-1-ci.yml` is defined, but the repository has no remote
   and no approved runner/credentials. No CI run has occurred.
2. **Playwright E2E:** local execution fails with `Error: Unsupported platform: android`.
   Android Chromium/Puppeteer is a separate smoke path, not Playwright evidence.

Independent acceptance and several owner decisions also remain open. No Phase 2 work was started.

---

## 2. Defects, root cause and remediation

### 2.1 H1 — Authority class trusted caller input

- **Root cause:** `recordAgentAction` used the caller-supplied `authorityClass` to decide the
  action class. A caller could label a financial action class A.
- **Smallest safe change:** add server-side classification in `authority.ts` for routine
  namespaces and financial, legal/account, destructive, forbidden and unregistered tokens. Derive
  the class from `actionType` and `toolName`; require the caller’s assertion to match; store the
  derived class in `agent_actions`.
- **Regression tests:** caller-class conflict, financial label with omitted tool, denied tool
  injected into an allowlist, unregistered action/tool.
- **Result:** `charge` declared as A is blocked as class B; `crm.read` plus `payment.execute` is
  blocked as class D; unregistered names cannot execute as class A.

### 2.2 H2 — Omitted tool or data scope bypassed boundaries

- **Root cause:** missing `toolName` disabled the allowlist check (`!input.toolName || ...`) and
  missing `requestedDataScopes` disabled the scope check.
- **Smallest safe change:** class A execution now requires a non-empty `toolName` and a non-empty
  `requestedDataScopes` array containing only non-empty strings. Missing or malformed values are
  recorded as blocked actions.
- **Regression tests:** omitted tool name; omitted scopes; empty-string scope; denied tool/scope
  audit rows.
- **Result:** omissions deny instead of bypass.

### 2.3 H3 — Active policy content was not enforced

- **Root cause:** policy `content_json` was stored but action classification only used an allowlist;
  a policy’s `routineActions` list had no effect.
- **Smallest safe change:** recompute SHA-256 over `content_json`, require a JSON object with a
  valid string-array `routineActions`, and require the requested class A action type to appear in
  that array. Any hash, JSON or shape failure blocks the action.
- **Regression tests:** out-of-policy action; corrupted content hash; malformed `routineActions`.
- **Result:** `crm.export_all` is blocked even when the tool is allowlisted and the caller declares
  class A.

### 2.4 H4 — Invalid authorization IDs caused raw FK failures

- **Root cause:** `authorizationRequestId` was inserted directly. Unknown IDs raised a foreign-key
  error after the denial path was already lost; status, expiry, subject and action were not fully
  validated before insert.
- **Smallest safe change:** resolve the authorization ID before insert. Unknown, non-authorized,
  expired, subject-hash-mismatched, subject-mismatched and action-mismatched records produce a
  blocked `agent_actions` row, a correlated audit event, and a null FK for unknown IDs.
- **Regression tests:** unknown ID stores null FK; expired authorization; wrong subject; wrong
  subject hash; wrong action; audit correlation.
- **Result:** denial is recorded without a foreign-key error and without trusting a supplied ID.

### 2.5 M1 — Policy versions were mutable

- **Root cause:** no database guard prevented direct `UPDATE` or `DELETE` of `policy_versions`.
- **Smallest safe change:** forward migration `0002_phase1a_security_integrity.sql` adds
  `trg_policy_versions_no_update` and `trg_policy_versions_no_delete`.
- **Regression tests:** direct update and delete both abort with `policy_versions is append-only`.
- **Result:** policy changes require a new version.

### 2.6 M2 — Closed-incident evidence was mutable

- **Root cause:** application state checks did not survive direct SQL. Verified/closed evidence and
  verification status could be rewritten.
- **Smallest safe change:** the forward migration adds verified/closed evidence immutability,
  resolved-transition and closed-record guards, and a resolved/closed delete guard. Reopening a
  closed incident is allowed without rewriting prior evidence.
- **Regression tests:** evidence/summary/verification-status updates abort; delete aborts; evidence
  remains immutable after reopening.
- **Result:** direct SQL cannot rewrite verified or closed evidence.

### 2.7 M3 — Action classification was incomplete

- **Root cause:** the classifier did not cover all architecture tool namespaces and did not treat
  destructive or unregistered tools as restricted.
- **Smallest safe change:** add routine namespaces (`web`, `browser`, `lead`, `email`, `docs`, `kb`,
  `ticket`, `incident`, `escalation`, `price`, and others used by the architecture), explicit
  denied tools, and destructive/forbidden patterns. Registration rejects any non-routine tool.
- **Regression tests:** financial, legal, destructive and unregistered tools rejected at
  registration; denied tool injected after registration still blocked at action time.
- **Result:** the allowlist cannot authorize a restricted tool.

### 2.8 M4/M5 — Backup docs, exclusions and restore evidence diverged

- **Root cause:** `toolbox/storage/` was documented as excluded but was present in an earlier
  archive; `.env` and `.env.local` were not excluded; the backup script did not verify its own
  checksum or gzip integrity.
- **Smallest safe change:** add the missing exclusions; make the script run `sha256sum -c` and
  `gzip -t`; extend the synthetic test to assert excluded paths are absent before and after
  restore; document the actual archive contents and checksums.
- **Regression tests:** `npm run test:backup` asserts dependency trees, build output, `.data`,
  logs, `toolbox/storage`, loose `*.log` files and `.env` are absent, then restores and diffs
  retained documentation.
- **Result:** backup claims match script behaviour.

### 2.9 M6 — Local Android checks were conflated with Linux CI

- **Root cause:** the runbook and workflow did not clearly separate local Android checks from
  authoritative Linux checks; the CI chain did not run the same isolated migration path.
- **Smallest safe change:** add `npm run db:migrate:fresh`; make `npm run ci` run typecheck, lint,
  format, tests, backup test, isolated migration, build and audit; add `ci:linux` with E2E; update
  the workflow to install Playwright, run `npm run ci`, migrate the CI database, then run E2E.
- **Verification:** workflow file reviewed and command chain exercised locally. Linux execution
  remains blocked.
- **Result:** local and CI commands are aligned; no green CI claim is made.

---

## 3. Files changed

| File | Reason |
|---|---|
| `packages/foundation/src/security/authority.ts` | Server classification, denied tools, destructive/forbidden patterns, routine namespaces |
| `packages/foundation/src/policy/engine.ts` | H1–H4 enforcement; mandatory tool/scope; policy hash/content; authorization pre-validation; audit |
| `packages/foundation/src/db/migrations/0002_phase1a_security_integrity.sql` | Policy append-only and incident evidence immutability triggers |
| `packages/foundation/tests/policy-authorization.test.ts` | H1–H4 and financial regression tests |
| `packages/foundation/tests/schema-integrity.test.ts` | Policy immutability and policy-content fail-closed tests |
| `packages/foundation/tests/incidents-health.test.ts` | Verified/closed evidence immutability tests |
| `packages/foundation/tests/migrations.test.ts` | Migration version 1→2 and idempotency expectations |
| `scripts/backup-repository.sh` | Exclusions and archive checksum/gzip verification |
| `scripts/test-backup-restore.sh` | Excluded-path and restore assertions |
| `scripts/migrate-fresh.sh` | Isolated fresh migration and idempotency check |
| `package.json` | `db:migrate:fresh`, hardened `ci`, Linux `ci:linux` |
| `.github/workflows/phase-1-ci.yml` | Aligned Linux CI steps; Playwright install; CI database migration |
| `docs/phase-1/DATABASE_SCHEMA_REFERENCE.md` | Migration 2, triggers, immutability, hash enforcement |
| `docs/phase-1/SECURITY_FOUNDATION.md` | Actual authority, policy, authorization and evidence controls |
| `docs/phase-1/BUILD_AND_CI_RUNBOOK.md` | Migration version 2, test totals, local/CI parity |
| `docs/phase-1/BACKUP_AND_RECOVERY.md` | Exclusions, archive checks, isolated drill, working-DB note |
| `docs/CAPABILITY_MATRIX.md` | Phase 1A evidence; statuses limited to VERIFIED/PARTIAL/MISSING/BLOCKED |
| `docs/phase-1/PHASE_1A_REMEDIATION_REPORT.md` | This report |

No locked service-level names were changed. No customer-facing page, chatbot, form, payment,
invoice, collection, delivery or Phase 2 capability was added. No dependency was added or upgraded.

---

## 4. Verification commands and results

All commands were run from `/data/data/com.termux/files/home/website-brand` on 2026-12-02.

| Command | Result |
|---|---|
| `git rev-parse HEAD` | `22f83c26501da90bac87c3aac6f565175293883d` |
| `git status --porcelain=v1 --branch` at start | `## main` |
| `npm run typecheck` | Exit 0; both workspaces pass |
| `npm run lint` | Exit 0 |
| `npm run format:check` | Exit 0; all files match |
| `npm test` | 7 files, **47 tests passed**, 0 failed, 0 skipped |
| `npm run test:backup` | Passed; excluded paths absent before/after restore |
| `npm run db:migrate:fresh` | Applied `[1,2]`; re-run no-op; `currentVersion: 2` |
| `npm run build` | Next.js 16.4.6 webpack; 3/3 static pages; TypeScript passed |
| `npm run audit:high` | `found 0 vulnerabilities` |
| `npm run ci` | Exit 0 (full chain above) |
| `npm run test:e2e` | Exit 1; `Error: Unsupported platform: android` |
| `npx tsx` Phase 1A probes | All intended checks passed; see §6 and §7 |
| Puppeteer/Chromium smoke | Exit 0; heading, placeholder, `/api/health` 200; screenshot captured |

### 4.1 Totals

| Category | Passed | Failed | Skipped | Blocked |
|---|---:|---:|---:|---:|
| Vitest tests | 47 | 0 | 0 | 0 |
| Direct Phase 1A probes | 12 | 0 | 0 | 0 |
| Local CI chain stages | 8 | 0 | 0 | 0 |
| Linux CI | 0 | 0 | 0 | 1 |
| Playwright E2E | 0 | 0 | 0 | 1 |

The old 22-probe `verify-authz.ts` still reports one expected stale failure: it tries to directly
retire an active policy version, which migration `2` now correctly blocks as append-only. The
current regression suite covers the replacement behaviour.

---

## 5. Migration and restore evidence

The working database was never used as a migration target. A copy was upgraded and backed up:

| Step | Result |
|---|---|
| Working database before drill | SHA-256 `db3e4ada0d3229ef79264b9b60bfbaa649c96fcc3eff60c79ac662116b8957b7`; integrity `ok`; version `1` |
| Pre-migration backup | SHA-256 `79c9c6c48da902ee88edab1d1ab8f1877740f228cb3c9367735fab9bb63a220e`; 2 health rows |
| Isolated upgrade | `applied: [2]`, `alreadyApplied: [1]`, `currentVersion: 2` |
| Post-migration backup | SHA-256 `35ae0f4cb99434c7e520375b4f92bc1c31f2d83ec2ab0b75595cee5f047640c7` |
| Schema checks | 10 tables, 12 triggers, integrity `ok`, 2 health rows |
| Restore copy | Byte-identical to post-migration backup; integrity `ok`; version `2` |
| Working database after drill | Unchanged by the drill |

A later local application smoke test appended two health observations to the working database. The
working file is now SHA-256 `64136f4860569e3eecc37c0324644f325dea859872cb7531645364088a4e218d`,
with schema version `1`, integrity `ok` and 4 health rows. No migration or restore wrote to that
path. This is an application write, not an overwrite by the verification drill.

---

## 6. Authorization bypass retest

| Probe | Observed |
|---|---|
| Class A action with omitted `toolName` | Blocked: tool name required |
| Class A action with omitted `requestedDataScopes` | Blocked: scopes required |
| Financial `charge` declared as class A | Blocked; server class B |
| `billing.submit` declared class A | Blocked; server class D |
| `stripe.charge` declared class A | Blocked; server class B |
| `crm.export_all` inside policy | Blocked: not permitted by active policy |
| Denied tool inserted into agent allowlist | Blocked at action; registration rejects it |
| Unknown authorization ID | Blocked; FK stored as null; audit row present |
| Expired authorization | Blocked; audit row present |
| Wrong subject, subject hash or action | Blocked; audit row present |
| Caller declares class C/D for an unregistered action | Not executable; D escalates |
| Direct policy `UPDATE`/`DELETE` | Aborted: `policy_versions is append-only` |
| Closed incident evidence `UPDATE` | Aborted: `verified or closed incident evidence is immutable` |

No bypass executed as class A. No denied action was lost from the audit trail.

---

## 7. Financial control retest

| Probe | Observed |
|---|---|
| Class B without authorization | Blocked: protected authorization required |
| Class B with fabricated authorization | Blocked: unknown authorization request |
| Class B with valid owner authorization | Still blocked: agent cannot execute the financial action |
| Authorization bound to another subject hash | Blocked |
| Changed amount at consumption | Conflict; authorization invalidated |
| Replay after consumption | Conflict; single-use enforced |
| Expired authorization | Rejected at authorization/consumption |
| Agent self-authorization | Rejected |
| Prohibited financial tools at registration | Rejected |
| Directly inserted allowed class B action | Database check rejects it |

The engine still has no payment provider, dual-control threshold or customer approval path; those
remain owner decisions and Phase 5 work. The local control prevents agent execution and preserves a
single-use, hash-bound owner authorization record.

---

## 8. Backup and archive verification

| Artefact | Result |
|---|---|
| Pre-change source archive | SHA-256 `f21ce4a874e59e8353a52e40c7313d8199390660cf4db6901cbfaf334a15bd8e`; 396 entries; gzip OK; restored 243 files at `22f83c2`; `git fsck --full --strict` exit 0 |
| Final Phase 1A source archive | `website-brand-phase1a-final-20261202T233216.tar.gz`; SHA-256 `663789aeadf680d93765ff29c913859a998d9f4a7447a46f1c523b0c9bd6759f`; 391 entries; 243 restored files; `git fsck --full --strict` exit 0 |
| Final archive restore | Restored to a separate directory; report, migration `2` and remediation tests present; no `node_modules`, `.data`, `toolbox/storage` or `.env` |
| Database backup | `VACUUM INTO` copy; integrity `ok`; version 1 and version 2 copies verified |
| Restore drill | Restored copy byte-identical to post-migration backup |
| Off-device copy | **BLOCKED** — verified archives exist on-device only |

The backup script now fails if `sha256sum -c` or `gzip -t` fails, and the regression test asserts
excluded paths are absent before and after restore.

---

## 9. Linux CI and browser E2E

### 9.1 Linux CI — BLOCKED

`.github/workflows/phase-1-ci.yml` defines a Linux job that installs dependencies, installs
Playwright Chromium, runs `npm run ci`, migrates the CI database, runs E2E and uploads the
Playwright report on failure. The repository has no Git remote and no approved CI runner or
credentials, so the workflow has **not executed**. No green CI result is claimed.

### 9.2 Browser E2E — BLOCKED locally

`npm run test:e2e` fails before launch with:

```text
Error: Unsupported platform: android
```

This is a Playwright platform limitation, not an application failure. The separate local smoke used
system Chromium `158.0.8127.88` with Puppeteer Core `25.19.0` and verified:

- HTTP `200` for `/`,
- heading `Website Brand System`,
- the expected public-content placeholder,
- `/api/health` returning `200` and `{"status":"healthy","component":"web"}`,
- a saved screenshot.

Authoritative Playwright remains Linux-CI-only.

---

## 10. Remaining risks and decisions

| Risk / gap | Status | Required action |
|---|---|---|
| No Linux CI run | BLOCKED | Owner provides remote/runner and approves a run |
| Playwright unavailable on Android | BLOCKED | Run E2E on Linux CI |
| No off-device encrypted backup | BLOCKED | Approve destination, encryption and restore cadence |
| No independent acceptance review | MISSING | Second-party review of this remediation |
| No production authentication/RBAC | MISSING | Phase 5 identity decision |
| No payment provider or dual control | MISSING | Owner decides thresholds, secondary approver and provider |
| No production hosting/database/PostgreSQL | MISSING | Owner selects platform and migration strategy |
| No secret manager or encryption at rest | MISSING | Owner selects secret manager and key management |
| No retention/legal-hold policy | MISSING | Owner/legal decision |
| No read access control or tamper-evident audit chain | PARTIAL | Production role separation and audit design |
| Policy/incident triggers are SQLite-specific | PARTIAL | Reimplement and test on production PostgreSQL |
| Working DB gained two health rows during smoke | PARTIAL | No action; documented, schema and integrity unchanged |

Open owner decisions remain: payment thresholds and dual control, guardian oversight, deployment
risk tiers, report recipients and retention, budgets, secret manager, production hosting,
authentication approach, retention/legal hold, and production PostgreSQL strategy.

---

## 11. Six-area acceptance matrix

Only `VERIFIED`, `PARTIAL`, `MISSING` and `BLOCKED` are used.

| Area | Status | Evidence | Gap |
|---|---|---|---|
| Authority classification and policy enforcement (H1–H3) | **PARTIAL** | Server-derived class; mandatory tool/scope; policy hash and `routineActions`; 47 tests and direct probes pass | No production identity or endpoint enforcement; SQLite-only evidence |
| Restricted financial authorization (H4) | **PARTIAL** | Class B blocked; valid authorization still cannot execute; unknown/expired/mismatched IDs denied with audit; single-use and amount binding tested | No payment provider, dual control, customer approval or production execution path |
| Database integrity and immutability (M1–M2) | **PARTIAL** | Migration `2`; append-only policy; verified/closed evidence immutability; isolated upgrade and restore | SQLite-specific triggers; PostgreSQL parity absent |
| Audit and incident evidence (M2–M3) | **PARTIAL** | Correlated denied-action audits; append-only audit/actions/health/policy; closed evidence immutable | No read access control, retention or tamper-evident chain |
| Backup and recovery (M4–M5) | **PARTIAL** | Archive checksum/gzip/restore; exclusion assertions; DB upgrade/backup/restore drill | Off-device, encrypted, PITR and RPO/RTO absent |
| CI and browser verification (M6) | **BLOCKED** | `npm run ci` passes locally; workflow and Playwright spec exist | No Linux CI run or remote; Playwright fails `Unsupported platform: android` |

---

## 12. Phase 1A verdict

**PARTIAL — remediation implemented and locally verified; acceptance is not complete.**

The four high-severity and six medium-severity defects have a smallest-safe-change remediation, a
regression test and local evidence. No known class A authorization bypass, direct policy mutation,
closed-evidence rewrite or invalid-authorization FK failure survived retest.

Phase 1A is not `VERIFIED` because the authoritative Linux CI and Playwright E2E gates are blocked,
off-device backup is absent, and independent acceptance has not been recorded. Phase 2 must not
start until those gates and the owner decisions in §10 are resolved or explicitly waived.
