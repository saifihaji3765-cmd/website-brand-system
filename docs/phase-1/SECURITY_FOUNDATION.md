# Security Foundation — Phase 1

| Field | Value |
|---|---|
| Document ID | P1-SEC-01 |
| Version | 1.2 |
| Date | 2026-12-03 |
| Status | Implemented controls with documented gaps; Phase 1A hardening and encrypted local backup applied |
| Authoritative policy | `../architecture/AUTONOMOUS_OPERATING_POLICY.md` |
| Related ADRs | ADR-031, ADR-032, ADR-033, ADR-034 |
| Scope | Policy, agent authority, audit, restricted authorization, redaction, incidents, health |

> This document describes what Phase 1 actually enforces. It does not claim production security
> readiness. Authentication, secret management, production hosting, encryption at rest, dual
> control thresholds and retention are not implemented.

---

## 1. Security objectives

Phase 1 establishes four properties:

1. **Bounded autonomy** — routine work can run without owner approval only inside an active policy,
   an allowlisted tool set and an explicit data boundary.
2. **Protected financial authority** — agents cannot execute restricted financial actions, and an
   authorization record is hash-bound, single-use and independently granted.
3. **Attribution and evidence** — every consequential decision records actor, action, request ID,
   policy version and outcome in an append-only trail.
4. **Verified recovery** — incidents cannot be resolved without independent verification and
   evidence; health observations are append-only.

---

## 2. Authority model

| Class | Description | Enforcement |
|---|---|---|
| A | Routine business action inside an active policy | Allowed only when agent is active, policy is active and current, tool is allowlisted and data scope is within boundary |
| B | Restricted financial or account action | Agent action blocked; protected owner/guardian authorization record required; agents have no payment execution tool |
| C | Legal, contractual or account-ownership action | Blocked and escalated; outside agent runtime |
| D | Novel, ambiguous or high-risk action | Escalated for human decision |

Payment authorization is the **only** routine owner authorization gate. Legal and account-ownership
matters are not delegated to agents at all. There is no routine owner approval checkpoint for
ordinary class A work.

### 2.1 Prohibited tools

The authority module rejects tools matching payment, payout, refund, charge, bank, card, credential,
secret, legal, contract, signature, account ownership, account deletion or unrestricted filesystem
patterns. The explicit deny list includes:

```text
payment.execute
payment.refund
bank.change
legal.sign
contract.sign
account.transfer_ownership
credential.read
filesystem.unrestricted
```

An agent cannot be registered with any prohibited tool in its allowlist.

### 2.2 Data boundaries

Each agent stores `data_scope_json` as `{ "scopes": [...] }`. An action requesting a scope outside
that list is blocked and recorded. The check is deny-by-default for the requested scope set.

### 2.3 Retry and execution limits

- `agents.max_retries` is between 0 and 2.
- `tasks.max_attempts` is between 1 and 3.
- `tasks.attempts <= max_attempts` is enforced by a database check.
- Tasks carry timeout, cost, token, idempotency and error-retry metadata.

The task table is schema only. No autonomous worker, claim loop, backoff scheduler or dead-letter
processor exists in Phase 1.

---

## 3. Agent identity and policy lifecycle

Every action references:

- an `agent_id`,
- an active `policy_version_id`,
- the agent’s current policy version,
- a request ID,
- a subject type and ID,
- an authority class and decision.

Registration fails if the policy version is missing or not active. An action fails if the agent is
not active, the policy is not active, the claimed policy is not the agent’s active version, the
tool is outside the allowlist, or the data scope is exceeded.

The authority class is derived on the server from the action type and tool name. The caller may
only assert the derived class; a mismatch is blocked and audited. Financial, legal, destructive,
forbidden and unregistered tool names are classified without trusting caller input. Unknown
namespaces are unregistered and cannot execute.

Class A execution additionally requires a non-empty `toolName` and a non-empty
`requestedDataScopes` array. Omitting either value denies the action instead of bypassing the
allowlist or data boundary. The active `policy_versions.content_json` must contain a valid
`routineActions` array, and the requested action type must appear in it. A JSON or hash mismatch
fails closed.

Policy versions store a SHA-256 content hash, author and independent approver. An active version
requires an approver distinct from the author. This prevents self-approved policy activation at the
application layer. A partial unique index allows only one active version per policy, and database
triggers reject direct `UPDATE` or `DELETE` of a policy version.

