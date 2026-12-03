# Phase 1 Gate Closure Evidence

| Field | Value |
|---|---|
| Document ID | P1-GCE-01 |
| Version | 1.3 — post-merge evidence and reviewer addendum |
| Date | 2026-12-03 |
| Overall Phase 1 status | **PARTIAL** |
| Phase 2 | **NOT STARTED — not authorized** |
| Accepted code target | `83be42297f612854e94409d2a2eb954779b51210` |
| Current `main` | Documentation-only commits after the code target; the code target stays fixed at `83be422…` (see §3.4) |
| Code boundary | 27 paths, 3407 insertions, 256 deletions; clean checkout at the exact SHA |
| Linux CI | GitHub Actions run `47088481441`, workflow `Phase 1 CI`, job `Linux verification`, `success` at the exact SHA |
| Branch ruleset | `phase-1-main-protection`, ID `28654669`, `enforcement: active`, empty bypass list |
| Off-device backup | **DEFERRED BY OWNER** — no account, bucket, charge or upload |
| Independent review | **PARTIAL — approval withheld** by separate OpenCode reviewer session `ses_dc42ce48affeAxDPAS4XsyZjRu`; report SHA-256 `e3bb42e0c9edec77f3ca61abcdc649aa72998f46b626b4cabfbee9e6f813c61d`; addendum SHA-256 `cd203585b28aafac1ee797b088e8fecc7a6c8f75e534a01a1810c81ff110b773`; B-1 open, narrowed to export provenance |

> This document records exercised evidence and owner decisions. It is not a Phase 1 acceptance
> certificate. It does not authorize Phase 2, deployment, paid services or client contact.

---

## 1. Owner decisions applied on 2026-12-03

| Decision | Applied evidence |
|---|---|
| Enable the exact reviewed ruleset on `main`, no bypass actors | Ruleset `28654669` created with `enforcement: active`, `bypass_actors: []`, deletion + non-fast-forward + pull request + required `Linux verification` |
| Require the existing check without renaming CI | Workflow `.github/workflows/phase-1-ci.yml` unchanged; job name remains `Linux verification`; required check uses `integration_id: 15368` |
| Do not provision a separate paid or third-party backup service | No account, bucket, purchase or upload; `docs/phase-1/BACKUP_AND_RECOVERY.md` and ADR-036 record the deferral and risk |
| Keep GitHub as remote source control | `origin` is `https://github.com/saifihaji3765-cmd/website-brand-system.git`; repository is public |
| Cloudflare Pages selected hosting direction | Recorded in ADR-035 and `docs/architecture/DEPLOYMENT_AND_HOSTING.md`; no account, project, build or deploy |
| OpenCode remains primary engineering/orchestration environment | Implementation and reviewer work coordinated in OpenCode; reviewer is a separate session |
| No external client contact, paid service, financial commitment or production deployment | None performed |

**Owner-approved deviation:** the acceptance plan's earlier wording called for an independent
approval inside the ruleset. Because a reviewer without write access cannot supply a counted GitHub
approval, the owner directed a PR rule with `required_approving_review_count: 0` and a separate
independent reviewer verdict. Independence is therefore enforced by Gate 3, not by a GitHub approval
count. This deviation is recorded, not hidden.

---

## 2. A1–A13 re-evaluation

