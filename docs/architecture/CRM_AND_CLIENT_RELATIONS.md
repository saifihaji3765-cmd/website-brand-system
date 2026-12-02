# CRM and Client Relations

| Field | Value |
|---|---|
| Document ID | ARCH-07 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Operating model | Policy-bounded autonomous CRM and outreach; payment authorization is the only routine owner gate |
| Scope | Leads, qualification, outreach, discovery, proposals, contracts, invoices, onboarding, communication, escalation |
| Email / payments / e-signature | **MISSING** — no providers configured |

> Specialist agents research, qualify, maintain the CRM, converse and send approved-template
> communications autonomously inside policy. Contracts, payments and account-ownership actions
> remain human/legal decisions; payment authorization is the only routine owner gate.

---

## 1. Principles

1. **Fit before volume.** A smaller list of genuinely suitable businesses beats mass outreach.
2. **Evidence before contact.** Every personalised claim links to a source and date.
3. **Consent and law before convenience.** Jurisdiction-specific marketing rules apply.
4. **One source of truth.** Lead, conversation, proposal, project and invoice states live in the
   database, not in scattered documents.
5. **Policy-bounded external action.** Routine messages and standard proposals execute inside the
   communication and commercial policies. Contracts, payments and non-standard commitments remain
   restricted human/legal decisions.
6. **No dark patterns.** No fake deadlines, false familiarity, hidden fees or pressure tactics.
7. **Data minimisation.** Business context only; no unnecessary personal profiling.
8. **Traceability.** Who or which agent changed what, when, why, with which policy version and
   authorization.

## 2. Pipeline

### 2.1 Lead pipeline

| Stage | Entry condition | Exit condition | Owner |
|---|---|---|---|
| New | Record created from inbound, referral or research | Basic fit check | System/A06 |
| Researching | Candidate accepted for review | Audit/evidence collected | A03/A05 |
| Qualified | Score ≥ threshold, no disqualifier | Communication policy check passes or nurture | A06 |
| Contacted | Policy-compliant message sent | Reply, bounce or opt-out | A07 |
| Conversation | Genuine two-way contact | Discovery booked or closed | A07/A10 |
| Discovery | Call/meeting completed | Brief/requirements captured | A10 |
| Proposal | Brief approved | Proposal verified and sent (or escalated) | A08 |
| Negotiation | Proposal under discussion | Won/lost/expired | Human |
| Won | Acceptance + contract path started | Project created | Human |
| Lost | Declined, out of scope, no fit | Archived with reason | Human |
| Nurture | Not now, but potentially later | Re-engaged or expired | Human |
| Disqualified | No fit, prohibited request or no lawful basis | Suppressed/archived | Human |

### 2.2 Project lifecycle (after Won)

Onboarding → Active → Awaiting client → Awaiting studio → QA → Awaiting approval → Launch →
Support → Delivered → Advocate/Closed.

Project status is visible to the customer in a simplified form; internal sub-states are not
exposed.

## 3. Lead sources and consent

| Source | Lawful basis (to confirm) | Required record |
|---|---|---|
| Inbound form | Consent/legitimate interest per jurisdiction | Timestamp, form version, consent text |
| Referral | Relationship context; consent to contact | Referrer, permission note |
| Public business research | Legitimate interest assessment | Source URL, date, relevance |
| Existing client | Contract/relationship | Project link, opt-out status |
| Event/network | Context of meeting | Date, notes, follow-up permission |
| Partner | Partner agreement | Partner, scope, consent |

Suppression list: email, domain, person, reason, date. Suppression is checked before every send and
cannot be overridden by an agent. Transactional messages to active clients are separated from
marketing.

## 4. Qualification and scoring

### 4.1 Framework

| Dimension | Question | Weight (proposed) |
|---|---|---|
| Fit | Does the business match a service level, sector and scope we can deliver? | 30 |
| Need | Is there an evidence-backed website/3D need? | 30 |
| Authority/reachability | Can we reach a decision-maker or credible champion? | 20 |
| Timing | Is there a plausible trigger or timeline? | 20 |

Score 0–100. Bands (proposed): ≥70 priority; 50–69 qualified; 30–49 nurture; <30 disqualify.
A legal/ethical disqualifier overrides the score.

Negative signals: prohibited service request, unrealistic budget expectations, abusive behaviour,
request to misrepresent results, no lawful contact basis, competitor harvesting, high-risk
integration without capability.

The score must include a short explanation and the missing information that could change it.

### 4.2 Relationship to opportunity score

Opportunity score (research) measures the website improvement opportunity. Lead score measures
pursuit fit. A high opportunity with no reachable decision-maker is still a low lead score.

## 5. CRM records

