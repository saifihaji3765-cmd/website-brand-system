# Architecture Decisions

| Field | Value |
|---|---|
| Document ID | ADR-LOG |
| Version | 1.2 — Phase 1 implementation decisions |
| Date | 2026-12-02 |
| Status | Phase 1 decisions recorded; remaining ADRs remain open or proposed |
| Change rule | A LOCKED decision changes only by explicit owner decision recorded here. A PROPOSED decision is not approved. |

> Status meanings: **LOCKED** — inherited from the master brief, binding. **PROPOSED** — recommended
> working decision, awaiting owner approval. **OPEN** — not decided; a dependency. **REJECTED** —
> considered and excluded, with reasons. **SUPERSEDED** — replaced by a later ADR.

| ADR | Title | Status | Owner | Phase |
|---|---|---|---|---|
| 001 | Website-only specialty | LOCKED | Owner | — |
| 002 | Exactly five service levels | LOCKED | Owner | — |
| 003 | No fabricated proof | LOCKED | Owner | — |
| 004 | Human approval for external commitments | SUPERSEDED by 031/032 | Owner | — |
| 005 | Independent final verification | LOCKED (amended) | Owner | — |
| 006 | Progressive enhancement and accessibility baseline | LOCKED | Owner | — |
| 007 | Architecture before implementation | LOCKED | Owner | 0 |
| 008 | Brand name as `[BRAND]` placeholder | OPEN | Owner | 2 |
| 009 | TypeScript/build strategy on Android | ACCEPTED — 2026-12-02 | Engineering | 1 |
| 010 | Next.js App Router and React 19 | PROPOSED | Architecture | 1 |
| 011 | Tailwind CSS 4 and Radix primitives | PROPOSED | Architecture | 1 |
| 012 | Motion and GSAP for animation | PROPOSED | Architecture | 2 |
| 013 | Three.js, React Three Fiber, Drei for 3D | PROPOSED | Architecture | 3 |
| 014 | SQLite in development, PostgreSQL in production | PROPOSED | Architecture | 1 |
| 015 | Database-backed job queue | PROPOSED | Architecture | 1 |
| 016 | Local files in development, S3-compatible in production | PROPOSED | Architecture | 1 |
| 017 | Custom sessions vs managed identity | OPEN | Architecture | 4 |
| 018 | Transactional email provider | OPEN | Owner | 4 |
| 019 | Payments and e-signature providers | OPEN | Owner | 6 |
| 020 | AI provider abstraction and budget | OPEN | Owner | 7 |
| 021 | Production hosting | OPEN | Owner | 2 |
| 022 | No published prices until rate card is approved | LOCKED | Owner | 3 |
| 023 | Android is a development client, not the production host | PROPOSED | Architecture | 1 |
| 024 | Evidence-based capability statuses | PROPOSED | Owner | 0 |
| 025 | Five lawful browser research lanes | PROPOSED | Owner | 8 |
| 026 | Assistive-first agents; no autonomous external action | SUPERSEDED by 031 | Owner | 7 |
| 027 | Documentation as contract and change control | PROPOSED | Owner | 0 |
| 028 | CRM: custom build vs managed | OPEN | Owner + Architecture | 6 |
| 029 | Analytics and consent approach | OPEN | Owner | 2 |
| 030 | CMS requirement | OPEN | Owner | 2 |
| 031 | Policy-bounded autonomous specialist agents | LOCKED | Owner | — |
| 032 | Payment authorization is the only routine owner gate | LOCKED | Owner | — |
| 033 | Automatic incident response with verified closure | LOCKED | Owner | 7 |
| 034 | Phase 1 persistence, audit and authority foundation | ACCEPTED — 2026-12-02 | Architecture | 1 |

---

## ADR-001 — Website-only specialty

**Status:** LOCKED

**Context:** The brand could drift into general agency work (branding, marketing, social, SEO-only
retainers, app development) that dilutes positioning and delivery quality.

**Decision:** The business serves websites, premium digital experiences and 3D web experiences
only. Work outside that boundary is declined or referred out.

**Consequences**

- Service catalog, research, agents and sales scripts stay website-focused.
- Requests for general branding, paid media, app development or staff augmentation are out of
  scope unless they are a direct component of a website engagement.
- Scope creep is a named risk (R10) with change control.

**Alternatives rejected:** full-service agency; "digital partner" positioning without a boundary.

**Links:** `MASTER_ARCHITECTURE.md` L1, `SERVICE_CATALOG.md` §2.

---

## ADR-002 — Exactly five service levels

**Status:** LOCKED

**Context:** Productised levels make qualification, scoping and pricing consistent. Adding levels
casually creates overlap and confusion.

**Decision:** The five levels are fixed:

