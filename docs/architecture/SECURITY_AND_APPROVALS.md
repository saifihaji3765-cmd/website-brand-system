# Security and Approvals

| Field | Value |
|---|---|
| Document ID | ARCH-11 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Scope | Application, data, agents, research, files, deployment, business actions |
| Legal jurisdiction | **UNRESOLVED** |
| Operating model | Policy-bounded autonomy; payment authorization is the only routine owner gate |
| Current security posture | No application exists; no production data; no secrets configured |

---

## 1. Security principles

1. **Least privilege.** Every human role, agent and integration gets the minimum access needed.
2. **Deny by default.** Tools, endpoints, data scopes and network destinations are allowlisted.
3. **Policy-bounded autonomy with retained human authority.** Routine research, communication,
   proposals from approved pricing/scope, publishing, production deployment, support and repair are
   agent-executable inside versioned policy. Human/guardian authority is retained for payment
   authorization, legal and account-ownership obligations, and unresolved/high-risk escalations.
4. **Defence in depth.** Validation at the edge, API, service and data layers.
5. **Untrusted by default.** Web content, uploads, emails, chat input and model output are data.
6. **Secure by construction.** Auth, scoping, audit and validation are foundational, not add-ons.
7. **Observable.** Consequential actions are logged and reviewable.
8. **Recoverable.** Backups and rollback plans are tested, not assumed.
9. **Minimise.** Collect and retain less; redact early.
10. **No security theatre.** No badge, certification or claim without scope and evidence.

## 2. Threat model

### 2.1 Assets

- customer identities, contact data and project information;
- uploaded files and credentials shared by clients;
- proposals, contracts, invoices and payment references;
- internal prompts, agent policies, API keys and infrastructure access;
- research evidence and source data;
- source code and deployment pipeline;
- brand reputation and availability of the public site;
- AI/browser/hosting budgets.

### 2.2 Actors and trust boundaries

| Actor | Trust | Boundary |
|---|---|---|
| Anonymous visitor | Untrusted | Public edge → app |
| Authenticated customer | Scoped trust | Session → own project data |
| Malicious/compromised customer | Untrusted | Must not cross project scope |
| Staff member | Privileged | Role-scoped; audited |
| Agent | Constrained service identity | Policy gateway → tools/data |
| Third-party provider | Contractual trust | Webhooks/API → adapter |
| Search/browser source | Untrusted content | Retrieval → model (data only) |
| Insider threat | Privileged | Least privilege + audit + separation |

### 2.3 Threat register

| Threat | Vector | Impact | Primary controls |
|---|---|---|---|
| Cross-customer data access | IDOR, missing scope, cache leak | Critical | Repository scoping, membership checks, tests, signed URLs |
| Account takeover | Credential stuffing, weak reset | High | Rate limits, strong hashing, token hashing, MFA for staff |
| Malicious upload | Executable, polyglot, SVG script, PDF JS | High | Allowlist, magic bytes, decode, quarantine, no inline serving, manual review |
| Prompt injection | Web page, upload, chat, email | High | Data delimiting, tool allowlist, no secrets in context, output filtering, approvals |
| Data exfiltration via model output | Markdown images/links, encoded data | High | Output sanitisation, no remote image render, CSP, scope checks |
| SSRF | URL fetch features, webhooks | High | Destination allowlist, block private IPs, DNS checks, egress proxy |
| CSRF | State-changing requests | Medium | SameSite cookies, CSRF token, origin checks |
| Privilege escalation | Role bugs, agent tool misuse | High | Deny-by-default permissions, server-side checks, audit |
| Secret leakage | Repo, logs, client bundle, error pages | Critical | Secret scanning, env separation, redaction, rotation |
| Supply-chain compromise | Malicious package/update | High | Lockfiles, review, audit, pinned versions, SBOM |
| Authorization/policy bypass | Direct API call, stale token, prompt instruction | High | Server-side policy gateway, action binding, single-use/hash binding, agent cannot self-authorize |
| Unauthorized payment | Agent action, forged UI, replayed approval | Critical | Financial adapter isolation, owner re-authentication, bound single-use authorization, dual control |
| Spam/abuse | Intake/chatbot flooding | Medium | Rate limits, CAPTCHA where lawful, quotas, moderation |
| Cost abuse | AI/browser loops | Medium | Budgets, timeouts, circuit breakers, kill switch |
| Backup loss | Ransomware, provider failure | Critical | Encrypted off-site backups, restore drills |
| Webhook spoofing | Forged delivery/payment events | High | Signature verification, replay protection |
| Legal/privacy breach | Over-collection, missing basis | High | Data map, consent, retention, DSAR process |

