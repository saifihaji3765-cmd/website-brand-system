# Implementation Roadmap

| Field | Value |
|---|---|
| Document ID | PLAN-01 |
| Version | 1.4 — Phase 1 gate closure status |
| Date | 2026-12-03 |
| Status | Phase 1 gate closure documented; Linux CI passed, branch ruleset active, off-device backup deferred by owner, independent review completed with approval withheld |
| Basis | `CAPABILITY_MATRIX.md`, verified tooling, architecture decisions, `AUTONOMOUS_OPERATING_POLICY.md` |
| Operating model | Policy-bounded autonomous agents; payment authorization is the only routine owner gate |
| Rule | No phase starts before its prerequisites and exit evidence exist |

> No calendar dates or prices are given. Sequencing is dependency-based; duration depends on
> owner capacity, budget and provider decisions that are not yet made. Adding dates without those
> inputs would be fabrication.
>
> **Current evidence note (2026-12-03):** the Phase 1 code target is `83be42297f612854e94409d2a2eb954779b51210`;
> Linux CI run `47088481441` passed; branch ruleset `28654669` is active; off-device backup is
> deferred by owner; independent review completed with approval withheld because anonymous access to
> the raw CI log is unavailable and the builder-supplied export lacks independent provenance. Phase 1
> remains `PARTIAL`, so Phase 2 has not started. Cloudflare Pages is the selected public hosting
> direction, not an authorized deployment.

---

## 1. How to read this roadmap

- **Phase 0** is this architecture and audit work.
- Each later phase has: objective, prerequisites, deliverables, exit criteria and explicit
  deferrals.
- A phase may run some tasks in parallel **only** where dependencies allow.
- A phase is complete when its exit evidence is recorded, not when the work "feels done".
- Capability IDs refer to `CAPABILITY_MATRIX.md`.
- Locked requirements cannot be traded away to hit a phase.

### Phase map

```
Phase 0  Architecture and capability audit            (current)
   │
Phase 1  Toolchain remediation and foundation
   │
Phase 2  Brand site, content, hosting, monitoring
   │
Phase 3  3D experience and fallbacks
   │
Phase 4  Intake, uploads, email
   │
Phase 5  Portal, auth, approvals, support tickets
   │
Phase 6  CRM, proposals, contracts, operations
   │
Phase 7  AI analysis, chatbot, agent runtime (policy-bounded autonomy)
   │
Phase 8  Research at scale, hardening, launch readiness
```

Phase 4 can begin once Phase 1 is stable even if Phase 2/3 content is still in progress, but public
launch requires Phase 2 and the accessibility/performance gates. Phase 5 needs the approval engine,
which depends on identity and audit.

## 2. Cross-phase rules

1. **Build gates before features.** Audit, authorization, isolation and CI come before customer data.
2. **Agents execute routine operations; humans own restricted decisions.** Routine business and
   production actions run inside versioned policy. Payment authorization, legal/account ownership
   and unresolved/high-risk cases are human/guardian decisions.
3. **No fake content.** Demonstration projects are labelled; metrics appear only with evidence.
4. **No production data in development.** Synthetic fixtures only.
5. **No package installs without approval.** Each phase lists the packages it would add; the owner
   approves before installation.
6. **Every phase ends with evidence**, linked from the capability matrix.
7. **Deferred is not forgotten.** Deferrals are recorded with the phase that owns them.
8. **Autonomy is earned.** Each agent/tool/authority expansion needs evaluation evidence, independent
   review and a recorded owner policy decision — never a code change alone.

---

## Phase 0 — Architecture and capability audit

**Objective:** establish the architecture, constraints, capability truth and decision log before
writing product code.

**Status:** documentation complete, awaiting owner review.

**Deliverables**

- 15 architecture documents in `docs/architecture/`.
- `docs/CAPABILITY_MATRIX.md` (101 capabilities, honest statuses).
- `docs/IMPLEMENTATION_ROADMAP.md` (this file).
- `docs/ARCHITECTURE_DECISIONS.md` (locked/proposed/open decisions).
- Verified tool evidence and reproduced failures.

**Exit criteria**

