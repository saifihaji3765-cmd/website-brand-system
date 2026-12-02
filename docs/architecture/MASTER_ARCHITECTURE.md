# Master Architecture

| Field | Value |
|---|---|
| Document ID | ARCH-00 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | **Draft for owner review.** Not an implementation approval. |
| Owner | `[OWNER — unresolved]` |
| Business scope | Website-specialist brand only: professional websites, premium digital experiences, advanced 3D web experiences |
| Operating model | Policy-bounded autonomous specialist agents; payment authorization is the only routine owner gate (see `AUTONOMOUS_OPERATING_POLICY.md`) |
| Change control | Locked items change only through an explicit owner decision recorded in `ARCHITECTURE_DECISIONS.md` |

> **Phase 0 boundary:** this document defines architecture. It does not create agents, install
> packages, build the customer website, or introduce demo production data. Those are later phases.
>
> **Operating-model revision:** the earlier assumption that humans approve every outbound message,
> proposal, publication and deployment is superseded. Specialist agents execute routine business
> operations inside preapproved policy. Payment authorization, legal/account ownership and
> unresolved high-risk cases remain human decisions. Durability, audit and independent verification
> are unchanged; only the routine owner-approval layer is removed.

---

## 1. Purpose and scope

This architecture defines how a premium, website-specialist brand is operated through an
AI-assisted production and business system. It covers:

- the public brand site and portfolio;
- five locked service levels;
- customer project initiation, requirements, uploads and clarification;
- the customer portal, project communication, revisions and approvals;
- the internal CRM, research, proposal and delivery workflow;
- the AI agent operating model and its approval boundaries;
- the customer-facing knowledge assistant and support tickets;
- data, storage, security, QA, deployment and monitoring.

The system is designed to be built incrementally on a local-first development setup (Android 13 /
Termux, ARM64) while **not** assuming that the phone runs production workloads.

## 2. Locked foundation

These points are inherited from the master brief and are treated as **LOCKED**:

| ID | Locked requirement |
|---|---|
| L1 | The business specializes in websites, premium digital experiences and 3D web experiences. It is not a general-purpose agency. |
| L2 | Exactly five service levels are preserved: **Essential Website**, **Signature Website**, **3D Experience — Core**, **3D Experience — Advanced**, **Immersive Full 3D**. |
| L3 | Premium positioning, distinctive customer experience and exceptional delivery. |
| L4 | No fabricated clients, testimonials, results, business metrics or credentials. |
| L5 | Routine business operations are executed autonomously by specialist agents within preapproved policy, role permissions, data scope and budgets. **Payment authorization is the only routine owner authorization gate.** Legal obligations, account ownership and external business commitments remain subject to human/guardian authority and applicable law. |
| L6 | A builder cannot independently verify or authorize its own final production work; an independent verifier must pass it. |
| L7 | The experience must work on mobile, meet accessibility requirements, respect reduced motion and provide non-WebGL fallbacks. |
| L8 | Architecture and capability verification precede implementation. |

> L5 was revised by explicit owner directive on 2026-12-02 (ADR-031/ADR-032). The revision removes
> routine owner approval for messages, proposals, publication and deployment. It does not remove
> independent QA, audit, payment authorization, legal/guardian authority or any safety control.

Anything not listed above is a **proposal** until approved. In particular: brand name, prices,
hosting provider, AI provider, email provider, payment provider, legal jurisdiction and visual
identity are **not** confirmed.

## 3. Architectural principles

1. **Specialty discipline.** Every feature must support website sales, website production or
   website support. Features that pull the brand toward general agency work are rejected.
2. **Evidence over assertion.** Research, audits and case-study outcomes carry source, date and
   confidence. Unverifiable claims are not published.
3. **Policy-bounded autonomy.** Routine outbound communication, proposal generation from approved
   pricing/scope, publishing, production deployment, support and repair execute autonomously inside
   versioned policy. Human authority is retained for payment authorization, legal and
   account-ownership obligations, and unresolved or high-risk escalations.
