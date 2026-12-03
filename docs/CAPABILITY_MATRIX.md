# Capability Matrix

| Field | Value |
|---|---|
| Document ID | AUDIT-01 |
| Version | 1.5 — Phase 1 execution evidence |
| Date | 2026-12-03 |
| Scope | Business, product, engineering, security and operations capabilities |
| Basis | Direct runtime probes on 2026-12-02/03 + Phase 1A remediation + production-build, encrypted-backup and browser evidence + architecture design in `docs/architecture/` |
| Total capabilities | 101 |
| Verified today | 7 |
| Status change in this revision | Phase 1 execution adds a pinned Linux workflow, production-build Playwright configuration, expanded E2E suite and encrypted local backup/restore evidence. Existing PARTIAL capabilities keep their status until Linux CI, off-device storage and independent review exist. No capability is claimed production-ready. |

> **Reading rule:** a capability is **VERIFIED** only when it was exercised in this environment and
> the evidence is recorded. A package in `package.json`, a manifest entry, or a design document is
> not verification. Documentation of a capability does not make it implemented.

---

## 1. Status semantics

| Status | Meaning | Evidence requirement |
|---|---|---|
| **VERIFIED** | Exercised successfully in this environment | Command/output or artifact recorded in §20 |
| **PARTIAL** | Some components verified; end-to-end capability absent | Verified component + explicit gap |
| **MISSING** | Absent; no hard external blocker, but not built | No implementation |
| **BLOCKED** | Hard constraint (platform, provider, credential, legal) prevents progress | Reproduced failure or absent dependency |

Priority: **P0** blocks Phase 1 or launch-critical/security foundation; **P1** required for a
complete service; **P2** important after launch; **P3** later/optional.

## 2. Summary

| Domain | Count | VERIFIED | PARTIAL | MISSING | BLOCKED |
|---|---:|---:|---:|---:|---:|
| FND — Platform foundation | 9 | 2 | 4 | 3 | 0 |
| IAM — Identity and access | 6 | 0 | 0 | 6 | 0 |
| WEB — Public site and brand experience | 9 | 0 | 0 | 9 | 0 |
| SVC — Service catalog and selection | 4 | 0 | 0 | 4 | 0 |
| INT — Intake and files | 7 | 0 | 0 | 7 | 0 |
| X3D — 3D experience | 6 | 0 | 0 | 6 | 0 |
| CMS — Content and CMS | 4 | 0 | 0 | 4 | 0 |
| PORT — Customer portal | 6 | 0 | 0 | 6 | 0 |
| CRM — CRM and sales | 7 | 0 | 0 | 6 | 1 |
| RSC — Research and audits | 8 | 4 | 0 | 4 | 0 |
| AGT — Agent operating system | 5 | 0 | 0 | 5 | 0 |
| SUP — AI assistant and support | 6 | 0 | 1 | 3 | 2 |
| QA — Quality and delivery | 6 | 1 | 3 | 2 | 0 |
| SEC — Security and compliance | 7 | 0 | 2 | 5 | 0 |
| DEP — Deployment and hosting | 6 | 0 | 2 | 4 | 0 |
| MON — Monitoring and reporting | 5 | 0 | 0 | 5 | 0 |
| **Total** | **101** | **7** | **12** | **79** | **3** |

## 3. Critical-path view

The launch path cannot complete while these remain unimplemented:

```
FND-09 build/typecheck (PARTIAL: local Android build/typecheck pass; CI unrun)
   └── DEP-02 CI (PARTIAL: workflow defined; no provider or run)
          ├── QA-03 E2E (PARTIAL: CDP control verified, journeys absent)
          ├── QA-04 axe (PARTIAL: CDP injection verified, route gate absent)
          └── WEB-09 performance gate (MISSING)

FND-03 schema ── IAM-01 auth ── IAM-06 isolation ── PORT-01 portal
      │                │
      │                └── INT-01 intake ── INT-05 uploads ── SEC-03 upload security
      │
      ├── SEC-06 approvals ── PORT-04 approvals ── CRM-06 proposals
      ├── SUP-02 knowledge base ── SUP-03 chatbot (BLOCKED: AI provider)
      └── FND-05 job queue ── CRM-05 sending (BLOCKED: email provider)

WEB-01..09 ── X3D-01..06
DEP-03 hosting ── DEP-04 DNS/TLS/email ── DEP-05 backups ── MON-01 uptime
```

---