| Entity | Key fields |
|---|---|
| Business | Name, domain, sector, location, size signal, notes |
| Contact | Name, role, business email/phone, preferred channel, consent status |
| Lead | Source, service interest, score, confidence, stage, owner, next action, last touch |
| Activity | Type, direction, timestamp, summary, evidence link, actor |
| Audit link | Website audit, findings, opportunity score |
| Proposal | Version, scope, price, status, validity, approval |
| Contract | Version, signatories, status, document hash |
| Invoice | Number, amount, currency, status, due date, payment reference |
| Project | Level, stage, milestones, team, portal access |
| Consent | Purpose, text version, timestamp, source, withdrawal |
| Suppression | Identifier, reason, scope, date |

No card numbers, passwords or identity documents are stored in CRM records.

## 6. Activity timeline

Every interaction writes an append-only activity:

- inbound/outbound email (subject, summary, message id, no full sensitive body in logs);
- call notes (with consent for recording, if any);
- meeting notes and next actions;
- proposal/contract/invoice events;
- portal messages and approvals;
- research and audit links;
- opt-out/complaint events.

The timeline is the basis for follow-up, handover and dispute resolution.

## 7. Outreach workflow

```
A06 qualified lead
   ↓
A07 draft (personalisation + evidence + service fit)
   ↓
Human review: truthfulness, relevance, tone, legal basis
   ↓
Approve → queue → provider send (idempotent)
   ↓
Delivery/bounce/complaint webhook
   ↓
Reply tracked → conversation or suppression
```

Statuses: `draft → policy_check → queued → sent → delivered | bounced | failed | replied | opted_out`.

Hard rules:

- No send outside the communication policy; every send records template, policy version and
  consent/suppression check.
- Editing the message after the policy check re-runs the check.
- Batch send is allowed only when each recipient and message passes the policy; no unreviewed bulk send.
- No hidden tracking pixels or link rewriting without disclosure/consent.
- Unsubscribe/opt-out must work without requiring login.
- Bounces and complaints update suppression automatically.
- Complaints, legal threats, refunds and non-standard commitments escalate to a human.

**Current status: BLOCKED** — no email provider or sending domain configured.

## 8. Email standards

- Accurate sender name, monitored reply-to, business identity.
- Subject reflects the content; no fake "Re:" or "Fwd:".
- One clear reason for contact and one low-pressure next step.
- Evidence-backed observation; no generic flattery.
- Plain-text alternative; semantic HTML; readable on mobile.
- Physical address and opt-out where required by law.
- Language and time zone appropriate to the recipient.
- No attachments unless approved and relevant.
- No misleading metrics, fake case studies or invented familiarity.
- Follow-ups stop immediately on reply, opt-out, complaint or explicit disinterest.

## 9. Follow-up policy

Proposed:

- maximum two follow-ups after the initial message;
- 5–7 business days apart;
- each follow-up adds new value or a clear close-the-loop line;
- automated sequences only inside the approved communication policy and frequency cap; no
  per-message owner approval;
- archive after the final follow-up with a reason;
- re-engage only with a new trigger and a new policy check.

## 10. Reply handling

| Reply type | Action |
|---|---|
| Interested | Book discovery; send availability; log consent |
| Question | Answer accurately; escalate technical/pricing questions |
| Not now | Move to nurture with date/reason; no pressure |
| Not interested | Suppress marketing; keep only lawful record |
| Unsubscribe | Immediate suppression; confirm where required |
| Complaint | Human response; root-cause review; no automation |
| Legal/privacy request | Escalate to owner; follow legal timeline |
| Abuse | Disengage; record; do not retaliate |

## 11. Discovery

Agenda: context, goals, current site, audience, content/assets, decision process, constraints,
timeline, budget readiness, success measures, fit check.

Outputs: discovery notes, requirement gaps, recommended service level, next step. Do not quote a
final price in discovery unless the rate card and scope are approved.

Recording requires consent; otherwise take written notes.

## 12. Requirements handoff

Discovery → requirements form/brief → clarification → approved brief. The brief and its versions
are linked to the lead and later to the project. Proposal work cannot start from an unapproved
brief.

## 13. Proposal and quotation

| Step | Owner | Gate |
|---|---|---|
| Scope draft | A08 | Brief verified |
| Technical feasibility | A12 | Architecture review |
| Price calculation | A08 | Rate card approved |
| Margin/risk review | A08/A17 | Required for discounts/non-standard terms; those escalate |
| Standard proposal verification | A17 or independent reviewer | Price, terms, validity, policy version |
| Send | A07 | Verified proposal version |
| Acceptance | Customer | Recorded with version/hash |
| Contract | Owner/legal | Separate signature step |