4. **Least privilege.** Each human role and agent receives the minimum tools and data scope.
   Autonomy never means unrestricted access.
5. **Progressive enhancement.** Core content and conversion paths work without JavaScript,
   WebGL or high bandwidth; the 3D layer enhances rather than gates the experience.
6. **Accessible by default.** WCAG 2.2 AA is the baseline, not a late remediation task.
7. **Performance is a brand feature.** Speed budgets apply to both the marketing site and the
   portal; the 3D layer is lazy, measurable and capped.
8. **Local-first, production-separate.** Development may run on Android; production runs on
   infrastructure designed for availability, backups and patching.
9. **Boring, observable infrastructure.** Prefer few moving parts, structured logs, health
   checks and explicit job states over opaque automation.
10. **Data minimization.** Collect only what a project or legal obligation requires; define
    retention and deletion up front.
11. **Reversible change.** Database migrations, deployments and content changes have rollback
    paths; destructive actions are exceptional and approved.
12. **Independent verification.** QA and security review are separate from the builder.
13. **Cost awareness.** AI calls, browser jobs, hosting and storage have budgets and alerts.
14. **Documentation as contract.** Agents and humans work from written inputs, outputs and
    acceptance criteria. Operations execute against a versioned policy set, not ad-hoc permission.
15. **One restricted financial gate.** Payment authorization is the only routine owner gate inside
    the business workflow; everything financial is bound to a server-side, single-use record.
16. **Automatic recovery, verified closure.** Incidents are detected, assigned, repaired and closed
    only after independent verification; failed fixes escalate.

## 4. System context

| Actor | Goal | Trust level | Primary surfaces |
|---|---|---|---|
| Prospective customer | Evaluate capability, start a project | Untrusted public | Marketing site, service explorer, intake, chatbot |
| Existing customer | Track project, upload files, approve work | Authenticated, scoped | Customer portal, support |
| Owner / principal (guardian where applicable) | Set policy, authorize payments, own legal/account obligations, review reports, override or stop agents | Highest | Owner dashboard, policy settings, payment authorization, reports |
| Staff reviewer / editor | Policy authoring, independent review, exception handling (future) | Authenticated staff | Ops console, QA workspace |
| AI agents | Research, sell, build, verify, support, repair and report autonomously inside policy | Service identity, constrained | Agent runtime, policy gateway |
| External services | Email, payments, hosting, maps, AI | Third party | Integration adapters |
| Regulator / auditor | Verify lawful processing | Read-only, legal basis | Audit exports |

### Context diagram

```
                         ┌──────────────────────────────────────────┐
                         │              Public visitor              │
                         └───────────────┬──────────────────────────┘
                                         │ HTTPS
                 ┌───────────────────────▼──────────────────────────┐
                 │ C1 Public brand site + 3D experience + intake     │
                 └───────┬───────────────────────────┬──────────────┘
                         │                           │
              ┌──────────▼─────────┐      ┌──────────▼─────────────┐
              │ C6 Research worker │      │ C2 Intake & upload API │
              └──────────┬─────────┘      └──────────┬─────────────┘
                         │                           │
   ┌─────────────────────▼───────────────────────────▼─────────────────────┐
   │                    C9 Platform: DB · files · jobs · audit              │
   └───────┬───────────────────┬───────────────────────┬───────────────────┘
           │                   │                       │
   ┌───────▼────────┐  ┌───────▼─────────┐    ┌────────▼──────────┐
   │ C5 Ops console │  │ C3 Customer     │    │ C7 Support &      │
   │ CRM·approvals  │  │ portal          │    │ knowledge bot     │
   └───────┬────────┘  └───────┬─────────┘    └────────┬──────────┘
           │                   │                       │
   ┌───────▼───────────────────▼───────────────────────▼──────────┐
   │ C4 Agent runtime (orchestrator + specialists + tool gateway)  │
   └───────┬───────────────────────────────────────────┬───────────┘
           │                                           │
   ┌───────▼─────────┐                       ┌─────────▼──────────┐
   │ C10 Integrations│                       │ C8 Observability   │
   │ email · payments│                       │ logs · metrics ·   │
   │ · AI · maps     │                       │ alerts · reports   │
   └─────────────────┘                       └────────────────────┘
```