- [ ] All documents exist and cross-links resolve.
- [ ] Locked requirements, proposals and open decisions are separated.
- [ ] Capability statuses match tested reality.
- [ ] Owner has reviewed and accepted or amended the architecture.
- [ ] No code, package, agent or fake data introduced.
- [ ] Phase 1 scope and prerequisites approved.

**Deferrals:** everything implementation-related.

---

## Phase 1 — Toolchain remediation and foundation

**Objective:** make the project buildable, testable and safe to store data in. This phase exists
because the verified Android toolchain cannot currently typecheck or build the proposed stack.

**Prerequisites**

- Owner approval of Phase 1 and ADR-009 (TypeScript/build strategy).
- Decision on repository and CI provider (U17, H7).
- Approval for any package changes (pin TypeScript 5.x locally, test dependencies).
- Decision on ORM/query layer and migration approach (D2, D3) — or approval to defer ORM and use
  plain SQL.

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 1.1 | Repository and CI | Git repo, branch policy, lockfile, Linux CI running install/typecheck/lint/test/build | FND-09, DEP-02, QA-01 |
| 1.2 | Local toolchain | Documented local dev path (pin TS 5.x or CI-only typecheck), fixed scripts, no silent failures | FND-09 |
| 1.3 | Configuration | Typed env schema, `.env.example`, fail-fast validation, secret-safe defaults | FND-08, SEC-02 |
| 1.4 | Database | Schema for identity, audit, jobs, services, forms, files; migrations; seed of five levels and roles; WAL/FK settings | FND-02/03, SVC-01, SEC-05 |
| 1.5 | Storage | Storage adapter interface, local implementation, checksum, quota, private path layout | FND-07 |
| 1.6 | Jobs | DB-backed queue with claim/lock, retries, backoff, dead letter, idempotency | FND-05 |
| 1.7 | Observability base | Structured logger, request IDs, redaction, health endpoints, `tool_health` and `usage_records` tables | FND-06, MON-03 |
| 1.8 | Security base | Audit event writer, role/permission tables, threat-model checklist wired into reviews, secret scanning in CI | SEC-01/02/05 |
| 1.9 | Agent control plane (schema only) | Tool registry and permission schema; gateway interface; no agents running | AGT-03 |
| 1.10 | Test base | Vitest config, fixtures, ephemeral test DB, first tests for validation/state machines/pricing rules | QA-01 |
| 1.11 | Evidence store schema | Research evidence and audit tables; no collection yet | RSC-06 |

**Implementation status (2026-12-02)**

The authorised Phase 1 foundation scope is implemented. The table below distinguishes what was
exercised from what remains deferred; no deferred row is claimed complete.

| # | Workstream | Status |
|---|---|---|
| 1.1 | Repository and CI | **PARTIAL** — Git baseline, scripts and lockfile done; CI workflow defined but never run; branch protection absent |
| 1.2 | Local toolchain | **DONE** — TypeScript 5.9.3 exact; webpack type-check/build pass on Android |
| 1.3 | Configuration | **PARTIAL** — typed fail-fast config and `.env.example`; no secret manager |
| 1.4 | Database | **PARTIAL** — nine foundation tables, WAL/FK and migration tests; no service-level/role seed, identity, forms, files |
| 1.5 | Storage | **DEFERRED** — outside the authorised Phase 1 scope |
| 1.6 | Jobs | **DEFERRED** — `tasks` table exists; no worker, claim loop or restart test |
| 1.7 | Observability base | **PARTIAL** — logger, request IDs, redaction and health done; no `tool_health`, `usage_records` or log store |
| 1.8 | Security base | **PARTIAL** — append-only audit and authority engine; no role tables, review checklist or CI secret scan |
| 1.9 | Agent control plane | **PARTIAL** — agent/policy/tool-scope schema and enforcement; no tool registry or gateway runtime |
| 1.10 | Test base | **DONE** — Vitest, ephemeral DB, 7 files / 32 tests |
| 1.11 | Evidence store schema | **DEFERRED** — outside the authorised Phase 1 scope |

**Exit criteria**

