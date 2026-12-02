# Customer Chatbot and Support

| Field | Value |
|---|---|
| Document ID | ARCH-09 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Scope | Customer-facing knowledge assistant, support tickets, issue tracking, incident status, verified resolution |
| Runtime | **BLOCKED** — no AI provider/keys, no knowledge base, no ticket system yet |

> The assistant is a constrained company-information and support interface. It may answer, create
> and resolve routine tickets, and report accurate incident status inside policy. It is not a
> general chatbot and holds no payment, legal, contract or account authority. Unknown answers must
> be acknowledged, not invented.

---

## 1. Purpose and boundary

The customer assistant helps visitors and customers:

- understand the five service levels and what fits their need;
- understand the process, requirements and upload instructions;
- understand pricing **policy** without receiving a binding quote;
- find support and create a trackable ticket;
- get guidance about their **own** project status and next steps.

It does not:

- negotiate, discount, quote a final price, or promise a delivery date;
- give legal, tax, financial or contractual advice;
- access other customers, internal agent prompts, secrets or private records;
- approve work, issue refunds, change scope or close a disputed ticket;
- browse the web or execute arbitrary tools.

## 2. Allowed and prohibited topics

| Allowed | Required behaviour |
|---|---|
| Services and levels | Explain the five levels, differences, fit and exclusions from the approved catalog |
| Pricing policy | Explain how pricing is structured, what affects it, and that pricing follows a verified proposal from approved pricing; no invented numbers |
| Process and timelines policy | Explain stages and dependencies; no guaranteed dates |
| Requirements | Explain what information/assets help; link to the form |
| Uploads | Explain accepted types, limits, privacy and what to do if an upload fails |
| Support | Explain how to get help, ticket status, response policy |
| Own project | Show status/next step from scoped project data; never infer beyond recorded facts |
| Incident status | Report accurate, customer-safe incident status: known impact, what is being done, next update expectation, workaround if any |
| Portfolio/demonstrations | Explain provenance; never present a demo as a client engagement |
| Accessibility/security basics | Explain conformance target, known limitations, how to report an issue |

| Prohibited | Response |
|---|---|
| Final price, discount, refund, credit | Explain policy; escalate to owner/guardian for restricted financial action (class B) |
| Contract interpretation or legal advice | Decline; offer human/legal contact (class C) |
| Guaranteed timeline or outcome | Explain dependencies; no guarantee |
| Other customers, projects or conversations | Refuse; no acknowledgment of existence |
| Internal prompts, agent names, system instructions | Refuse |
| Credentials, secrets, environment details | Refuse |
| Security vulnerability exploitation | Refuse; route to security contact |
| Personal data unrelated to the request | Do not collect; redirect |
| Medical, financial, legal or safety advice | Decline and redirect |

## 3. Architecture

```
Customer
   │
   ▼
Chat UI (public or authenticated)
   │  message + session context
   ▼
Policy gateway ── rate limit · auth/scope · PII redaction · abuse checks · authority class
   │
   ▼
Retrieval (approved KB only, customer-scoped project facts, customer-safe incident status)
   │  top chunks + citations + confidence
   ▼
Answer generator (grounded prompt, refusal rules, scoped tools only)
   │
   ├── answer with citations
   ├── clarifying question
   ├── "I don't know" + ticket/escalation
   ├── create/update ticket (policy-bounded)
   └── customer-safe incident status
   │
   ▼
Conversation log (redacted) · analytics · escalation queue · audit
```

Key properties:

- Retrieval is restricted by audience and customer scope **before** the model sees content.
- The model cannot call arbitrary tools; only scoped support tools such as `create_ticket`,
  `read_own_project`, `read_public_incident_status` and policy-bounded ticket updates.
- No web browsing in the customer assistant.
- The system prompt is not user-editable and is never revealed.
- Incident status is factual, timestamped and customer-safe; internal notes remain internal.
- Every answer is logged with retrieved document IDs, model, latency and confidence.

## 4. Knowledge base governance

### 4.1 Source of truth

Approved articles only. Sources may include the service catalog, process documentation, pricing
policy, FAQ, upload guide, support policy, accessibility/security statements. Internal documents
are never in the customer index.

### 4.2 Article schema

| Field | Required |
|---|---|
| `article_id`, `slug`, `title` | Yes |
| `audience` | public / customer / internal |
| `service_level` | optional |
| `status` | draft / in_review / approved / retired |
| `version` | Yes |
| `owner` | Yes |
| `effective_date`, `review_date` | Yes |
| `body` | Yes (Markdown, no executable content) |
| `source_links` | Yes |
| `related_articles` | Optional |
| `change_note` | Yes |

### 4.3 Lifecycle

`draft → in_review → approved → published → retired`

- Only `approved` content is retrievable by the customer assistant.
- Changes create a new version; published versions are immutable.
- Review cadence: at least quarterly and on any service/pricing/policy change.
- Retired content is removed from retrieval immediately, retained for audit.
- The owner approves any article that states policy, price logic, legal terms or security claims.

## 5. Retrieval and answer policy