## 5. Container responsibilities

| ID | Container | Responsibility | Must not |
|---|---|---|---|
| C1 | Public brand site | Homepage, portfolio, case studies, five-level service explorer, comparison, process, trust pages, 3D entry, start-project funnel | Access customer data; expose internal prompts |
| C2 | Intake & upload API | Requirements submissions, conditional questions, draft resume, file validation, AI analysis triggers, consent capture | Trust client-declared MIME types; serve uploads inline |
| C3 | Customer portal | Authentication, project status, files, messages, revisions, approvals, feedback, invoice status view | Show other customers' records; change approved scope |
| C4 | Agent runtime | Task orchestration, specialist agents, policy enforcement, budgets, handoffs, execution records | Self-verify; execute payments or legal/account actions; hold production secrets |
| C5 | Ops console / CRM | Leads, research review, scoring, proposals, contracts, invoices, onboarding, project administration, policy versions | Bypass the policy gateway or payment authorization |
| C6 | Research worker | Scheduled, rate-limited public research; audits; evidence capture | Bypass robots/ToS, authenticate, solve CAPTCHAs |
| C7 | Support & knowledge assistant | Approved company Q&A, ticket creation/resolution, accurate incident status, escalation | Answer outside scope; reveal private data, secrets or prompts |
| C8 | Observability | Structured logs, metrics, agent runs, cost records, alerts, incident and owner reports | Store unnecessary PII |
| C9 | Platform | Relational database, file metadata/storage adapter, job queue, audit log, authorization records, notifications | Become a second source of business truth |
| C10 | Integrations | Email, payments, e-signature, AI providers, maps/places, error tracking | Act without policy, budget and audit checks; initiate payment without a bound authorization |

## 6. Module boundaries

```
apps/
  web/            public site + portal (Next.js; one app, route-group isolation)
  worker/         jobs: research, audits, notifications, AI analysis, reports
packages/
  domain/         entities, state machines, validation schemas (no I/O)
  db/             migrations, repositories, row-scoping helpers
  agents/         agent registry, contracts, orchestration, tool gateway
  integrations/   email, payments, AI, storage, places
  ui/             design system and accessible components
  config/         typed environment configuration (no secrets in code)
docs/             architecture, capability matrix, roadmap, ADRs
toolbox/          verified tool inventory (existing)
```

Dependency rules:

- `domain` depends on nothing runtime-specific.
- UI imports `domain` types only; never imports `db` or `agents`.
- Public marketing code never imports ops/CRM code.
- Agents never access the database directly; they call scoped tools.
- Portal queries always include an owner scope (`customer_id`) enforced in the repository layer.
- Integrations are behind interfaces so providers can be replaced.
- No cross-boundary imports that would let customer-facing code reach internal prompts or secrets.

## 7. Key end-to-end journeys

### J1 — Discover to start
Visitor lands on the brand site → optional 3D entry (skippable, fallback available) → portfolio
and genuine case studies → five-level service explorer → comparison/recommendation → starts the
requirements flow. No account required to begin; a single-use resume token preserves a draft, and
an email address is needed to receive a response.

### J2 — Requirements to brief
Service selection determines the question set → visitor answers conditionally shown questions →
uploads references → server validates and quarantines files → requirements analysis produces a
draft summary and gap questions → an independent reviewer or verification step checks it before it
is used commercially → clarification conversation → customer-approved brief with version history.

### J3 — Proposal to onboarding
An agent prepares scope and price using the approved rate card and standard terms → policy checks
pass → proposal is sent through an approved channel → acceptance is recorded → the contract is
prepared for human/legal execution where required → deposit invoice status is tracked → **owner
authorizes the payment** before charge/capture → project is created and onboarding tasks assigned.
Non-standard scope, discounts or payment terms stop and escalate.