1. Essential Website
2. Signature Website
3. 3D Experience — Core
4. 3D Experience — Advanced
5. Immersive Full 3D

Names and order are canonical. Scope detail may evolve, but a new level requires an owner decision
recorded here.

**Consequences**

- Comparison and recommendation must map to exactly these five.
- Every proposal selects one level; hybrids are scoped as a level plus explicit change order.
- Marketing cannot invent sub-tiers to fill a pricing gap.

**Alternatives rejected:** à-la-carte pricing only; six/seven levels; unbounded custom quotes.

**Links:** `SERVICE_CATALOG.md`, `CAPABILITY_MATRIX.md` SVC-01.

---

## ADR-003 — No fabricated proof

**Status:** LOCKED

**Context:** Premium positioning creates pressure to show logos, testimonials, awards and metrics
before real work exists.

**Decision:** No fabricated clients, testimonials, results, business metrics, credentials, awards or
case studies. Demonstration projects are clearly labelled as demonstrations. Claims require a
source, date and permission where applicable.

**Consequences**

- Portfolio may launch with labelled demonstrations only.
- Metrics are published only when measured and attributable.
- Agent-generated proof claims are blocked; a human verifies before publication.
- "Award-winning", "trusted by" and similar phrases require evidence.

**Alternatives rejected:** "sample" clients presented as real; borrowed case studies; invented
performance numbers.

**Links:** `BRAND_POSITIONING.md` §7, `SECURITY_AND_APPROVALS.md` §11.

---

## ADR-004 — Human approval for external commitments

**Status:** SUPERSEDED by ADR-031 and ADR-032 on 2026-12-02

**Context:** Automated agents can send messages, change prices, sign contracts, take payments,
publish content, deploy code and delete data. Errors are hard to reverse.

**Original decision:** A named, authorised human approves every external message, proposal/price
commitment, contract, payment action, publishing action, production deployment, data deletion and
paid spend above an approved cap.

**Why superseded:** The owner changed the operating model: routine business operations are
agent-autonomous inside preapproved policy. Payment authorization is the only routine owner gate.
Legal/account ownership and high-risk/unresolved cases remain human decisions. Independent QA,
audit and spending limits are retained.

**Consequences of the change**

- Routine sends, standard proposals, publishing and production deploys no longer require per-action
  owner approval; they require policy compliance, independent verification and audit.
- Payment, contract execution, account ownership and legal actions remain human/guardian-only.
- The approval ledger remains for customer approvals and payment authorizations.
- Editing an authorized artefact invalidates the authorization.

**Links:** `AUTONOMOUS_OPERATING_POLICY.md`, `SECURITY_AND_APPROVALS.md` §11, ADR-031, ADR-032.

---

## ADR-005 — Independent final verification

**Status:** LOCKED (amended 2026-12-02)

**Context:** A builder marking its own work as passed hides defects and defeats quality control.

**Decision:** The builder cannot approve its own final work. QA and security review are independent
(A17/A18) with blocking authority. An independent verifier authorizes routine release on recorded
evidence; the owner is not required for each routine release. The owner decides only high-risk
exceptions/waivers that policy requires.

**Consequences**

- QA/security reviewers are read-only on the artefact they review.
- In a solo-operator setup, independent agent review plus documented external peer review provides
  separation; the owner cannot mark QA passed without evidence.
- Critical/high findings cannot be waived by the builder.
- A verifier cannot verify a fix it authored.

**Alternatives rejected:** self-certification; QA as a formality; "move fast" waivers.

**Links:** `WEBSITE_PRODUCTION_PIPELINE.md` §8, `QA_AND_DELIVERY.md` §12, `AUTONOMOUS_OPERATING_POLICY.md`.

---

## ADR-006 — Progressive enhancement and accessibility baseline

**Status:** LOCKED

**Context:** Heavy 3D and motion can exclude users, break on low-end devices and create legal risk.

**Decision:** Core content, navigation and conversion work without JavaScript, WebGL or high
bandwidth. WCAG 2.2 AA is the baseline. Reduced motion is honoured. Every 3D experience has a
designed non-WebGL fallback with equivalent information and CTA.

**Consequences**

- The static hero must be complete before 3D loads.
- 3D is optional, skippable and lazy.
- Accessibility is tested at each release, not remediated at the end.
- Performance budgets are release gates.

**Alternatives rejected:** WebGL-only hero; "best viewed in Chrome"; motion as a requirement.

**Links:** `CUSTOMER_EXPERIENCE.md` §7, §21, `QA_AND_DELIVERY.md` §5–6.

---

## ADR-007 — Architecture before implementation

**Status:** LOCKED

**Context:** Building during discovery produces rework, hidden dependencies and false confidence.

