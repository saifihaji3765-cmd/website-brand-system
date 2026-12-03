# Database Schema Reference — Phase 1

| Field | Value |
|---|---|
| Document ID | P1-DB-01 |
| Version | 1.1 |
| Date | 2026-12-02 |
| Status | Implemented and tested; Phase 1A integrity hardening applied |
| Engine | SQLite via Node `node:sqlite` (`DatabaseSync`) |
| Migrations | `0001_phase1_foundation.sql`, `0002_phase1a_security_integrity.sql` |
| Runner | `packages/foundation/src/db/migrations.ts` |
| Production target | Unresolved; SQLite is the development and Phase 1 store only |

---

## 1. Storage configuration

`openDatabase(filename)` applies:

| Setting | Value | Reason |
|---|---|---|
| `PRAGMA foreign_keys` | `ON` | Referential integrity |
| `PRAGMA busy_timeout` | `5000` ms | Avoid immediate lock failures |
| `PRAGMA journal_mode` | `WAL` for file databases | Concurrent readers, durable writes |
| `PRAGMA synchronous` | `NORMAL` | WAL-appropriate durability |

The default database path is `./.data/foundation.db`, which is outside the web root and ignored by
Git. Tests use `:memory:` databases. A production database, PostgreSQL parity, encryption at rest
and database-level access control are not part of Phase 1.

---

## 2. Migration discipline

- Files are discovered in the migrations directory and must match `^(\d+)[_-](.+)\.sql$`.
- Files are applied in ascending numeric version order.
- Each file is SHA-256 checksummed. Re-running with a changed applied file fails with a checksum
  mismatch.
- Each migration runs inside `BEGIN IMMEDIATE`; success commits, failure rolls back.
- The migration row is written in the same transaction as the schema change.
- Applied migrations must not be edited. Add a new forward migration instead.
- A failed migration leaves the previous version intact.
- Rollback of an applied migration is a restore operation, not an automatic down migration.
- SQLite permits forward foreign-key references; `agent_actions.authorization_request_id` is
  validated by the application before insert and by the foreign-key constraint.
- `0002_phase1a_security_integrity.sql` adds append-only policy-version triggers and incident
  evidence-immutability triggers without editing the applied foundation migration.

### 2.1 `schema_migrations`

Created by the runner, not by the SQL migration file.

| Column | Type | Constraints |
|---|---|---|
| `version` | INTEGER | Primary key |
| `name` | TEXT | Not null |
| `checksum` | TEXT | Not null, SHA-256 of SQL |
| `applied_at` | TEXT | Not null, ISO timestamp |
| `execution_ms` | INTEGER | Not null |

---

## 3. Relationship overview

```text
policies 1 ─── n policy_versions
policy_versions 1 ─── n agents (current_policy_version_id)
policy_versions 1 ─── n tasks
policy_versions 1 ─── n agent_actions
policy_versions 1 ─── n audit_events
agents 1 ─── n tasks
agents 1 ─── n agent_actions
agents 1 ─── n incidents (assigned_agent_id, nullable)
tasks 1 ─── n tasks (parent_task_id, self-reference)
tasks 1 ─── n agent_actions
authorization_requests 1 ─── n agent_actions
```

All foreign keys use `ON DELETE RESTRICT`. Records are retired or status-changed, not deleted.

---

## 4. Table reference

### 4.1 `policies`

Policy identity. Version content lives in `policy_versions`.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `key` | TEXT | Not null, unique |
| `name` | TEXT | Not null |
| `description` | TEXT | Not null, default `''` |
| `status` | TEXT | `active` or `retired`; default `active` |
| `created_at` | TEXT | Not null, default current UTC |
| `updated_at` | TEXT | Not null, default current UTC |

### 4.2 `policy_versions`

