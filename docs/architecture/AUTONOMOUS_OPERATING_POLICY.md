# Autonomous Operating Policy

| Field | Value |
|---|---|
| Document ID | ARCH-15 |
| Version | 1.0 — Phase 1A revision |
| Date | 2026-12-02 |
| Status | **Draft for owner review.** Defines the revised operating model; no runtime exists. |
| Scope | Agent authority, routine autonomy, payment authorization, legal/account ownership, escalation, incident response, reporting |
| Change basis | Explicit owner directive: autonomous specialist agents; payment is the only routine owner authorization gate |
| Preserves | Five locked service levels, website-only specialty, no fabricated proof, independent QA |
| Related | `AGENT_ARCHITECTURE.md`, `SECURITY_AND_APPROVALS.md`, `CUSTOMER_CHATBOT_AND_SUPPORT.md`, `DATABASE_AND_STORAGE.md`, `MONITORING_AND_REPORTING.md`, `../ARCHITECTURE_DECISIONS.md` |

> **Boundary:** this document changes the operating model, not the business scope. It creates no
> agents, credentials, code or spending authority. Every capability remains unimplemented until it
> is built and verified. Documentation is not implementation.

---

## 1. Core operating principle

The company operates through specialist agents with bounded autonomous execution. The owner is not
asked to approve routine research, qualification, communication, production, QA, support or repair.

Autonomy is **policy-bounded**, not unrestricted. Agents act inside role permissions, preapproved
pricing/scope/communication policies, data scopes, budgets and audit. Actions outside policy stop
and escalate.

The only routine owner authorization gate inside the software's business workflow is **payment
authorization**. Legal obligations and account ownership remain human/guardian obligations, and
high-risk or unresolved situations escalate.

## 2. Authority classes

Every action belongs to exactly one class. The class determines who may execute it.

| Class | Name | Who executes | Examples | Control |
|---|---|---|---|---|
| A | Routine autonomous execution | Specialist agent within policy | Research, qualification, CRM updates, customer conversations, requirements and assets, proposals from approved pricing/scope, production coordination, build/test/improve, QA and independent review, incident repair, support tickets, chatbot answers, permitted communications, reports | Role permissions, policy gateway, budgets, data isolation, audit, rate limits, independent QA, escalation |
| B | Restricted financial authorization | Owner, or authorised guardian where applicable | Charge/capture a payment, refund/credit, payout/transfer, change bank or payout details, approve a payment-term exception, release funds | Server-side single-use authorization bound to amount, currency, counterparty and invoice version; dual control where configured |
| C | Legal and account ownership | Owner, with legal advice and guardian oversight where applicable | Sign contracts, accept legal terms, legal entity changes, tax filings, regulatory correspondence, bank/payment account ownership, domain registrar ownership, insurance, data-processing agreements, account recovery | Human-only; agents may prepare drafts and evidence but cannot execute |
| D | Escalation-only | Owner/guardian plus the relevant specialist | Unresolved or ambiguous cases, legal threats/complaints, security breach, suspected fraud, data-isolation doubt, policy conflict, repeated failure, novel situation outside policy, reputational risk | Pause, preserve evidence, notify, assign, document; no autonomous commitment |

A single action must not be split to avoid its class. A payment is class B even when an agent
prepared the invoice. A contract signature is class C even when an agent prepared the proposal.

## 3. Routine autonomous execution

Agents may execute the following without per-task owner approval, provided the action is inside the
approved policy set, role permission, data scope and budget:

- research markets, competitors, local businesses and public evidence;
- qualify leads, score opportunities and maintain CRM records;
- conduct customer conversations within the communication policy;
- collect requirements and customer assets;
- prepare and send proposals using approved pricing, scope and standard terms;
- coordinate website production and assign specialist tasks;
- build, test, review, repair and improve websites;
- perform independent QA and security review;
- detect, diagnose and repair software or production problems;
- manage support tickets and customer chatbot conversations;
- send permitted business communications using approved templates and policies;
- generate operational, financial and incident reports.

Autonomy does not include inventing prices, discounts, terms, proof, clients, results or legal
positions. It does not include bypassing an independent QA or security block.

## 4. Restricted financial authorization

### 4.1 What requires authorization

The following require explicit owner/guardian authorization before execution:

- charging, capturing, transferring or releasing customer funds;
- refunds, credits, chargebacks and goodwill payments;
- payouts to contractors, suppliers or partners;
- changing bank account, payout account or payment-provider ownership details;
- accepting non-standard payment terms, deferrals or instalment exceptions;
- any payment-related action outside an approved rate card or invoice.

### 4.2 What does not require per-transaction authorization