**Decision:** Complete and review the architecture, capability audit and roadmap before writing
product code, installing packages, creating agents or building the site.

**Consequences**

- Phase 0 produces documents only.
- Implementation starts at Phase 1 after explicit approval.
- Unknowns are recorded as open decisions, not papered over with code.

**Links:** `MASTER_ARCHITECTURE.md` §16, `IMPLEMENTATION_ROADMAP.md` Phase 0.

---

## ADR-008 — Brand name as `[BRAND]` placeholder

**Status:** OPEN

**Context:** The brand name, tagline, domain and visual identity are not decided. Guessing would
contaminate documents, email, legal pages and design.

**Decision (working):** Use `[BRAND]` as an explicit placeholder everywhere. Do not invent a name
or publish placeholder text.

**Consequences**

- Domain, email sender, legal entity and design tokens remain blocked.
- Phase 2 cannot launch until resolved.
- Documents must not present `[BRAND]` as final copy.

**Options:** owner-supplied name; naming process; temporary descriptive trading name with legal
review (not recommended for launch).

**Links:** U1/U2, `MASTER_ARCHITECTURE.md` §15.

---

## ADR-009 — TypeScript/build strategy on Android

**Status:** ACCEPTED — 2026-12-02 (Phase 1 authorisation)

**Context:** TypeScript 7.0.2 fails on Android/ARM64 because
`@typescript/typescript-android-arm64` is missing. Next.js Turbopack is unsupported on
android/arm64. Playwright is also unsupported.

**Decision:** Pin **TypeScript `5.9.3` exactly** in the root and both workspaces. Build with
`next build --webpack` locally and in Phase 1 CI. Linux CI is authoritative for clean-checkout
type-check, production build and Playwright E2E. Do not set `ignoreBuildErrors`, do not mix a local
TypeScript 7 with CI TypeScript 5.9.3, and do not add an unofficial Android compiler binary.
Turbopack may replace webpack only after Android support and build parity are proven.

**Consequences**

- Android remains a development and orchestration client, not a production host.
- Local type-check and webpack build now pass; Linux CI remains required before merge.
- Playwright E2E and axe run in Linux CI; the local CDP harness covers manual smoke checks.
- Dependency pins and the lockfile must stay aligned across local and CI.

**Alternatives**

- CI-only typecheck (slower local feedback; not selected).
- Retain TypeScript 7 (blocked by the missing Android native package; rejected).
- Replace Next.js/React (rejected; the stack is not the problem).
- Patch or vendor a TypeScript Android binary (rejected; non-reproducible and unsupported).

**Evidence:** `tsc --version` → `5.9.3`; isolated fixture type-check passed; `npm run typecheck`
passed in both workspaces; `next build --webpack` compiled, ran TypeScript and generated 3/3 static
pages on 2026-12-02. The Linux workflow is defined but unrun.

**Links:** `TOOL_AND_BROWSER_ARCHITECTURE.md` §3.3, `DEPLOYMENT_AND_HOSTING.md` §6.1,
`docs/phase-1/BUILD_AND_CI_RUNBOOK.md`, `docs/phase-1/PHASE_1_IMPLEMENTATION_REPORT.md`.

---

## ADR-010 — Next.js App Router and React 19

**Status:** PROPOSED

**Context:** The site needs server rendering, routing, image/font optimisation, API routes and a
portal in one deployable app.

**Decision (proposed):** Next.js 16 App Router with React 19 and TypeScript.

**Consequences**

- One app with route groups for public/portal isolation.
- Server components reduce client JS; 3D must be a client-only lazy boundary.
- Build strategy is resolved by ADR-009 for Phase 1 (TypeScript 5.9.3 + webpack); Linux CI is still required for clean-checkout proof.
- Framework upgrades are a maintenance cost.

**Alternatives:** Remix/React Router, Astro + islands, SvelteKit, plain Vite SPA (weaker SSR/SEO).

**Evidence:** Next.js CLI 16.4.6 present; build blocked by toolchain, not by the framework choice.

**Links:** `MASTER_ARCHITECTURE.md` §8.3.

---

## ADR-011 — Tailwind CSS 4 and Radix primitives

**Status:** PROPOSED

**Context:** The design system needs consistent tokens, responsive utilities and accessible
primitives without building every component from scratch.

**Decision (proposed):** Tailwind CSS 4 for styling/tokens; Radix UI for accessible primitives
(dialog, menu, tabs, tooltip, etc.); a small in-house component layer for brand-specific patterns.

**Consequences**

- Accessibility behaviour comes from Radix where used, but styling and composition still require
  testing.
- Utility classes can obscure semantics; component APIs must own behaviour.
- No full build has been verified on Android.