## 4. FND — Platform foundation (9)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| FND-01 | Local Node.js runtime | Server-side JS runtime for dev, tools and workers | Node 24 with ESM, fetch, crypto, `node:sqlite` | — | — | Node 24.22.3 | No secrets in code | Version and smoke script run | **VERIFIED** | P0 | 0 | `node --version` → v24.22.3 on 2026-12-02 |
| FND-02 | Relational store + FTS5 | SQLite with FTS5 for dev data and KB retrieval | Create tables, WAL mode, FTS index/query, FK on | FND-01 | — | `node:sqlite` | DB outside web root; synthetic dev data | FTS5 table created and queried | **VERIFIED** | P0 | 0 | In-memory probe returned 1 FTS row; disk durability untested |
| FND-03 | Schema and migrations | Versioned, checksummed schema for all domains | Ordered migrations; rollback where possible; no drift | FND-02, `DATABASE_AND_STORAGE.md` | — | `node:sqlite` runner | Migration creds separate from runtime | Fresh DB migrates to head; re-run no-op | **PARTIAL** | P0 | 1 | Phase 1A verified fresh migrations `[1,2]`, idempotent re-run and isolated v1→v2 upgrade; checksum mismatch and failed-migration rollback tested; nine foundation tables only, not all domains |
| FND-04 | PostgreSQL portability | Production relational target | Portable SQL, UUIDs, JSONB mapping, FTS abstraction | FND-03 | — | Postgres (TBD) | Encrypted; least-privilege roles | Schema migrates; parity tests pass | MISSING | P1 | 8 | Provider not selected |
| FND-05 | Durable job queue | Background jobs for email, AI, research, reports | Claim/lock, retries, backoff, dead letter, idempotency | FND-03 | A01 | DB queue | Job payloads redacted; scoped | Survives restart; no duplicate side effects | MISSING | P0 | 1 | Phase 1 adds a `tasks` table with idempotency/retry bounds; no worker, claim loop or scheduler |
| FND-06 | Structured logging | Correlated, redacted application logs | JSON logs, request IDs, levels, redaction | FND-01 | — | Log store (TBD) | No secrets/PII; retention set | Line contains request ID, no token | **PARTIAL** | P0 | 1 | JSON logger, request-ID child logger and recursive redaction tested; no log store, shipping or retention |
| FND-07 | Storage adapter | Local files now, object storage later | Put/get/delete, signed access, checksum, quota | FND-01 | — | Local FS / S3 (TBD) | Private bucket; no public listing | Round-trip with SHA-256 and scoped URL | MISSING | P0 | 1 | Raw filesystem only |
| FND-08 | Typed configuration | Validate environment per deployment | Fail fast on missing/invalid config; dev/prod separation | FND-01 | — | Env parser | Secrets only from env/secret store | Refuses to start with missing config | **PARTIAL** | P0 | 1 | Typed fail-fast parser and tests pass; no secret manager or deployment matrix |
| FND-09 | Repeatable build and typecheck | Deterministic production build | CI-authoritative typecheck and build | FND-01, DEP-02 | — | TypeScript 5.9.3 / Next 16.4.6 webpack | Reproducible artefacts; no secrets | Clean checkout builds in CI | **VERIFIED** | P0 | 1 | Android local typecheck + `next build --webpack` pass; Linux CI run `47088481441` passed at `83be422…` with build 3/3 |

## 5. IAM — Identity and access (6)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| IAM-01 | Customer authentication | Register/login for portal and saved drafts | Email+password or magic link; rate limits; no enumeration | Email provider, FND-03 | A14 | Auth library (TBD) | scrypt/Argon2; HttpOnly cookies; lockout | Login/logout/lockout/enumeration tests pass | MISSING | P0 | 5 | None |
| IAM-02 | Email verification and reset | Prove email ownership; recover account | Single-use hashed tokens; expiry; resend limits | IAM-01, email | A14 | Email provider | Token hashes only; never logged | Expired/reused token rejected | MISSING | P0 | 5 | Email provider absent |
| IAM-03 | Session lifecycle | Authenticated session management | Rotate on login, idle/absolute timeout, revoke all | IAM-01 | A14 | Session store | HttpOnly/Secure/SameSite; server-side revoke | Stolen cookie invalid after logout-all | MISSING | P0 | 5 | None |
| IAM-04 | Roles and permissions | Owner/admin/staff/reviewer/support/customer/billing | Server-side checks per object and action | IAM-01, FND-03 | A14 | RBAC tables | Least privilege; deny by default | Role matrix tests pass on endpoints | MISSING | P0 | 5 | Design only |
| IAM-05 | Staff MFA | Stronger staff authentication | TOTP/WebAuthn; recovery codes | IAM-01 | A14 | Authenticator | Secrets encrypted; replay prevention | Staff without MFA cannot reach ops | MISSING | P1 | 5 | None |
| IAM-06 | Customer data isolation | Prevent cross-customer access | Repository-enforced customer/project scope | IAM-04, FND-03 | A14 | Scoped repositories | Two-customer tests; scoped signed URLs | Cross-access returns 404/403 and logs | MISSING | P0 | 5 | Design only |

## 6. WEB — Public site and brand experience (9)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| WEB-01 | Site shell and navigation | Public marketing shell | Responsive nav, footer, skip link, landmarks, no-JS content | Design system, hosting | A13 | Next.js | No PII; CSP-ready | Keyboard nav and no-JS content work | MISSING | P0 | 2 | No application |
| WEB-02 | Homepage | Communicate specialty, proof, five levels, CTA | Static-first hero, optional 3D entry, no fake proof | WEB-01, SVC-01 | A09/A11/A13 | Next.js | Analytics consent-gated | LCP budget met; CTA works without JS/WebGL | MISSING | P0 | 2 | None |
| WEB-03 | Portfolio and case studies | Show real and labelled demonstration work | Provenance labels; outcomes only with evidence | WEB-01, CMS-01 | A09/A13 | Next.js/CMS | Client permission recorded | Demos labelled; no unverified metric | MISSING | P1 | 2 | No content |
| WEB-04 | Five service pages | Explain level scope, fit, exclusions | Stable URLs; accurate scope; pricing policy only | SVC-01, WEB-01 | A13 | Next.js | No invented prices | Five routes match catalog; a11y pass | MISSING | P0 | 2 | None |
| WEB-05 | Comparison and recommendation | Help choose a level honestly | Server-side rules; cheaper alternative and caveats shown | SVC-02, SVC-03 | A13/A14 | Next.js | Answers not treated as profiling | Low confidence recommends discovery | MISSING | P1 | 2 | None |
| WEB-06 | Process, trust and legal pages | Reduce risk; meet legal basics | Gates, a11y/security statements, privacy/terms | WEB-01, legal input | A13 | Next.js | Legal text approved; no false certification | Pages exist, accurate, linked | MISSING | P0 | 2 | Legal input absent |
| WEB-07 | Contact and primary CTA | Start a conversation without friction | Accessible form, spam control, confirmation, fallback | WEB-01, email | A13 | Next.js | Consent captured; no PII in logs | Submit and honest confirmation | MISSING | P0 | 2 | Email provider absent |
| WEB-08 | Accessibility conformance | WCAG 2.2 AA on critical journeys | Keyboard, focus, contrast, labels, motion, reflow, targets | WEB-01 | A17 | axe/CDP + manual | No a11y data in analytics | Automated + manual checks pass; limits disclosed | MISSING | P0 | 2 | No site; axe runner blocked |
| WEB-09 | Performance budgets | Fast on mid-tier mobile | Budgets in CI; lazy 3D; image/font strategy | WEB-01, DEP-02 | A16/A17 | Lighthouse | No unreviewed third-party scripts | LCP/INP/CLS meet budget or waiver | MISSING | P0 | 2 | No site |

