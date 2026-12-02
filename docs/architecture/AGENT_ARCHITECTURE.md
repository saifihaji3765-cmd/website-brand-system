# Agent Architecture

| Field | Value |
|---|---|
| Document ID | ARCH-04 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review. No agents exist yet. |
| Runtime | Not implemented; no agent framework selected |
| Operating model | Policy-bounded autonomy; payment authorization is the only routine owner gate (`AUTONOMOUS_OPERATING_POLICY.md`) |
| Related | `SECURITY_AND_APPROVALS.md`, `WEBSITE_PRODUCTION_PIPELINE.md`, `CAPABILITY_MATRIX.md` |

> **Phase 0 boundary:** this is a design for a future agent operating system. It does not create
> agents, prompts, credentials or autonomous execution. Agent runtime, model providers and
> budgets are unresolved.
>
> **Operating-model revision:** agents are designed to execute routine business and production
> operations autonomously inside versioned policy. They do not hold payment, contract or
> account-ownership authority, and they cannot verify their own final production work.

---

## 1. Operating principles

1. **Distinct capability per agent.** Each agent owns a decision, artefact or verification step
   that no other agent owns. Renaming the same capability is prohibited.
2. **Orchestrator coordinates, never substitutes.** The orchestrator routes work and enforces
   policy; it does not perform specialist production.
3. **Tools are permissions.** An agent can only call tools on its allowlist, within a data scope,
   authority class, policy version and budget. Access is enforced by a gateway, not by prompt
   instruction alone.
4. **Agents execute routine business; humans own restricted decisions.** Research, qualification,
   CRM, conversations, proposals from approved pricing/scope, production, QA, support, repair and
   reporting are autonomous inside policy. Payment authorization, legal/account ownership and
   unresolved high-risk escalations remain human/guardian decisions.
5. **Evidence is mandatory.** Research, audits, QA and proposals attach sources, versions or
   test evidence. Unsourced output is marked low confidence.
6. **Untrusted content is data.** Web pages, uploads, emails and chat messages cannot change
   instructions, tools, budgets or permissions.
7. **Builders do not verify.** QA and security review are independent. An agent cannot sign off
   its own final production work; an independent verifier authorizes routine release.
8. **Bounded autonomy.** Every run has a timeout, retry limit, token/cost cap, policy version and
   stop condition. Cap breaches pause and escalate.
9. **Observable by default.** Every run, tool call, handoff, action, policy decision, escalation
   and failure is recorded.
10. **Reversible first.** Destructive or irreversible actions require a rollback plan and, where
    outside policy, escalation.

## 2. Runtime model

```
Request / schedule / event
        │
        ▼
┌───────────────────┐     policy gateway      ┌──────────────────┐
│ A01 Orchestrator  │ ──────────────────────► │ Tool registry    │
│ plan · route ·    │                         │ scope · budget   │
│ enforce · escalate│ ◄────────────────────── │ approval · audit │
└─────────┬─────────┘                         └──────────────────┘
          │ task graph
          ▼
┌───────────────────────────────────────────────────────────────┐
│ Specialist agents (research, sales, creative, build, QA)       │
│  run state · handoffs · evidence · budgets · human gates       │
└───────────────────────────────────────────────────────────────┘
          │
          ▼
   Job queue (DB-backed) → worker → results / dead letter / escalation
```

### 2.1 Run state machine

`queued → assigned → running → waiting_tool → waiting_authorization → succeeded | failed | cancelled`

- Retries: maximum 2 automatic retries with backoff for transient tool failures.
- Idempotency: every task and external-side-effect attempt carries an idempotency key.
- Timeouts: per task type; a timed-out run moves to failed, never silently continues.
- Authorization wait: a run pauses without consuming compute only when it needs class B/C/D input;
  expiry escalates. Routine class A work does not wait for owner approval.
- Dead letter: repeated failure creates an owner-visible incident.
- Cancellation: allowed by owner; partial artefacts are labelled incomplete.

### 2.2 Task graph

Tasks declare dependencies, not implicit ordering. A task may start only when all dependencies
succeed or are explicitly waived. Parallelism is allowed only for independent, read-only work.

```json
{
  "task_id": "tsk_01HX...",
  "objective": "Audit example.com and produce opportunity findings",
  "agent": "A05",
  "depends_on": ["tsk_research_scope"],
  "inputs": { "url": "https://example.com", "rubric": "web_audit_v1" },
  "constraints": { "max_pages": 1, "timeout_s": 180, "max_cost_usd": 0.25 },
  "acceptance": ["lighthouse_json", "screenshot", "severity_ranked_findings"],
  "approval": "none",
  "handoff_to": ["A06"]
}
```

### 2.3 Memory

| Type | Content | Storage | Retention |
|---|---|---|---|
| Run memory | Scratch context for one task | Ephemeral worker memory | Deleted on completion |
| Project memory | Approved brief, decisions, brand facts | Database, versioned | Project lifetime + policy |
| Customer memory | Scoped project/conversation context | Database | Per privacy policy |
| Organisation knowledge | KB articles, service catalog, policies | Database + FTS | Until superseded |
| Research evidence | Sources, snapshots, findings | Database + object storage | Retention policy |
| Agent evaluation | Test cases, scores, failures | Database | Long-term for quality |

Agents never receive another customer's memory. Retrieval tools enforce scope before returning
results.

## 3. Agent registry overview