**Alternatives:** CSS Modules + custom primitives; another headless library; a full component kit
(visual lock-in).

**Links:** `TOOL_AND_BROWSER_ARCHITECTURE.md` §3.4.

---

## ADR-012 — Motion and GSAP for animation

**Status:** PROPOSED

**Context:** The brand needs refined motion, but motion must respect reduced-motion and performance
budgets.

**Decision (proposed):** Motion (formerly Framer Motion) for UI/React transitions; GSAP for
timeline-heavy or scroll-linked sequences where justified. CSS transitions preferred for simple
states.

**Consequences**

- Every animation defines a reduced-motion variant.
- Scroll-linked effects must not hijack scrolling or block content.
- Bundle cost is measured; unused libraries are removed per project.
- Motion is never the only carrier of meaning.

**Alternatives:** CSS-only; one library for everything; no motion.

**Links:** `CUSTOMER_EXPERIENCE.md` §7.2, `QA_AND_DELIVERY.md` §5.

---

## ADR-013 — Three.js, React Three Fiber, Drei for 3D

**Status:** PROPOSED

**Context:** 3D experiences must be maintainable inside a React app with good developer ergonomics
and a path to performance optimisation.

**Decision (proposed):** Three.js as the renderer, React Three Fiber for React integration, Drei for
common helpers. Use glTF/GLB assets with Draco/meshopt and KTX2 textures.

**Consequences**

- 3D is a client-only, lazy-loaded boundary; it cannot block the static hero.
- Asset pipeline tooling is currently missing and must be added before production 3D.
- WebGL2 verified only under SwiftShader; real-device testing is required.
- A non-WebGL fallback is mandatory (ADR-006).

**Alternatives:** Babylon.js; plain WebGL; CSS 3D/video fakery; Unity WebGL (heavy, poor mobile
accessibility).

**Links:** `CUSTOMER_EXPERIENCE.md` §7, `TOOL_AND_BROWSER_ARCHITECTURE.md` §3.4.

---

## ADR-014 — SQLite in development, PostgreSQL in production

**Status:** PROPOSED

**Context:** Local development should be simple on Android; production needs concurrency, managed
backups and point-in-time recovery.

**Decision (proposed):** SQLite (WAL, FTS5) for local development and tests; managed PostgreSQL for
production. Use portable SQL, UUIDs, integer minor units and a retrieval abstraction over FTS.

**Consequences**

- Schema and queries must avoid SQLite-only constructs outside the FTS layer.
- Migration and data-export tooling is required before cutover.
- Two engines mean parity tests and careful JSON handling.

**Alternatives:** SQLite in production (rejected for concurrency/ops); PostgreSQL everywhere
(heavier local setup); MySQL (no advantage here).

**Evidence:** SQLite 3.54.1 + FTS5 verified in-memory.

**Links:** `DATABASE_AND_STORAGE.md` §11.

---

## ADR-015 — Database-backed job queue

**Status:** PROPOSED

**Context:** Email, AI analysis, research, audits and reports need retries, visibility and
idempotency without adding a broker.

**Decision (proposed):** A DB-backed queue (`jobs`, `job_runs`) with claim/lock, attempts,
backoff, dead-letter and idempotency keys. Add a broker only if throughput proves it necessary.

**Consequences**

- Queue correctness depends on transactions and locking; must be tested under concurrency.
- Long research/browser jobs need timeouts and worker restarts.
- No extra infrastructure for early phases.

**Alternatives:** Redis/BullMQ, cloud queue, in-process timers (rejected).

**Links:** `DATABASE_AND_STORAGE.md` §4.10, `AGENT_ARCHITECTURE.md` §2.

---

## ADR-016 — Local files in development, S3-compatible in production

**Status:** PROPOSED

**Context:** Uploads must be private, durable, scoped and portable.

**Decision (proposed):** A storage adapter with a local filesystem implementation for development
and S3-compatible object storage in production. Random keys, SHA-256, quarantine, signed access.

**Consequences**

- No uploads inside `public/` or any directly served directory.
- Production uploads use signed direct-to-storage flows after validation.
- Storage lifecycle rules and quotas are required.
- Malware scanning is a separate dependency.

**Alternatives:** Store in DB (rejected for size); public CDN bucket (rejected); vendor-specific SDK
without an adapter (lock-in).

**Links:** `DATABASE_AND_STORAGE.md` §4.9, `SECURITY_AND_APPROVALS.md` §7.

---

## ADR-017 — Custom sessions vs managed identity

**Status:** OPEN

**Context:** Portal authentication is security-critical. Custom auth offers control but carries
implementation risk; a managed provider reduces risk but adds cost and lock-in.

**Options**