A supplied authorization ID is resolved before insert. Unknown, expired, mismatched or unusable
authorization records produce a blocked `agent_actions` row and correlated audit event. The
authorization foreign-key column is null for unknown IDs, so denial is recorded rather than failing
with a foreign-key error.

---

## 4. Restricted financial authorization

### 4.1 Lifecycle

```text
requested ──authorize──> authorized ──consume──> used
     │                        │
     ├──expire──> expired     ├──expire──> expired
     └──invalidate──> invalidated
```

### 4.2 Controls

| Control | Implementation |
|---|---|
| Subject binding | SHA-256 `subject_hash`, validated as 64 hex characters |
| Amount binding | Integer minor units; charge must be positive |
| Currency binding | Three uppercase letters |
| Counterparty binding | Exact string match at consumption |
| Expiry | `expires_at`; authorize and consume reject expired records |
| Single use | `authorized → used` update requires current state; replay is rejected |
| Self-authorization | Agent requester cannot equal authorizing identity |
| Independent authority | Only `owner` or `guardian` may authorize |
| Changed binding | Consumption invalidates the record and throws a conflict |
| Provider reference | Stored for a future executor; no provider is integrated |
| Payment execution | Agents have no payment tool and class B is blocked |

An owner authorization permits a separate, approved execution path. It does not let the agent run
the payment itself.

### 4.3 Not implemented

- Payment provider integration.
- Dual-control thresholds and secondary approver policy.
- Amount/velocity limits by owner decision.
- Webhook signature verification.
- Refund and payout execution.
- Production ledger reconciliation.

These remain blocked on owner decisions and Phase 5 work.

---

## 5. Audit trail

`audit_events` records:

- event type,
- actor type and actor ID,
- action,
- subject type and ID,
- before/after hashes,
- policy version,
- request ID,
- optional IP address and user agent,
- redacted JSON details,
- creation timestamp.

Controls:

- `UPDATE` and `DELETE` triggers abort with `audit_events is append-only`.
- Application writes use a single audit helper; details are redacted before insert.
- Agent actions, authorization request/authorize/consume/invalidate, incident transitions and
  verification write correlated audit events.
- `getAuditEventsByRequestId` supports incident and request reconstruction.

Gaps:

- No read-access control, role separation or encryption at rest.
- No off-device log shipping or tamper-evident hash chain.
- No retention or archival policy.
- Not a substitute for a production SIEM.

---

## 6. Logging and redaction

The structured logger emits JSON lines with timestamp, level, message, request ID and context.
Configuration accepts `debug`, `info`, `warn`, `error`.

Redaction covers:

- keys matching password, secret, token, authorization, cookie, API key, private key, credential,
  session, card, CVV, IBAN, prompt, completion or transcript,
- bearer tokens,
- `sk-` API keys,
- GitHub tokens,
- AWS access key IDs,
- PEM private keys,
- email addresses.

Redaction is recursive with a depth limit and circular-reference handling. Errors are reduced to
name and redacted message. Customer-facing errors use `safeMessage`, not internal messages.

Limitations: redaction is pattern-based and cannot prove that every unknown secret shape is
removed. Do not log raw prompts, credentials, payment data or customer files.

---

## 7. Incident response

Lifecycle:

```text
detected → assigned → investigating → mitigating → verifying → resolved → closed
                                   ↘ escalated ↗
resolved/closed → reopened
```

Controls:

- Only allowed transitions are accepted.
- Resolution requires verification status `pass`, a verifier and a verification timestamp.
- The fix author cannot verify.
- Verification requires non-empty evidence.
- Customer-safe summary and resolution summary are redacted before storage.
- Direct SQL cannot set `resolved` without verification; the database check rejects it.
- Once verified, resolved or closed, evidence fields and the verification status cannot be changed
  by direct SQL. Resolved or closed incidents cannot be deleted.
- Reopening a closed incident does not permit rewriting its previously verified evidence.
- A failed verification returns the incident to `investigating`.
- A high-risk or inconclusive fix remains open and escalates.

Gaps: notification delivery, paging, SLO timers, customer status publication and regulatory
notification workflows are not implemented.

---

## 8. Health checks

`system_health_events` is append-only. `checkDatabaseHealth` records status, latency and a redacted
message. `/api/health` returns:

- `503` if the schema is not migrated,
- `200` with `healthy` when the database responds,
- `503` with a non-diagnostic body on failure.