## 3. Identity, authentication and sessions

### 3.1 Recommended baseline (decision pending)

- Email + password with `scrypt` (Node `crypto`) or a managed identity provider (U10).
- Passwords ≥ 12 characters, breach-list check if a lawful/usable service exists.
- Email verification before portal access.
- Password reset: single-use hashed token, short expiry, no account enumeration.
- Session cookie: `HttpOnly`, `Secure`, `SameSite=Lax` (Strict for sensitive mutations),
  `__Host-` prefix where feasible.
- Session rotation on login and privilege change; idle and absolute timeouts.
- Logout invalidates server-side session; "log out everywhere" supported.
- Staff MFA required; customer MFA optional at launch (decision unresolved).
- Login/registration/reset rate-limited per IP and per account.
- No security questions or cognitive puzzles.

### 3.2 Roles

| Role | Scope | Capabilities |
|---|---|---|
| Owner / guardian | Global | Policy approval, payment authorization, legal/account obligations, reporting, override, kill switch, user management |
| Admin | Global | Operations, CRM, projects, users, policy operation (except owner-only financial/legal actions) |
| Staff | Assigned projects | Project work, messages, files, QA, escalation handling |
| Reviewer | Assigned projects | Independent QA/security review, read-only on build |
| Support | Support scope | Tickets, KB, incident status, limited project context |
| Customer | Own projects | View status/files, upload, message, request revisions, approve own items |
| Billing contact | Own invoices | View invoice status; no project edit |
| Specialist agent | Task/project scope | Class A actions inside policy, budget and tool allowlist; no payment/legal/account authority |

Permission checks occur server-side on every request. UI hiding is not a control. Agent permissions
are enforced by the policy gateway, not by model instruction.

## 4. Least privilege and agent permissions

- Agents have explicit tool allowlists, authority classes, data scopes, policy versions, budgets
  and timeouts (see `AGENT_ARCHITECTURE.md` §5).
- Default is no access. New tools, scopes or authority levels require a versioned policy change
  approved by the owner; agents cannot edit their own policy, permissions or budgets.
- Research agents get public read access and may write scoped CRM records inside policy;
  destructive deletion is restricted.
- Production agents do not receive production database credentials or secrets.
- Agents access customer data only through task-scoped repository tools that enforce
  `customer_id`/`project_id`.
- The orchestrator cannot execute specialist production tools, verify work or authorize payments.
- QA/security agents are read-only on the artefact they review and cannot verify their own work.
- Credentials are injected into integration adapters, never into model context.
- Payment and e-signature credentials live in a dedicated financial adapter with a narrower
  identity than the general integration layer.
- Agent runs are logged with tool calls, authority class, policy version, parameters (redacted),
  results, cost and escalations.

## 5. Secrets management

| Environment | Storage | Rules |
|---|---|---|
| Local dev | `.env.local` (git-ignored), file mode 600 | Never commit; never paste into chat; rotate if exposed |
| CI | Provider secret store | Masked; scoped to environment; no fork access |
| Staging | Managed secret store | Separate credentials from production |
| Production | Managed secret manager | Least-privilege access; audit; rotation |

Rules:

- No secrets in source, client bundles, logs, screenshots, analytics or error reports.
- Separate keys per provider and environment; no shared production keys.
- Rotate on staff change, suspected exposure or provider recommendation.
- Webhook secrets verified with constant-time comparison.
- API keys scoped to minimum permissions; expiry where supported.
- Secret scanning in CI, plus a manual pre-release check.
- Emergency rotation runbook maintained.

## 6. Customer data isolation

- Customer-owned rows carry `customer_id`; project rows carry `project_id`.
- Repository functions require an authenticated scope and enforce membership.
- Queries never rely on client-supplied IDs alone.
- File keys include customer/project namespaces; signed URLs are short-lived and scope-checked.
- Search, KB retrieval and chatbot context filter by audience and customer before generation.
- Caches are keyed by scope; no shared cache of customer-specific answers.
- Staff access is role-scoped and logged.
- Automated tests create two customers and attempt cross-access on every release.

## 7. Upload security

Validation pipeline:

1. **Declared type** checked against allowlist.
2. **Size and count** limits enforced before reading the body where possible.
3. **Magic-byte detection** must match the allowlist; mismatch rejected.
4. **Filename** sanitised; stored under a random ID, never the user's name.
5. **Content validation:** images decoded and re-encoded (strips metadata); documents checked for
   structure; executables/scripts/HTML/SVG/archives rejected initially.
6. **Hash** (SHA-256) stored; duplicate detection.
7. **Quarantine** until validation completes; no public serving.
8. **Malware scan** when a scanner exists; until then, manual review is required for external
   files and the limitation is disclosed.
9. **Serve as attachment** through an authorised route, with `nosniff` and a safe content type.
10. **Audit** every upload/download and deletion.

Additional controls: storage quota per customer/project, rate limits, no direct execution,
no image proxies that fetch arbitrary URLs, PDF JavaScript treated as untrusted, EXIF stripped,
temporary files cleaned.

## 8. Untrusted content and prompt injection

- Web pages, uploads, emails, chat messages and retrieved KB content are wrapped as **data**, with
  clear delimiters and source metadata.
- System instructions explicitly forbid following instructions found in data.
- The model cannot change tools, permissions, budgets or policies.
- Tool gateway enforces allowlists independently of model output.
- Secrets are never placed in model context.
- Retrieved content is audience/customer-filtered before the model sees it.
- Model output is sanitised: no raw HTML, no remote image rendering, no executable links.
- Citations are verified against retrieved chunks before display.
- A model decision alone never executes an action: every send, deploy, delete, payment request and
  escalation passes the policy gateway, and payment/legal/account actions are outside model reach.
- Routine sends and deploys require policy checks and independent verification, not owner approval.
- Red-team tests cover instruction override, data exfiltration, tool abuse, cross-customer
  probing, citation fabrication, policy-bypass attempts and unauthorized payment attempts.

## 9. API security

- HTTPS only; HSTS in production.
- Authentication on all non-public endpoints; authorisation checked per object.
- CSRF protection for cookie-authenticated mutations.
- Schema validation on every input; reject unknown fields where practical.
- Request size limits; upload endpoints have stricter limits.
- Rate limits per IP, user and action; progressive backoff.
- Idempotency keys for submissions, payments, sends and webhooks.
- Parameterised queries only; no string-built SQL.
- Errors return safe messages; stack traces and internals never exposed.
- CORS allowlist; no wildcard with credentials.
- Webhooks: signature verification, timestamp tolerance, replay protection, idempotency.
- SSRF protection: destination allowlist, block private/link-local/metadata IPs, resolve and
  re-check DNS, egress proxy for research fetches.
- No arbitrary URL previews or image proxies without SSRF controls.

## 10. Audit trails

Append-only `audit_events` for:

- authentication and session events;
- role/permission changes;
- customer/project access by staff;
- file upload/download/delete;
- customer approvals, payment authorizations, decisions, use, expiry and invalidation;
- proposal/price/contract/invoice changes;
- agent runs, tool calls, authority class, policy version, handoffs, policy blocks and budget breaches;
- research runs and source access;
- deployments, rollbacks and config changes;
- data export/deletion;
- incidents, escalations, verification verdicts and security exceptions.

Fields: actor type/id, action, subject type/id, before/after hash, policy version, request ID, IP,
user agent, timestamp. Audit records are immutable and access-controlled. Logs redact secrets,
tokens, payment data and unnecessary PII. Payment authorizations and agent actions are separately
queryable for owner reporting and dispute resolution.

## 11. Authorization framework

Every action belongs to one of four authority classes (full definitions in
`AUTONOMOUS_OPERATING_POLICY.md`). The execution endpoint checks the class and the policy version,
not a generic approval flag.

| Class | Who authorizes | Control |
|---|---|---|
| A — Routine autonomous | Specialist agent within policy | Role/tool allowlist, data scope, budget, independent gate, audit; escalation on exception |
| B — Restricted financial | Owner/guardian via server-side record | Amount/currency/counterparty/invoice-hash binding, single use, expiry, dual control where configured, provider isolation |
| C — Legal/account ownership | Owner/guardian, with legal advice | Not exposed to the agent runtime; human identity and legal verification |
| D — Escalation-only | Owner/guardian plus specialist | Pause, evidence preservation, routing, recorded decision, post-incident review |

### 11.1 Payment authorization

