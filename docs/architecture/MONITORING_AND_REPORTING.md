# Monitoring and Reporting

| Field | Value |
|---|---|
| Document ID | ARCH-14 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Scope | Site health, application errors, jobs, agents, cost, security signals, incidents, payment authorizations, business reporting |
| Operating model | Evidence-based, timestamped owner reporting; automatic incident lifecycle; payment authorization visibility |
| Current implementation | **MISSING** — no monitoring, error tracking, uptime check or dashboards exist |

> Reporting must distinguish measured facts from estimates. A dashboard that shows invented or
> stale numbers is worse than no dashboard.

---

## 1. Principles

1. **Measure what is decided on.** Every metric exists to support a decision, an alert or a
   contractual obligation. Ornamental charts are removed.
2. **No silent failure.** A failed job, tool or provider produces a visible state, not an empty
   result that looks like success.
3. **Separate signal from noise.** Alerts are actionable and owned; everything else is a
   dashboard or a digest.
4. **Facts and estimates are labelled.** Pipeline value, conversion and outcome claims state their
   basis and date.
5. **Privacy by default.** No PII in logs, event names, URLs or alert messages.
6. **Cost is observable.** AI, browser, hosting and storage spend is recorded per run and
   aggregated per period.
7. **Correlation over guesswork.** Requests, jobs, agent runs, policy decisions, payment
   authorizations, incidents and deployments share a request/trace identifier.
8. **Retention is defined.** Logs and metrics expire on a schedule; audit records follow their own
   policy.
9. **Reports are evidence-linked.** Every owner report states its timestamp, data window, source
   records and any unresolved/incomplete data; no estimate is presented as fact.
10. **Closure is verified.** The system reports verified resolution, not the absence of an alert.

## 2. Observability signals

| Signal | Purpose | Examples | Storage |
|---|---|---|---|
| Structured logs | Diagnose specific events | Request errors, job transitions, policy/authorization decisions | Log store, 30–90 days |
| Metrics | Trend and threshold detection | Request rate, latency, error rate, queue depth, cost | Metrics store |
| Traces (optional) | Follow a request across services | Intake submit → validation → storage → notification | Tracing provider (later) |
| Error tracking | Group and triage exceptions | Unhandled exceptions, failed jobs, client errors | Error tracker (missing) |
| Uptime checks | Availability from outside | HTTPS 200 on key routes, TLS expiry | External monitor (missing) |
| Business events | Operational and commercial facts | Submission created, proposal approved, ticket resolved | Database |
| Audit events | Accountability | Approvals, sends, deploys, deletions | Append-only table |
| Tool health | Capability availability | Chromium, Lighthouse, crawler, DB, storage | `tool_health` table |
| Cost records | Budget control | AI tokens, browser minutes, storage, egress | `usage_records` |

## 3. Event taxonomy

Events use a stable naming scheme: `<domain>.<object>.<action>`.

| Domain | Examples |
|---|---|
| `auth` | `auth.login.succeeded`, `auth.login.failed`, `auth.session.revoked` |
| `intake` | `intake.submission.created`, `intake.upload.rejected`, `intake.draft.resumed` |
| `crm` | `crm.lead.qualified`, `crm.outreach.policy_checked`, `crm.message.sent` |
| `project` | `project.stage.changed`, `project.revision.requested`, `project.approval.recorded` |
| `qa` | `qa.run.completed`, `qa.finding.created`, `qa.gate.blocked` |
| `deploy` | `deploy.started`, `deploy.verified`, `deploy.rolled_back` |
| `agent` | `agent.run.started`, `agent.run.failed`, `agent.handoff.created`, `agent.budget.exceeded` |
| `tool` | `tool.call.failed`, `tool.health.degraded` |
| `support` | `support.ticket.created`, `support.ticket.resolved`, `support.ticket.reopened` |
| `security` | `security.policy.blocked`, `security.scope.violation_suspected`, `security.secret.rotated`, `security.payment.unauthorized_attempt` |
| `billing` | `billing.invoice.sent`, `billing.payment.recorded`, `billing.authorization.requested/authorized/expired/invalidated` |
| `incident` | `incident.detected`, `incident.assigned`, `incident.fix.applied`, `incident.verified`, `incident.escalated`, `incident.closed`, `incident.reopened` |