## 7. SVC — Service catalog and selection (4)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SVC-01 | Locked five-level catalog | Canonical service definitions and order | Exactly five levels; immutable names; scope/exclusions | Owner decision | — | DB seed | No fabricated capability claims | Seeded codes/names match locked list | MISSING | P0 | 1 | Documented in `SERVICE_CATALOG.md`; not in data |
| SVC-02 | Comparison data model | Structured feature comparison | Consistent rows across all five levels | SVC-01, FND-03 | — | DB | Public data only | All levels render with no missing cells | MISSING | P1 | 1 | Design only |
| SVC-03 | Recommendation rules | Fit-based level suggestion | Reasons, caveats, cheaper alternative; low confidence → discovery | SVC-02 | A14 | Rules engine | No discriminatory proxies | Unit tests cover all branches | MISSING | P1 | 2 | Design only |
| SVC-04 | Pricing policy and quote calculation | Policy without invented prices; calculate from approved rate card | Owner-approved rate card; exact minor units; no binding auto-quote | SVC-01, owner rate card | A08 | Pricing module | Rate card access restricted | Quote reproduces rate card; missing card blocks | MISSING | P0 | 6 | Policy documented; no prices or calculator |

## 8. INT — Intake and files (7)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| INT-01 | Multi-step intake | Capture requirements without an account | Progress, validation, no answer loss, idempotent submit | IAM-01 (resume), FND-03 | A14/A10 | Next.js/API | Consent; minimum data | All five level paths completable | MISSING | P0 | 4 | None |
| INT-02 | Dynamic form engine | Data-driven conditional questions | Versioned schema; conditions client and server | FND-03, INT-01 | A14 | Form renderer | No client HTML injection | Hidden fields excluded server-side | MISSING | P0 | 4 | Design only |
| INT-03 | Submission validation and snapshots | Immutable record of what was submitted | Schema validation; rendered snapshot; `form_version` | INT-02 | A14 | Validation lib | PII classified; access scoped | Tampered/hidden fields rejected | MISSING | P0 | 4 | Design only |
| INT-04 | Draft save and resume | Do not lose work across sessions | Autosave; single-use resume token (account resume in Phase 5) | INT-01, resume token | A14 | DB | Token single-use; no enumeration | Draft restores exactly; expiry handled | MISSING | P1 | 4 | None |
| INT-05 | File upload | Accept references and assets | Progress, retry, remove, limits, private storage | FND-07 | A14/A13 | Upload API | Not public; no inline serving | Owner-only storage and download | MISSING | P0 | 4 | None |
| INT-06 | Upload validation and quarantine | Treat uploads as hostile | Magic bytes, decode/re-encode, random names, quarantine | INT-05 | A14 | file-type lib | No execution; EXIF stripped | Malicious samples rejected and logged | MISSING | P0 | 4 | Design only |
| INT-07 | Malware scanning | Detect malicious files before release | Scan in quarantine; block on detection | INT-06, vendor | A18 | Scanner (TBD) | Scanner credentials isolated | Test sample detected; FP path defined | MISSING | P1 | 4 | No scanner; manual review stopgap |

## 9. X3D — 3D experience (6)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| X3D-01 | Capability detection | Decide whether to offer 3D | WebGL, memory/connection hints, reduced motion, DPR | WEB-01 | A15 | Browser APIs | No fingerprinting beyond need | Unsupported device sees fallback, not error | MISSING | P0 | 3 | WebGL2 probe verified; app logic absent |
| X3D-02 | Scene runtime | Render approved 3D scenes | R3F/Three, lazy chunk, pause off-screen, exit control | X3D-01, WEB-01 | A15 | Three/R3F/Drei | Asset licences recorded | Scene loads after content; exit visible | MISSING | P1 | 3 | Packages installed; no scene |
| X3D-03 | Asset optimisation pipeline | Keep 3D payload within budget | Draco/meshopt, KTX2, texture sizing, LOD | X3D-02 | A15 | gltf-transform etc. (missing) | Provenance/licence per asset | Reference scene meets size/time budget | MISSING | P1 | 3 | No tooling verified |
| X3D-04 | Quality and performance governor | Adapt to device capability | DPR cap, tiering, low-power mode, frame budget | X3D-02 | A15 | Perf APIs | No covert profiling | Degrades gracefully under load | MISSING | P1 | 3 | Design only |
| X3D-05 | Non-WebGL fallback | Equivalent experience without WebGL | Poster/video/2D narrative, same info and CTA | WEB-01, X3D-01 | A15/A11 | Static assets | Captions and licences | Fallback passes content parity check | MISSING | P0 | 3 | Design only |
| X3D-06 | 3D accessibility and reduced motion | Usable by keyboard, screen reader, motion-sensitive users | Focus management, text alternative, no forced motion, sound off | X3D-02 | A15/A17 | A11y APIs | Preferences not over-collected | Keyboard-only and reduced-motion pass | MISSING | P0 | 3 | Design only |