| Option | Pros | Cons |
|---|---|---|
| Custom sessions (Node crypto, `scrypt`, DB) | No vendor, full control, low cost | Must get reset, rotation, MFA, breach handling right |
| Managed identity (hosted) | Mature security, MFA, social login | Cost, vendor dependency, data-processing terms |
| Hybrid (managed for staff, custom for customers) | Strong staff security, simple customer flow | Two systems to operate |

**Decision:** Deferred to Phase 4. Blocking for IAM-01..06.

**Links:** `SECURITY_AND_APPROVALS.md` §3, `CAPABILITY_MATRIX.md` IAM.

---

## ADR-018 — Transactional email provider

**Status:** OPEN

**Context:** Verification, receipts, notifications, proposals and support all need reliable email
with authentication and suppression.

**Decision:** Provider and sending domain not selected. Requirements: transactional API, webhooks
for bounce/complaint, SPF/DKIM/DMARC support, EU/region options, data-processing terms, reasonable
cost. Until selected, no outreach and no automated email — and the limitation is stated.

**Consequences:** Blocks CRM-05, IAM-02 and reliable WEB-07; manual follow-up is the interim.

**Links:** `CRM_AND_CLIENT_RELATIONS.md` §8, `DEPLOYMENT_AND_HOSTING.md` §8.

---

## ADR-019 — Payments and e-signature providers

**Status:** OPEN

**Context:** Contracts and invoices are business-critical and regulated. Card data must not enter
the app.

**Decision:** Providers not selected. Until then, track invoice status manually and record signed
PDF hashes; never collect card details. Selection must consider tax handling, currencies, dispute
flow, e-signature legality and data-processing terms.

**Consequences:** Blocks automated payment reconciliation and contract signing; manual process must
be audited and disclosed.

**Links:** `CRM_AND_CLIENT_RELATIONS.md` §14–15, `CAPABILITY_MATRIX.md` CRM-07.

---

## ADR-020 — AI provider abstraction and budget

**Status:** OPEN

**Context:** AI is proposed for requirements analysis, drafting, research synthesis and the customer
assistant. Provider choice affects cost, quality, privacy and lock-in.

**Decision:** No provider selected; no keys configured. Requirements: server-side only, no training
on customer data (or explicit opt-out), retention controls, structured output, cost caps, model
routing by task, and an adapter so providers can change. Chatbot requires retrieval-first grounding
and refusal behaviour.

**Consequences:** Blocks SUP-01/03 and AI-assisted agent work; Phase 7 cannot start. No spend until
the owner approves a monthly cap.

**Links:** `AGENT_ARCHITECTURE.md` §10, `CUSTOMER_CHATBOT_AND_SUPPORT.md` §3.

---

## ADR-021 — Production hosting

**Status:** OPEN

**Context:** The Android device cannot serve production traffic reliably (no SLA, background
limits, no managed backups, ~2.7 GB available RAM, blocked build toolchain).

**Decision:** Production host not selected. Recommended shape: managed Next.js platform or
container host + managed PostgreSQL + object storage + CDN + email + monitoring. Requirements:
TLS, preview environments, backups/PITR, region choice, background worker support, reasonable
egress cost.

**Consequences:** Blocks launch; Android remains dev-only (ADR-023).

**Links:** `DEPLOYMENT_AND_HOSTING.md` §4–5.

---

## ADR-022 — No published prices until the rate card is approved

**Status:** LOCKED

**Context:** Pricing affects positioning, tax, cash flow and legal commitments. Inventing numbers
would create false expectations.

**Decision:** Pricing methodology is documented, but no prices, currency, deposit percentage, tax
position or rate card are published or quoted until the owner approves them. Quotes come only from
an approved rate card and a policy-compliant, independently verified proposal.

**Consequences**

- Service pages explain pricing policy, not numbers, until approval.
- Recommendation copy cannot promise a price.
- Agents cannot invent or discount prices; discounts/non-standard terms escalate.

**Links:** `SERVICE_CATALOG.md` §10, U3, ADR-031, ADR-032.

---

## ADR-023 — Android is a development client, not the production host

**Status:** PROPOSED (strongly evidenced)

**Context:** Verified constraints: TypeScript 7 native binary missing, Turbopack unsupported,
Playwright unsupported, one Chromium at a time, limited RAM, no stable ingress/TLS/backups.

**Decision:** Use the Android device for development, design review, research and orchestration.
Do not serve production traffic, host the production database, or run always-on workers from it.

**Consequences**

- A Linux CI runner and a production host are required.
- Local tooling must tolerate platform limits.
- Real-device performance claims require external testing.

**Alternatives rejected:** self-hosting production on the phone; relying on Termux wake-locks;
"it works on my device" as a hosting strategy.