- [ ] CI is authoritative and green on a clean checkout (Linux). — **Not met:** workflow unrun.
- [x] Local development path is documented and reproducible, including the TypeScript decision.
- [x] Fresh database migrates; re-running migrations is a no-op.
- [ ] Five service levels and roles are seeded from locked reference data. — **Deferred:** not in the authorised Phase 1 scope.
- [ ] A file round-trips through the storage adapter with SHA-256 and no public path. — **Deferred:** storage not built.
- [ ] A job survives process restart and does not duplicate its side effect. — **Deferred:** queue not built.
- [x] Logs contain request IDs and no secrets.
- [x] Audit table rejects updates/deletes.
- [ ] Test suite runs in CI with at least the critical domain rules covered. — **Partly met:** local suite passes; CI unrun.
- [x] No AI, email, payment or deploy integration is enabled.

**Explicit deferrals**

- Playwright E2E and axe run in Linux CI (can start here, required by Phase 2 exit).
- Real authentication (Phase 5) — Phase 1 only creates schema.
- Research collection (Phase 8) — Phase 1 only creates evidence schema.
- Storage adapter, durable job queue, service-level/role seed, and evidence-store schema — deferred
  beyond the authorised Phase 1 foundation work.

**Risks**

- Package pinning may conflict with the existing toolbox manifest; the owner must approve changes.
- CI provider cost and account setup are unresolved.

---

## Phase 2 — Brand site, content, hosting and monitoring

**Objective:** publish an honest, accessible, fast public site that explains the five levels and
can receive enquiries, on production infrastructure.

**Prerequisites**

- Brand name, tagline, domain, visual identity (U1, U2).
- Legal entity/jurisdiction, privacy and terms input (U5).
- Hosting, DNS and analytics/consent decisions (U9, U15).
- Phase 1 complete: build, CI, storage, logging, migrations.
- Approved copy and demonstration project labels; no fabricated proof.
- Email provider decision (or approved interim: store enquiries and follow up manually).

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 2.1 | Design system | Tokens, accessible components, focus/contrast/state specs, motion rules | WEB-01, CMS-01 |
| 2.2 | Site shell | Navigation, footer, skip links, error/404/500, no-JS content | WEB-01 |
| 2.3 | Homepage | Proposition, labelled work, five levels, process, trust, CTA | WEB-02 |
| 2.4 | Service pages | Five locked routes with scope, fit, exclusions, pricing policy | WEB-04, SVC-01 |
| 2.5 | Comparison and recommendation | Server-side rules, caveats, cheaper alternative, discovery fallback | WEB-05, SVC-02/03 |
| 2.6 | Portfolio and case studies | Demonstration labels, provenance, no unverified outcomes | WEB-03 |
| 2.7 | Trust and legal | Process, accessibility statement, security page, privacy, terms | WEB-06 |
| 2.8 | Contact | Accessible form, spam control, DB-stored enquiry, confirmation; email when available | WEB-07 |
| 2.9 | Content platform | CMS/editor workflow or approved static content process; media library | CMS-01..04 |
| 2.10 | Accessibility | axe in CI, manual keyboard/screen-reader pass, reduced motion, 200% zoom, 320 px reflow | WEB-08, QA-04 |
| 2.11 | Performance | Image/font strategy, budgets, Lighthouse gate on preview | WEB-09 |
| 2.12 | Hosting and delivery | Production host, TLS, DNS, canonical redirects, protected previews, caching | DEP-01/03/04 |
| 2.13 | Monitoring v1 | Uptime, TLS, error tracking, owner dashboard basics, alert routing | MON-01/02/04/05 |
| 2.14 | Backups | Automated backups and one restore drill | DEP-05 |
| 2.15 | Independent QA gate | QA checklist, blocking authority, evidence storage, owner sign-off | QA-06 |

**Exit criteria**

- [ ] Production domain serves the site over HTTPS; `www`/apex canonical redirect correct.
- [ ] Five service pages match the locked catalog; no invented prices or proof.
- [ ] Keyboard-only and screen-reader checks pass on primary journeys; known limits disclosed.
- [ ] Lighthouse budgets met on mobile or waivers approved in writing.
- [ ] No broken internal links (Linkinator in CI).
- [ ] Contact enquiry is stored and retrievable by the owner; confirmation is honest about response.
- [ ] Preview deployments are protected and `noindex`.
- [ ] Uptime, TLS and error alerts reach the owner.
- [ ] Backup restore drill recorded.
- [ ] Independent QA verdict and deployment policy checks recorded.
- [ ] Analytics/consent configured lawfully, or analytics deliberately omitted.