The endpoint is unauthenticated and intentionally exposes only status, component and observation
time. No secrets, prompts, database paths, stack traces or customer data are returned.

---

## 9. Error handling

`FoundationError` carries a code, safe message, HTTP status, retryability and optional internal
details. `toSafeError` returns only code, safe message and retryability. Internal causes stay out of
customer responses.

Codes: `VALIDATION_ERROR`, `CONFIGURATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `AUTHORIZATION_ERROR`,
`POLICY_BLOCKED`, `MIGRATION_ERROR`, `HEALTH_CHECK_ERROR`, `INTERNAL_ERROR`.

---

## 10. Test evidence

| Control | Test |
|---|---|
| Class A allowed with audit attribution | `policy-authorization.test.ts` |
| Tool outside allowlist blocked | `policy-authorization.test.ts` |
| Omitted tool name or data scope denied | `policy-authorization.test.ts` |
| Server classification overrides caller class | `policy-authorization.test.ts` |
| Active policy `routineActions` enforced | `policy-authorization.test.ts` |
| Policy content hash and shape fail closed | `schema-integrity.test.ts` |
| Prohibited payment tool blocked | `policy-authorization.test.ts`, registration test |
| Data scope boundary blocked | `policy-authorization.test.ts` |
| Class B/C blocked, class D escalated | `policy-authorization.test.ts` |
| Independent policy approval required | `policy-authorization.test.ts` |
| Agent cannot self-authorize | `policy-authorization.test.ts` |
| Authorization single-use and binding checks | `policy-authorization.test.ts` |
| Unknown, expired or mismatched authorization IDs denied and audited | `policy-authorization.test.ts` |
| Changed amount invalidates authorization | `policy-authorization.test.ts` |
| Audit and agent actions reject update/delete | `schema-integrity.test.ts`, `audit.test.ts` |
| Policy versions reject direct update/delete | `schema-integrity.test.ts` |
| Audit details redacted | `audit.test.ts`, `config-logging.test.ts` |
| Incident cannot resolve without verification | `incidents-health.test.ts` |
| Fix author cannot verify | `incidents-health.test.ts` |
| Direct SQL resolution bypass rejected | `incidents-health.test.ts` |
| Verified/closed incident evidence immutable | `incidents-health.test.ts` |
| Customer-safe incident text redacted | `incidents-health.test.ts` |
| Health events append-only | `incidents-health.test.ts` |
| Config fail-fast and log redaction | `config-logging.test.ts` |
| Database backup/restore and integrity | `backup.test.ts` |
| Encrypted backup round trip and tamper rejection | `scripts/test-encrypted-backup.sh` |

Command: `npm test` → 7 files, 47 tests passed on 2026-12-03. `npm run test:encrypted-backup` also
passed on 2026-12-03, including a one-byte tamper rejection and isolated source/database restore.

---

## 11. Residual risks and required decisions

| Risk / gap | Consequence | Required action |
|---|---|---|
| No authentication or authorization on application endpoints | Only `/api/health` exists and exposes minimal status; future routes need auth | Phase 5 identity and RBAC |
| No secret manager | Secrets would live in environment variables | Owner selects secret manager |
| No encryption at rest for the live database | Local database file is plaintext; encrypted backup bundles do not protect the running database | Production database and key management decision |
| No off-device backup or independent key custody | Encrypted bundles and keys remain on the same device | Owner destination, custody and restore-cadence decision |
| No audit read access control | Any process with DB access can read audit | Production role separation |
| No retention policy | Append-only data grows indefinitely | Owner retention decision |
| No dual-control threshold | Financial authorization relies on single owner/guardian | Owner policy decision |
| No production hosting | No WAF, TLS, rate limiting or network isolation | Phase 2/3 deployment decision |
| Pattern-based redaction | Unknown secret formats may pass | Secret scanning, review, avoid logging sensitive payloads |
| No independent review yet | Controls are untested by a second party | Phase 1 acceptance review |
| CI not executed | Clean Linux verification not proven | Run on approved remote |

---

## 12. Non-goals in Phase 1

- Specialist agent runtime or CEO orchestration.
- Lead discovery, CRM workflows or email outreach.
- Customer-facing chat, forms, uploads or portal.
- Website production pipeline.
- Payment provider integration.
- Public production deployment.
- Real authentication, roles or customer isolation.
- Regulatory certification or security accreditation.