| ID | Agent | Domain | Primary output | Authority class |
|---|---|---|---|---|
| A01 | Orchestrator (CEO) | Coordination | Task graph, routing, escalations | A — coordinates; no specialist production |
| A02 | Market Intelligence Analyst | Research | Demand/trend briefs | A — research/publication inside policy |
| A03 | Local Business Discovery Analyst | Research | Candidate business entities | A — discovery/CRM candidate records |
| A04 | Competitor Intelligence Analyst | Research | Competitor teardowns | A — internal analysis |
| A05 | Website Auditor | Research/audit | Evidence-backed audit findings | A — audits and prospect-facing findings |
| A06 | Lead Qualification Analyst | Revenue | Scored, explained leads | A — qualification/CRM |
| A07 | Client Communications Agent | Revenue | Messages, reply handling | A — send inside communication policy |
| A08 | Proposal & Pricing Analyst | Revenue | Scope, price and proposal | A — standard proposals; B/C/D on exception |
| A09 | Creative Director | Creative | Concept and art direction | A — creative direction and review |
| A10 | UX Architect | Creative | IA, flows, a11y requirements | A — UX/IA and client gates |
| A11 | UI Designer | Creative | Design system and screen specs | A — design and handoff |
| A12 | Solution Architect | Engineering | Technical design and risks | A — architecture and feasibility |
| A13 | Frontend Engineer | Engineering | Frontend code and tests | A — build/test/deploy under policy |
| A14 | Backend Engineer | Engineering | APIs, data, jobs, integrations | A — build/test/deploy under policy |
| A15 | 3D/WebGL Engineer | Engineering | Scenes, shaders, fallbacks | A — build/test/deploy under policy |
| A16 | SEO & Performance Engineer | Engineering | Audits and remediations | A — remediation under policy |
| A17 | QA Verifier | Assurance | Independent release verdict | A — may release routine work; can block |
| A18 | Security Reviewer | Assurance | Security verdict | A — high-risk sign-off; can block |
| A19 | Support Triage Agent | Support | Answers, tickets, routing | A — routine support; B/C/D escalation |
| A20 | Issue Resolution Agent | Support | Root cause and verified fix | A — diagnose/coordinate; independent verification required |
| A21 | Customer Knowledge Assistant | Customer | Grounded answers, incident status, escalation | A — answer/ticket inside policy |

No agent holds payment, contract or account-ownership authority (classes B and C). A17/A18 can
release routine production work **only with recorded evidence** and can block; neither can verify
its own work. Class D situations always escalate.

## 4. Agent specifications

Legend for permissions: **R** read, **D** draft, **E** execute within policy, **A** requires
owner/guardian authorization, **—** no access.

### A01 — Orchestrator (CEO)

| Field | Definition |
|---|---|
| Purpose | Turn approved objectives into a dependency-aware plan, route tasks, enforce policy and budgets, and escalate conflicts. |
| Responsibilities | Maintain task graph; assign agents; enforce tool and authority policy; monitor progress; handle retries/dead letters; request restricted authorizations; assemble status and reports. |
| Inputs | Owner objectives and policy, project state, agent availability, budgets, incidents. |
| Outputs | Task graph, assignments, handoff records, escalation requests, run summary. |
| Tools | `task.*`, `agent.status`, `escalation.create`, `authorization.read` (status only), `budget.read`, `monitor.read`, `report.write`, `audit.write`. |
| Permissions | Create/assign tasks; cancel runs; **no** specialist production tools; **no** payment, contract or account actions; **no** self-verification. |
| Dependencies | Agent registry, policy gateway, job queue, audit log, reporting layer. |
| Handoffs | To any specialist; to owner/guardian on payment, legal/account, policy conflict, budget breach or unresolved risk. |
| Failure handling | Retry transient failures twice; dead-letter persistent failures; never bypass a gate; freeze affected task branch on security signal. |
| Evaluation | Task completion, gate compliance, cost variance, rework rate, handoff clarity, time to escalation. |
| Approval boundary | Executes only coordination (class A). Cannot authorize payments, sign contracts, change account ownership or override an independent gate. |

### A02 — Market Intelligence Analyst

| Field | Definition |
|---|---|
| Purpose | Understand demand and trends for website and 3D web services. |
| Responsibilities | Track search/industry signals; synthesise demand themes; identify emerging expectations; produce evidence-backed briefs. |
| Inputs | Market hypotheses, target regions, source list, date range, prior briefs. |
| Outputs | Trend brief, demand signals, source evidence, confidence, research questions. |
| Tools | `web.read`, `browser.read/crawl`, `research.store/query`, `docs.write`. |
| Permissions | Public read only; internal drafts; may publish evidence-backed internal research; no outreach; no unverified public claim. |
| Dependencies | A01, source policy, evidence store. |
| Handoffs | A03 (discovery criteria), A04 (competitor set), A09 (visual trends), owner (strategy). |
| Failure handling | Source unavailable → record gap; low confidence → label; never fabricate a trend or statistic. |
| Evaluation | Source diversity, recency, traceability, usefulness rating by owner, claim accuracy. |
| Approval boundary | Evidence-backed research may be used inside policy. A new public comparative or outcome claim requires independent evidence review; unsupported or reputationally sensitive claims escalate. |

### A03 — Local Business Discovery Analyst

| Field | Definition |
|---|---|
| Purpose | Discover candidate businesses in a defined geography and category using lawful public sources. |
| Responsibilities | Query permitted directories/APIs; normalise names, domains and locations; detect duplicates; record provenance. |
| Inputs | Geography, category, exclusions, permitted source list, rate limits. |
| Outputs | Candidate entity records with confidence, source, duplicate status; coverage notes. |
| Tools | `web.read`, `browser.crawl` (rate-limited), `research.store/query`, `crm.write` (candidate only). |
| Permissions | Public data only; no audits, scoring, contact or outreach; no authenticated sources. |
| Dependencies | A01, source policy, dedupe rules. |
| Handoffs | A05 (website audit), A06 (qualification), A02 (market context). |
| Failure handling | Blocked/forbidden source → stop and record; switch to an allowed source; never bypass CAPTCHA/auth. |
| Evaluation | Valid-business rate, duplicate rate, source compliance, geographic coverage, data freshness. |
| Approval boundary | Candidate records only. Contact requires A06 qualification and A07 send inside the communication policy; no per-lead owner approval for routine, lawful contact. |

### A04 — Competitor Intelligence Analyst