**Explicit deferrals**

- Saved drafts and uploads (Phase 4).
- Account portal (Phase 5).
- 3D scenes (Phase 3) — the site must be complete without them.
- Automated outreach (Phase 6).

**Risks**

- Brand/legal decisions may arrive late and block launch; they are hard prerequisites.
- Email absence weakens confirmation; the interim must be stated honestly, not simulated.
- Cross-browser claims cannot be made from Chromium alone; use an external lab or state limits.

---

## Phase 3 — 3D experience and fallbacks

**Objective:** add distinctive 3D experiences that are optional, accessible, performant and fully
fallback-capable.

**Prerequisites**

- Phase 2 site shell and design system live.
- Approved creative direction and scene concepts.
- 3D asset licences/provenance.
- Device matrix and performance budgets approved.
- Asset optimisation tooling selected (T7) and approved for install.

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 3.1 | Detection and entry | WebGL/reduced-motion/device detection, skippable entry, poster-first | X3D-01 |
| 3.2 | Scene runtime | R3F/Three scenes, lazy chunk, pause off-screen, exit control | X3D-02 |
| 3.3 | Asset pipeline | Draco/meshopt, KTX2, sizing, LOD, versioned delivery | X3D-03 |
| 3.4 | Quality governor | DPR cap, tiers, low-power mode, context-loss recovery | X3D-04 |
| 3.5 | Fallback | Designed still/video/2D equivalent with same CTA | X3D-05 |
| 3.6 | Accessibility | Keyboard/touch, focus, text alternative, sound off, reduced motion | X3D-06 |
| 3.7 | Performance | Load size/time-to-first-frame budgets, memory checks, CDN caching | WEB-09 |
| 3.8 | Device validation | External device lab or explicitly limited claims | QA-05 |

**Exit criteria**

- [ ] Core content and CTA work with WebGL disabled and with reduced motion enabled.
- [ ] Scene loads after content, can be cancelled/exited, and pauses when hidden.
- [ ] Fallback passes content parity review.
- [ ] Keyboard-only operation verified; screen-reader summary exists.
- [ ] Reference scene meets the approved size and frame budget on reference devices; otherwise the
      limitation is documented and claims are reduced.
- [ ] No 3D asset lacks a recorded licence.
- [ ] Independent QA and creative sign-off recorded.

**Explicit deferrals**

- AR/VR/commerce 3D unless explicitly scoped (U12).
- Real-device performance claims without a device lab.

**Risks**

- Low-end device performance may force a lower-fidelity tier; plan for it, do not promise 60 fps.
- Software-rendered local results are not representative.

---

## Phase 4 — Intake, uploads and email

**Objective:** let a prospect submit requirements and files safely, with conditional questions per
service level and a resumable draft.

**Prerequisites**

- Phase 1 schema/jobs/storage; Phase 2 public site.
- Email provider and sending domain (U7), with SPF/DKIM/DMARC.
- Approved question sets per level (owner + creative review).
- Approved upload limits and retention (C3, U14).
- Malware scanning decision (or approved manual-review stopgap).

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 4.1 | Form engine | Versioned schema, conditional logic, server validation, snapshots | INT-02/03 |
| 4.2 | Five question sets | Level-specific questions, "not sure" handling, accessibility | INT-01 |
| 4.3 | Wizard UX | Steps, progress, validation, error recovery, no answer loss | INT-01 |
| 4.4 | Drafts | Autosave, single-use resume token, expiry; account-based resume arrives with the portal (Phase 5) | INT-04 |
| 4.5 | Uploads | Limits, progress, retry, private storage, per-file status | INT-05 |
| 4.6 | Upload security | Magic bytes, re-encode, random names, quarantine, attachment serving | INT-06, SEC-03 |
| 4.7 | Malware handling | Scanner integration or manual review workflow with disclosure | INT-07 |
| 4.8 | Email | Submission receipt, internal notification, bounce handling; account verification is Phase 5 | WEB-07 |
| 4.9 | Idempotency and abuse | Duplicate-submit prevention, rate limits, spam controls | INT-01 |
| 4.10 | Independent review | Review queue for low-confidence or high-risk submissions; routine analysis proceeds with disclosure | SUP-01 (review path) |