**Links:** `DEPLOYMENT_AND_HOSTING.md` §1, `TOOL_AND_BROWSER_ARCHITECTURE.md` §7.

---

## ADR-024 — Evidence-based capability statuses

**Status:** PROPOSED

**Context:** Manifests and package lists overstate what works. Plans get mistaken for delivery.

**Decision:** Capabilities use VERIFIED / PARTIAL / PLANNED / MISSING / BLOCKED with explicit
evidence. VERIFIED requires a reproduced test in this environment; documentation never counts as
verification.

**Consequences**

- Status reviews are part of every phase exit.
- Claims in sales and marketing inherit the same discipline.
- The matrix is living documentation, re-tested before launch.

**Links:** `CAPABILITY_MATRIX.md` §1, §23.

---

## ADR-025 — Five lawful browser research lanes

**Status:** PROPOSED

**Context:** Research is needed for demand, competitors, local discovery, audits and creative
reference, but scraping can violate terms, law and trust.

**Decision:** Five lanes (market, competitor, local discovery, website auditing, creative reference)
share one policy gateway, evidence store and rate limiter. Public pages only; no CAPTCHA/login/
paywall bypass; robots/ToS respected; proposed 1 request/2 s per domain and ≤50 pages/domain/day;
stop on 403/429.

**Consequences**

- Research volume is deliberately limited on the current device.
- Every finding carries source, date, hash and confidence.
- No proxy rotation or identity spoofing.

**Links:** `TOOL_AND_BROWSER_ARCHITECTURE.md` §5, `RESEARCH_AND_CLIENT_DISCOVERY.md` §3.

---

## ADR-026 — Assistive-first agents; no autonomous external action

**Status:** SUPERSEDED by ADR-031 on 2026-12-02

**Context:** Agent autonomy can create quality, legal and cost incidents before evaluation exists.

**Original decision:** Agents start assistive: they research, draft, analyse and test. Humans approve
and execute external actions. Autonomy never covers send/pay/sign/publish/deploy/delete.

**Why superseded:** The owner directed that specialist agents execute routine business operations
autonomously, with payment authorization as the only routine owner gate. The staged rollout,
evaluation, budgets, tool allowlists, independent QA and kill switch remain; blanket human execution
is replaced by policy-bounded autonomy.

**Links:** `AUTONOMOUS_OPERATING_POLICY.md`, ADR-031, `AGENT_ARCHITECTURE.md` §12.

---

## ADR-027 — Documentation as contract and change control

**Status:** PROPOSED

**Context:** Without written inputs, outputs and acceptance criteria, scope and quality drift.

**Decision:** Architecture documents, briefs, handoffs, approvals and runbooks are versioned
artefacts. Changes to locked items require an owner decision recorded here; changes to scope follow
the change-control process.

**Consequences**

- Documents are reviewed, not decorative.
- Superseded decisions are marked, not deleted.
- Agents work from written contracts.

**Links:** `WEBSITE_PRODUCTION_PIPELINE.md` §9, `MASTER_ARCHITECTURE.md` §11.

---

## ADR-028 — CRM: custom build vs managed

**Status:** OPEN

**Context:** A custom CRM integrates approvals, research and portal data; a managed CRM is faster
but adds cost, lock-in and integration limits.

**Options:** custom module in the app; managed CRM with API sync; hybrid (managed sales pipeline,
custom project/approval layer).

**Decision:** Deferred to Phase 6. Evaluate on cost, data ownership, approval integration, audit
requirements and migration effort.

**Links:** CRM1, `CRM_AND_CLIENT_RELATIONS.md` §5.

---

## ADR-029 — Analytics and consent approach

**Status:** OPEN

**Context:** Measurement is needed, but privacy law and trust constrain tracking.

**Decision:** Provider not selected. Prefer privacy-friendly, cookieless analytics where lawful.
Consent for non-essential tracking; reject as easy as accept; no PII in event names/URLs; no session
replay without consent.

**Consequences:** Blocks WEB-09 measurement and MON-04 until decided; the site can launch without
analytics rather than tracking unlawfully.

**Links:** `CUSTOMER_EXPERIENCE.md` §23, U15.

---

## ADR-030 — CMS requirement

**Status:** OPEN

**Context:** The owner may need to edit services, case studies and FAQ without a developer.

**Decision:** Deferred to Phase 2. Options: no CMS (content in repo, developer edits), git-based
CMS, headless CMS, or a small admin editor. Evaluate on cost, preview, roles, audit and performance.

**Consequences:** Affects CMS-01..04 and the content workflow; the public site can launch with
repo-managed content if the owner accepts the edit process.

**Links:** U11, `CAPABILITY_MATRIX.md` CMS.

---

## ADR-031 — Policy-bounded autonomous specialist agents