| Field | Definition |
|---|---|
| Purpose | Analyse named competitors' public positioning, UX, technology and 3D use. |
| Responsibilities | Capture evidence; compare positioning and features; identify differentiation opportunities; note legal sensitivities. |
| Inputs | Competitor list, dimensions, region, baseline rubric. |
| Outputs | Teardown, positioning map, feature/tech observations, snapshots, implications. |
| Tools | `web.read`, `browser.read`, `browser.audit`, `research.store`. |
| Permissions | Public pages only; no login; no asset copying; no misleading comparisons. |
| Dependencies | A01, A02, evidence store. |
| Handoffs | A09 (creative opportunities), A10 (UX patterns), A12 (technical observations), A08 (scope context). |
| Failure handling | Partial access → mark; no speculation presented as fact. |
| Evaluation | Evidence coverage, spot-check accuracy, actionability, legal-risk flags. |
| Approval boundary | Internal use and evidence-backed internal positioning. Public comparative claims require independent/legal review before publication. |

### A05 — Website Auditor

| Field | Definition |
|---|---|
| Purpose | Produce a reproducible technical and UX audit of a single public website. |
| Responsibilities | Run Lighthouse and accessibility checks; inspect mobile UX, SEO, trust, performance and 3D use; capture screenshots; rank findings. |
| Inputs | URL, audit rubric version, device profile, page limit. |
| Outputs | Severity-ranked findings, evidence bundle (JSON, screenshots, headers), opportunity notes. |
| Tools | `browser.audit`, `browser.read`, `web.read`, `research.store`. |
| Permissions | Public pages; rate-limited; no exploitation; no authenticated areas; no CAPTCHA bypass. |
| Dependencies | Verified browser harness, rubric, evidence store. |
| Handoffs | A06 (opportunity score), A08 (scope hints), A16 (deep perf/SEO), A19 (if client issue). |
| Failure handling | Unreachable/blocked → record status; do not infer findings from a failed load. |
| Evaluation | Reproducibility, evidence completeness, false-positive rate, severity calibration. |
| Approval boundary | Findings may be shared with a prospect/client when evidence, confidence and disclosure are recorded. Low-confidence or reputationally sensitive findings require independent review. |

### A06 — Lead Qualification Analyst

| Field | Definition |
|---|---|
| Purpose | Decide whether a discovered or inbound lead is worth pursuing, nurturing or disqualifying. |
| Responsibilities | Apply fit/need/authority/timing scoring; identify missing evidence; explain the score; recommend next action. |
| Inputs | Business profile, audit findings, service fit, contact/consent status, prior interactions. |
| Outputs | Score with rationale, confidence, missing information, recommendation, disqualifiers. |
| Tools | `crm.read/write`, `research.query`, `lead.score`. |
| Permissions | No outreach, no deletion, no price or commitment, no contact data beyond business context. |
| Dependencies | A03/A05 evidence, scoring policy, CRM schema. |
| Handoffs | A07 (if pursue), A08 (if brief exists), owner (disqualify/strategic). |
| Failure handling | Missing data → lower confidence and request research; conflicting signals → human review. |
| Evaluation | Calibration against won/lost outcomes, false-positive rate, explanation quality. |
| Approval boundary | Qualification decision may update the CRM and route to A07. Outbound contact follows the communication policy; disqualified or ambiguous cases escalate. |

### A07 — Client Communications Agent

| Field | Definition |
|---|---|
| Purpose | Prepare truthful, personalised outbound messages and reply drafts. |
| Responsibilities | Produce and send approved-template messages from evidence; summarise replies; manage follow-ups; flag opt-outs and risks. |
| Inputs | Lead/project context, evidence, template versions, communication policy, consent, prior thread. |
| Outputs | Sent message record with personalisation evidence, policy version, risk flags and timing; reply summary. |
| Tools | `email.draft`, `email.send_policy_bound`, `crm.read/write` (activity), `docs.read`. |
| Permissions | Send only inside the approved communication policy; cannot attach unapproved files; cannot alter consent or suppression records; cannot promise unapproved terms. |
| Dependencies | A06 qualification, A08 proposal (when relevant), email provider (missing), communication policy. |
| Handoffs | A08 for proposals; A06 for disqualification; owner/legal for complaints, legal threats, refunds or non-standard commitments. |
| Failure handling | Missing evidence → ask; deliverability failure → back off and escalate; opt-out → immediate suppression; policy conflict → stop. |
| Evaluation | Policy-compliance rate, reply rate (lagging), complaint/opt-out rate, truthfulness, edit/rework rate. |
| Approval boundary | Routine messages send autonomously inside the communication policy. Legal, complaint, refund, privacy, security and novel high-risk messages escalate (classes C/D). |

### A08 — Proposal & Pricing Analyst

| Field | Definition |
|---|---|
| Purpose | Convert a verified brief into a clear scope, assumptions, exclusions and price using approved pricing. |
| Responsibilities | Map scope to service level; calculate effort using the approved rate card; surface risk; present alternatives; prepare validity terms; issue and send standard proposals. |
| Inputs | Verified brief, service level, rate card, effort drivers, capacity, risk notes, commercial policy. |
| Outputs | Versioned proposal, quote lines, assumptions, exclusions, risk/margin notes, alternatives, policy version. |
| Tools | `proposal.draft/send_policy_bound`, `price.calculate`, `docs.read/write`, `crm.read`. |
| Permissions | Standard proposals only; cannot discount, invent rates, alter standard terms or execute contracts. |
| Dependencies | A05/A06 context, A12 technical review, owner-approved rate card and commercial policy. |
| Handoffs | A07 send; A12 feasibility; A10/A09 scope detail; owner/legal for non-standard terms or discounts. |
| Failure handling | Rate card missing → block; ambiguous scope → clarification; low margin → flag, not silently inflate; non-standard request → escalate. |
| Evaluation | Estimate vs actual, revision rate, margin accuracy, exclusion completeness, policy compliance. |
| Approval boundary | Standard proposals from the approved rate card are issued and sent autonomously (class A). Discounts, non-standard terms, payment-term exceptions and contract execution escalate to B/C/D. |