### J4 — Project to delivery
Project has milestones and status → customer sees progress and files in the portal → revision
requests are scoped and approved → build, test and repair continue autonomously → independent QA
and security gates pass → deployment policy checks pass → deploy with rollback and monitoring →
delivery package → support period begins. The builder never approves its own final production
work.

### J5 — Support to verified resolution
Customer asks the knowledge assistant → approved answer with citation, or unknown acknowledged →
ticket created with context → automatic triage and specialist assignment → fix or workaround →
independent verification → customer confirms resolution (or an approved closure policy elapses) →
closure. Unresolved, failed or high-risk cases escalate; no agent closes an incident to improve a
metric.

### J6 — Research to outreach
Scheduled research job collects public evidence with source/date/confidence → website audit
produces findings → qualification score → qualified lead record → personalised message from
approved templates and evidence → communication-policy checks (consent, suppression, frequency,
truthfulness) → send (when an email provider exists) → replies tracked → opt-outs suppressed →
flagged or high-risk cases escalate.

### J7 — Owner oversight
Owner dashboard shows pipeline, projects, QA gates, agent runs, tool health, costs, incidents,
escalations and **pending payment authorizations** → owner acts only on restricted financial,
legal/account and escalated items → daily/weekly evidence-linked report generated from recorded
facts, not estimates presented as facts.

## 8. Technology baseline

### 8.1 Verified on 2026-12-02 (evidence recorded)

| Capability | Result | Evidence |
|---|---|---|
| Node.js runtime | **VERIFIED** | `node --version` → v24.22.3 |
| SQLite + FTS5 | **VERIFIED** | `node:sqlite` in-memory DB, FTS5 virtual table query returned 1 row |
| Headless Chromium | **VERIFIED** | `chromium-browser --headless=new --dump-dom` returned rendered DOM |
| CDP browser control | **VERIFIED** | `puppeteer-core` connected to Chromium on port 9333 and read DOM |
| WebGL2 rendering | **VERIFIED** | WebGL 2.0, ANGLE/SwiftShader software renderer |
| Lighthouse audit | **VERIFIED with workaround** | Audit of local page returned performance 0.85 / accessibility 0.84 using `--port` |
| HTTP crawling | **VERIFIED** | Crawlee `CheerioCrawler` fetched and parsed a local page |
| Link checking | **VERIFIED** | Linkinator scanned a local site successfully |
| Image/video CLI | **VERIFIED** | ImageMagick 7.1.2, FFmpeg 9.1 report versions |
| Next.js CLI | **VERIFIED** | `next --version` → 16.4.6 |
| Vitest / ESLint / Prettier CLI | **VERIFIED** | CLIs report versions |
| Pillow image API | **VERIFIED** | `from PIL import Image` succeeds |

### 8.2 Verified limitations

| Capability | Result | Cause / evidence |
|---|---|---|
| TypeScript compiler | **BLOCKED** | TypeScript 7.0.2 requires `@typescript/typescript-android-arm64`, which is absent; `tsc` throws |
| Repeatable Next.js production build | **BLOCKED** | Turbopack unsupported on android/arm64; webpack build succeeds only before a `tsconfig.json` exists, then fails invoking `tsc` |
| Playwright (Node) | **BLOCKED** | `Unsupported platform: android` |
| Playwright (Python) | **BLOCKED** | Module not installed |
| Stagehand (local) | **BLOCKED** | Depends on a Playwright runtime that cannot launch here |
| Stagehand (Browserbase) | **BLOCKED** | Requires external paid credentials; none configured |
| axe-core run via Playwright | **BLOCKED** | Runner dependency blocked; CDP injection workaround not built |
| Python `mcp` | **BLOCKED** | `cryptography` native library fails to load: missing `PyLong_Type` symbol |
| AI model calls | **BLOCKED** | OpenAI/Anthropic/Google SDKs import, but no API keys are configured |
| Email, payments, e-signature | **MISSING** | No provider selected or configured |