Event properties: timestamp (UTC), environment, actor type, actor ID (pseudonymous where
appropriate), request/trace ID, subject type/ID, outcome, latency, cost estimate. Never include
message bodies, file contents, passwords, tokens or full email addresses in event payloads.

## 4. Service level indicators and objectives (proposed)

| SLI | Definition | SLO (proposed) | Window |
|---|---|---|---|
| Public availability | Successful HTTPS responses on key routes | 99.5% at launch | 30 days |
| API error rate | 5xx / total API requests | < 0.5% | 30 days |
| API latency | p95 server response, excluding providers | < 500 ms | 30 days |
| Intake success | Submissions accepted / started submits | > 98% | 30 days |
| Upload success | Valid uploads stored / valid attempts | > 99% | 30 days |
| Job completion | Jobs succeeding within retry budget | > 98% | 7 days |
| Queue freshness | Oldest queued job age during business hours | < 10 min | 7 days |
| Notification delivery | Accepted by provider / attempted | > 99% | 30 days |
| Backup freshness | Age of last successful backup | < 26 h | continuous |
| Agent run success | Completed within budget and policy | > 95% | 7 days |
| Chatbot groundedness | Sampled answers fully supported by citation | 100% on sample | weekly |

SLO breach triggers review, not automatic punishment. Error budget policy is set by the owner.

## 5. Health checks

| Check | Method | Interval | Failure condition |
|---|---|---|---|
| Homepage | HTTPS GET, expect 200 and expected marker | 1 min | 3 consecutive failures |
| Portal login page | HTTPS GET | 5 min | 3 consecutive failures |
| API health | `/health` with DB and storage probe | 1 min | 2 consecutive failures |
| Database | Write/read probe on a temporary table | 1 min | Any failure |
| Object storage | Put/get/delete a probe object | 5 min | 2 consecutive failures |
| Job worker | Heartbeat + queue depth | 1 min | No heartbeat 5 min |
| Email provider | Authenticated ping (when configured) | 15 min | 2 consecutive failures |
| AI provider | Minimal authenticated request (when configured) | 30 min | 1 failure; cost-aware |
| TLS certificate | Expiry check | Daily | < 21 days remaining |
| Domain/DNS | Authoritative lookup | 15 min | Mismatch or NXDOMAIN |
| Backup | Completion record | Daily | Missing or > 26 h old |
| Chromium harness | Controlled page render | Hourly | 2 consecutive failures |
| Lighthouse | Controlled audit | Daily | 2 consecutive failures |

Health checks must not create customer-visible side effects or cost spikes.

## 6. Dashboards

### 6.1 Owner dashboard (single view)

- **Payment authorizations**: pending, authorized-unused, expiring, expired, invalidated, and
  executed amounts — the only routine approval queue.
- Pipeline: new, qualified, contacted, discovery, proposal, won/lost — counts with date basis.
- Active projects with stage, gate, waiting-on and health; overdue milestones and overdue work.
- QA/security blocks and open critical/high findings.
- Site availability, error rate and Core Web Vitals summary.
- Agent runs, failures, policy blocks and escalations; agent performance and false-close rate.
- Spend month-to-date vs cap for AI, browser/research, hosting.
- Tool health and stale backups.
- Active incidents, verified vs unverified closures, and S1/S2 tickets.
- Customer conversations awaiting reply or with a policy/escalation flag.
- Revenue recorded, invoices issued/overdue, and **verified** payments vs merely claimed.

### 6.2 Site and performance dashboard

- Uptime, status codes, TTFB, p75 LCP/INP/CLS where field data exists.
- Request volume by route group (public, portal, API).
- Image/asset weight and cache hit ratio.
- 3D load success, fallback rate, time to first frame, context-loss events.
- Form submit success and validation error rate.

### 6.3 Application and job dashboard

- API latency and error rate by endpoint class.
- Queue depth, job age, retry rate, dead-letter count.
- Job failure classes and last error.
- Database connection pool, slow queries, storage growth.
- Upload validation rejections by reason (no filenames).
- Notification delivery and bounce/complaint rates.

### 6.4 Agent and cost dashboard