**Exit criteria**

- [ ] All five level paths can be completed on mobile and with a keyboard.
- [ ] Conditional questions hide/show correctly and are validated server-side.
- [ ] Hidden answers are excluded; submitted snapshot is immutable and versioned.
- [ ] Malicious/oversized/wrong-type files are rejected with a clear reason.
- [ ] Files are not publicly reachable; downloads are authorised and logged.
- [ ] Draft resumes via a single-use, expiring token without data loss (no account required).
- [ ] Receipt and internal notification arrive; suppression/rate limits work.
- [ ] No AI analysis is enabled unless Phase 7 is approved.

**Explicit deferrals**

- AI requirements analysis (Phase 7).
- Customer portal (Phase 5).
- Automated proposal generation (Phase 6).

**Risks**

- Upload abuse and storage growth; quotas and retention must be enforced.
- Email deliverability requires domain authentication and monitoring.
- Question design can create friction; usability testing is required, not assumed.

---

## Phase 5 — Portal, authentication, approvals and support tickets

**Objective:** give customers a secure, scoped place to see progress, exchange files, approve work
and get support — and give the business a server-side approval engine.

**Prerequisites**

- Phase 1 identity/audit schema; Phase 4 intake flow and email provider.
- Auth approach decision (U10/SEC1).
- Approved customer-visible stages (C5) and support policy (C6, C13).
- Legal review of portal terms and data handling.

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 5.1 | Authentication | Register/login, verification, reset, sessions, logout-all | IAM-01/02/03 |
| 5.2 | Authorization | Roles, object-level checks, two-customer isolation tests | IAM-04/06 |
| 5.3 | Staff MFA | TOTP/WebAuthn for owner/admin/staff | IAM-05 |
| 5.4 | Portal modules | Dashboard, project status, files, messages, revisions, invoices | PORT-01/02/03/05 |
| 5.5 | Authorization engine | Customer/business approvals plus payment authorizations: request, hash binding, role check, expiry, single use, dual control | SEC-06, PORT-04 |
| 5.6 | Support tickets | Intake, statuses, severity, timeline, internal notes, attachments, automatic assignment | SUP-04 |
| 5.7 | Verified resolution | Evidence, independent verification, customer confirmation, reopen, QA sampling | SUP-05/06 |
| 5.8 | Feedback | Survey, issue link, testimonial consent | PORT-06 |
| 5.9 | Privacy tooling | Data export, deletion request, retention jobs | SEC-07 |

**Exit criteria**

- [ ] Cross-customer access attempts fail and are logged (automated test).
- [ ] An authorization cannot be replayed, edited or reused; editing the subject invalidates it.
- [ ] Payment execution is impossible without a valid, bound, single-use owner/guardian authorization.
- [ ] Customer sees only their own projects, files, messages and invoices.
- [ ] Internal notes are never exposed to customers.
- [ ] Ticket status history is complete; resolution requires independent verification and
      confirmation/policy.
- [ ] Testimonial publication is impossible without recorded consent.
- [ ] Data export/deletion workflow verified on synthetic data.
- [ ] Independent QA and security review recorded.

**Explicit deferrals**

- AI chatbot (Phase 7).
- Automated payments/e-signature execution (Phase 6; authorization engine exists earlier).
- Customer MFA unless decided otherwise.

**Risks**

- Auth is the highest-impact attack surface; keep it simple and reviewed.
- Payment authorization UX must make the amount, counterparty and invoice unmistakable; a hurried
  click must not authorize the wrong action.
- Support policy numbers must exist before the portal promises response times.

---

## Phase 6 — CRM, proposals, contracts and operations

**Objective:** run the commercial pipeline autonomously inside policy, from evidence and approved
pricing, with payment authorization and legal execution as the only human gates.

**Prerequisites**