## 10. CMS — Content and CMS (4)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CMS-01 | Content model | Structured marketing content | Typed pages, services, case studies, FAQ, legal | SVC-01 | A10 | Schema | Draft/published separation | Content renders without hard-coded copy | MISSING | P1 | 2 | Design only |
| CMS-02 | Editorial workflow | Non-developer content updates | Draft→review→publish; roles; preview | CMS-01, IAM-04 | A11 | CMS (TBD) | No unpublished leakage | Editor publishes without code; audited | MISSING | P1 | 2 | Provider unresolved |
| CMS-03 | Media library | Reusable optimised assets | Upload, crop, alt text, licence metadata | CMS-01, FND-07 | A11 | Image pipeline | Licence recorded; no unlicensed assets | Derivative sizes; alt required | MISSING | P2 | 2 | None |
| CMS-04 | Content versioning and approval | Reversible, attributable changes | Immutable versions; rollback; approval | CMS-02 | — | DB | Approval bound to version | Published version restorable | MISSING | P1 | 2 | Design only |

## 11. PORT — Customer portal (6)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| PORT-01 | Dashboard and status | Customer sees progress and next action | Own projects only; simplified stages; last update | IAM-06, CRM-01 | A14/A13 | Next.js | Scoped queries; no internal notes | A cannot see B; status matches events | MISSING | P1 | 5 | None |
| PORT-02 | File exchange | Share and receive project files | Versions, permissions, download audit | PORT-01, FND-07 | A14 | Storage adapter | Signed URLs; attachment serving | Unauthorised download denied/logged | MISSING | P1 | 5 | None |
| PORT-03 | Project messaging | Keep decisions in one record | Threads, attachments, internal/customer split | PORT-01 | A14 | Messaging module | Internal notes never exposed | Customer cannot read internal messages | MISSING | P1 | 5 | None |
| PORT-04 | Revisions and approvals | Controlled change and sign-off | Version context, reason, immutable decision | PORT-01, SEC-06 | A14 | Approvals module | Actor/timestamp/hash recorded | Approval bound to version; edit invalidates | MISSING | P0 | 5 | Design only |
| PORT-05 | Invoice status | Visibility without card handling | Status and download only | PORT-01, CRM-07 | A14 | Billing adapter | No card data stored | Customer sees own invoices only | MISSING | P2 | 5 | Provider absent |
| PORT-06 | Feedback and consent | Learn honestly; publish only with consent | Survey, issue link, explicit testimonial consent | PORT-01 | A19 | Forms | Consent versioned; withdrawal honoured | No testimonial without recorded consent | MISSING | P2 | 5 | Design only |

## 12. CRM — CRM and sales (7)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CRM-01 | Lead, business, contact records | One source of truth for prospects | Source, consent, score, owner, next action | FND-03 | A06 | CRM module | Business data only; PII minimised | Record requires source and lawful-basis note | MISSING | P0 | 6 | Design only |
| CRM-02 | Pipeline and stage history | Track movement and reasons | Transitions with actor/reason/time | CRM-01 | A06 | CRM module | Audit history immutable | Invalid transitions rejected | MISSING | P1 | 6 | Design only |
| CRM-03 | Qualification scoring | Prioritise genuine fit | Weighted score, explanation, confidence, disqualifiers | CRM-01, RSC-05 | A06 | Scoring module | No protected-trait proxies | Explainable; human override logged | MISSING | P1 | 6 | Design only |
| CRM-04 | Outreach composition | Personalised, evidence-backed messages | Cite evidence; no fake familiarity; template + variant; policy version recorded | CRM-03 | A07 | Templates / AI (blocked) | Policy-compliant; no unsupported claim | Every claim links to evidence | MISSING | P1 | 6 | AI blocked; template path unbuilt |
| CRM-05 | Policy-bounded sending and suppression | Send inside communication policy with lawful basis | Consent/suppression/frequency/template checks, unsubscribe, idempotency | CRM-04, email, SEC-06 | A07 | Email provider | SPF/DKIM/DMARC; no tracking without consent | Policy check passes; opt-out immediate | **BLOCKED** | P0 | 6 | No email provider/domain |
| CRM-06 | Proposal and quote workflow | Turn verified brief into a proposal | Scope, exclusions, assumptions, rate-card price, version, independent verification | CRM-01, SVC-04, brief | A08 | Proposals module | Standard pricing only; immutable sent version | Price matches rate card; edits versioned; exceptions escalate | MISSING | P1 | 6 | Design only |
| CRM-07 | Contracts and invoices | Record commitments and payment state | Versioned contract, invoice status, manual reconciliation | CRM-06, e-sign/payment | A08 | Providers (TBD) | No card data; documents access-controlled | State audit trail complete | MISSING | P1 | 6 | No providers |