- Runs by agent, status, duration, tokens and cost.
- Budget usage per agent/day and global month.
- Tool-call failure rate and policy-blocked attempts, by policy version.
- Authorization/escalation wait time and escalation rate.
- Evaluation scores and regression alerts.
- Per-agent quality: policy compliance, rework rate, independent-verification failure rate, false-closure rate.
- Top cost drivers and anomalies.

### 6.5 Support dashboard

- Open tickets by severity and age.
- First response and resolution time (once policy exists).
- Reopen rate and unresolved-aging tickets.
- Chatbot containment, escalation and unknown-answer rate.
- CSAT and negative-feedback follow-ups.
- Incident-status accuracy and false-closure rate.

## 7. Alert matrix

| Alert | Condition | Severity | Notify | Runbook |
|---|---|---|---|---|
| Site down | 3 consecutive homepage failures | S1 | Owner (push/phone if configured) | Incident |
| API failing | 5xx > 5% for 5 min | S1 | Owner | Incident |
| Data probe failure | DB/storage write fails | S1 | Owner + Security if suspected | Restore |
| Suspected data leak | Scope-violation signal, anomalous access | S1 | Owner + Security | Incident |
| Backup missing | No successful backup 26 h | S2 | Owner | Backup |
| TLS expiring | < 21 days | S2 | Owner | Renew |
| Queue backed up | Oldest job > 30 min | S2 | Owner | Worker |
| Email delivery failing | Bounce/complaint spike or auth failure | S2 | Owner | Email |
| Agent budget breach | Run or daily cap exceeded | S2 | Owner | Cost |
| Agent failure spike | Failure rate > 10% over 30 min | S3 | Owner | Agents |
| Unauthorized payment attempt | Agent/policy path attempts charge/capture/refund without a valid bound authorization | S1 | Owner + Security | Incident |
| Payment authorization misuse | Expired/reused/hash-mismatched authorization detected | S1 | Owner + Security | Incident |
| Payment authorization aging | Authorized but unused past its intended window | S3 | Owner | Payments |
| Incident verification failed | Fix not verified, or verifier is the author | S2 | Owner + QA | Incident |
| Incident stale | Open S1/S2 with no status update past policy window | S2 | Owner + Incident owner | Incident |
| Overdue work | Milestone/invoice/ticket past due date | S3 | Owner | Operations |
| Chatbot groundedness failure | Sample check fails | S2 | Owner + QA | Chatbot |
| Performance regression | LCP p75 > budget for 24 h | S3 | Owner | Performance |
| Cost anomaly | Spend > 120% of expected daily | S2 | Owner | Cost |
| Tool health degraded | Chromium/Lighthouse failing | S3 | Owner | Tools |
| Authorization aging (customer/legal) | Customer/legal decision pending > configured window | S3 | Owner | Escalations |
| Security exception expiring | < 7 days | S3 | Owner + Security | Exceptions |

Alert routing, quiet hours and escalation contacts are **unresolved** until the support policy is
approved. An alert without an owner is not enabled.

## 8. Logging standards

- JSON structure with consistent field names.
- UTC ISO-8601 timestamps.
- Request ID propagated from edge to job to agent run.
- Log levels: `debug` (dev only), `info`, `warn`, `error`, `fatal`.
- Redaction at write time for secrets, tokens, cookies, authorization headers, payment data and
  unnecessary PII.
- No stack traces or internals in customer-facing responses.
- Client-side errors are sampled and scrubbed; no session replay without consent.
- Retention: application logs 30–90 days; audit events 24 months (proposal); security incidents
  per legal requirement.

## 9. Cost monitoring

| Cost class | Unit | Cap mechanism |
|---|---|---|
| AI tokens | Per run, agent/day, month | Budget records, hard stop, alert at 70/90/100% |
| Browser/research | Minutes, pages, jobs | Per-run cap, daily cap, concurrency 1 |
| Hosting/compute | Plan + usage | Plan alerts, spend review |
| Storage/egress | GB stored/transferred | Lifecycle rules, 3D asset budget |
| Email | Sends | Rate limits, suppression |
| Third-party APIs | Calls | Allowlist, quotas |

Every paid call records: provider, model/tool, units, estimated cost, subject type/ID, timestamp.
Cost reports separate **actual billed** from **estimated** and state which is which.

## 10. Reporting cadence

Reports are produced autonomously (class A) from recorded data and delivered to the owner; the
owner does not approve their generation, only decisions that follow from them. Every report carries
a generation timestamp, data window, source counts and links to evidence.