- Phase 5 identity/authorization engine.
- Owner rate card, currency, tax position and deposit policy (U3).
- Legal contract templates and jurisdiction review (U5, CRM5).
- Outreach lawful-basis review per target region (R3).
- Email provider live (Phase 4).
- Communication and commercial policies approved (AOP2).

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 6.1 | CRM records | Businesses, contacts, leads, activities, consent/suppression | CRM-01 |
| 6.2 | Pipeline | Stages, transitions, reasons, ownership, next actions | CRM-02 |
| 6.3 | Qualification | Scoring, explanation, confidence, agent decision with override | CRM-03 |
| 6.4 | Outreach | Evidence-backed messages from approved templates, policy checks, send, unsubscribe, bounce handling | CRM-04/05 |
| 6.5 | Proposals | Brief → scope → rate-card quote → independent verification → versioned send; exceptions escalate | CRM-06, SVC-04 |
| 6.6 | Contracts | Template, signature recording (provider or signed PDF hash), versioning; human/legal execution | CRM-07 |
| 6.7 | Invoices | Status tracking, reconciliation, payment authorization for changes/charges | CRM-07 |
| 6.8 | Onboarding | Checklist, portal access, kickoff, content checklist | PORT-01 |
| 6.9 | Reporting | Pipeline, outreach, win/loss, cycle time, source quality, verified payments | MON-04 |

**Exit criteria**

- [ ] Every message passes the communication policy (consent, suppression, frequency, truthfulness)
      and records the policy version and template used.
- [ ] Suppression is checked before every send; unsubscribe works without login.
- [ ] Proposal prices come only from the approved rate card; missing card blocks the quote.
- [ ] Standard proposals are issued autonomously; discounts and non-standard terms escalate.
- [ ] Payment execution requires a bound owner/guardian authorization; contract execution is human/legal.
- [ ] Contract/invoice state changes are audited.
- [ ] Onboarding checklist gates project start.
- [ ] Reports separate measured facts from estimates and claimed from verified payments.
- [ ] Outreach legal basis documented per region before the first send.

**Explicit deferrals**

- AI outreach drafting at scale (Phase 7; template drafting may be used earlier).
- Automated payment collection and e-signature until providers are approved.

**Risks**

- Commercial pressure may tempt unapproved discounts, fake urgency or unverified claims; the policy
  gateway and proof rules must hold.
- CRM build-vs-buy is unresolved; a custom CRM can consume the programme.

---

## Phase 7 — AI analysis, chatbot and agent runtime (policy-bounded autonomy)

**Objective:** add AI where it measurably helps, grounded in approved knowledge, with strict
permissions, budgets and versioned policy; roll out routine autonomy in stages.

**Prerequisites**

- Phase 1 gateway/registry schema; Phase 4 intake; Phase 5 portal/tickets and authorization engine.
- AI provider, models and monthly cap approved (U6).
- Approved knowledge base articles and ownership (CS3).
- Evaluation golden sets and release thresholds (AG7, CS10).
- Approved autonomy policy set, communication policy and per-agent mandates (AOP2, AG5).
- Privacy review of provider terms, retention and training use.

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 7.1 | Provider abstraction | Adapter, model routing, token/cost logging, timeout/retry | SUP-01, MON-03 |
| 7.2 | Knowledge base | Article schema, approval workflow, FTS retrieval, citations | SUP-02 |
| 7.3 | Chatbot | Grounded answers, refusal, scoped project reads, ticket creation, customer-safe incident status | SUP-03 |
| 7.4 | Guardrails | Prompt-injection tests, output filtering, cross-customer checks | SEC-04 |
| 7.5 | Requirements analysis | Draft summary/gaps, disclosure, independent verification, versioning | SUP-01 |
| 7.6 | Agent registry | Versions, prompts, tool policies, authority classes, model classes | AGT-01 |
| 7.7 | Orchestration | Task graph, handoffs, run states, dead letter, escalation | AGT-02 |
| 7.8 | Policy gateway | Allowlist, scope, authority class, budget, policy version, audit per call | AGT-03 |
| 7.9 | Budgets and kill switch | Per-run/day/month caps, alerts, disable switches | AGT-04, MON-05 |
| 7.10 | Evaluation | Golden sets, red-team, regression, independent review | AGT-05 |
| 7.11 | Autonomy rollout | Shadow → supervised → policy-bounded; sampled audit and rollback | All A01–A21 |
| 7.12 | Owner reporting | Evidence-linked daily/weekly reports from recorded facts | MON-04 |

**Exit criteria**