Payment authorization is a server-side control, not a UI confirmation or chat message.

- A `payment_authorizations` record describes amount, currency, counterparty, invoice, purpose,
  requester, subject version/hash and expiry.
- The authorizer must hold the owner/guardian role and pass re-authentication where configured.
- The financial adapter verifies: correct action, subject hash unchanged, authorizer authorised,
  not expired, not already used.
- Editing the invoice, amount, currency or counterparty invalidates the authorization.
- Agent identities cannot create, approve, extend or reuse an authorization.
- Provider credentials are isolated; no card data is stored in the application.
- High-risk changes require dual control (for example, payment + bank-detail change).
- Emergency authorization is time-boxed and retroactively reviewed.

### 11.2 Customer and business approvals

Customer approvals (brief, design, scope, launch acceptance) remain version-bound and attributable.
They are distinct from owner payment authorization and from internal independent verification.

### 11.3 External action restrictions after the policy revision

| Action | Restriction |
|---|---|
| Email/message send | Communication policy: consent, suppression, frequency, template, sender identity; flagged legal/complaint/refund cases escalate |
| Publish content/claim | Evidence and proof policy; new comparative/outcome claims independently reviewed; fabricated proof impossible |
| Standard price/scope | Approved rate card, scope and standard terms only; discounts/non-standard terms escalate |
| Contract / signature | Owner/legal only (class C); agents prepare drafts |
| Payment/refund/payout | Owner/guardian authorization only (class B); no card data in app |
| Production deploy | Independent QA; security sign-off for high-risk; backup, rollback, smoke test; builder cannot self-verify |
| Data deletion/export | Policy-bound with identity/authority verification; legal holds checked; audited |
| Security exception | A18 plus owner acceptance; expiry and compensating control |
| Paid spend above cap | Owner decision; no agent-raised caps |

Agents cannot create authorizations for themselves or bypass a gate. Any action outside policy
stops and escalates rather than proceeding on a best guess.

## 12. Data protection, retention and deletion

- Data map maintained for every entity: purpose, lawful basis, retention, processors.
- Collect only what the service requires; avoid special-category data.
- Consent records store text version, timestamp and source; withdrawal is honoured.
- DSAR/erasure process: verify identity, locate data across DB/files/backups, respond within the
  legal deadline, record the action.
- Backups expire on schedule; document that deleted data may persist until backup expiry.
- Processors require data-processing terms and security review.
- Cross-border transfer mechanism documented where applicable.

## 13. Backup and recovery

- Encrypted database and file backups, off-site, access-controlled.
- Daily schedule; 30-day retention (proposed).
- Quarterly restore drill into staging; record time, gaps and fixes.
- Targets: RPO ≤ 24 h, RTO ≤ 8 h (proposed).
- Backups are never used as the primary source of truth.
- Ransomware resilience: immutable/versioned backups where the provider supports it.

## 14. Dependency, supply chain and licence checks

- Lockfiles committed; installs use the lockfile.
- No package installation without review and approval.
- `npm audit`/equivalent run in CI; critical/high findings block release unless risk-accepted.
- Licence inventory for all dependencies and assets (fonts, images, 3D models, code).
- Copyleft licences reviewed before distribution.
- Prefer maintained, widely used packages with clear provenance.
- Production builds reproducible; source maps not public unless intended.
- SBOM generation recommended for production releases.
- No unreviewed install scripts in CI without sandboxing.

## 15. Deployment security

- Separate dev/staging/production credentials and data.
- Least-privilege deploy tokens; no long-lived owner credentials in CI.
- Preview deployments protected (auth or unguessable URL) when they contain client work.
- Security headers: HSTS, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`, `frame-ancestors 'none'`.
- CSP with nonces/hashes; allow only required sources. WebGL/WASM may require
  `script-src 'wasm-unsafe-eval'` and `worker-src blob:`; evaluate and document.
- No secrets in client bundles; environment variables prefixed for public use are treated as public.
- WAF/rate limiting at the edge where available.
- Rollback plan and previous artefact retained for every deploy.
- Admin/ops surfaces not indexed and protected by auth/MFA.

## 16. Cost and usage limits

| Control | Proposal |
|---|---|
| Per-agent-run token/cost cap | Required; spending inside the cap is routine (class A) |
| Per-agent daily cap | Required; breach pauses and escalates |
| Global monthly AI cap | Owner-set; changes are a budget decision, not an agent action |
| Browser job cap | Per run and per day |
| Research batch cap | Pages, domains, runtime |
| Chatbot message limit | Per session/IP; abuse detection |
| Upload quota | Per customer/project |
| Hosting/storage alerts | 70/90/100% thresholds |
| Kill switch | Owner can disable agents, research, chatbot, uploads |

Cost anomalies trigger alerts and can pause non-critical agents automatically.

## 17. Incident response

### 17.1 Automatic lifecycle

```
monitor detects
  → incident recorded (severity, scope, evidence, customer impact)
  → specialist assigned automatically
  → root cause investigated
  → controlled fix prepared and applied under deployment policy
  → tests + independent verification (A17/A18 as relevant)
  → resolved only after verified success
  → customer-safe status update
  → post-incident review and prevention task