| Report | Frequency | Audience | Contents |
|---|---|---|---|
| Operations digest | Daily | Owner | Availability, errors, queue, backups, **payment authorizations waiting**, open S1/S2 incidents, overdue work |
| Weekly business review | Weekly | Owner | Clients, conversations, pipeline movement, outreach performance, projects and gates, QA/security, incidents, spend, agent performance, next priorities |
| Monthly review | Monthly | Owner | SLOs, cost vs budget, agent quality, support metrics, revenue/invoices/verified payments, risks, decisions needed |
| Quarterly review | Quarterly | Owner + advisors | Strategy, architecture decisions, retention/compliance, tooling, capacity, autonomy mandate review |
| Project report | At gates | Client | Progress, decisions, risks, next steps, pending client actions |
| Incident report | Per incident | Owner (+ affected parties as required) | Timeline, impact, cause, controlled fix, independent verification, prevention, customer communications |
| Delivery report | Per project | Client | Outcomes vs agreed measures, known limitations, support handover |

### 10.1 Owner report contract (required content)

The owner report must state, factually and with timestamps:

1. **Clients and leads**: new, active, at-risk, waiting on the business or waiting on the customer.
2. **Conversations**: inbound/outbound volume, unanswered or flagged conversations, escalations.
3. **Projects**: stage, gate, health, next milestone, blocked items and overdue work.
4. **Money**: invoices issued, overdue amounts, payments **verified by the provider/reconciliation**,
   payment authorizations pending, refunds/credits, and any discrepancy between claimed and verified.
5. **Bugs and incidents**: open by severity, age, assignment, verification state, failed fixes and
   repeated root causes.
6. **Agent performance**: completed tasks, policy blocks, escalations, rework, independent-verification
   failures, cost vs cap and any incident attributed to an agent.
7. **Next priorities**: the next actions, their owner (agent or human), due date and dependencies.
8. **Restricted items**: payment authorizations, legal/account matters and escalations requiring the
   owner/guardian.

Missing, stale or conflicting data is disclosed as such. A report never fills a gap with an
estimate presented as fact.

## 11. Business reporting definitions

| Metric | Definition | Caveat |
|---|---|---|
| New leads | Leads created in period | Distinguish inbound/research/referral |
| Qualified leads | Score above threshold with no disqualifier | Scoring is a judgement, not truth |
| Outreach sent | Messages delivered in period | Requires email provider |
| Reply rate | Replies / delivered | Excludes bounces; small samples are noisy |
| Discovery rate | Discoveries held / replies | Not a quality measure by itself |
| Proposal rate | Proposals sent / discoveries | Proposal requires a verified brief and approved pricing |
| Win rate | Won / proposals decided | Exclude still-open proposals |
| Cycle time | Median days stage-to-stage | State the stages measured |
| Project margin | Approved price − recorded cost | Only when cost data is complete |
| On-time gate rate | Gates passed by planned date / total | Planned dates must exist |
| QA first-pass rate | Releases with no S1/S2 / releases | Independent QA only |
| Defect escape rate | Post-release defects / total defects | Requires consistent severity |
| Support resolution | Independently verified + customer-confirmed resolutions / tickets | Agent closure alone does not count |
| Reopen rate | Reopened / resolved | Measures resolution quality |
| False-closure rate | Closures later found unresolved / closures | Detects autonomy failure |
| Verified revenue | Payments reconciled to provider records in period | Distinct from invoiced or claimed |
| Authorization leakage | Executed payments without a valid authorization / executed payments | Must be zero |
| Referral rate | Referrals / delivered projects | Consent-based only |

No metric is published publicly without evidence and claim review. No metric is presented as a
guarantee of future results.

## 12. Data quality controls

- Metric definitions live in one place (this document + query layer), not per dashboard.
- Dashboards show "last updated" and data source.
- Nulls and missing periods are shown, not interpolated silently.
- Test/synthetic data is excluded or clearly marked.
- A weekly check compares dashboard totals with database counts for key metrics.
- Superseded reports are archived, not overwritten.

## 13. Security and privacy monitoring