**Status:** LOCKED (owner directive, 2026-12-02)

**Context:** The prior model required a human to approve every outbound message, proposal,
publication and deployment. That made routine operations dependent on owner availability and
prevented the specialist agents from doing the work they were designed for. Removing all controls
would create unaccountable external action.

**Decision:** Specialist agents execute routine business and production operations autonomously
inside four authority classes (A routine, B financial, C legal/account ownership, D escalation-only),
versioned policy, role/tool allowlists, data scope, spending limits and audit. Routine work includes
research, qualification, CRM, conversations, standard proposals from approved pricing/scope,
creative/build/test, independent QA, deployment inside deployment policy, support/chatbot, repairs
and reporting. Payment authorization is the only routine owner gate (ADR-032). Legal/account
ownership and unresolved/high-risk cases are never delegated to agents.

**Consequences**

- The per-action owner approval matrix is replaced by the four-class matrix.
- Independent verification is mandatory; builders cannot verify their own final work.
- Policy versions, agent actions and escalations are auditable.
- Owner/guardian retains override, kill switch, revocation and mandate review.
- This is an operating-model change, not an implementation claim; no agent exists yet.

**Alternatives rejected:** retaining universal human approval (does not meet the operating model);
unrestricted autonomy (unacceptable risk); prompt-only guardrails (not enforceable).

**Links:** `AUTONOMOUS_OPERATING_POLICY.md`, `AGENT_ARCHITECTURE.md` §6, `SECURITY_AND_APPROVALS.md` §11.

---

## ADR-032 — Payment authorization is the only routine owner gate

**Status:** LOCKED (owner directive, 2026-12-02)

**Context:** Financial actions are irreversible or hard to reverse and are the highest-value target
for error, fraud or coercion. Routine business actions otherwise need to proceed without owner
bottlenecks.

**Decision:** Charging, capture, refunds, credits, payouts, bank/payout detail changes and
non-standard payment terms require a server-side, single-use owner/guardian authorization bound to
amount, currency, counterparty, invoice version/hash and purpose. Agents have no payment tool; they
may request an authorization and read its status. Editing the subject invalidates the authorization.
Dual control and re-authentication apply where configured.

**Consequences**

- Payment authorization is distinct from customer approvals and from internal QA.
- The financial adapter has a narrower identity and isolated credentials.
- No card data is stored in the application.
- Emergency authorization is time-boxed and reviewed.

**Alternatives rejected:** agent-initiated payments; chat-message approval; reusable or unbound
approval; storing card data in-app.

**Links:** `SECURITY_AND_APPROVALS.md` §11.1, `DATABASE_AND_STORAGE.md` §4.3, `AUTONOMOUS_OPERATING_POLICY.md`.

---

## ADR-033 — Automatic incident response with verified closure

**Status:** LOCKED (owner directive, 2026-12-02)

**Context:** Incidents need fast detection and repair, but autonomous closure can hide unresolved
defects and mislead customers.

**Decision:** Incidents follow an automatic lifecycle: detect → record → assign specialist →
root-cause → controlled fix → test + independent verification → close only on verified success →
report. A failed, inconclusive or high-risk fix keeps the incident open and escalates. The verifier
cannot be the fix author. The chatbot/portal may publish accurate, timestamped, customer-safe status
without secrets, internal prompts or other-customer data.

**Consequences**

- Incident events, verifications and status publications are append-only records.
- False-closure rate is a monitored, zero-tolerance metric.
- Customer communication distinguishes detected/mitigated/verified/closed.
- Legal/security notification remains a human/guardian responsibility.

**Alternatives rejected:** alert-clear-as-closure; builder self-verification; silent repair;
speculative customer messaging.

**Links:** `SECURITY_AND_APPROVALS.md` §17, `MONITORING_AND_REPORTING.md` §13.1, `CUSTOMER_CHATBOT_AND_SUPPORT.md` §10.

---

## ADR-034 — Phase 1 persistence, audit and authority foundation

**Status:** ACCEPTED — 2026-12-02 (Phase 1 authorisation)

**Context:** Phase 1 needed a reproducible development store and enforceable records for agents,
policies, actions, restricted authorization, audit, incidents and health. The production database
provider and ORM remain unresolved.

**Decision:**

- Use SQLite through Node's built-in `node:sqlite` as the development store.
- Use plain SQL migrations with SHA-256 checksums, per-migration transactions and a
  `schema_migrations` table; no ORM in Phase 1.
- Enable WAL, foreign keys and a busy timeout for file databases.
- Store audit events, agent actions and health events with append-only triggers.
- Enforce policy approval independence, agent tool/scope limits, retry bounds, single-use
  hash-bound authorization and verification-before-incident-resolution in both application logic
  and database constraints.