- preparing an invoice, quote or payment request from approved pricing;
- recording a payment reference and reconciling it against a bank/provider record;
- sending a payment reminder using an approved template;
- operational spend inside an approved AI, browser, hosting or storage budget cap.

Budget-cap breaches are exceptions, not routine approvals. They pause the action and escalate.

### 4.3 Enforcement

- Payment authorization is a server-side record, never a chat confirmation.
- It binds amount, currency, counterparty, invoice, purpose, requester and version/hash.
- It is single-use, expiring and invalidated by any change to the bound subject.
- Agents cannot create, approve or reuse a payment authorization.
- Payment provider credentials are injected into a dedicated adapter, never into model context.
- No card data is stored in the application.
- Every authorization and execution writes an immutable audit event.

## 5. Legal and account ownership

The owner/guardian retains, and agents do not acquire:

- legal entity, registration, tax and regulatory accounts;
- contracts, terms of service, data-processing agreements and legal correspondence;
- business bank, payment-processor and payout account ownership;
- domain registrar, DNS account ownership and account-recovery details;
- hosting, email and infrastructure billing ownership;
- insurance, licences and statutory filings;
- any commitment that creates a legal obligation for the business.

Agents may prepare drafts, compare options, collect evidence and recommend a decision. They may not
sign, accept, file, change ownership or bind the business. Where the owner is a minor or lacks legal
capacity, an appropriate guardian exercises these obligations under applicable law.

## 6. Escalation-only situations

Agents must stop and escalate when:

- the request or evidence is ambiguous and a wrong action would be costly or irreversible;
- a legal threat, complaint, refund dispute, privacy request or regulatory contact arrives;
- a security breach, suspected fraud, data-isolation doubt or secret exposure is detected;
- a payment action is requested outside the authorization record;
- a policy conflict, missing policy or novel situation has no approved path;
- retries are exhausted or an incident cannot be verified as fixed;
- an action would create a public claim, legal commitment or reputational risk outside policy;
- the agent is asked to approve its own work or bypass an independent gate.

Escalation is a recorded state, not a silent failure. The relevant specialist prepares evidence and
a recommended action; the owner/guardian decides only the restricted or unresolved part.

## 7. Required safeguards

| Safeguard | Requirement |
|---|---|
| Role-based permissions | Least privilege per agent, tool and data scope; deny by default |
| Preapproved policies | Versioned pricing, scope, communication, deployment, support, research and incident policies |
| Spending limits | Per-run, per-day and monthly caps; hard stop and alert; no silent overrun |
| Transaction restrictions | Payment/legal/account actions separated from agent runtime |
| Customer data isolation | Repository-enforced scope; no cross-customer context |
| Upload validation | Allowlist, magic bytes, quarantine, attachment serving, malware scan where available |
| Audit | Every agent action, policy decision, authorization, escalation and exception is append-only |
| Rate limits | Per-agent, per-tool, per-domain, per-customer and per-channel |
| Retry limits | Bounded retries, backoff, dead-letter and escalation |
| Independent QA | Builder cannot verify or authorize its own production work; QA/security can block |
| Human override | Owner/guardian can pause, revoke or reverse any agent action |
| Kill switch | Owner can disable agents, research, chatbot, uploads or deployments |
| No fabrication | No invented client, testimonial, result, metric or credential |
| Guardian oversight | Applied where legal capacity or age requires it |
| Policy change control | Policy edits are versioned, reviewed and audited; agents cannot edit their own limits |

## 8. Preapproved policy set

### 8.1 Pricing and scope policy

- Exactly five service levels remain locked.
- Prices come only from an approved rate card; no agent invents or discounts a price.
- Standard proposals may be generated and sent from approved scope, pricing and terms.
- Non-standard scope, discounts, payment-term changes and contract edits escalate.
- Missing rate card blocks the quote.

### 8.2 Communication policy

- Channels, audiences, frequency caps and templates are preapproved.
- Suppression, consent and lawful-basis checks run before every send.
- Sender identity, reply-to and opt-out are accurate.
- No fake familiarity, invented deadlines, misleading claims or hidden terms.
- Legal, complaint, refund, privacy and security replies escalate.
- Every send is logged with recipient scope, template version, policy version and evidence.

### 8.3 Deployment policy

- Routine production deployment is allowed after independent QA and required security checks.
- The builder cannot be the sole verifier.
- Backups, rollback, smoke tests and monitoring must pass before release.
- High-risk changes (auth, payments, data deletion, security controls) require A18 security
  sign-off; the owner is notified, not asked to approve routine releases.
- Emergency fixes require independent verification and post-incident review.

### 8.4 Support and incident policy