## 13. RSC — Research and audits (8)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| RSC-01 | HTTP research crawling | Fetch and parse public pages | Respect robots/ToS; rate limit; cache; provenance | Tool policy | A02/A03/A04 | Crawlee Cheerio | Public data; no auth/CAPTCHA bypass | Controlled page parsed; 429 stops run | **VERIFIED** | P1 | 0 | CheerioCrawler parsed a local page on 2026-12-02 |
| RSC-02 | Headless page rendering | Render JS-dependent pages for audit | Headless Chromium, temp profile, timeouts | FND-01 | A05 | chromium-browser | No logged-in profile; no local file access | Rendered DOM returned for test page | **VERIFIED** | P0 | 0 | `--headless=new --dump-dom` succeeded |
| RSC-03 | CDP automation and screenshots | Drive pages and capture evidence | Connect via CDP; viewport, screenshot, console, headers | RSC-02 | A05 | puppeteer-core | Isolated context; downloads blocked | DOM read and screenshot captured | **VERIFIED** | P1 | 0 | puppeteer-core connected on port 9333 and read DOM |
| RSC-04 | Lighthouse auditing | Measured performance/SEO/a11y | Launch Chromium manually; `--port`; save JSON | RSC-02 | A05/A16 | Lighthouse 13.6 | Test URLs only; no PII in reports | Audit JSON reproducible | **VERIFIED** | P1 | 0 | Local probe perf 0.85 / a11y 1.0 via manual Chromium `--port`; auto-launch fails |
| RSC-05 | Audit rubric and findings | Comparable, evidence-backed audits | Versioned rubric, severity anchors, evidence bundle | RSC-01..04 | A05 | Rubric + DB | Evidence private; retention set | Re-run agreement ≥85% on sample | MISSING | P1 | 8 | Rubric documented; no engine |
| RSC-06 | Evidence store | Traceable sources and snapshots | URL, date, hash, excerpt, confidence, licence | FND-03/07 | A02..A05 | DB/storage | Private; retention; no personal data at scale | Every finding resolves to evidence | MISSING | P1 | 1 | Design only |
| RSC-07 | Local business discovery and dedupe | Find candidate businesses lawfully | Permitted sources; normalise; dedupe; provenance | RSC-06 | A03 | Crawler/APIs | Public business data only | Duplicate rate <5%; source on every record | MISSING | P2 | 8 | Design only |
| RSC-08 | Competitor intelligence | Understand positioning/UX/tech | Named competitors; dated snapshots; no copying | RSC-03/06 | A04 | CDP/Lighthouse | No asset reuse; legal review for claims | Snapshot diff and implications recorded | MISSING | P2 | 8 | Design only |

## 14. AGT — Agent operating system (5)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| AGT-01 | Agent registry and versioning | Distinct agents with versioned prompts/policies | Registry, prompt version, model class, eval status | FND-03 | A01 | Registry module | Prompt access restricted | Agent cannot run unapproved version | MISSING | P1 | 7 | Design only |
| AGT-02 | Orchestration and handoffs | Dependency-aware task routing | Task graph, contracts, fail-closed handoffs | AGT-01, FND-05 | A01 | Orchestrator | No self-approval; scoped context | Missing input stops task; handoff recorded | MISSING | P1 | 7 | Design only |
| AGT-03 | Policy gateway | Enforce permissions and authority class outside the model | Allowlist, scope, authority class, budget, policy version, audit per call | AGT-01, SEC-05 | A01 | Gateway | Deny by default; secrets never in context; payment/legal tools absent | Blocked/out-of-policy call cannot execute | MISSING | P0 | 1 | Design only |
| AGT-04 | Budgets, timeouts, retries | Bound cost and runtime | Per-run/day/month caps; timeout; backoff; kill switch | AGT-03, MON-03 | A01 | Budget module | Spend auditable | Run stops at cap; alert fires | MISSING | P1 | 7 | Design only |
| AGT-05 | Evaluation harness | Prove quality before autonomy | Golden sets, rubrics, regression, red-team | AGT-01 | A17 | Eval runner | Test data synthetic/approved | Promotion requires recorded pass | MISSING | P1 | 7 | Design only |

## 15. SUP — AI assistant and support (6)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SUP-01 | Requirements analysis | Draft summary and gap questions | Disclose AI; never binding; independent verification | AI provider, INT-03 | A14 | AI SDK (blocked) | No cross-customer context; redacted logs | Output marked draft; verification recorded | **BLOCKED** | P1 | 7 | No API keys/provider |
| SUP-02 | Knowledge base and retrieval | Approved answers with citations | Audience-scoped articles; FTS retrieval; threshold | FND-02, CMS | A19/A21 | FTS5 | Approved content only; versioned | Unknown below threshold returns no answer | **PARTIAL** | P1 | 7 | FTS5 engine verified; no KB or retrieval layer |
| SUP-03 | Customer chatbot | Grounded Q&A and escalation | Citations, refusal, scoped project reads, ticket tool | SUP-02, AI, SEC-04 | A21 | AI SDK (blocked) | No prompts/secrets/other customers | Red-team pass; no unsupported claim | **BLOCKED** | P1 | 7 | No keys; design only |
| SUP-04 | Ticket system | Track and resolve support requests | Statuses, severity, timeline, attachments | PORT-01, FND-03 | A19 | Tickets module | Internal notes separated | Ticket lifecycle and audit complete | MISSING | P1 | 5 | None |
| SUP-05 | Verified resolution | Prevent false closure | Evidence, customer confirmation or approved policy | SUP-04 | A19/A20 | Tickets module | Confirmation attributable | Unconfirmed tickets not counted resolved | MISSING | P1 | 5 | Design only |
| SUP-06 | Escalation and handoff | Route sensitive cases to humans | S1 bypass, legal/complaint/pricing routing | SUP-03/04 | A19/A21 | Policy gateway | No automated reply to legal threats | S1 reaches human and is logged | MISSING | P1 | 5 | Design only |