- [ ] Chatbot answers only from approved, audience-scoped content with citations.
- [ ] Unknown questions are acknowledged and escalated; no invented pricing/legal/timeline answer.
- [ ] Cross-customer and prompt-extraction tests fail safely.
- [ ] AI analysis is labelled and cannot become a binding quote.
- [ ] Every agent run is logged with model, cost, policy version, authority class, tools and outcome.
- [ ] Budget caps stop runs; kill switch disables agents/chatbot/research/deployments.
- [ ] Evaluation thresholds met and independent reviewer sign-off recorded.
- [ ] Routine class A actions execute without per-task owner approval; any action outside policy
      stops and escalates.
- [ ] No agent can authorize payment, sign a contract, change account ownership or verify its own
      final work.
- [ ] Sampled audit confirms policy compliance and truthful reporting.

**Explicit deferrals**

- Autonomous payment, contract execution and account-ownership action — permanently out of agent scope.
- Multi-provider failover until volume justifies it.
- Customer-facing voice/avatar agents — out of scope.

**Risks**

- This is the highest-cost and highest-hallucination phase; it must not start before the provider,
  budget, policy and evaluation decisions exist.
- Autonomy can drift into unreviewed behaviour; mandates, sampled audit and revocation drills are
  the controls.
- Provider terms may forbid intended data use; legal review required.

---

## Phase 8 — Research at scale, hardening and launch readiness

**Objective:** operate lawful research and audits at a sustainable rate, harden the system, run
verified incident response and prove launch readiness with evidence.

**Prerequisites**

- Phase 6 CRM and Phase 7 agents (or explicit deferral of agents).
- Source allowlist, crawler identity, rate limits and retention approved (R2, R4, R5).
- Production worker host selected (H6).
- Security review/penetration test arranged (SEC5).
- Incident severity-to-escalation matrix and customer-status wording approved (AOP6, CS6).

**Workstreams and deliverables**

| # | Workstream | Deliverables | Capabilities |
|---|---|---|---|
| 8.1 | Research worker | Sandboxed Chromium, queue, concurrency, timeouts, restart policy | RSC-01..04 |
| 8.2 | Five research lanes | Market, competitor, local discovery, auditing, creative reference | RSC-05..08 |
| 8.3 | Audit engine | Versioned rubric, Lighthouse/axe/CDP evidence, severity calibration | RSC-05 |
| 8.4 | Dedupe and provenance | Entity normalisation, aliases, source/date/hash on every record | RSC-06/07 |
| 8.5 | Opportunity scoring | Calibrated score, effort separate, agent decision with audit | CRM-03 |
| 8.6 | Hardening | Dependency audit, secret scan, SAST, CSP, rate limits, SSRF controls | SEC-01..07 |
| 8.7 | Resilience | Restore drill, rollback drill, provider-outage runbooks, load test | DEP-05/06 |
| 8.8 | Monitoring tuning | SLO review, alert fatigue reduction, cost review | MON-01..05 |
| 8.9 | Incident automation | Detection, record, assignment, root cause, controlled fix, independent verification, escalation | MON-06, SEC-08 |
| 8.10 | Owner reporting | Factual, timestamped, evidence-linked reports (clients, conversations, projects, overdue, revenue, incidents, agent performance, priorities) | MON-04 |
| 8.11 | Autonomy audit | Sampled action review, false-closure audit, mandate review, revocation drill | AGT-06 |
| 8.12 | Launch readiness | Full gate rehearsal, evidence review, owner go/no-go | QA-06 |

**Exit criteria**

- [ ] Research respects robots/ToS, rate limits and source allowlist; violations are zero.
- [ ] Every research finding resolves to dated evidence with confidence.
- [ ] Audits are reproducible within the agreed tolerance.
- [ ] No open critical/high security findings; exceptions time-boxed and approved.
- [ ] Restore and rollback drills meet targets.
- [ ] Load test meets the launch capacity assumption.
- [ ] Alert routing and runbooks tested.
- [ ] Incidents are detected, assigned and closed only after independent verification; failed fixes
      escalate and remain open.
- [ ] Customer-facing incident status is accurate, timestamped and secret-free.
- [ ] Owner reports reconcile revenue to verified payments and disclose gaps.
- [ ] Autonomy audit finds no unauthorized payment, legal/account action or self-verified release.
- [ ] Owner signs the launch readiness record.