- The chatbot answers only from approved, audience-scoped content.
- Unknown, legal, payment, complaint and security topics escalate.
- Routine tickets may be resolved by agents with evidence and customer confirmation.
- Incidents close only after independent verification; failed fixes escalate.
- Customer-facing incident status is accurate and contains no internal secrets or PII.

### 8.5 Research policy

- Public sources only; no login, paywall, CAPTCHA or access-control bypass.
- robots/terms, rate limits and source allowlists are enforced.
- Every finding carries source, date, hash and confidence.
- Low-confidence or reputationally sensitive findings are independently reviewed before external use.

## 9. Agent authority and separation of duties

- Each agent has a distinct capability and a versioned mandate.
- The orchestrator routes work and enforces policy; it does not perform specialist production.
- Builders cannot verify or authorize their own production work.
- A17 QA Verifier authorizes routine release only with recorded evidence; A18 Security Reviewer can
  block and must sign off high-risk changes.
- No agent has payment authority, contract authority or account-ownership authority.
- Research agents may write CRM records inside policy; destructive deletion is restricted.
- Agents receive task-scoped data grants, not raw database or production-secret access.
- Prompt/content cannot change tools, permissions, budgets or policy.

## 10. Automatic incident response

```
monitor detects
  → incident recorded (severity, scope, evidence)
  → specialist assigned
  → root cause investigated
  → controlled fix prepared
  → tests + independent verification
  → resolved only after verification
  → customer-safe status update
  → post-incident review and prevention task
```

If the fix fails, verification is inconclusive, or the incident is high-risk/unresolved, the system
escalates with the blocker and evidence. Agents must not close an incident to improve a metric.
Security incidents bypass normal support queues. Customer-facing status never exposes internal
secrets, prompts, credentials or another customer's data.

## 11. Owner and guardian reporting

Reports are generated from recorded data, timestamped and evidence-linked. The reporting model
covers:

- new and qualified clients;
- customer conversations and outcomes;
- active, completed and overdue websites;
- pending and overdue projects and gates;
- revenue, invoices and verified payments;
- bugs, incidents and repair status;
- agent performance, failures, retries and escalations;
- payment authorizations pending or executed;
- policy exceptions and blocked actions;
- next priorities and upcoming work.

Estimates are labelled as estimates. A report must link to the underlying records. The owner can
pause an agent, revoke a mandate or request evidence for any reported item.

## 12. Hard prohibitions

No agent may:

- execute, authorize or reverse a payment;
- sign or accept a contract, legal term or data-processing agreement;
- change business bank, payout, registrar or account-ownership details;
- file tax or regulatory documents;
- fabricate a client, testimonial, result, metric or credential;
- bypass independent QA, security review, rate limits or data scope;
- edit its own permissions, budgets or policy;
- hide a failure, incident or escalation;
- publish a legal, financial or reputational commitment outside policy;
- access another customer's data or internal secrets.

## 13. Unresolved decisions

| ID | Question | Owner | Needed by |
|---|---|---|---|
| AOP1 | Exact payment authorization thresholds and dual-control rules | Owner + guardian/legal | Phase 5 |
| AOP2 | Communication policy by channel, audience and region | Owner + legal | Phase 6 |
| AOP3 | Which proposals may send without owner review vs escalate | Owner | Phase 6 |
| AOP4 | Guardian oversight scope and legal-capacity process | Owner + guardian/legal | Phase 2 |
| AOP5 | Autonomous deployment risk tiers and notification rules | Owner + Engineering | Phase 2 |
| AOP6 | Incident severity-to-escalation matrix | Owner + Security | Phase 7 |
| AOP7 | Agent mandate review cadence and revocation process | Owner | Phase 7 |
| AOP8 | Report recipients, confidentiality and retention | Owner | Phase 2 |
| AOP9 | Budget caps per agent and provider | Owner | Phase 7 |
| AOP10 | Customer-facing incident status wording and channel | Owner + Support | Phase 7 |

## 14. Acceptance criteria

- [ ] Every agent action maps to an authority class and a policy version.
- [ ] Routine actions execute without per-task owner approval.
- [ ] Payment actions cannot execute without a valid, bound, single-use authorization.
- [ ] Legal/account actions are impossible from the agent runtime.
- [ ] Escalations are recorded, routed and resolved with evidence.
- [ ] Independent QA can block production and cannot be bypassed by the builder.
- [ ] Every send, deploy, authorization and escalation is audited.
- [ ] Reports reconcile with database and payment records.
- [ ] No fabricated proof or unauthorized financial transaction is possible.
- [ ] Owner/guardian override and kill switch are tested.