Full tool classification: `TOOL_AND_BROWSER_ARCHITECTURE.md`.

### 8.3 Proposed implementation stack (not approved)

| Layer | Proposal | Rationale | Status |
|---|---|---|---|
| Web framework | Next.js App Router + React 19 + TypeScript | Installed, SSR/SSG, route groups, image/font optimization | Proposed |
| Styling | Tailwind CSS 4 + Radix primitives + custom tokens | Installed; accessible primitives; design-system control | Proposed |
| Motion | Motion for UI transitions; GSAP only for complex timelines | Installed; avoid duplicate animation systems | Proposed |
| 3D | Three.js + React Three Fiber + Drei | Installed; component model; fallback control | Proposed |
| Validation | Typed schema library (unresolved; could be hand-written or Zod) | Shared validation between form and API | Open |
| Database (dev) | SQLite via `node:sqlite`, SQL migrations | Verified; no extra service | Proposed |
| Database (prod) | Managed PostgreSQL | Concurrency, backups, operational maturity | Proposed |
| Jobs | Database-backed job table + single worker | Fewer moving parts; observable | Proposed |
| Auth | Session cookies + scrypt, or managed auth | Decision pending | Open |
| AI | Provider adapter across installed SDKs | Avoid lock-in; keys absent | Proposed |
| Files (dev) | Local filesystem outside web root | Simple, safe with signed routes | Proposed |
| Files (prod) | S3-compatible object storage | Durability, signed URLs | Proposed |
| Email | Transactional provider (unresolved) | Verification, notifications, proposals | Open |
| Hosting | Managed Next.js host or container platform | Phone is not a production host | Open |
| Monitoring | Structured logs + health endpoint; external error tracking | Cost and privacy trade-offs | Open |

### 8.4 Explicit non-assumptions

- Package installation does not equal working runtime.
- Chromium exists under the binary name `chromium-browser`, not `chromium`.
- The manifest statement that Chromium launch failed is outdated: headless rendering works, while
  Playwright remains unsupported.
- Lighthouse's automatic Chrome discovery fails; the verified path is to launch Chromium
  manually and point Lighthouse at its debugging port.
- WebGL was verified through SwiftShader software rendering. This proves the API path works; it
  does **not** prove real-device frame rates.
- AI orchestration is designed but cannot run without provider credentials and cost limits.
- No browser capability grants permission to ignore robots.txt, terms, authentication or law.

## 9. Runtime topology

| Environment | Purpose | Runtime | Data | Status |
|---|---|---|---|---|
| Local dev | Build, test, content work | Android 13 / Termux, Node 24, Chromium | Local SQLite + local files | PARTIAL — blocked by TS/Next build issue |
| CI | Authoritative type-check, tests, build | Linux runner (proposed GitHub Actions) | Ephemeral | MISSING |
| Staging | Client review, QA, deployment rehearsal | Managed host + staging DB | Anonymised or synthetic test data only | MISSING |
| Production | Public site, portal, intake | Managed host + managed Postgres + object storage | Real customer data | MISSING |
| Research worker | Scheduled public research | Linux worker (proposed), Chromium headless | Evidence store | MISSING |
| Backup | Recovery | Encrypted off-site storage | Encrypted DB/files | MISSING |

**Decision:** the Android device is a development, review and orchestration client. It is not the
production web host, database host or long-running research worker. Background execution limits,
network exposure, battery, single-point failure and patch cadence make that unsafe.

## 10. Quality attributes and proposed targets