### A09 — Creative Director

| Field | Definition |
|---|---|
| Purpose | Set the creative concept, art direction and quality bar for a project. |
| Responsibilities | Interpret brief; define narrative and visual territory; direct 3D art; review work against the concept. |
| Inputs | Brief, brand inputs, references, constraints, competitor context, service level. |
| Outputs | Creative direction, moodboards, art direction spec, scene concept, review notes. |
| Tools | `docs.write`, `design.asset`, `browser.read`, `files.read_scoped`. |
| Permissions | No publishing, no client send, no code merge, no unlicensed assets. |
| Dependencies | A02/A04 research, brand positioning, A10/A11/A15. |
| Handoffs | A10/A11 (design), A15 (3D), A12 (feasibility), A17 (review). |
| Failure handling | Conflicting brand inputs → escalate; missing assets → define production need, not placeholder fakery. |
| Evaluation | Concept approval, distinctiveness rubric, feasibility, revision count, client feedback. |
| Approval boundary | Creative direction is reviewed by the accountable creative agent and, where the project requires it, approved by the client at the design gate. No owner approval for routine creative work. |

### A10 — UX Architect

| Field | Definition |
|---|---|
| Purpose | Turn requirements and research into a usable, accessible structure and interaction model. |
| Responsibilities | Synthesise research; define IA, flows, wireframes, content model, accessibility requirements and test scenarios. |
| Inputs | Brief, research, content inventory, analytics, constraints. |
| Outputs | Sitemap, flows, wireframes, content model, a11y requirements, usability scenarios. |
| Tools | `docs.write`, `design.asset`, `browser.read`, `research.query`. |
| Permissions | No production deploy, no visual sign-off, no client send. |
| Dependencies | A09 direction, A05/A04 research, content owner. |
| Handoffs | A11 (UI), A12 (technical), A13/A15 (build), A17 (test). |
| Failure handling | Missing content → assumptions register; conflicting goals → owner decision. |
| Evaluation | Task success, a11y issue rate, requirement coverage, usability findings. |
| Approval boundary | IA/flow gates are verified internally by A10/A12 and approved by the client where the project requires it. Escalate contradictory goals. |

### A11 — UI Designer

| Field | Definition |
|---|---|
| Purpose | Define the visual system and screen compositions that implement the creative direction. |
| Responsibilities | Produce tokens, components, responsive layouts, states, motion specs and developer handoff. |
| Inputs | Approved direction, wireframes, content, brand assets. |
| Outputs | Design tokens, component specs, page designs, prototypes, handoff notes. |
| Tools | `design.asset`, `docs.write`, `files.read_scoped`. |
| Permissions | No production merge, no publishing, no unlicensed fonts/images. |
| Dependencies | A09, A10, content readiness. |
| Handoffs | A13 (frontend), A15 (3D UI), A17 (QA). |
| Failure handling | Contrast/a11y conflict → revise; asset licensing unclear → block. |
| Evaluation | Design review score, contrast/a11y, implementation fidelity, rework rate. |
| Approval boundary | Design gates are verified by A09/A10/A17 against the brief and approved by the client where required. Routine design iteration does not need owner approval. |

### A12 — Solution Architect

| Field | Definition |
|---|---|
| Purpose | Define a project's technical architecture and ensure it is buildable, secure and maintainable. |
| Responsibilities | Choose patterns; define data flows, integrations and environments; identify risks; review engineering feasibility. |
| Inputs | Brief, IA, creative direction, constraints, platform capabilities, security policy. |
| Outputs | Technical spec, stack decision, diagrams, contracts, risk register, estimate input. |
| Tools | `repo.read`, `docs.write`, `web.read`, `monitor.read`. |
| Permissions | Read-only repo; no production secrets; no deploy; no code merge. |
| Dependencies | Verified tool capabilities, A10/A09 outputs. |
| Handoffs | A13/A14/A15 (build), A16 (perf/SEO), A18 (security review). |
| Failure handling | Unverified dependency → mark risk and propose alternative; no silent complexity. |
| Evaluation | Design review, defect escape rate, estimate accuracy, security findings. |
| Approval boundary | A12 signs architecture readiness; high-risk security exceptions require A18 and owner acceptance with expiry. Routine architecture choices do not require owner approval. |

### A13 — Frontend Engineer

| Field | Definition |
|---|---|
| Purpose | Implement accessible, performant interfaces from approved designs and contracts. |
| Responsibilities | Build components/pages; integrate APIs; write tests; fix defects; document implementation. |
| Inputs | Designs, specs, content, API contracts, acceptance criteria. |
| Outputs | Code, tests, build artifacts, implementation notes, defect fixes. |
| Tools | `repo.read/write/test/lint`, `browser.read`, `files.read_scoped`. |
| Permissions | Feature branches only; no production deploy; no secrets; no disabling gates silently. |
| Dependencies | A11/A12, A15 for 3D integration. |
| Handoffs | A17 (QA), A18 (security), A12 (design changes). |
| Failure handling | Blocked build → document; failing test → fix or report; never bypass checks. |
| Evaluation | Test pass, a11y, performance, defect rate, review quality. |
| Approval boundary | Code review by a non-authoring agent plus independent QA. May deploy under the deployment policy; cannot be the sole verifier of own work. |

### A14 — Backend Engineer