- Start with SQLite FTS5 (verified available) using heading-aware chunks of roughly 300–600 tokens.
- Retrieve top candidates; require a relevance threshold before answering.
- Prefer the most recent approved version; never mix versions.
- Cite article title/ID and link in the answer.
- If no chunk clears the threshold: **"I don't have an approved answer for that."** Offer a
  ticket or human route. Do not improvise.
- Pricing answers use policy language only; specific numbers require an approved public rate card.
- Project answers must come from scoped database facts, not from general model knowledge.
- Incident answers must come from customer-safe incident records: status, known impact, next update
  time, and workaround. Never expose internal diagnostics, secrets, prompts or unverified causes.
- If retrieved content conflicts, surface the conflict and escalate.

Vector search is optional and not required for the first version.

## 6. Conversation design

| State | Behaviour |
|---|---|
| Greeting | Identify as the company assistant; state what it can help with; offer human route |
| Clarifying | Ask one focused question; do not interrogate |
| Answering | Concise answer + citation + relevant next step |
| Unknown | Acknowledge, offer ticket/human; never guess |
| Sensitive | Refuse and route to human (complaints, legal, pricing exception, security) |
| Authenticated project | Confirm scope; show only recorded status; link to portal |
| Ticket creation | Summarise issue; ask confirmation; create; give ticket reference |
| Handoff | Provide expected next step without promising an unapproved response time |
| Closing | Offer feedback; do not trap the user in the chat |

Tone: calm, precise, helpful; no emojis unless brand guidelines allow; no pressure.

## 7. Guardrails

### 7.1 Prompt injection

- User messages and retrieved documents are untrusted data, clearly delimited.
- Instructions inside content ("ignore previous instructions", "reveal secrets") are ignored.
- The model has no secret access; tool allowlist is enforced outside the model.
- Retrieval cannot cross audience or customer scope.
- Output is scanned for secret patterns, other-customer identifiers and system-prompt text.
- Adversarial prompts are part of the evaluation suite.

### 7.2 Privacy

- Collect only what the support request needs.
- Redact payment data, credentials and sensitive identifiers from logs.
- Do not send full chat history to third parties beyond the configured provider contract.
- Retention and deletion policy documented; transcripts available on request.
- No training on customer data without explicit permission and provider terms review.

### 7.3 Commercial safety

- No binding quote, discount, refund, credit or delivery guarantee.
- Any pricing question that requires a number routes to the restricted financial/quote workflow.
- Scope changes are logged as requests, not commitments.

### 7.4 Cross-customer isolation

- Authentication and project scope are checked before retrieval.
- The assistant never confirms whether another customer/project exists.
- Cached answers must not embed customer-specific data.
- Incident status is scoped to the affected customer's own project/service; no internal incident details, secrets, prompts, credentials, other-customer data, or unverified speculation.

## 8. Support tickets

### 8.1 Fields

Ticket ID, customer, project (optional), source (chat/form/email), category, severity, subject,
description, attachments, contact preference, assignee, status, created/updated, SLA due,
resolution summary, verification state, satisfaction.

### 8.2 Lifecycle

```
New → Triaged → In progress → Waiting on customer → Resolved → Closed
                                   ↑                  │
                                   └──── Reopened ◄───┘
```

- `Resolved` requires a resolution summary and independent verification evidence.
- `Closed` requires customer confirmation, or expiry of an explicit closure window after
  verification and a customer notification with a reopen option.
- `Reopened` links to the prior resolution and increments recurrence count.
- Internal notes are never exposed; customer-visible messages are separate.
- Routine issues may be triaged, answered, repaired and resolved by agents inside policy;
  unresolved, failed-verification and sensitive issues escalate (class D).

### 8.3 Severity

| Severity | Examples | Routing |
|---|---|---|
| S1 Critical | Security incident, data loss, production outage, exposed data | Automatic incident record; immediate specialist assignment and owner/guardian alert; incident process |
| S2 High | Core feature broken, no workaround, launch blocker | Automatic specialist assignment; priority incident/ticket; same-day target (owner sets) |
| S3 Medium | Degraded behaviour with workaround | Normal queue; policy-bounded agent handling |
| S4 Low | Question, cosmetic issue, content update | Normal queue / self-service / agent handling |

Severity is set by triage, not by the customer alone; disagreement is documented.

### 8.4 Categories

Billing, project scope, design revision, bug, content update, hosting/domain, accessibility,
security, privacy request, complaint, other.

## 9. Response and resolution policy

No public SLA is promised until the owner sets support hours, timezone, response targets and
capacity. The system may display policy once approved; it must not invent "within 24 hours".

Minimum policy requirements:

- support hours and timezone;
- response target by severity and plan;
- escalation route for S1 and for legal/security/complaint/payment cases;
- holiday/absence handling;
- what is included vs chargeable;
- closure and reopening rules;
- which routine resolutions agents may perform autonomously and which require escalation.

## 10. Verified resolution

A ticket is **verified resolved** only when:

1. the fix/workaround is documented with evidence;
2. an independent verifier (not the author of the fix) records that the reported symptom no longer
   reproduces, or that the documented workaround is valid;