| Attribute | Target (proposed, requires approval) | Measurement |
|---|---|---|
| Accessibility | WCAG 2.2 AA on all public and portal flows | axe + manual keyboard/screen-reader checks |
| Performance (marketing) | LCP ≤ 2.5 s p75 mobile, INP ≤ 200 ms, CLS ≤ 0.1 | Lighthouse lab + field data when available |
| Initial JavaScript | ≤ 250 KB gzip, excluding lazy 3D chunk | Build report |
| 3D delivery | Lazy-loaded; poster/fallback first; 30 fps floor, 60 fps target on reference mid-tier hardware | External device lab; SwiftShader only for smoke tests |
| API latency | p95 < 500 ms excluding AI and external providers | Server metrics |
| Availability | 99.5% at launch; 99.9% after stabilisation | Uptime monitor |
| Recovery | RPO ≤ 24 h, RTO ≤ 8 h | Restore drill evidence |
| Privacy | No PII in logs/analytics; documented retention | Log review, data map |
| Security | No open critical/high findings at release | Independent security sign-off |
| Cost | Per-agent and monthly caps; alert at 70/90/100% | Usage records |

## 11. Security and authorization summary

Non-negotiable controls (detailed in `SECURITY_AND_APPROVALS.md`):

- Routine business actions execute autonomously only inside role permissions, a versioned policy,
  data scope, budget and audit. Actions outside policy stop and escalate.
- **Payment authorization is the only routine owner authorization gate.** Charging, capture,
  refunds, payouts, changing bank/payout details and non-standard payment-term exceptions require a
  server-side, single-use authorization bound to amount, currency, counterparty and invoice version.
- Legal and account-ownership actions (contracts, tax/regulatory filings, bank/registrar/hosting
  account ownership, insurance) remain human/guardian-only. Agents may prepare evidence and drafts.
- High-risk or unresolved situations escalate: legal threats, complaints, security breach,
  suspected fraud, data-isolation doubt, policy conflict, repeated failure and novel situations.
- Agents run with explicit tool allowlists, scoped data access, budgets and timeout limits.
- Customer data is scoped by customer/project at the repository layer, not only in the UI.
- Uploaded files are untrusted: validated, stored outside the web root, served as attachments
  through authorised routes, and manually reviewed until malware scanning exists.
- Untrusted content (web pages, uploads, chat) is data, never instruction. It cannot modify agent
  policy or grant permissions.
- Builders cannot verify or approve their own final production work. Independent QA/security can block.
- Every consequential action, policy decision, authorization, escalation and incident writes an
  append-only audit event.
- The owner/guardian can pause, revoke or reverse any agent action and disable agents, research,
  chatbot, uploads or deployments.

## 12. Delivery status and readiness

| Area | State at Phase 0 |
|---|---|
| Business direction | Locked |
| Service levels | Locked (scope detail documented) |
| Operating model | Revised to policy-bounded autonomy; payment authorization is the sole routine owner gate |
| Brand identity | Unresolved |
| Architecture | Documented, awaiting review |
| Capability audit | Documented |
| Working application code | None |
| Database schema | Designed, not implemented |
| AI runtime | Not implemented; credentials absent |
| Production hosting | Not selected |
| QA automation | Partial tooling verified; harness absent |
| Documentation | This set |