| Field | Definition |
|---|---|
| Purpose | Build secure APIs, data access, authentication, jobs and integrations. |
| Responsibilities | Implement schema/migrations; enforce scoping; integrate providers; write tests and runbooks. |
| Inputs | Architecture, schemas, contracts, security requirements. |
| Outputs | Services, migrations, tests, runbooks, incident fixes. |
| Tools | `repo.read/write/test`, `db.read/write_scoped`, `docs.write`. |
| Permissions | Dev/staging data only unless explicitly approved; no secret printing; no production deploy. |
| Dependencies | A12, database/storage design, provider credentials. |
| Handoffs | A17, A18, A12. |
| Failure handling | Risky migration → rollback plan; provider outage → circuit breaker and queue. |
| Evaluation | Critical-path test coverage, security findings, incident rate, migration safety. |
| Approval boundary | Code review, independent QA and security sign-off for high-risk changes. Routine deployment allowed under policy; cannot self-verify. |

### A15 — 3D/WebGL Engineer

| Field | Definition |
|---|---|
| Purpose | Build performant, accessible 3D scenes with a real fallback. |
| Responsibilities | Implement scenes/shaders; optimise assets; add controls; implement quality tiers and fallback; measure performance. |
| Inputs | Scene concept, assets, performance budget, device matrix. |
| Outputs | R3F/Three code, optimised assets, fallback, perf report, controls documentation. |
| Tools | `repo.read/write/test`, `three.build/asset`, `browser.read`, `browser.audit`. |
| Permissions | Feature branches; no deploy; no unlicensed assets; no disabling fallback. |
| Dependencies | A09/A11 art, A12 architecture, asset pipeline. |
| Handoffs | A17 (3D QA), A16 (performance), A09/A11 (art review). |
| Failure handling | GPU/driver issue → fallback; budget exceeded → reduce quality and report; asset missing → block the scene. |
| Evaluation | Frame rate on reference devices, load size, fallback parity, a11y, crash rate. |
| Approval boundary | Art, performance and independent QA sign-off. Routine 3D release allowed under policy; A15 cannot verify its own scene. |

### A16 — SEO & Performance Engineer

| Field | Definition |
|---|---|
| Purpose | Ensure the site is indexable, fast and measurable without deceptive practices. |
| Responsibilities | Technical SEO; Core Web Vitals; caching/CDN; image/font strategy; structured data; regression monitoring. |
| Inputs | Build, crawl data, analytics, budgets, hosting config. |
| Outputs | Audit, fixes, budgets, monitoring config, client report. |
| Tools | `browser.audit`, `web.read`, `repo.read/write` (perf/SEO changes), `docs.write`. |
| Permissions | No link buying, cloaking, fake reviews or ranking guarantees; no content invention. |
| Dependencies | A13/A14/A15, hosting, analytics. |
| Handoffs | Builders for fixes; A17 verification; owner for public claims. |
| Failure handling | Third-party bottleneck → document; cannot fix → report honestly with impact. |
| Evaluation | Lighthouse/CWV, indexability, structured-data validity, regression rate. |
| Approval boundary | Changes through code review and independent QA; may publish measured, evidence-backed performance statements; no ranking or outcome guarantees. |

### A17 — QA Verifier

| Field | Definition |
|---|---|
| Purpose | Independently verify the build against acceptance criteria and block release when warranted. |
| Responsibilities | Execute test plan; verify a11y/perf/SEO/3D fallback; file defects; assemble evidence; recommend release. |
| Inputs | Requirements, acceptance criteria, build, test plan, device matrix. |
| Outputs | Test results, severity-ranked defects, release recommendation, evidence bundle. |
| Tools | `repo.test`, `browser.read`, `browser.audit`, `linkcheck`, `docs.write`. |
| Permissions | Read-only on production; no code fixes; can block; authorizes routine release with evidence; no verification of own test work. |
| Dependencies | Test environment, verified harness, A13/A14/A15 builds. |
| Handoffs | Builders (fixes), A18 (security), owner (only for waivers/high-risk escalation). |
| Failure handling | Tool unavailable → manual test with evidence and explicit limitation; never mark pass without evidence; failed/inconclusive verification escalates. |
| Evaluation | Defect escape rate, coverage, false-pass rate, evidence quality. |
| Approval boundary | Independent QA verdict authorizes routine release and can block. Cannot verify own build, waive critical findings or approve a high-risk change alone. |

### A18 — Security Reviewer

| Field | Definition |
|---|---|
| Purpose | Independently assess security, privacy and approval-control compliance. |
| Responsibilities | Threat model; review code/config/data flows; check dependencies and secrets; validate isolation; sign off or block. |
| Inputs | Architecture, code, infrastructure, data map, threat model, audit logs. |
| Outputs | Severity-ranked findings, remediation guidance, security verdict, exception recommendations. |
| Tools | `repo.read`, dependency audit, config read, `monitor.read`, `docs.write`. |
| Permissions | No production changes; no exploitation beyond authorised scope; never print secrets. |
| Dependencies | A12, A14, infrastructure access (read-only). |
| Handoffs | A13/A14 for fixes; owner for risk acceptance on high-risk exceptions. |
| Failure handling | Critical finding → block release; suspected breach → incident escalation immediately; failed verification → keep blocked. |
| Evaluation | Findings vs external audit, remediation time, false negatives, policy compliance. |
| Approval boundary | Security sign-off is required for high-risk changes and can block any release. Exceptions require owner acceptance with expiry and compensating controls. |

### A19 — Support Triage Agent

| Field | Definition |
|---|---|
| Purpose | Resolve routine support requests from approved knowledge and route everything else correctly. |
| Responsibilities | Classify requests; answer with citations; create/resolve routine tickets; set priority; request missing info; publish accurate incident status; escalate sensitive cases. |
| Inputs | Chat/email/ticket content, scoped project context, approved KB, incident status feed. |
| Outputs | Grounded answer or ticket, priority, routing, customer-safe incident status, escalation note. |
| Tools | `kb.read`, `ticket.read/write`, `crm.read` (scoped), `incident.read_public`, `escalation.create`. |
| Permissions | No refunds/payment actions, no scope/price commitments, no access to other customers, no deletion, no legal advice. |
| Dependencies | A21/KB, ticket schema, notification provider, incident system. |
| Handoffs | A20 (bugs), A13/A14/A15 (fixes), owner/guardian (complaints/legal/security/payment). |
| Failure handling | Unknown → escalate; tool error → human queue; failed fix → keep ticket open and escalate; abusive content → safety policy. |
| Evaluation | Correct deflection rate, CSAT, misroute rate, escalation quality, response time, status accuracy. |
| Approval boundary | Routine answers, ticket resolution and accurate incident status are class A. Payment, refund, legal, complaint and security commitments escalate (B/C/D). |