| ID | Criterion | Status | Actual evidence | Remaining gap |
|---|---|---|---|---|
| A1 | Exact immutable target | **VERIFIED** | Accepted code target `83be422…`; reviewer cloned that exact SHA with a clean checkout. `main` has since advanced only through reviewed documentation PRs to `bb517ef…`. | Code target fixed; `main` HEAD intentionally moves with documentation |
| A2 | Local regression chain | **VERIFIED** | `npm run ci` exit `0`; 7 files / 47 tests; build 3/3; audit 0 vulnerabilities; independently repeated by the clean-room reviewer on a fresh clone | Local chain is not a substitute for Linux CI |
| A3 | Linux CI | **VERIFIED** | Run `47088481441`: workflow `Phase 1 CI`, event `push`, branch `main`, head SHA `83be422…`, job `Linux verification`, conclusion `success`; Ubuntu 24.04 image `20261122.23`. Signed-in log export SHA-256 `a9909b70528284f43fa9ca73495caee157f8bab7cdb33b026f66d89e8cab46dc` contains `Tests 47 passed (47)`, `found 0 vulnerabilities`, `(3/3)` and `7 passed (3.0s)`. | Raw log download requires authentication on every public repository (control test below); see A12/Gate 3 |
| A4 | Branch protection | **PARTIAL** | Ruleset `28654669` independently queried: active, empty bypass, deletion + non-fast-forward + PR + strict required `Linux verification`. Failing-check PR #1 was `BLOCKED` and closed unmerged; documentation PRs #2 and #3 passed the required check and merged through the ruleset, and their branches were deleted. | Live direct-push, force-push and deletion rejection were not attempted because a real attempt could damage `main`; branch deletion intentionally not tested |
| A5 | Playwright E2E | **VERIFIED** | Public Linux CI annotation: `7 passed (3.0s)`; production-build target via `next start` in `apps/web/playwright.config.ts` | Chromium only; no local Android Playwright claim |
| A6 | Local backup regression | **VERIFIED** | `npm run test:backup` passed; exclusions asserted before and after restore; preserved unchanged | None |
| A7 | Source archive integrity | **VERIFIED** | `gzip -t`, `sha256sum -c` and `tar -tzf` passed for the Phase 1 archive; excluded paths absent | Archive is on-device only |
| A8 | Off-device backup | **DEFERRED BY OWNER** | Owner directive 2026-12-03: no paid service, bucket, charge or upload; local backup tooling and recovery files preserved | No off-device copy, key escrow, retention, RPO/RTO or remote restore drill |
| A9 | Database recovery | **VERIFIED** | Working DB SHA-256 `64136f4860569e3eecc37c0324644f325dea859872cb7531645364088a4e218d`; integrity `ok`; schema version `1`; isolated copy restore and integrity checks passed | No production database or PITR |
| A10 | Security regression | **VERIFIED** | 47/47 local tests include policy/authorization, audit immutability, incident closure and redaction probes; CI repeated the suite on Linux | Production identity/secret manager remain future work |
| A11 | Scope containment | **VERIFIED** | Exactly five service names present; routes limited to foundation page and `/api/health`; no customer-facing forms, uploads, payments, CRM or Phase 2 capability | None for Phase 1 |
| A12 | Independent acceptance | **PARTIAL** | Separate OpenCode reviewer session completed a read-only clean-room review at the exact SHA and issued an attributable **PARTIAL — approval withheld** verdict, reaffirmed in addendum `P1-CRR-ADD-01` (SHA-256 `cd203585…`). Blocking finding B-1 is now narrowed: anonymous log access fails platform-wide, the supplied export hash and contents match, but the export is builder-supplied and has no GitHub signature or independent custody. No code defect, secret exposure, scope violation or immutability failure was found. | B-1 remains open on provenance; closure requires reviewer-controlled authenticated retrieval or an explicit owner waiver |
| A13 | Owner closure | **PARTIAL** | Owner issued gate decisions on 2026-12-03 and explicitly deferred backup; no final Phase 1 acceptance or residual-risk waiver has been recorded after the reviewer verdict | Owner must record acceptance or a time-boxed explicit waiver |

**Phase 1 acceptance threshold:** not met. A4 is `PARTIAL`, A8 is `DEFERRED BY OWNER`, A12 is
`PARTIAL`, and A13 is `PARTIAL`. Phase 1 therefore remains `PARTIAL`. A deferral cannot be converted
into success, and no waiver overrides the locked independence rule.

---

## 3. Gate 1 — branch protection evidence

### 3.1 Live ruleset queried after creation

```json
{
  "id": 28654669,
  "name": "phase-1-main-protection",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "do_not_enforce_on_create": false,
        "required_status_checks": [
          { "context": "Linux verification", "integration_id": 15368 }
        ]
      }
    }
  ]
}
```

### 3.2 Safe behavioural test

- Temporary branch `gate1-test-failing-check` added a single intentionally failing Vitest case.
- PR #1 was opened to `main`; CI run `47103168212` produced check `Linux verification` with conclusion `FAILURE`.
- GitHub reported `mergeStateStatus: BLOCKED` and `mergeable: MERGEABLE`.
- PR #1 was closed without merge; the temporary branch was deleted locally and remotely.
- `main` before and after: `83be42297f612854e94409d2a2eb954779b51210`.

### 3.3 Unverified by design

Direct-push and force-push dry-runs did not invoke server-side rules (`exit 0`), so they are not
evidence. Real rejection attempts were not performed because an unexpected acceptance would move the
production branch. Deletion rejection was not attempted. These controls are enforced by the
independently queried ruleset settings and recorded as `PARTIAL`, not as live-tested success.

### 3.4 Documentation PRs merged through the active ruleset

The documentation updates after the code target were required to use the protected PR path:

| PR | Head commit | Required check | Merge commit | Result |
|---|---|---|---|---|
| #2 `docs/phase1-gate-decisions` | `d7bcd10` | `Linux verification` pass (run `47106395351`) | `53df146` | Squash-merged; head branch deleted |
| #3 `docs/phase1-head-disambiguation` | `1b66a85` | `Linux verification` pass (run `47107300706`) | `bb517ef` | Squash-merged; head branch deleted |
| #4 `docs/phase1-gate-evidence-final` | `9982df1` | `Linux verification` pass (run `47108551214`) | `0b39734` | Squash-merged; head branch deleted |

Later documentation PRs, including the one that adds this addendum reference, used the same path and
also required `Linux verification` to pass before merge. The push runs on the resulting `main`
commits (`47106701994`, `47107584246`, `47108867696`) completed `success`. This exercises the PR +
passing-check path for real changes, but it does not exercise direct-push, force-push or deletion
rejection.

---

## 4. Gate 2 — backup decision and recovery limitations

| Category | Covered by GitHub source control | Current control |
|---|---|---|
| Tracked source, tests, docs, workflow | Yes — commits and tags | On public `main`; accepted code target `83be422…`, documentation HEAD `bb517ef…` |
| Database | No | Local `VACUUM INTO` copies; working DB untouched |
| User uploads and project assets | No | No uploads in Phase 1; future uploads need separate storage/backup |
| Local runtime data, logs, build output | No | Excluded from Git and archives |
| Secrets and credentials | No — must never be committed | `.env.example` only; real values outside the repository |

No off-device disaster recovery exists. Device loss, theft or malware can destroy the local archive
and any locally held key. See `docs/phase-1/BACKUP_AND_RECOVERY.md` §0 and ADR-036.

---

## 5. Gate 3 — independent review

| Field | Value |
|---|---|
| Reviewer | Separate OpenCode reviewer session `ses_dc42ce48affeAxDPAS4XsyZjRu` (software agent, not a human identity) |
| Relationship to builder | Separate reviewer subagent; did not author the reviewed commit |
| Access | Anonymous public clone only; no `gh` authentication, token, collaborator role or write credential |
| Target | `83be42297f612854e94409d2a2eb954779b51210` |
| Review window | 2026-12-03T12:13:44Z to 2026-12-03T12:25:45Z |
| Report | `/data/data/com.termux/files/usr/tmp/opencode/review/INDEPENDENT_REVIEW_REPORT.md` |
| Report SHA-256 | `e3bb42e0c9edec77f3ca61abcdc649aa72998f46b626b4cabfbee9e6f813c61d` |
| Addendum | `P1-CRR-ADD-01`, `/data/data/com.termux/files/usr/tmp/opencode/review/INDEPENDENT_REVIEW_ADDENDUM.md` |
| Addendum SHA-256 | `cd203585b28aafac1ee797b088e8fecc7a6c8f75e534a01a1810c81ff110b773` |
| Verdict | **PARTIAL — approval withheld** (addendum reaffirms) |
| Blocking findings | 1 |
| Non-blocking findings | 3 |

### 5.1 Verified by the reviewer

- Anonymous clone at the exact SHA; clean checkout; 27-file boundary; `git fsck --full --strict` pass.
- History linear, one root, no merges, one branch, no tags at review time.
- No sensitive tracked file except `.env.example`; no credential or private-key patterns.
- Exactly five locked service names; only `/` and `/api/health`; no Phase 2 surface.
- `npm ci` and `npm run ci` passed: 7 files / 47 tests, 3/3 build, 0 vulnerabilities.
- Isolated migration `[1,2]`, schema version 2, `PRAGMA integrity_check` = `ok`.
- Public run `47088481441` success at the exact SHA; job `Linux verification` success; public annotation `7 passed` Playwright.
- Ruleset `28654669` active, empty bypass, required check `Linux verification`, PR path, deletion and non-fast-forward rules.
- Temporary failing-check PR #1 was closed unmerged and `main` did not move.
- Local Playwright is blocked by `Unsupported platform: android`; no local E2E pass was claimed.

### 5.2 Blocking finding

**B-1 — exact public CI log text is not anonymously readable.** The public job page says
“Sign in to view logs”; anonymous API log endpoints return HTTP `403` / “Must have admin rights to
Repository.” Therefore the exact lines `Tests 47 passed (47)`, `found 0 vulnerabilities`, and `3/3`
static pages could not be read from the public CI log. The reviewer reproduced them locally but
correctly refused to present local output as public-log evidence. No code defect was found.

**Platform control (2026-12-03):** the same anonymous request against unrelated public repository
`actions/checkout` (run `46247900752`) also returned HTTP `403`. GitHub therefore requires
authentication to download Actions logs even for public repositories; this is a platform access
policy, not a repository misconfiguration.