## 13. Risk register

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| R1 | Android toolchain blocks repeatable builds/type-checks | High | High | Pin TypeScript 5.x for local use or make Linux CI authoritative; record ADR | Engineering |
| R2 | Playwright unavailable limits E2E/a11y automation | High | Medium | Build CDP harness on Chromium; use Linux CI for Playwright | Engineering |
| R3 | No AI keys/provider budget | High | High | Select provider and hard caps before Phase 7 | Owner |
| R4 | Brand name/identity/pricing unresolved | High | High | Resolve before public launch; do not publish placeholders | Owner |
| R5 | 3D performance on low-end devices | Medium | High | Strict budgets, fallback mode, external device testing | 3D lead |
| R6 | Prompt injection through research/upload/chat | Medium | High | Treat as data, allowlisted tools, policy gateway, independent review, red-team evals | Security |
| R7 | Customer data leakage across projects | Medium | Critical | Repository-level scoping, tests, audit, least privilege | Security |
| R8 | No malware scanning for uploads | High | High | Quarantine, type allowlist, manual review, add scanner before scale | Security |
| R9 | Email deliverability/compliance | Medium | High | Approved provider, SPF/DKIM/DMARC, consent and suppression | Owner |
| R10 | Scope creep beyond websites | Medium | High | Service catalog boundaries, change control | Owner |
| R11 | Solo-operator bus factor | High | High | Documentation, runbooks, backups, least-privilege delegation | Owner |
| R12 | Cost overrun from AI/browser/research | Medium | Medium | Budgets, caps, usage records, alerts | Owner |
| R13 | Hosting/provider lock-in | Medium | Medium | Adapter interfaces, portable data model | Architecture |
| R14 | Legal basis for outreach in target markets | Medium | High | Communication policy, jurisdiction review before sending; consent/legitimate-interest rules | Owner |
| R15 | A routine agent action exceeds policy or produces a harmful external commitment | Medium | High | Versioned policy, deny-by-default gateway, independent QA, audit, kill switch, escalation, periodic mandate review |
| R16 | Payment authorization is mis-bound, replayed or approved under pressure | Low | Critical | Server-side hash binding, single-use/expiry, provider isolation, dual control where configured, immutable audit |
| R17 | Autonomous incident closure hides a real defect | Medium | High | Independent verification before closure, failed-fix escalation, customer-confirmation distinction, post-incident review |
| R18 | Autonomy erodes accountability or guardian/legal oversight | Medium | High | Explicit authority classes, owner/guardian obligations, policy-change control, audit and reporting |

## 14. Document index

| Document | Purpose |
|---|---|
| [BRAND_POSITIONING.md](./BRAND_POSITIONING.md) | Identity, positioning, visual direction, proof policy |
| [CUSTOMER_EXPERIENCE.md](./CUSTOMER_EXPERIENCE.md) | Public site, 3D entry, intake, portal, support UX |
| [SERVICE_CATALOG.md](./SERVICE_CATALOG.md) | Five service levels, scope, exclusions, pricing method |
| [AUTONOMOUS_OPERATING_POLICY.md](./AUTONOMOUS_OPERATING_POLICY.md) | Authority classes, routine autonomy, payment authorization, escalation, incident response, reporting |
| [AGENT_ARCHITECTURE.md](./AGENT_ARCHITECTURE.md) | Agent registry, contracts, permissions, authority boundaries |
| [TOOL_AND_BROWSER_ARCHITECTURE.md](./TOOL_AND_BROWSER_ARCHITECTURE.md) | Tool audit, five browser lanes, constraints |
| [RESEARCH_AND_CLIENT_DISCOVERY.md](./RESEARCH_AND_CLIENT_DISCOVERY.md) | Research system, audits, evidence, compliance |
| [CRM_AND_CLIENT_RELATIONS.md](./CRM_AND_CLIENT_RELATIONS.md) | Pipeline, scoring, outreach, proposals, onboarding |
| [WEBSITE_PRODUCTION_PIPELINE.md](./WEBSITE_PRODUCTION_PIPELINE.md) | End-to-end production lifecycle and gates |
| [CUSTOMER_CHATBOT_AND_SUPPORT.md](./CUSTOMER_CHATBOT_AND_SUPPORT.md) | Knowledge assistant, tickets, verified resolution |
| [DATABASE_AND_STORAGE.md](./DATABASE_AND_STORAGE.md) | Entities, relationships, files, retention |
| [SECURITY_AND_APPROVALS.md](./SECURITY_AND_APPROVALS.md) | Threat model, controls, authorization matrix |
| [QA_AND_DELIVERY.md](./QA_AND_DELIVERY.md) | Test strategy, release gates, delivery |
| [DEPLOYMENT_AND_HOSTING.md](./DEPLOYMENT_AND_HOSTING.md) | Environments, hosting, CI/CD, rollback |
| [MONITORING_AND_REPORTING.md](./MONITORING_AND_REPORTING.md) | Dashboards, alerts, cost and business reporting |
| [../CAPABILITY_MATRIX.md](../CAPABILITY_MATRIX.md) | Capability-by-capability audit with status |
| [../IMPLEMENTATION_ROADMAP.md](../IMPLEMENTATION_ROADMAP.md) | Dependency-ordered phases |
| [../ARCHITECTURE_DECISIONS.md](../ARCHITECTURE_DECISIONS.md) | Decision log (locked, accepted, proposed, open) |