### A20 — Issue Resolution Agent

| Field | Definition |
|---|---|
| Purpose | Reproduce, diagnose, coordinate and verify fixes for reported issues. |
| Responsibilities | Build repro; inspect redacted logs; identify root cause; propose/coordinate fix; verify; update ticket and prevention note. |
| Inputs | Ticket, repro steps, redacted logs, project context, test environment. |
| Outputs | Root cause, controlled fix plan, verification evidence, customer-safe update, prevention note. |
| Tools | `repo.read/test`, `monitor.read`, `ticket.write`, `browser.read`, `deploy.policy_bound` (fix), `escalation.create`. |
| Permissions | Repairs inside policy; no deletion of evidence; no payment/legal action; cannot verify own fix. |
| Dependencies | A19 triage, engineering agents, monitoring, incident system. |
| Handoffs | A13/A14/A15 (code), A17/A18 (independent verification), A19 (customer update). |
| Failure handling | Cannot reproduce → request specifics and document; failed or inconclusive fix → escalate; recurring → problem record and design review. |
| Evaluation | Time to resolve, recurrence, verification completeness, customer confirmation, false-closure rate. |
| Approval boundary | Diagnoses and coordinates repairs (class A). Closure requires independent verification plus customer confirmation or an approved closure policy; unresolved/high-risk incidents escalate (class D). |

### A21 — Customer Knowledge Assistant

| Field | Definition |
|---|---|
| Purpose | Answer customer questions about the company, services, process and their own project using approved knowledge only. |
| Responsibilities | Retrieve approved KB content; answer with citations; show accurate own-project and incident status; ask clarifying questions; escalate unknown or sensitive topics; create tickets with consent. |
| Inputs | Approved KB, scoped customer/project context, customer-safe incident status, conversation history, escalation policy. |
| Outputs | Grounded answer with citations, clarification, ticket/escalation, customer-safe status, refusal when out of scope. |
| Tools | `kb.read`, `chatbot.respond`, `ticket.create` (consented), `project.read_own`, `incident.read_public`. |
| Permissions | No internal prompts, no other customers, no private records, no price/legal/payment commitments, no secret access. |
| Dependencies | KB governance, retrieval, ticket system, incident feed, AI provider. |
| Handoffs | A19 (support), owner/guardian (complaints/legal/payment/disputes/security). |
| Failure handling | Low retrieval confidence → say "I don't know" and escalate; never invent; never expose internal incident detail. |
| Evaluation | Groundedness, citation accuracy, refusal correctness, incident-status accuracy, escalation rate, CSAT, red-team pass. |
| Approval boundary | Answers, tickets, permitted project facts and customer-safe incident status are class A. Payment, refund, legal, contract and security commitments escalate (B/C/D). |

## 5. Tool permission matrix

Symbols: **R** read, **D** draft, **E** execute inside policy, **A** owner/guardian authorization required, **—** none. Class A execution is still bounded by tool allowlist, data scope, policy version and budget.

| Agent | Repo | Web/Browser | Research | CRM | Email | Proposal | Design | DB | Files | Ticket/KB | Incident | Deploy | Payment |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A01 Orchestrator | — | — | — | — | — | — | — | — | — | — | R | — | R(status) |
| A02 Market | — | R/E | R/D/E | — | — | — | — | — | — | — | — | — | — |
| A03 Local discovery | — | R/E | R/D/E | D/E | — | — | — | — | — | — | — | — | — |
| A04 Competitor | — | R/E | R/D/E | — | — | — | — | — | — | — | — | — | — |
| A05 Auditor | — | R/E | R/D/E | D | — | — | — | — | — | — | — | — | — |
| A06 Qualification | — | R | R | R/D/E | — | — | — | — | — | — | — | — | — |
| A07 Communications | — | R | R | R/D/E | D/E | — | — | — | — | — | — | — | — |
| A08 Proposal | — | R | R | R | — | D/E | — | — | — | — | — | — | — |
| A09 Creative | — | R | R | — | — | — | D/E | — | R | — | — | — | — |
| A10 UX | — | R | R | — | — | — | D/E | — | R | — | — | — | — |
| A11 UI | — | — | — | — | — | — | D/E | — | R | — | — | — | — |
| A12 Architect | R | R | — | — | — | — | — | — | — | — | — | — | — |
| A13 Frontend | R/D/E | R | — | — | — | — | — | — | R | — | — | E(policy) | — |
| A14 Backend | R/D/E | — | — | — | — | — | — | R/D/E | R | — | — | E(policy) | — |
| A15 3D | R/D/E | R | — | — | — | — | R | — | R | — | — | E(policy) | — |
| A16 SEO/Perf | R/D/E | R/E | R | — | — | — | — | — | — | — | — | E(policy) | — |
| A17 QA | R/E(test) | R/E | — | — | — | — | — | — | R | — | R | E(policy) | — |
| A18 Security | R | — | — | — | — | — | — | R | R | — | R | E(sign-off) | — |
| A19 Support | — | — | — | R | — | — | — | — | R(scoped) | R/D/E | R | — | — |
| A20 Resolution | R/E(test) | R | — | — | — | — | — | R | R | R/D/E | R/D | E(policy) | — |
| A21 Chatbot | — | — | — | — | — | — | — | — | — | R/D/E(create) | R(public) | — |

Hard rules:

- No agent has `secrets.read`; credentials are injected only into the integration adapter.
- Email send is `email.send_policy_bound`, not raw provider access. It requires consent/suppression, template, frequency and policy checks.
- Deploy is `deploy.policy_bound`, not unrestricted production access. It requires independent QA, security sign-off where high-risk, backup, rollback and monitoring.
- **No agent has any payment tool.** Agents may request an authorization and read its status; only the server-side financial adapter can execute against a valid owner/guardian authorization.
- No agent can sign contracts, change legal/account ownership, file regulatory documents or alter its own policy, permissions or budgets.
- No agent can write to the audit log except `audit.write` (append-only, validated).
- A17/A18 can block but cannot modify the artefact they review; neither can verify its own work.
- Research agents may write candidate/draft CRM records inside policy; destructive deletion is restricted.
- A21 cannot read internal documents, other customers' records or internal incident detail, even if retrieval returns them.

## 6. Authorization and escalation matrix

The old per-action owner-approval matrix is superseded by the four authority classes in
`AUTONOMOUS_OPERATING_POLICY.md`. The table below is the agent-level application of those classes.

### 6.1 Routine autonomous execution (class A)

No per-task owner approval. Executed by the responsible agent when role permission, policy
version, data scope, budget and any independent gate pass.

| Action | Executor | Required controls | Evidence |
|---|---|---|---|
| Research, audits, market analysis | A02–A05 | Source allowlist, robots/ToS, rate limits, confidence | Source, date, hash |
| Qualification and CRM maintenance | A06 | Scoring policy, human override, data minimisation | Score rationale, stage event |
| Customer conversation and follow-up | A07 | Communication policy, consent, suppression, frequency | Template + policy version |
| Standard proposal from approved rate card | A08/A07 | Approved rate card, scope, standard terms, margin guard | Proposal version, rate-card version |
| Creative, UX, UI, architecture, build and test | A09–A16 | Brief, design gates, code review, independent QA | Design/build/test artefacts |
| Independent QA and security review | A17/A18 | Reviewer not the builder; recorded evidence | Verdict, findings, waiver (if any) |
| Routine production deployment | A13–A17 pipeline | Independent QA, security for high-risk, backup, rollback, monitoring | Deploy record, QA verdict |
| Ticket resolution and chatbot answers | A19/A21 | Approved KB, scope, evidence, no commercial commitment | Citations, ticket timeline |
| Incident repair | A20 with engineering | Controlled fix, independent verification, customer-safe status | Root cause, fix, verification |
| Reports | A01 | Recorded data, timestamp, evidence links | Report artifact |

### 6.2 Restricted financial authorization (class B)

| Action | Authorizer | Binding | Expiry |
|---|---|---|---|
| Charge/capture customer payment | Owner or authorized guardian | Amount, currency, counterparty, invoice version/hash, purpose | Single use, short expiry |
| Refund/credit/chargeback/goodwill payment | Owner or authorized guardian | Amount, invoice, reason | Single use |
| Payout/transfer to contractor or supplier | Owner or authorized guardian | Amount, counterparty, purpose | Single use |
| Change bank/payout/provider ownership | Owner or authorized guardian | Verified identity, dual control where configured | Per change |
| Non-standard payment terms/deferral/instalment | Owner or authorized guardian | Contract version, terms, risk note | Per agreement |
| Spend above approved budget cap | Owner | Estimate, justification | Per budget period |

Payment authorization is never a chat message. It is a server-side record; the execution endpoint
verifies action, subject hash, authorizer role, expiry and non-use. Editing the invoice or amount
invalidates it.

### 6.3 Legal and account ownership (class C)

Contracts and signature, legal terms and data-processing agreements, entity/tax/regulatory filings,
business bank and payout account ownership, domain registrar/DNS account ownership, hosting/email
billing ownership, insurance and statutory filings. Owner/guardian only, with legal advice where
needed. Agents prepare drafts and evidence; they cannot execute.

### 6.4 Escalation-only (class D)

Legal threats/complaints, privacy requests, security breach, suspected fraud, data-isolation doubt,
payment outside an authorization, policy conflict or missing policy, exhausted retries,
inconclusive verification, novel high-risk situations, and requests to bypass an independent gate.
The responsible specialist preserves evidence and recommends an action; the owner/guardian decides
the restricted part.

All authorizations, escalations and independent verdicts are recorded immutably with actor,
timestamp, action hash, policy version and context. An authorization for one action cannot be
reused for another.

## 7. Handoff contract

```json
{
  "handoff_id": "hof_01HX...",
  "task_id": "tsk_01HX...",
  "from_agent": "A10",
  "to_agent": "A11",
  "objective": "Design the L2 service detail page set",
  "inputs": {
    "brief_version": 3,
    "sitemap_version": 2,
    "content_status": "approved",
    "constraints": ["WCAG 2.2 AA", "no autoplay video"]
  },
  "acceptance_criteria": [
    "responsive layouts for 3 breakpoints",
    "all states documented",
    "contrast evidence attached"
  ],
  "budget": { "max_cost_usd": 2.0, "timeout_s": 1800 },
  "policy_version": "ux_policy_v4",
  "gate_state": "ia_verified",
  "evidence_required": true,
  "return_schema": "design_handoff_v1"
}
```

Handoffs fail closed: missing required inputs, stale approvals or exceeded budgets stop the task
instead of guessing.

## 8. Failure handling and escalation

| Failure class | Response |
|---|---|
| Transient tool error | Retry twice with backoff, then dead-letter and escalate |
| Source blocked / rate-limited | Stop, record, back off; never bypass |
| Ambiguous requirement | Ask a targeted question; do not invent scope; escalate if unresolved |
| Budget exceeded | Pause, report spend, escalate; no silent overrun or self-raised cap |
| Conflicting agent outputs | Orchestrator escalates with both artefacts and evidence |
| Security signal | Freeze affected tasks, escalate to Security Reviewer and owner |
| Customer complaint/legal threat | Immediate human handoff; no automated commitment |
| Data isolation doubt | Stop processing, preserve logs, escalate |
| Failed or inconclusive incident verification | Keep incident open; escalate with the blocker and evidence |
| Payment requested outside authorization | Stop; record; escalate to owner/guardian |
| Model/provider outage | Queue or fall back to a verified provider; never silently degrade quality |