- Failed login and rate-limit spikes.
- Policy-blocked tool calls and escalation denials.
- Access to sensitive records by staff/agents.
- Secret-scanning findings.
- Dependency vulnerability findings.
- Unusual data export or download volume.
- Webhook signature failures.
- Prompt-injection or exfiltration attempts detected by output filters.
- Payment attempts without a valid authorization.
- Incident closures whose verifier is the fix author.

These signals feed the incident process in `SECURITY_AND_APPROVALS.md` §17. They are not sent to
third-party analytics.

### 13.1 Automatic incident lifecycle

Monitoring creates and drives the incident record automatically:

1. **Detect** — signal, threshold breach, customer report or provider notice creates an incident
   with severity, scope and evidence.
2. **Record** — append-only event; customer impact and customer-safe summary drafted.
3. **Assign** — the responsible specialist and, for high severity, a human/guardian alert.
4. **Diagnose** — root cause investigation with evidence; no speculative cause published.
5. **Fix** — controlled repair under the deployment policy, with rollback.
6. **Verify** — tests plus a verifier independent of the fix author.
7. **Close** — only on verified success; otherwise keep open and escalate with the blocker.
8. **Report** — customer-safe status, then a post-incident review and prevention task.

The dashboard must distinguish **detected**, **mitigated**, **verified resolved** and **closed**.
Closure never changes because an alert stopped firing.

## 14. Implementation plan (Phase 1+)

| Step | Deliverable | Phase |
|---|---|---|
| 1 | Structured logger + request IDs + redaction | 1 |
| 2 | Health endpoints and DB/storage probes | 1 |
| 3 | `usage_records`, `tool_health`, `jobs` visibility | 1 |
| 4 | Owner dashboard v1 (payment authorizations, projects, incidents, queue, spend) | 2 |
| 5 | External uptime + TLS checks | 2 |
| 6 | Error tracking with PII scrubbing | 2 |
| 7 | Site performance/Core Web Vitals collection | 2 |
| 8 | Agent run, policy, action and cost dashboards | 7 |
| 9 | Support/chatbot metrics and incident-status accuracy | 7 |
| 10 | Automatic incident lifecycle and verified-closure reporting | 8 |
| 11 | Factual owner report generator and evidence links | 8 |
| 12 | SLO review and alert tuning | 8 |

Monitoring is built with the system, not bolted on after launch.

## 15. Acceptance criteria

- [ ] Every alert has an owner, threshold, runbook and notification route.
- [ ] Health checks cover site, API, database, storage, worker, TLS, backup and browser harness.
- [ ] Logs are structured, correlated and redacted.
- [ ] Cost is recorded per run and aggregated against caps.
- [ ] The owner dashboard shows payment authorizations, pipeline, projects, overdue work, QA blocks,
      spend, incidents and agent performance.
- [ ] Owner reports state timestamp, data window, sources and disclosed gaps.
- [ ] Revenue is reported only when reconciled to verified payments.
- [ ] Incidents are assigned and tracked through independent verification before closure.
- [ ] False-closure and authorization-leakage metrics exist and are zero-tolerance alerts.
- [ ] Business metrics have written definitions and label estimates.
- [ ] No PII appears in analytics or alert payloads.
- [ ] Reporting cadence and audiences are agreed.
- [ ] A failed component produces a visible degraded state.
- [ ] Monitoring data retention is defined and enforced.

## 16. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| M1 | Monitoring/error-tracking/uptime vendors | Owner | 2 |
| M2 | Alert channels, quiet hours and escalation contacts | Owner | 2 |
| M3 | SLO targets and error-budget policy | Owner | 2 |
| M4 | Log/metric retention periods | Owner + legal | 3 |
| M5 | Whether field Core Web Vitals collection is used (privacy impact) | Owner | 2 |
| M6 | Cost cap values per provider | Owner | 2 |
| M7 | Report recipients and confidentiality | Owner | 2 |
| M8 | Incident notification obligations | Owner + legal | 5 |
| M9 | Owner report format, delivery channel and evidence-link retention | Owner | 8 |
| M10 | Incident severity-to-escalation and customer-status cadence | Owner + Security + Support | 7 |
| M11 | Agent-performance thresholds and autonomy-review trigger | Owner + QA | 7 |
| M12 | Verified-payment reconciliation source of truth | Owner + Finance | 5 |
| M9 | Dashboard access roles | Owner | 5 |
| M10 | Whether client-facing project reports are automated | Owner | 6 |