Immutable versioned policy content with independent approval.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `policy_id` | TEXT | Not null, FK → `policies(id)` |
| `version` | INTEGER | Not null, `>= 1`, unique with `policy_id` |
| `status` | TEXT | `draft`, `active`, `retired`; default `draft` |
| `content_json` | TEXT | Not null, valid JSON |
| `content_hash` | TEXT | Not null, length 64 |
| `authored_by` | TEXT | Not null |
| `approved_by` | TEXT | Nullable |
| `effective_from` | TEXT | Not null, default current UTC |
| `retired_at` | TEXT | Nullable |
| `created_at` | TEXT | Not null, default current UTC |
| `updated_at` | TEXT | Not null, default current UTC |

Additional constraints:

- An `active` version requires `approved_by` and `approved_by <> authored_by`.
- A `retired` version requires `retired_at`.
- At most one active version per policy, enforced by partial unique index
  `ux_policy_versions_one_active`.
- Index `ix_policy_versions_policy_status` on `(policy_id, status)`.
- The application recomputes SHA-256 over `content_json` before registering an agent or allowing a
  class A action. A mismatch fails closed.
- `UPDATE` and `DELETE` are rejected by `trg_policy_versions_no_update` and
  `trg_policy_versions_no_delete`. Policy content changes require a new row.

### 4.3 `agents`

Agent identity, active policy and boundaries.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `key` | TEXT | Not null, unique |
| `name` | TEXT | Not null |
| `purpose` | TEXT | Not null |
| `status` | TEXT | `active`, `paused`, `disabled`; default `active` |
| `authority_class` | TEXT | Only `A`; default `A` |
| `current_policy_version_id` | TEXT | Nullable, FK → `policy_versions(id)` |
| `tool_allowlist_json` | TEXT | Not null, valid JSON array; default `[]` |
| `data_scope_json` | TEXT | Not null, valid JSON object; default `{}` |
| `max_retries` | INTEGER | `0..2`; default `2` |
| `timeout_seconds` | INTEGER | `1..86400`; default `300` |
| `daily_budget_minor` | INTEGER | Nullable, `>= 0` |
| `created_at` | TEXT | Not null, default current UTC |
| `updated_at` | TEXT | Not null, default current UTC |
| `disabled_at` | TEXT | Nullable; required when status is `disabled` |
| `version` | INTEGER | `>= 1`; default `1` |

Index `ix_agents_status_authority` on `(status, authority_class)`.

An agent cannot be registered against a missing or non-active policy version, and an allowlist
containing a prohibited tool is rejected by the application before insert.

### 4.4 `tasks`

Idempotent work records with retry and timeout bounds.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `parent_task_id` | TEXT | Nullable, FK → `tasks(id)` |
| `agent_id` | TEXT | Nullable, FK → `agents(id)` |
| `policy_version_id` | TEXT | Nullable, FK → `policy_versions(id)` |
| `type` | TEXT | Not null |
| `objective` | TEXT | Not null |
| `input_json` | TEXT | Not null, valid JSON; default `{}` |
| `acceptance_json` | TEXT | Not null, valid JSON; default `[]` |
| `status` | TEXT | See status set below; default `queued` |
| `priority` | INTEGER | `0..100`; default `50` |
| `authority_class` | TEXT | `A`, `B`, `C`, `D`; default `A` |
| `idempotency_key` | TEXT | Not null, unique |
| `request_id` | TEXT | Not null |
| `run_after` | TEXT | Nullable |
| `deadline` | TEXT | Nullable |
| `started_at` | TEXT | Nullable |
| `finished_at` | TEXT | Nullable |
| `attempts` | INTEGER | `>= 0`; default `0` |
| `max_attempts` | INTEGER | `1..3`; default `3` |
| `timeout_seconds` | INTEGER | `1..86400`; default `300` |
| `cost_minor` | INTEGER | `>= 0`; default `0` |
| `tokens` | INTEGER | `>= 0`; default `0` |
| `result_json` | TEXT | Nullable, valid JSON |
| `error_code` | TEXT | Nullable |
| `error_message` | TEXT | Nullable |
| `error_retryable` | INTEGER | Nullable, `0` or `1` |
| `created_at` | TEXT | Not null, default current UTC |
| `updated_at` | TEXT | Not null, default current UTC |
| `version` | INTEGER | `>= 1`; default `1` |