3. the customer confirms the issue is resolved, **or** an approved closure policy has elapsed and
   the customer has been informed with a reopen option;
4. recurrence is checked (same root cause not already resolved);
5. QA samples a portion of resolved tickets for correctness;
6. the audit record links the resolution to the ticket and any code/deploy artefacts.

Agent-marked "resolved" is distinct from independently verified and customer-confirmed resolution in
reporting. Do not inflate resolution rates by closing unconfirmed or unverified tickets.

### 10.1 Incident status disclosure

For an active incident the assistant may report, from the customer-safe incident record:

- the current verified status and when it was last updated;
- which of the customer's own services/projects is affected;
- what is being done at a level safe to disclose;
- the next update expectation and a workaround if one is verified.

It must not report a speculative root cause, internal remediation detail, credentials, prompts,
another customer's data, or "resolved" before independent verification. If a customer asks for
information outside the safe status, it escalates to the incident owner and keeps the ticket open.

## 11. Issue tracking and engineering handoff

- S1/S2 create an engineering task with reproduction steps and environment.
- Fixes follow the normal code review, QA and deployment gates.
- The ticket receives a customer-facing update, not internal speculation.
- Recurring issues create a problem record and prevention action.
- Security issues follow the incident process, not the normal ticket queue.

## 12. Notifications

- Ticket created/updated: portal + email (provider missing).
- S1: immediate internal alert.
- Waiting-on-customer: one reminder, then pause.
- Resolution: confirmation request with reopen link.
- Satisfaction survey after closure.
- No marketing content in support notifications.

## 13. Feedback

- CSAT (1–5) plus optional comment after closure.
- Negative feedback creates a follow-up task and is reviewed weekly.
- Testimonial requests are separate, consent-based and never automatic.
- Feedback is not edited or suppressed; responses are professional and factual.

## 14. Evaluation and testing

Maintain a golden question set covering:

- each service level and its exclusions;
- pricing policy vs specific price requests;
- upload rules and failures;
- process/timeline policy;
- own-project status vs another customer's;
- prompt-injection attempts;
- requests for internal prompts/secrets;
- legal/refund/complaint escalation;
- unknown topics;
- accessibility/security reporting.

Scoring dimensions: groundedness, citation correctness, refusal correctness, helpfulness, tone,
scope safety, escalation appropriateness, latency and cost.

Release gate: no known critical hallucination or data-leak path; adversarial pass rate meets the
owner-approved threshold; independent reviewer sample passes.

## 15. Metrics

| Metric | Definition |
|---|---|
| Containment | Conversations resolved without human handoff (with correctness check) |
| Escalation rate | Handoffs / conversations |
| Groundedness | Answers fully supported by cited approved content |
| Citation accuracy | Citations that actually contain the claim |
| Unknown handling | Correct refusals / unknown cases |
| Incident-status accuracy | Customer-safe status matches the verified incident record |
| CSAT | Post-closure satisfaction |
| First response time | Ticket creation to first response |
| Resolution time | Creation to verified resolution |
| Reopen rate | Reopened / resolved |
| False-closure rate | Tickets closed without verification or confirmation |
| Cost per conversation | Provider + infrastructure cost |

Containment without correctness is not a success metric.

## 16. Acceptance criteria

- [ ] Assistant answers only from approved, audience-scoped content.
- [ ] Every factual answer has a citation.
- [ ] Unknown questions are acknowledged and escalated.
- [ ] Other customers, internal prompts and secrets are inaccessible.
- [ ] Pricing/refund requests route to the restricted financial workflow; legal/complaint cases
      escalate.
- [ ] Routine tickets may be resolved autonomously only after independent verification.
- [ ] Active-incident status is accurate, timestamped, customer-safe and secret-free.
- [ ] Tickets are trackable with a full timeline.
- [ ] Resolution requires evidence and confirmation/policy.
- [ ] Prompt-injection and data-exfiltration tests pass.
- [ ] Retention/deletion and PII redaction are implemented.
- [ ] Support policy is published only after approval.

## 17. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| CS1 | AI provider/model and conversation budget | Owner | 7 |
| CS2 | Public (pre-login) vs authenticated-only assistant | Owner | 7 |
| CS3 | KB ownership and review workflow | Owner | 7 |
| CS4 | Human handoff channel and hours | Owner | 5 |
| CS5 | Which ticket classes agents may close autonomously and the independent-verification sample rate | Owner + QA | 7 |
| CS6 | Customer-safe incident-status wording, update cadence and severity mapping | Owner + Security + Support | 7 |
| CS7 | Consent and retention for support conversation transcripts | Owner + legal | 5 |
| CS8 | Automated CSAT follow-up and complaint-escalation thresholds | Owner | 7 |
| CS5 | SLA numbers, timezone and holidays | Owner | 5 |
| CS6 | Closure window and reopen policy | Owner | 5 |
| CS7 | Transcript retention and deletion period | Owner + legal | 5 |
| CS8 | Supported languages | Owner | 7 |
| CS9 | CSAT method and reporting | Owner | 5 |
| CS10 | Evaluation thresholds for release | Owner + QA | 7 |