## 16. QA — Quality and delivery (6)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| QA-01 | Unit and integration tests | Verify domain logic and APIs | Vitest suites, ephemeral DB, critical-path coverage | FND-03 | A17 | Vitest 5.1 | Synthetic data only | Coverage thresholds met | **PARTIAL** | P0 | 1 | 7 files / 47 tests pass (migrations, schema, policy, authorization, audit, logging, incidents, health, backup); coverage thresholds absent |
| QA-02 | Broken-link checking | Catch dead links before release | Crawl internal links; report failures | WEB-01 | A17 | Linkinator 8.1 | Test environments only | Zero broken internal links | **VERIFIED** | P1 | 0 | Scanned a local two-page site successfully |
| QA-03 | End-to-end automation | Verify critical journeys | Login, intake, upload, approvals, tickets | QA-01, DEP-02 | A17 | Puppeteer/CDP; Playwright (blocked locally) | Test accounts only | Journeys pass in CI | **PARTIAL** | P1 | 1 | Seven production-build Playwright checks cover shell, landmarks, responsive widths, 404, history, health and safe health fields; config starts `next start`; no Linux run; Android launch blocked |
| QA-04 | Automated accessibility checks | Catch WCAG violations early | axe on key routes; serious/critical block | WEB-01, QA-03 | A17 | axe-core | No page content sent externally | Zero serious/critical on critical routes | **PARTIAL** | P0 | 1 | axe-core injected via CDP and detected critical `image-alt`; no site routes or blocking gate |
| QA-05 | Visual regression and device lab | Detect visual change; real devices | Baseline screenshots; iOS/Android/desktop matrix | QA-03, DEP-02 | A17 | Diff tool/device lab (missing) | Test data only | Approved matrix passes; diffs reviewed | MISSING | P2 | 3 | No tooling or devices |
| QA-06 | Independent QA gate | Prevent builder self-verification | Evidence-based verdict; blocking authority; separation | QA-01..05, SEC-06 | A17 | QA workspace | Reviewer cannot edit artefact | No release without independent QA record | MISSING | P0 | 2 | Design only |

## 17. SEC — Security and compliance (7)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SEC-01 | Threat model and controls | Known threats with owned controls | Maintain register; review per change | Architecture | A18 | Docs | Risk acceptance time-boxed | Every high threat has control/owner | MISSING | P0 | 1 | Documented; not operationalised |
| SEC-02 | Secrets management | Keep credentials out of code/logs | Env separation, secret store, rotation, scanning | DEP-01 | A18 | Secret manager (TBD) | Least privilege; no prod keys locally | Secret scan clean; rotation drill passes | MISSING | P0 | 1 | None configured |
| SEC-03 | Upload security | Prevent malicious file execution | Allowlist, magic bytes, quarantine, attachment serving | INT-06 | A18 | Validation libs | No inline serving; access audited | Malicious corpus blocked | MISSING | P0 | 4 | Design only |
| SEC-04 | Prompt-injection defences | Untrusted content cannot change policy | Delimit data, allowlist tools, filter output, red-team | AGT-03, SUP-03 | A18 | Policy gateway | No secrets in context | Adversarial suite passes threshold | MISSING | P1 | 7 | Design only |
| SEC-05 | Audit trail | Accountability for consequential actions | Append-only events: actor, hash, request ID | FND-03 | A18 | Audit module | Immutable; access-controlled | Update/delete of audit row fails | **PARTIAL** | P0 | 1 | Append-only triggers, correlated writes, denied-action audit rows and redacted details tested; no read access control, retention or tamper-evident chain |
| SEC-06 | Authorization engine | Server-side, single-use, hash-bound customer approval and payment authorization | Verify action, hash, role, expiry, use; separate payment path | SEC-05, IAM-04 | A18 | Authz module | No agent self-authorization; dual control for payment/high risk | Replay/edit/role bypass rejected; unauthorized payment impossible | **PARTIAL** | P0 | 5 | Server-derived authority class, mandatory tool/scope, active-policy enforcement, unknown/expired/mismatched auth denial with audit, hash-bound single use and self-authorization rejection tested; dual-control thresholds, provider and customer approvals absent |
| SEC-07 | Privacy and DSAR tooling | Honour access/erasure/retention | Data map, export, delete/anonymise, legal holds | SEC-05, FND-03 | A18 | Privacy module | Identity verification; audited | DSAR completed within legal deadline | MISSING | P1 | 5 | No legal basis/process configured |

## 18. DEP — Deployment and hosting (6)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| DEP-01 | Environment topology | Separate dev/CI/preview/staging/prod | Isolated config, data, credentials | FND-08 | A14 | Hosting (TBD) | No prod data in dev; previews noindex | Environment matrix enforced | MISSING | P0 | 2 | Design only |
| DEP-02 | CI pipeline | Authoritative automated checks | Typecheck, lint, tests, build, E2E, a11y, audit | FND-09, repo | A14 | GitHub Actions workflow | Masked secrets; fork restrictions | Merge blocked on red CI | **PARTIAL** | P0 | 1 | Workflow pinned to action SHAs, Node 24.22.3, Ubuntu 24.04, least privilege, timeout/concurrency, encrypted-backup test, isolated fresh migration, CI database migration, production-build Playwright and failure artifacts; run `47088481441` passed; ruleset `28654669` active; failing-check PR #1 blocked and closed unmerged; direct/force/delete rejection not live-tested |
| DEP-03 | Production hosting | Reliable public hosting | CDN/TLS, runtime, scaling, health | DEP-01, budget | A14 | Cloudflare Pages (direction) | Least privilege; WAF/rate limits | Load test and failover pass | MISSING | P0 | 2 | Cloudflare Pages selected as direction; no account, project, build or deployment; Android rejected |
| DEP-04 | Domain, DNS, TLS, email auth | Correct identity and deliverability | Canonical redirects, auto TLS, SPF/DKIM/DMARC | DEP-03, email | A14 | Registrar/DNS/email | MFA on registrar; DMARC enforcement | Mail authenticates; TLS A grade | MISSING | P0 | 2 | Domain/provider absent |
| DEP-05 | Backup and restore | Recover from loss | Encrypted off-site backups; PITR; drills | DEP-03, FND-04 | A14 | Provider backup | Encrypted; access-controlled | Restore drill meets RPO/RTO | **PARTIAL** | P0 | 2 | Repository archive, SQLite `VACUUM INTO`, AES-256-GCM bundle, tamper rejection and isolated restore drills pass locally; off-device backup **DEFERRED BY OWNER**; independent key custody, PITR and RPO/RTO absent |
| DEP-06 | Rollback and runbooks | Reversible releases and incidents | Artefact rollback, expand/contract migrations, runbooks | DEP-02/03 | A14 | Deploy tooling | Rollback authority defined | Rollback tested in staging | MISSING | P0 | 2 | Design only |