Task status set: `queued`, `assigned`, `running`, `waiting_tool`, `waiting_authorization`,
`succeeded`, `failed`, `cancelled`, `dead_letter`.

Additional constraints: `attempts <= max_attempts`; a `succeeded` task requires `finished_at`.

Indexes:

- `ix_tasks_status_priority_run_after` on `(status, priority, run_after)`
- `ix_tasks_agent_status` on `(agent_id, status)`
- `ix_tasks_request_id` on `(request_id)`
- `ix_tasks_parent` on `(parent_task_id)`

The table is schema only. No queue worker, claim/lock loop, backoff scheduler or dead-letter
processor exists in Phase 1.

### 4.5 `agent_actions`

Append-only record of every agent action decision.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `task_id` | TEXT | Nullable, FK → `tasks(id)` |
| `agent_id` | TEXT | Not null, FK → `agents(id)` |
| `action_type` | TEXT | Not null |
| `authority_class` | TEXT | `A`, `B`, `C`, `D` |
| `policy_version_id` | TEXT | Not null, FK → `policy_versions(id)` |
| `subject_type` | TEXT | Not null |
| `subject_id` | TEXT | Not null |
| `subject_hash` | TEXT | Nullable |
| `decision` | TEXT | `allowed`, `blocked`, `escalated` |
| `reason` | TEXT | Not null |
| `request_id` | TEXT | Not null |
| `authorization_request_id` | TEXT | Nullable, FK → `authorization_requests(id)` |
| `external_ref` | TEXT | Nullable |
| `details_json` | TEXT | Not null, valid JSON; default `{}` |
| `created_at` | TEXT | Not null, default current UTC |

Additional constraint: an `allowed` decision is only valid for authority class `A`.

Indexes: `(agent_id, created_at)`, `(task_id, created_at)`, `(policy_version_id)`,
`(request_id)`, `(authorization_request_id)`.

`UPDATE` and `DELETE` are rejected by triggers.

### 4.6 `authorization_requests`

Restricted financial and restricted-account authorization records.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `action_type` | TEXT | `charge`, `refund`, `payout`, `terms_change`, `bank_account_change`, `other_restricted` |
| `status` | TEXT | `requested`, `authorized`, `used`, `expired`, `invalidated`, `denied`; default `requested` |
| `amount_minor` | INTEGER | `>= 0`; default `0` |
| `currency` | TEXT | Length 3; default `USD` |
| `counterparty` | TEXT | Not null |
| `purpose` | TEXT | Not null |
| `subject_type` | TEXT | Not null |
| `subject_id` | TEXT | Not null |
| `subject_hash` | TEXT | Not null, length 64 |
| `invoice_ref` | TEXT | Nullable |
| `requested_by_type` | TEXT | `owner`, `guardian`, `staff`, `agent`, `system` |
| `requested_by_id` | TEXT | Not null |
| `authorized_by_type` | TEXT | Nullable; `owner` or `guardian` |
| `authorized_by_id` | TEXT | Nullable |
| `authorized_at` | TEXT | Nullable |
| `expires_at` | TEXT | Not null |
| `used_at` | TEXT | Nullable |
| `invalidated_at` | TEXT | Nullable |
| `invalidated_reason` | TEXT | Nullable |
| `provider_reference` | TEXT | Nullable |
| `created_at` | TEXT | Not null, default current UTC |
| `updated_at` | TEXT | Not null, default current UTC |
| `version` | INTEGER | `>= 1`; default `1` |

Additional constraints:

- A `charge` requires `amount_minor > 0`.
- Authorization identity fields are all null or all populated.
- `authorized` requires `authorized_at`.
- `used` requires `authorized_at` and `used_at`.
- `used_at` is only valid with status `used`.
- `invalidated_at` is only valid with status `invalidated`.
- An agent requester cannot be the authorizing identity.
- Indexes: `(status, expires_at)` and `(subject_type, subject_id)`.

Application flow: request → owner/guardian authorization → single consumption with matching
subject hash, amount, currency and counterparty. A changed binding invalidates the record.
The record does not grant an agent payment execution ability.

### 4.7 `audit_events`

Append-only audit evidence.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `event_type` | TEXT | Not null |
| `actor_type` | TEXT | `user`, `owner`, `guardian`, `staff`, `customer`, `agent`, `system` |
| `actor_id` | TEXT | Not null |
| `action` | TEXT | Not null |
| `subject_type` | TEXT | Not null |
| `subject_id` | TEXT | Not null |
| `before_hash` | TEXT | Nullable |
| `after_hash` | TEXT | Nullable |
| `policy_version_id` | TEXT | Nullable, FK → `policy_versions(id)` |
| `request_id` | TEXT | Not null |
| `ip_address` | TEXT | Nullable |
| `user_agent` | TEXT | Nullable |
| `details_json` | TEXT | Not null, valid JSON; default `{}` |
| `created_at` | TEXT | Not null, default current UTC |

Indexes: `(created_at)`, `(actor_type, actor_id)`, `(subject_type, subject_id)`, `(request_id)`,
`(policy_version_id)`.

`UPDATE` and `DELETE` are rejected by triggers. Details are redacted before insert. Access
control on read is not implemented in Phase 1.

### 4.8 `incidents`

Mutable incident lifecycle with immutable evidence fields after closure.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `title` | TEXT | Not null |
| `severity` | TEXT | `S1`, `S2`, `S3` |
| `status` | TEXT | See status set below; default `detected` |
| `scope` | TEXT | Not null |
| `customer_impact` | TEXT | Not null |
| `customer_safe_summary` | TEXT | Not null, default `''`; redacted |
| `assigned_agent_id` | TEXT | Nullable, FK → `agents(id)` |
| `owner_id` | TEXT | Nullable |
| `fix_author` | TEXT | Nullable |
| `root_cause` | TEXT | Nullable |
| `resolution_summary` | TEXT | Nullable; redacted |
| `resolution_evidence_json` | TEXT | Not null, valid JSON; default `{}` |
| `verification_status` | TEXT | `pending`, `pass`, `fail`, `inconclusive`; default `pending` |
| `verified_by` | TEXT | Nullable |
| `verified_at` | TEXT | Nullable |
| `detected_at` | TEXT | Not null, default current UTC |
| `started_at` | TEXT | Nullable |
| `resolved_at` | TEXT | Nullable |
| `closed_at` | TEXT | Nullable |
| `created_at` | TEXT | Not null, default current UTC |
| `updated_at` | TEXT | Not null, default current UTC |
| `version` | INTEGER | `>= 1`; default `1` |

Incident status set: `detected`, `assigned`, `investigating`, `mitigating`, `verifying`,
`resolved`, `closed`, `escalated`, `reopened`.

Additional constraints:

- `verified_by <> fix_author` when both exist.
- `resolved` or `closed` requires verification `pass`, a verifier, a verification timestamp and a
  resolution timestamp.
- `closed` requires `closed_at`.
- Indexes: `(status, severity)` and `(created_at)`.

The application state machine is narrower than the column check: only allowed transitions are
accepted, and resolution is rejected without verification.

`0002_phase1a_security_integrity.sql` adds database-level immutability for verified/closed
evidence. Once an incident is resolved, closed or verified as `pass`, direct SQL cannot change
`resolution_evidence_json`, `resolution_summary`, `verified_by`, `verified_at`,
`customer_safe_summary`, `fix_author`, `root_cause` or `verification_status`. Resolved or closed
incidents cannot be deleted, and closed incidents can only transition to `reopened` with their
timestamps unchanged.