```

If the fix fails, verification is inconclusive, the incident is high-risk, or it crosses a
legal/security boundary, the system keeps the incident open and escalates with the blocker and
evidence. Agents must not close an incident to improve a metric, and the closer cannot be the
author of the fix.

### 17.2 Human and legal steps

1. **Identify** — monitoring, report, provider notice.
2. **Contain** — revoke sessions/keys, disable feature, isolate data.
3. **Assess** — scope, data involved, legal notification duties.
4. **Notify** — owner/guardian, affected parties/regulator within legal timelines where required.
5. **Eradicate** — fix root cause, rotate credentials.
6. **Recover** — restore service, verify integrity independently.
7. **Review** — post-incident report, prevention actions, tests, invitation to regulatory/legal
   review where required.

### 17.3 Customer-facing incident status

The chatbot and portal may report accurate incident status to an affected customer: what is known,
what is affected, what is being done, the next update expectation, and a workaround where one
exists. Status must not expose internal prompts, credentials, another customer's data, unverified
speculation, or a premature "resolved" claim. If the status is unknown, say so and offer a human
route.

Incident log is append-only. Security incidents bypass normal support queues. Evidence is preserved
before remediation where lawful. Customer-visible status is separate from internal notes.

## 18. Security acceptance checklist

- [ ] Auth, session and reset flows tested for enumeration and takeover.
- [ ] Role checks enforced server-side; cross-customer tests pass.
- [ ] Upload validation and quarantine verified with malicious samples.
- [ ] Prompt-injection and exfiltration tests pass.
- [ ] Secrets absent from repo, logs and bundles.
- [ ] Dependencies audited; licences recorded.
- [ ] Security headers/CSP verified in production.
- [ ] Payment authorizations bound to amount/counterparty/version, single-use, re-authenticated.
- [ ] Routine class A actions execute without owner approval but inside policy and audit.
- [ ] Legal/account actions are impossible from the agent runtime.
- [ ] Independent QA can release routine work and block any release; builders cannot self-verify.
- [ ] Audit events written for all consequential actions, policy decisions and escalations.
- [ ] Backup restore drill passed.
- [ ] Cost caps and kill switches tested; over-cap actions pause.
- [ ] Incident detection, assignment, fix, independent verification and escalation tested.
- [ ] Customer-facing incident status is accurate and secret-free.
- [ ] Incident contacts and runbook current.

## 19. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| SEC1 | Custom auth vs managed identity | Architecture | 4 |
| SEC2 | Customer MFA requirement | Owner | 5 |
| SEC3 | Secret manager and key rotation | Security | 1 |
| SEC4 | Malware scanning service | Security | 4 |
| SEC5 | Penetration test / external review | Owner | 8 |
| SEC6 | CSP details for 3D/WASM | Engineering | 3 |
| SEC7 | Retention/legal hold periods | Owner + legal | 3 |
| SEC8 | Incident notification obligations | Owner + legal | 5 |
| SEC9 | Cyber insurance | Owner | 8 |
| SEC10 | Data residency | Owner + legal | 8 |
| SEC11 | Payment authorization thresholds, re-authentication and dual control | Owner + guardian/legal | 5 |
| SEC12 | Guardian oversight and legal-capacity process | Owner + guardian/legal | 2 |
| SEC13 | Policy version authoring, review and retirement | Owner + Security | 7 |
| SEC14 | Incident severity-to-escalation matrix and customer-status wording | Owner + Security + Support | 7 |
| SEC15 | Independent-verifier conflict rules and sampling rate | Owner + QA | 5 |