## 15. Unresolved decisions

| ID | Decision | Why it matters | Needed by | Owner |
|---|---|---|---|---|
| U1 | Brand name, tagline, domain | Blocks public identity, email, legal pages | Phase 2 | Owner |
| U2 | Visual identity (palette, type, art direction) | Blocks design system and 3D art | Phase 2 | Owner + Creative |
| U3 | Price levels, currency, tax, deposit %, rate card | Blocks proposals and any price copy (pricing policy copy does not need numbers) | Phase 6 | Owner |
| U4 | Target geography, languages, ideal client | Shapes research, legal basis, copy | Phase 1 | Owner |
| U5 | Legal entity, jurisdiction, contract terms, privacy policy | Blocks intake and outreach | Phase 2 | Owner + legal |
| U6 | AI provider, models, monthly cap | Blocks AI analysis and chatbot | Phase 7 | Owner |
| U7 | Email provider and sending domain | Blocks verification, notifications, proposals | Phase 4 | Owner |
| U8 | Payment and e-signature providers | Blocks automated invoicing/contracts | Phase 5 | Owner |
| U9 | Production hosting provider | Blocks launch | Phase 2 | Owner + Architecture |
| U10 | Auth approach: custom sessions vs managed identity | Affects build effort, security, cost | Phase 4 | Architecture |
| U11 | CMS requirement and editor experience | Affects content workflow and cost | Phase 2 | Owner |
| U12 | Commerce/AR/VR scope | Prevents accidental scope expansion | Phase 3 | Owner |
| U13 | Support hours and response targets | Required for honest support copy | Phase 5 | Owner |
| U14 | Data retention periods | Required for privacy compliance | Phase 3 | Owner |
| U15 | CMS/analytics/cookie consent provider | Affects tracking and legal basis | Phase 2 | Owner |
| U16 | Whether CRM is custom or managed | Build vs buy trade-off | Phase 5 | Owner + Architecture |
| U17 | Production TypeScript strategy (pin 5.x locally vs CI-only) | Blocks repeatable builds | Phase 1 | Engineering |
| U18 | Payment authorization thresholds and dual-control rules (AOP1) | Defines the only routine owner gate | Phase 5 | Owner + guardian/legal |
| U19 | Approval/authority needed for non-standard proposals and discounts (AOP3) | Prevents silent commercial drift | Phase 6 | Owner |
| U20 | Guardian oversight and legal-capacity process (AOP4) | Account/legal obligations cannot be delegated to agents | Phase 2 | Owner + guardian/legal |
| U21 | Autonomous deployment risk tiers and notification rules (AOP5) | Defines routine vs high-risk releases | Phase 2 | Owner + Engineering |
| U22 | Incident severity-to-escalation matrix (AOP6) | Required for automatic incident response | Phase 7 | Owner + Security |
| U23 | Budget caps per agent/provider (AOP9) | Autonomy requires hard spend limits | Phase 7 | Owner |

## 16. Phase 0 exit criteria

Phase 0 is complete for review when:

1. All sixteen architecture documents plus the capability matrix, roadmap and ADR log exist.
2. Every capability has a status that reflects tested reality, not package presence.
3. Locked requirements and proposals are visibly separated.
4. Unresolved decisions are listed with owners and deadlines.
5. No code, package, agent or fake data has been introduced.
6. The owner has reviewed and accepted or amended the architecture.

Implementation may begin only after an explicit Phase 1 approval, and Phase 1 must start with the
toolchain remediation and foundation work in `IMPLEMENTATION_ROADMAP.md`.