### 4.9 `system_health_events`

Append-only health observations.

| Column | Type | Constraints / default |
|---|---|---|
| `id` | TEXT | Primary key |
| `component` | TEXT | Not null |
| `check_type` | TEXT | Not null |
| `status` | TEXT | `healthy`, `degraded`, `unhealthy` |
| `message` | TEXT | Not null, default `''`; redacted |
| `latency_ms` | INTEGER | Nullable, `>= 0` |
| `request_id` | TEXT | Not null |
| `details_json` | TEXT | Not null, valid JSON; default `{}` |
| `observed_at` | TEXT | Not null, default current UTC |
| `created_at` | TEXT | Not null, default current UTC |

Indexes: `(component, observed_at)` and `(status, observed_at)`.

`UPDATE` and `DELETE` are rejected by triggers.

---

## 5. Status and authority reference

| Concept | Values |
|---|---|
| Policy | `active`, `retired` |
| Policy version | `draft`, `active`, `retired` |
| Agent | `active`, `paused`, `disabled` |
| Agent authority class | `A` only |
| Task authority class | `A`, `B`, `C`, `D` |
| Action decision | `allowed`, `blocked`, `escalated` |
| Authorization | `requested`, `authorized`, `used`, `expired`, `invalidated`, `denied` |
| Incident | `detected`, `assigned`, `investigating`, `mitigating`, `verifying`, `resolved`, `closed`, `escalated`, `reopened` |
| Verification | `pending`, `pass`, `fail`, `inconclusive` |
| Health | `healthy`, `degraded`, `unhealthy` |

Authority classes:

| Class | Meaning | Agent execution |
|---|---|---|
| A | Routine, policy-bounded | Allowed within tool and data-scope limits |
| B | Restricted financial/account action | Blocked; requires protected owner authorization record |
| C | Legal, contractual or account ownership | Blocked; outside agent runtime |
| D | Novel, ambiguous or high risk | Escalated |

---

## 6. Append-only enforcement

| Table | `UPDATE` trigger | `DELETE` trigger |
|---|---|---|
| `audit_events` | `trg_audit_events_no_update` | `trg_audit_events_no_delete` |
| `agent_actions` | `trg_agent_actions_no_update` | `trg_agent_actions_no_delete` |
| `policy_versions` | `trg_policy_versions_no_update` | `trg_policy_versions_no_delete` |
| `system_health_events` | `trg_system_health_events_no_update` | `trg_system_health_events_no_delete` |

Append-only triggers use `RAISE(ABORT, '<table> is append-only')`. Incident immutability triggers
use `RAISE(ABORT, 'verified or closed incident evidence is immutable')` and
`RAISE(ABORT, 'resolved or closed incidents cannot be deleted')`. Application code does not bypass
them.

Verified by direct-SQL tests in `schema-integrity.test.ts` and `incidents-health.test.ts`.

---

## 7. Backup and recovery

`backupDatabase(db, destination)` uses SQLite `VACUUM INTO` to create a consistent standalone copy
without copying WAL or shared-memory sidecars. The helper returns the path, byte size and SHA-256
checksum. Tests restore the copy, query records, verify `PRAGMA integrity_check = ok`, and confirm
that redacted audit details remain redacted.

Repository source backup is separate; see `BACKUP_AND_RECOVERY.md`.

---

## 8. Deferred schema work

Not implemented in Phase 1 and required before the relevant phase:

- PostgreSQL dialect and parity tests (`FND-04`).
- FTS5 indexes and knowledge-base retrieval.
- Job queue locking, leases, backoff and dead-letter processing.
- Storage adapter metadata, quotas and signed access.
- Authentication, roles, sessions and customer data isolation.
- Customer records, projects, forms, uploads and tickets.
- Prompt/model/agent-version registry.
- Retention, deletion, legal hold and DSAR tables.
- Production encryption, audit-read access control and key management.