Proposal contents: scope, deliverables, exclusions, assumptions, revision rounds, timeline
drivers, price, payment schedule, validity, change-control process, next step.

No proposal may claim capabilities that are not verified or scoped. Standard proposals from the
approved rate card are sent autonomously; discounts and non-standard terms escalate (class B/D).

## 14. Contracts and approvals

- Contract templates require legal review (jurisdiction unresolved).
- E-signature provider is missing; until configured, use a signed PDF and record its hash,
  signatories, date and storage location.
- Contract changes create a new version; no silent edits.
- Contract terms and exceptions are owner/legal decisions; agents prepare drafts and evidence.
- The project does not start until the contract/authorization prerequisite is complete.

## 15. Invoices and payments

Until a payment provider exists:

- invoice status is tracked manually (`draft`, `sent`, `paid`, `overdue`, `void`);
- no card data is collected in the app;
- payment references are recorded, not full bank details;
- overdue follow-up is sent inside the communication policy;
- refunds/credits require owner/guardian payment authorization and an audit record;
- charging/capture requires a bound, single-use payment authorization (class B).

Automated payment links, reconciliation and tax handling are unresolved.

## 16. Onboarding

Checklist:

- [ ] Contract/approval complete.
- [ ] Deposit status recorded.
- [ ] Project created with service level and scope.
- [ ] Customer contacts and approval authority recorded.
- [ ] Portal access issued and verified.
- [ ] Kickoff scheduled.
- [ ] Content/assets checklist shared.
- [ ] Communication cadence and response expectations agreed.
- [ ] Revision/change process explained.
- [ ] Support route explained.
- [ ] Data/privacy notices acknowledged.

## 17. Project communication and escalation

- Portal messages are the primary record; email is a notification channel.
- Internal notes are separate from customer-visible messages.
- Decisions and approvals are linked to versions.
- Escalation path: project lead → owner → formal complaint process.
- Security/data incidents bypass normal support and escalate immediately.
- Customer silence at a gate pauses the timeline and is recorded.

## 18. Customer health and retention

Signals: responsiveness, approval delays, sentiment, scope creep, payment status, support volume,
delivery confidence.

Actions: proactive update, scope reset, change order, escalation, care-plan discussion. Referral
and testimonial requests happen only after delivery and satisfaction, with consent. No incentive
for fake reviews.

## 19. Data protection and deletion

- Collect business contact data only; avoid personal profiles.
- Retention: active relationship + legally required period; then delete or anonymise.
- Suppression records are retained as needed to honour opt-outs.
- Deletion requests are verified, scoped and logged; legal holds are documented.
- Exports are access-controlled and watermarked where appropriate.
- Processors (email, CRM, hosting, payments) require data-processing terms.

## 20. Reporting

| Metric | Definition |
|---|---|
| Leads by source | Count and quality |
| Qualified rate | Qualified / researched |
| Contact-to-reply rate | Replies / delivered |
| Discovery rate | Discovery held / replies |
| Proposal rate | Proposals / discoveries |
| Win rate | Won / proposals |
| Cycle time | Stage-to-stage duration |
| Pipeline value | Only when prices are approved; otherwise scope count |
| Opt-out/complaint rate | Must be monitored and investigated |
| Referral rate | Referrals / delivered projects |

Reports must distinguish measured facts from estimates.

## 21. Acceptance criteria

- [ ] Every lead has a source, consent/lawful-basis note and suppression check.
- [ ] Scoring explanation is visible and recordable, with override and reason.
- [ ] No message can send outside the communication policy; policy version is recorded.
- [ ] Unsubscribe works and updates suppression.
- [ ] Proposal prices come from the approved rate card; standard proposals are independently verified.
- [ ] Payment execution requires a bound owner/guardian authorization.
- [ ] Contract and invoice states are auditable.
- [ ] Onboarding checklist gates project start.
- [ ] Customer communication is retained in the portal.
- [ ] Deletion/opt-out requests are honoured and logged.

## 22. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| CRM1 | Build custom CRM vs adopt a managed CRM | Owner + Architecture | 5 |
| CRM2 | Email provider and domain authentication | Owner | 4 |
| CRM3 | Legal basis and outreach rules per region | Owner + legal | 6 |
| CRM4 | Scoring weights and thresholds | Owner | 6 |
| CRM5 | Contract templates and legal review | Owner + legal | 5 |
| CRM6 | E-signature provider | Owner | 5 |
| CRM7 | Payment provider and tax handling | Owner | 6 |
| CRM8 | Retention periods and legal holds | Owner + legal | 5 |
| CRM9 | Follow-up limits and cadence | Owner | 6 |
| CRM10 | CRM reporting definitions | Owner | 8 |