- Treat SQLite as a development-only store; PostgreSQL portability, production encryption, access
  control, retention and point-in-time recovery are separate future decisions.

**Consequences**

- Phase 1 has a working, tested schema without committing to an unselected production provider.
- Append-only evidence fails closed against application-level update/delete attempts.
- A production relational target still requires a dialect-specific migration and parity tests.
- The `tasks` table is not a job queue; queue runtime and restart semantics remain future work.

**Alternatives**

- Adopt PostgreSQL and an ORM immediately (rejected: provider, hosting and cost are unresolved).
- Use a third-party SQLite package or ORM (rejected for Phase 1: extra native dependency risk on
  Android; `node:sqlite` is sufficient and already verified).
- Store audit only in application logs (rejected: not queryable, not append-only at the database).
- Allow agents to execute class B actions after owner authorization (rejected: violates the
  operating policy; owners authorize, a separate approved executor performs).

**Evidence:** migration, schema-integrity, policy-authorization, audit, incident, health and backup
tests pass (7 files / 32 tests); local migration and production webpack build pass on 2026-12-02.

**Links:** `AUTONOMOUS_OPERATING_POLICY.md`, `DATABASE_AND_STORAGE.md`,
`SECURITY_AND_APPROVALS.md`, `docs/phase-1/DATABASE_SCHEMA_REFERENCE.md`,
`docs/phase-1/SECURITY_FOUNDATION.md`.

---

## ADR-035 — Cloudflare Pages selected as public hosting direction

**Status:** ACCEPTED DIRECTION — 2026-12-03. Deployment is not authorized.

**Context:** Phase 2 will introduce the public website. The owner confirmed a hosting direction so
implementation does not silently select a platform, but no phase, requirement or approval gate for a
public deployment has been reached.

**Decision:** Cloudflare Pages is the selected hosting direction for the public website. No account,
project, domain, build, preview, production deployment or paid plan may be created until the relevant
phase, requirements and owner approval gates are reached. OpenCode remains the primary engineering
and orchestration environment. The private development environment, agent controller, credentials,
internal dashboards and client data remain private and must not be placed in the public repository or
public hosting project.

**Consequences**

- Phase 2 planning must target Cloudflare Pages rather than reopening a general hosting comparison.
- Static/public assets and any future server-side capability must be separated explicitly before
  implementation; this ADR does not decide build adapters, data stores or regions.
- No deployment, client contact, paid service or financial commitment is authorized by this ADR.
- Any later change of direction requires a new owner decision recorded here.

**Alternatives rejected:** selecting another host without owner approval; deploying during Phase 1;
placing private controllers, credentials, dashboards or client data in a public project.

**Links:** `architecture/DEPLOYMENT_AND_HOSTING.md`, `IMPLEMENTATION_ROADMAP.md`,
`architecture/AUTONOMOUS_OPERATING_POLICY.md`.

---

## ADR-036 — Separate off-device backup service deferred by owner

**Status:** DEFERRED BY OWNER — 2026-12-03.

**Context:** Phase 1 verified local plaintext and AES-256-GCM encrypted backup/restore tooling, but an
off-device copy requires an external account, credentials, budget and key custody. The owner decided
not to provision a separate paid or third-party backup service at this stage.

**Decision:** Do not create a paid backup account, bucket, charge or upload. Keep GitHub as the
remote source-control platform and preserve all existing backup tooling and recovery files unchanged.
Record the deferral and its recovery risk explicitly instead of claiming disaster recovery.

**Consequences**

- GitHub repository history is preserved; databases, uploads, project assets, local runtime data,
  secrets and credentials are not automatically backed up by GitHub source control.
- Device loss, theft or malware can destroy both the local backup archive and any locally held key.
- Provider, region, budget cap, destination, object lock/versioning, credential scope, key custody,
  retention, RPO/RTO and restore-drill cadence remain owner decisions.
- The deferral does not authorize Phase 2, deployment, payments or external client communication.

**Alternatives rejected:** provisioning any bucket or paid service now; committing secrets or backups
to GitHub; removing the existing backup/restore scripts; describing GitHub as complete DR.

**Links:** `phase-1/BACKUP_AND_RECOVERY.md`, `phase-1/PHASE_1_GATE_CLOSURE_EVIDENCE.md`,
`phase-1/PHASE_1_FINAL_EXECUTION_REPORT.md`.

---

## Decision change procedure

1. Proposal written with context, options, consequences and evidence.
2. Owner (and Security/Architecture where relevant) reviews.
3. Decision recorded with status, date and owner.
4. Superseded ADR marked; links updated.
5. Affected documents, capabilities and roadmap phases updated.
6. No silent reversal in code, copy or agent behaviour.