## 19. MON — Monitoring and reporting (5)

| ID | Capability | Description | Required behaviour | Dependencies | Agents | Tools | Data & security | Acceptance criteria | Status | Priority | Phase | Verification |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| MON-01 | Uptime and health checks | Detect outages from outside | Key routes, DB/storage/worker probes, TLS/DNS | DEP-03 | A01 | Monitor (TBD) | No PII in probes | Alert fires within 3 failures | MISSING | P0 | 2 | None |
| MON-02 | Error tracking | Group and triage exceptions | Server/client errors, release tagging, scrubbing | FND-06 | A01 | Tracker (TBD) | PII scrubbed; sampling | New error visible with release | MISSING | P1 | 2 | None |
| MON-03 | Cost and usage tracking | Keep spend within caps | Record units/cost per run; aggregate per period | FND-05, AGT-04 | A01 | Usage table | Actual vs estimated labelled | Report reconciles with invoice | MISSING | P0 | 1 | Design only |
| MON-04 | Dashboards and reports | Support decisions with facts | Owner/ops/site/agent/support views; cadence | MON-01..03 | A01 | Dashboard (TBD) | Role-scoped; no PII | Metrics reconcile with DB counts | MISSING | P1 | 2 | None |
| MON-05 | Alerting and escalation | Route actionable signals | Severity, owner, channel, quiet hours, runbook | MON-01/02 | A01 | Alerting (TBD) | No sensitive payloads | Every alert has owner and runbook | MISSING | P0 | 2 | None |

---

## 20. Verified evidence log (2026-12-02)

| Capability | Probe | Result | Caveat |
|---|---|---|---|
| FND-01 | `node --version` | `v24.22.3` | — |
| FND-02 | `node:sqlite` in-memory DB; create FTS5 table; query | FTS5 query returned 1 row | In-memory only; disk durability/WAL not exercised |
| RSC-01 | Crawlee `CheerioCrawler` on a local page | Page fetched and parsed | HTTP only; browser crawler unverified |
| RSC-02 | `chromium-browser --headless=new --dump-dom` | Rendered DOM returned | Software rendering; binary is `chromium-browser`, not `chromium` |
| RSC-03 | `puppeteer-core` connect to Chromium CDP | Connected; DOM read | Requires manual Chromium launch with `--remote-debugging-port` |
| RSC-04 | Lighthouse against manually launched Chromium `--port` | perf 0.85 / a11y 1.0 on local probe | Auto-launch fails; scores are for a probe page under SwiftShader, not a brand site |
| QA-02 | Linkinator on local two-page site | Completed successfully | External links unverified |
| QA-03 | Puppeteer Core over CDP: type, click, screenshot | Interaction returned `Hello probe`; screenshot 12,121 bytes | Local probe only; no app journey or CI runner |
| QA-04 | axe-core injected through Puppeteer/CDP | Critical `image-alt` violation detected | Probe page only; no route suite or blocking gate |
| X3D (tool level) | WebGL2 context probe | WebGL 2.0, ANGLE/SwiftShader | Software only; not a device performance signal |
| Media (tool level) | ImageMagick/FFmpeg version probes | 7.1.2 / 9.1 | No pipeline built |
| CLI tooling | `next`, `vitest`, `eslint`, `prettier` versions | Present | CLI presence alone is not verification; Phase 1 build/test evidence is recorded below |

### Phase 1 implementation evidence (2026-12-02/03)

| Capability | Probe | Result | Caveat |
|---|---|---|---|
| FND-03 | `npm run db:migrate:fresh`; isolated v1→v2 upgrade; checksum and rollback tests | Applied `[1,2]`; re-run no-op; v1 working-DB copy upgraded with `[2]`; changed checksum rejected; failed migration rolled back | Nine foundation tables only |
| FND-06 | `npm test` → config/logging suite | JSON line contains request ID; token, password and email redacted | No log store or retention |
| FND-08 | `npm test` → config suite | Valid config parsed; missing/invalid values throw `ConfigurationError` | No secret manager |
| FND-09 | `npx tsc --version`; `npm run typecheck`; `npm run build`; isolated production server smoke | TypeScript `5.9.3`; both workspaces pass; webpack build 3/3 static pages; `/` 200, `/api/health` healthy, unknown route 404 | Linux CI unrun |
| QA-01 | `npm test` | 7 files, 47 tests passed | No coverage thresholds |
| QA-03 | Seven production-build Playwright checks; Android launch attempt | Suite covers shell, landmarks, responsive widths, 404, history, health and safe fields; config starts `next start`; Android fails `Unsupported platform: android` | No Linux CI run |
| SEC-05 | Audit tests and schema integrity tests | Audit/agent-action/health/policy update and delete aborted; denied actions audited; details redacted | No read access control |
| SEC-06 | Policy/authorization and direct-SQL probes | Caller mislabel, omitted tool/scope, out-of-policy action, unknown/expired/mismatched authorization and self-authorization all denied; valid authorization still cannot execute | No dual control, provider or customer approvals |
| DEP-02 | `.github/workflows/phase-1-ci.yml`; `npm run ci` | Workflow pins action SHAs, uses Ubuntu 24.04/Node 24.22.3, least privilege, timeout/concurrency, encrypted backup test, production E2E and artifacts; run `47088481441` passed at `83be422…`; ruleset `28654669` active; failing-check PR #1 blocked | Direct/force/delete rejection not live-tested; raw CI log not anonymous |
| DEP-05 | `npm run test:backup`; `npm run test:encrypted-backup`; `npm run db:backup`; isolated production smoke | Source and DB archive/restore, excluded paths, AES-256-GCM round trip, tamper rejection and isolated DB restore pass locally | On-device only; off-device backup **DEFERRED BY OWNER**; no key custody or PITR |