**Explicit deferrals**

- International expansion beyond approved regions.
- Advanced analytics/attribution beyond what can be measured honestly.
- Additional service lines — explicitly out of scope.

**Risks**

- Research at scale raises legal and reputational risk; the allowlist and rate limits are controls,
  not suggestions.
- Cost growth from browser/audit volume must be capped.

---

## 3. Dependency matrix

| Phase | Hard prerequisites | Can run in parallel with |
|---|---|---|
| 1 | Owner approval, CI/repo decision, TS strategy | — |
| 2 | Brand, legal, hosting, Phase 1 | Phase 3 creative exploration |
| 3 | Phase 2 shell, creative approval, asset tooling | Phase 4 |
| 4 | Phase 1, email provider, question sets | Phase 3 |
| 5 | Phase 1/4, auth decision, support policy | Phase 6 records design |
| 6 | Phase 5, rate card, legal templates, email, commercial policy | Phase 7 KB authoring |
| 7 | Phase 4/5, AI provider, KB, evaluations, autonomy policy | Phase 6 operations |
| 8 | Phase 6/7, source policy, worker host, security test, incident policy | — |

## 4. What must not start early

| Work | Must wait for | Reason |
|---|---|---|
| Customer accounts | Phase 1 audit/isolation schema | Data-leak risk |
| File uploads | Storage adapter, validation, quarantine | Malicious file risk |
| Outbound email | Policy gateway, communication policy, email provider, legal basis | Commitment and compliance risk |
| AI chatbot | Approved KB, provider, guardrails, eval | Hallucination and leakage risk |
| Agents with tools | Policy gateway, budgets, audit, evaluation, mandate | Unbounded or unauthorized action risk |
| Autonomous deploy | Independent QA, deployment policy, backups, monitoring, rollback | Irreversible failure risk |
| Payment execution | Bound owner/guardian authorization, financial adapter isolation | Financial loss and fraud risk |
| Production deploy | QA/security gates, backups, monitoring | Irreversible failure risk |
| Public pricing | Owner rate card and legal/tax review | Misrepresentation risk |
| 3D marketing claims | Device-lab evidence or explicit limitation | Unverifiable claim risk |

## 5. Phase exit evidence

Each phase records, in the repository and the capability matrix:

- scope delivered vs deferred;
- test/audit/QA/security results;
- screenshots or metrics where relevant;
- decisions made and ADRs updated;
- capability status changes with evidence links;
- known limitations and waivers;
- owner acceptance of the phase exit and the autonomy level granted.

## 6. Resourcing assumptions (not commitments)

- The owner/guardian is accountable for policy approval, payment authorization, legal/account
  obligations and escalations — not for routine task execution.
- Agents execute routine operations; independent review capacity is required for QA, escalations and
  sampled autonomy audits.
- A Linux CI runner is required because the Android toolchain is blocked.
- External device testing is required before any real-device performance claim.
- Legal review is required before public launch and before outreach.

No headcount, calendar duration or budget is assumed or promised here.

## 7. Decision gates before Phase 1

| Decision | ADR | Owner | Blocks |
|---|---|---|---|
| TypeScript/build strategy | ADR-009 — accepted | Engineering | Resolved: TS 5.9.3 + webpack; CI run pending |
| Repository and CI provider | H7 | Owner | Remote and first CI run still required |
| Package-change approval | ADR-009 — accepted | Owner | Granted for Phase 1 pins |
| Database/ORM approach | ADR-034 — accepted for Phase 1 | Architecture | Plain SQL + `node:sqlite`; production target open |
| Brand/legal/hosting start | ADR-008/021 / U1/U5/U9 | Owner | Phase 2 |
| Autonomy policy, mandates and escalation matrix | ADR-031/032 / AOP1–AOP10 | Owner (+ guardian/legal) | Phase 7 |
| Payment authorization thresholds and adapter | ADR-032 / SEC11 | Owner + guardian/legal | Phase 5–6 |
| AI provider and budget | ADR-020 | Owner | Phase 7 |
| Email/payment/e-signature | ADR-018/019 | Owner | Phases 4–6 |

Phase 1 may begin only after the first four are approved.