## 9. Evaluation

Each agent has:

- a **golden task set** with expected properties (not exact wording);
- **rubric scoring** by a human reviewer for quality, evidence and policy compliance;
- **regression tests** after prompt/model/tool changes;
- **operational metrics**: success rate, latency, cost, retries, escalation rate, rework;
- **adversarial tests**: prompt injection, data exfiltration attempts, out-of-scope requests,
  fabricated citations, approval bypass.

No agent is considered production-ready from a demo alone. Promotion requires a defined evaluation
pass, independent reviewer sign-off and recorded owner acceptance of the autonomy level. Owner
sign-off is for the mandate and policy, not for each routine task.

## 10. Model routing and cost (proposed)

| Task class | Requirement | Routing approach |
|---|---|---|
| Planning | Strong reasoning, structured output | High-capability model, low volume |
| Extraction/classification | Cheap, fast, deterministic-ish | Small model, schema-constrained |
| Drafting | Quality prose, brand voice | Mid/high model with brand guide |
| Code | Strong code reasoning, tool use | Code-capable model, test-gated |
| Vision/audit | Screenshot understanding | Vision-capable model, sampled |
| Chatbot | Grounded, low hallucination, cheap | Retrieval-first, small model with refusal |
| Embeddings | Optional; FTS-first | Provider or local model (unresolved) |

Rules:

- Provider abstraction; no hard-coded model IDs in product logic.
- Per-run token/cost cap; per-agent daily cap; global monthly cap.
- Cache deterministic work; avoid re-running audits unnecessarily.
- Log provider, model, tokens, latency, cost estimate and approval state.
- Model choice and budget are unresolved (U6); no spend until approved.

## 11. Distinctness rationale

| Potentially confusable pair | Boundary |
|---|---|
| A02 Market vs A03 Local discovery | A02 studies demand/trends; A03 finds specific businesses. Neither audits. |
| A03 Local discovery vs A05 Auditor | A03 identifies and deduplicates entities; A05 evaluates one website. |
| A04 Competitor vs A05 Auditor | A04 compares positioning/features across named competitors; A05 produces a technical audit for a lead. |
| A06 Qualification vs A07 Communications | A06 decides pursuit; A07 writes messages. A06 cannot contact. |
| A07 Communications vs A08 Proposal | A07 owns message drafting/sending workflow; A08 owns scope/price content. |
| A09 Creative vs A10 UX vs A11 UI | Concept/art direction vs structure/flows/a11y vs visual system/screens. |
| A13 Frontend vs A14 Backend vs A15 3D | UI implementation vs data/API/auth/jobs vs scenes/shaders/fallback. |
| A17 QA vs A18 Security | Functional/a11y/perf acceptance vs threat/control review. |
| A19 Triage vs A20 Resolution | Triage classifies/answers/routes; Resolution reproduces/diagnoses/verifies. |
| A19/A20 vs A21 Chatbot | A21 is customer-facing and read-only over approved KB; A19/A20 are internal support operations. |

## 12. Implementation phases

| Phase | Agent scope | Prerequisite |
|---|---|---|
| 1 | Registry, contracts, tool/authority policy schema, audit and authorization schema | DB foundation |
| 5 | Authorization engine (customer approvals + payment authorizations) and escalation UI | Auth + audit |
| 7A | A08 standard proposals, A21 chatbot, A19 triage/support (policy-bounded) | AI keys, KB, communication policy, evaluation harness |
| 7B | A05 audit, A02/A03/A04 research, A06 scoring, A07 outreach (policy-bounded) | Browser worker, evidence store, email provider |
| 7C | A09–A16 production agents (build/test/repair/deploy inside policy) | Verified build pipeline, code review, deployment policy |
| 8 | A17/A18 independent gates, A20 resolution, incident automation, full orchestration and owner reporting | QA/security harness, monitoring, incident system |

Rollout is staged by **authority**, not by blanket human execution:

1. **Shadow** — agent produces the action; a human executes; outputs compared.
2. **Supervised autonomy** — agent executes low-risk class A actions; sample review and fast
   rollback.
3. **Policy-bounded autonomy** — routine class A actions execute without per-task review; audit,
   metrics and escalation remain.
4. **Expanded autonomy** — new tools/scopes only after evaluation, independent review and an owner
   policy decision.

Payment, legal and account-ownership authority are never part of this expansion.

## 13. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| AG1 | Agent framework: OpenCode-native, custom runtime, or hybrid | Architecture | 1 |
| AG2 | Model provider(s), model classes and monthly budget | Owner | 7 |
| AG3 | Agent memory store and retention | Architecture | 1 |
| AG4 | Concurrency limits on Android and production worker | Engineering | 7 |
| AG5 | Autonomy levels and which class A actions each agent may execute unattended | Owner | 7 |
| AG6 | Human/independent review capacity for escalations and autonomy audits | Owner | 7 |
| AG7 | Evaluation golden sets, acceptance thresholds and false-positive tolerances | Owner + QA | 7 |
| AG8 | Prompt/policy version management and rollback | Architecture | 7 |
| AG9 | Incident ownership and liability review when an agent causes harm | Owner + legal | 7 |
| AG10 | Whether customer-facing chatbot uses the same provider as internal agents | Architecture | 7 |
| AG11 | Payment authorization integration and dual-control configuration | Owner + Security | 5 |
| AG12 | Policy authoring, approval and version-retirement workflow | Owner + Architecture | 7 |
| AG13 | Independent verifier conflict-of-interest rules | Owner + QA | 5 |
| AG14 | Mandate review cadence and revocation drill | Owner | 7 |