### Reproduced failures

| Capability | Probe | Result |
|---|---|---|
| FND-09 | `tsc` via TypeScript 7.0.2 | Historical — `Unable to resolve @typescript/typescript-android-arm64`; resolved by exact TypeScript 5.9.3 pin |
| FND-09 | `next build` after `tsconfig.json` exists | Historical — TypeScript compiler/Turbopack failure; resolved by TypeScript 5.9.3 and `next build --webpack` |
| QA-03 | Playwright Node launch and `connectOverCDP` | `Unsupported platform: android`; CDP/Puppeteer path works separately |
| QA-04 | axe via Playwright (local) | Runner fails; axe-core injected via CDP works and detected `image-alt` |
| SUP-01/03 | AI SDK call | No `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / Google key |
| SUP-03 | Stagehand `observe`/`extract` | Local browser control works with an explicit Chromium path; AI actions fail with `An LLM was not configured during Stagehand initialization` |
| SUP-03 | Stagehand Browserbase | Requires paid credentials/project |
| AGT (Python MCP) | `import mcp` | `cryptography` native load fails (`PyLong_Type` missing) |

## 21. Top gaps by risk

| Rank | Gap | Why it matters | Capability | Phase |
|---:|---|---|---|---|
| 1 | CI-authoritative build/typecheck | Local Android passes, but nothing can ship without a green clean-checkout CI build | FND-09, DEP-02 | 1 |
| 2 | Authorization engine (payment + customer) | Core locked requirement; prevents unauthorized payment/commitment | SEC-06 | 5 |
| 3 | Customer data isolation | Cross-customer leakage is the highest-impact failure | IAM-06 | 4 |
| 4 | Upload security | Intake depends on untrusted files | INT-06, SEC-03 | 4 |
| 5 | Production hosting/backups | Launch and recovery | DEP-03/05 | 2 |
| 6 | Email provider | Verification, notifications, proposals all depend on it | IAM-02, CRM-05 | 4 |
| 7 | Independent QA gate | Locked requirement: builder cannot self-verify | QA-06 | 2 |
| 8 | Accessibility automation | WCAG 2.2 AA is a locked baseline | QA-04, WEB-08 | 1–2 |
| 9 | 3D fallback and reduced motion | Locked requirement and brand risk | X3D-05/06 | 3 |
| 10 | AI provider + chatbot guardrails | Customer-facing hallucination/leak risk | SUP-01/03, SEC-04 | 7 |
| 11 | Evidence store | Research and proof integrity | RSC-06 | 1 |
| 12 | Cost controls | AI/browser spend can run away | AGT-04, MON-03 | 1–7 |

## 22. Dependencies that can stop the programme

| Dependency | Blocks | Status | Mitigation |
|---|---|---|---|
| TypeScript/Android toolchain | Build, CI, E2E, a11y, performance gates | PARTIAL — local type-check/build resolved | TypeScript 5.9.3 + webpack on Android; Linux CI remains authoritative and unrun (ADR-009) |
| Playwright on Android | Playwright E2E and `@axe-core/playwright` | BLOCKED | CDP/Puppeteer smoke and axe verified locally; Playwright remains Linux CI-only |
| AI provider keys/budget | Requirements analysis, chatbot, drafting agents | BLOCKED | Decide provider and caps before Phase 7 |
| Email provider/domain | Verification, notifications, outreach | MISSING | Select provider; configure SPF/DKIM/DMARC |
| Payment/e-signature providers | Automated contracts/invoices | MISSING | Manual, audited process until selected |
| Production host/database/storage | Public launch | MISSING | Select managed platform (ADR-021) |
| Legal jurisdiction/entity | Privacy, contracts, outreach basis, tax | MISSING | Owner + legal before Phase 2 |
| Brand name/identity | Domain, email, public copy | MISSING | Resolve before Phase 2 |
| Malware scanner | Safe uploads at scale | MISSING | Quarantine + manual review stopgap |
| 3D asset tooling | Production 3D budgets | MISSING | Add and verify before Phase 3 exit |
| Device lab | Real-device 3D/performance claims | MISSING | External lab or honest limitation statement |

## 23. Status discipline

- A capability moves to **VERIFIED** only when the acceptance criterion is exercised and the
  evidence is linked from this matrix.
- A capability moves to **PARTIAL** only when the verified component and the missing component are
  both named.
- **BLOCKED** requires a reproduced failure or a named absent dependency; it is not a synonym for
  "not started".
- **MISSING** covers designed-but-unbuilt work; a design reference is not implementation.
- Any change to the five service levels, approval rules or proof policy is a locked-decision change
  and must be recorded in `ARCHITECTURE_DECISIONS.md`.

## 24. Maintenance

- Re-audit after each phase exit and before launch.
- Re-run the §20 probes; update evidence dates.
- Remove stale claims; never carry a VERIFIED status forward without re-testing.
- The owner reviews the top-gaps table monthly.