**Builder-side export:** the signed-in session downloaded the run log to
`/data/data/com.termux/files/usr/tmp/phase1-ci-47088481441.log` (545 lines, SHA-256
`a9909b70528284f43fa9ca73495caee157f8bab7cdb33b026f66d89e8cab46dc`). It contains `Tests 47 passed
(47)`, `found 0 vulnerabilities`, `Generating static pages using 3 workers (3/3)` and `7 passed
(3.0s)`. Because the builder downloaded it, it is not independent evidence on its own and does not
close B-1. A reviewer can use it only as a comparison artefact after an authenticated re-download.

**Reviewer addendum `P1-CRR-ADD-01`:** the reviewer independently reproduced the `403` control,
recomputed the export hash (`545` lines, `72,909` bytes, digest match), confirmed the key lines after
ANSI normalization, and checked job name, target SHA, step sequence, timestamps and secret hygiene
against public metadata. The reviewer kept B-1 open because a checksum proves only that the file has
not changed since receipt; it does not prove GitHub produced it. There is no GitHub signature,
trusted timestamp or independent chain of custody. The addendum reclassifies B-1 as a platform-wide
anonymous-access limitation plus builder-supplied provenance, not a repository-specific problem.

### 5.3 Non-blocking findings

| ID | Finding | Disposition |
|---|---|---|
| NB-1 | Ruleset requires a PR but zero approving reviews | Owner-approved deviation; independence is enforced by Gate 3. A future second reviewer can raise the count to 1 |
| NB-2 | Committed acceptance/execution documents were stale relative to the code target | Corrected by this document and the post-verdict documentation update; accepted code is unchanged |
| NB-3 | Authorization action matching uses suffix matching in both directions, broader than exact matching | No Phase 1 execution impact; tighten to explicit aliases or exact matches before Phase 2 financial execution |

---

## 6. Residual risks

| Risk | Status | Mitigation / owner decision |
|---|---|---|
| Owner/admin can still edit or delete the ruleset | Accepted platform limitation | Empty bypass list blocks pushes, but GitHub does not let a sole owner be immune to their own admin rights |
| Direct-push, force-push and deletion rejection not live-tested | `PARTIAL` | Ruleset settings independently queried; real attempts skipped to protect `main` |
| No off-device backup | **DEFERRED BY OWNER** | Reopen only with explicit provider, region, budget, destination and key-custody approval |
| Public CI log lines not anonymously readable | `PARTIAL` | GitHub requires authentication for all public-repo logs (control: `actions/checkout` also `403`). The builder export matches its hash but lacks independent provenance. Owner must enable reviewer-controlled authenticated retrieval or record an explicit waiver |
| Chromium-only foundation E2E | Accepted Phase 1 scope | Add broader journeys in later phases |
| SQLite-only production-style guarantees | `PARTIAL` | Reimplement and test against the production database when selected |
| Local working database not migrated to v2 | `PARTIAL` | Migration `2` verified on isolated copies only; working DB intentionally unchanged |
| Suffix-based authorization action matching | `PARTIAL` | Harden before Phase 2 financial execution; no Phase 1 agent execution path |
| Final owner acceptance/waiver absent | `PARTIAL` | Owner must record acceptance or explicit time-boxed waiver after review |

---

## 7. Phase 1 verdict and next action

Phase 1 remains **PARTIAL** and is not accepted. Evidence exists for the code target, local
regression chain, Linux CI run metadata, Playwright annotation, local backup/restore, security
regression and scope. Gate 1 is active and its PR path is exercised, but direct-push, force-push and
deletion rejection are not live-tested. Gate 2 is explicitly deferred by the owner. Gate 3 is an
executed independent review with approval withheld because GitHub requires authentication to read
Actions logs and the reviewer will not treat a builder-supplied export as authenticated evidence.

**Next concrete action:** the owner must choose one of these and record it:

1. Enable reviewer-controlled, authenticated read-only access (`Actions: read`) so the reviewer can
   download run `47088481441` directly, compute SHA-256
   `a9909b70528284f43fa9ca73495caee157f8bab7cdb33b026f66d89e8cab46dc`, verify the exact lines and
   issue an amended verdict. A builder-supplied token or export is not sufficient. The credential
   must not be pasted into the repository or transcript and must be revoked after use; or
2. Record an explicit, time-boxed owner waiver accepting the public run/job metadata, public
   Playwright annotation, public workflow definition, public ruleset, the signed-in log export hash
   and the reviewer's local reproduction in lieu of anonymous raw-log text.
3. Keep Phase 1 `PARTIAL` with no acceptance and no waiver.

Only after option 1 or 2 is evidenced may A12/A13 close. Phase 2, a Cloudflare Pages
account/project/deployment, paid services and client contact remain unauthorized.
