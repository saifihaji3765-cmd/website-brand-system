# Database and Storage

| Field | Value |
|---|---|
| Document ID | ARCH-10 |
| Version | 1.1 — Phase 1A operating-policy revision |
| Date | 2026-12-02 |
| Status | Draft for owner review |
| Operating model | Policy-bounded autonomy; payment authorization is the only routine owner gate (`AUTONOMOUS_OPERATING_POLICY.md`) |
| Dev database | SQLite 3.54.1 + FTS5 — **verified** |
| Production database | Managed PostgreSQL — proposed, not provisioned |
| File storage | Local filesystem (dev) / S3-compatible object storage (production) — proposed |

> This document defines the schema. No tables exist yet. Migrations will be created in Phase 1,
> starting with identity, audit, jobs and the five-level service catalog.

---

## 1. Principles

1. **One source of truth.** Business state lives in the database, not in chat logs or documents.
2. **Portable SQL.** SQLite for local development; PostgreSQL for production. Avoid features that
   cannot be migrated.
3. **Scoped by default.** Every customer-owned row carries a customer/project scope enforced in
   repositories, not only in the UI.
4. **Append-only history.** Authorizations, audit events, status changes, incident events and
   evidence are never silently overwritten.
5. **Money is exact.** Integer minor units + ISO currency; never floating point.
6. **UTC everywhere.** Store UTC; render in the customer's timezone.
7. **Soft delete for customer data, hard delete when legally required.**
8. **PII is classified and minimised.**
9. **Migrations are versioned, checksummed and reversible where possible.**
10. **Reference data is seeded; customer data is never seeded.**
11. **Payment authority is data, not a flag.** A payment can execute only against an unexpired,
    unused authorization whose subject hash matches the current invoice.
12. **Every agent action is attributable.** Actions record agent version, authority class, policy
    version and result, not only the orchestrator task.

## 2. Conventions

| Concern | Convention |
|---|---|
| IDs | UUIDv7 or `crypto.randomUUID()` stored as text/uuid |
| Timestamps | `created_at`, `updated_at`, `deleted_at` (nullable), UTC |
| Optimistic locking | `version` integer on mutable business records |
| Money | `amount_minor` BIGINT + `currency` CHAR(3) |
| Enums | Text with CHECK constraints (portable) or reference tables |
| JSON | JSON/JSONB only for flexible payloads, never for core query fields |
| Foreign keys | Enforced; `ON DELETE RESTRICT` for critical records |
| Naming | `snake_case`, singular table names or plural consistently (choose plural) |
| Audit | `audit_events` append-only; no updates/deletes |
| PII tags | Column-level classification in the data dictionary |

SQLite settings: WAL mode, `foreign_keys=ON`, `busy_timeout`, single writer. Production uses
connection pooling and read replicas only if needed later.

## 3. Domain overview

```
Identity ── Customers ── CRM ── Sales ── Projects ── Delivery
   │            │           │        │         │
   │            │           │        │         ├── Requirements/Briefs
   │            │           │        │         ├── Files
   │            │           │        │         ├── Messages
   │            │           │        │         ├── Revisions/Approvals
   │            │           │        │         └── Support Tickets
   │            │           │        └── Proposals/Contracts/Invoices
   │            │           └── Research/Audits/Opportunities
   │            └── Consent/Suppression
   ├── Agents ── Tasks/Runs/Handoffs/Evaluations/Tool permissions
   ├── Knowledge Base ── Articles/Chunks/FTS
   └── Platform ── Audit/Jobs/Notifications/Deployments/Backups/QA
```

## 4. Entity catalog

### 4.1 Identity and access

| Table | Key fields | Notes |
|---|---|---|
| `users` | id, email (unique), password_hash, name, status, email_verified_at, mfa_enabled, last_login_at | Staff and customers can share the table with roles |
| `roles` | id, key, name, description | owner, admin, staff, reviewer, customer, support |
| `user_roles` | user_id, role_id, scope_type, scope_id | Scope supports future per-project roles |
| `sessions` | id, user_id, token_hash, ip, user_agent, expires_at, revoked_at | Store token hash only |
| `email_verifications` | id, user_id, token_hash, expires_at, used_at | Single use |
| `password_resets` | id, user_id, token_hash, expires_at, used_at | Single use |
| `invitations` | id, email, role_key, invited_by, token_hash, expires_at, accepted_at | Team/customer contacts |
| `api_keys` | id, name, key_hash, scopes, last_used_at, expires_at, revoked_at | For future integrations |
| `consents` | id, subject_type, subject_id, purpose, text_version, granted_at, withdrawn_at, source | Auditable |

### 4.2 Customers and CRM

| Table | Key fields | Notes |
|---|---|---|
| `businesses` | id, name, domain, sector, country, region, size_band, notes | Candidate/client business |
| `contacts` | id, business_id, name, role, email, phone, preferred_channel, pii_class | Business contacts only |
| `leads` | id, business_id, primary_contact_id, source, service_interest, stage, score, score_explanation, confidence, owner_user_id, next_action_at, last_touch_at, disqualifier | Pipeline |
| `lead_sources` | id, lead_id, source_type, source_url, retrieved_at, evidence_id, lawful_basis_note | Traceability |
| `suppressions` | id, identifier_type, identifier_hash/value, reason, scope, created_at, created_by | Checked before every send |
| `activities` | id, subject_type, subject_id, type, direction, summary, occurred_at, actor_type, actor_id, evidence_id | Append-only timeline |
| `opportunities` | id, lead_id, audit_id, impact, severity, confidence, reach, strategic_fit, score, recommendation, effort | Derived, versioned |
| `lead_stage_events` | id, lead_id, from_stage, to_stage, reason, actor_id, created_at | History |

### 4.3 Services, sales and money

| Table | Key fields | Notes |
|---|---|---|
| `services` | id, code, name, level_order, description, status | Seed exactly five levels |
| `service_features` | id, service_id, category, label, value, included | Comparison matrix |
| `rate_cards` | id, version, currency, effective_from, effective_to, approved_by, approved_at | Owner-approved only |
| `rate_items` | id, rate_card_id, key, unit, amount_minor, notes | Internal pricing |
| `quotes` | id, lead_id, project_id, service_id, status, version, currency, subtotal_minor, tax_minor, total_minor, valid_until, verified_by, verified_at | Standard quotes from approved rate card |
| `quote_items` | id, quote_id, description, quantity, unit_amount_minor, total_minor, category | Scope lines |
| `proposals` | id, quote_id, customer_id, status, current_version_id | |
| `proposal_versions` | id, proposal_id, version, content_json/markdown, content_hash, created_by, verified_by, sent_at, accepted_at | Immutable once sent |
| `contracts` | id, project_id, status, version, document_file_id, document_hash, signed_at, signatories_json | Human/legal execution only |
| `invoices` | id, project_id, number, status, amount_minor, currency, issued_at, due_at, paid_at, payment_reference | No card data |
| `payments` | id, invoice_id, amount_minor, currency, method, reference, received_at, reconciled_by | Manual/imported until provider |
| `payment_authorizations` | id, action_type (charge/refund/payout/terms_change), invoice_id, amount_minor, currency, counterparty, purpose, subject_hash, requested_by, authorized_by, authorized_at, expires_at, used_at, invalidated_at, provider_reference | Server-side, single-use, bound; no agent authorizer |
| `bank_account_changes` | id, counterparty, previous_ref_hash, new_ref_hash, requested_by, authorized_by, verified_at, status | Dual control where configured |

### 4.4 Projects and requirements

| Table | Key fields | Notes |
|---|---|---|
| `projects` | id, customer_business_id, service_id, name, status, stage, health, start_date, target_date, owner_user_id | Core delivery record |
| `project_members` | project_id, user_id, role, can_approve | Customer/staff access |
| `milestones` | id, project_id, name, due_date, status, completed_at | Customer-visible subset |
| `project_status_events` | id, project_id, from_stage, to_stage, note, actor_id, created_at | Append-only |
| `form_definitions` | id, key, service_level, version, schema_json, status, approved_by | Form engine |
| `form_submissions` | id, form_definition_id, lead_id, project_id, status, submitted_at, snapshot_json, idempotency_key | Immutable snapshot |
| `form_answers` | id, submission_id, field_key, value_json, visible_at_submit, pii_class | Queryable answers |
| `briefs` | id, project_id, current_version_id, status | |
| `brief_versions` | id, brief_id, version, content_markdown, content_hash, approved_by, approved_at | Immutable approved version |
| `revisions` | id, project_id, requested_by, type, description, status, classification, due_at | Change requests |
| `revision_items` | id, revision_id, target_type, target_id, description, status | Granular work |
| `approvals` | id, subject_type, subject_id, subject_version, subject_hash, requested_by, approved_by, decision, reason, created_at, expires_at, used_at | Immutable decision |

### 4.5 Conversations and AI

| Table | Key fields | Notes |
|---|---|---|
| `conversations` | id, type (project/support/chatbot), customer_id, project_id, status, created_at | Scope boundary |
| `conversation_participants` | conversation_id, actor_type, actor_id, role | Human/agent |
| `messages` | id, conversation_id, sender_type, sender_id, body, visibility (customer/internal), created_at, redacted_at | Separate internal notes |
| `message_attachments` | message_id, file_id | |
| `ai_sessions` | id, purpose, agent_id, customer_id, project_id, status, started_at, ended_at, token_budget | |
| `ai_runs` | id, session_id, provider, model, prompt_version, input_hash, output_hash, tokens_in, tokens_out, cost_minor, latency_ms, status, error_class | Cost/audit |
| `ai_messages` | id, ai_session_id, role, content_redacted, citations_json, confidence | Redacted retention |
| `chatbot_feedback` | id, ai_session_id, rating, comment, created_at | CSAT for assistant |

### 4.6 Agent operating system

| Table | Key fields | Notes |
|---|---|---|
| `agents` | id, key (A01…), name, purpose, status, current_version_id | Registry |
| `agent_versions` | id, agent_id, version, prompt_ref, model_class, tool_policy_json, authority_class, eval_status, approved_by | Prompt/model/policy versioning |
| `agent_tasks` | id, parent_task_id, project_id, agent_id, objective, input_json, acceptance_json, status, priority, deadline, budget_minor, policy_state, authority_class, idempotency_key | Task graph |
| `agent_runs` | id, task_id, agent_version_id, policy_version_id, status, started_at, ended_at, cost_minor, tokens, result_json, error_json | Execution log |
| `agent_actions` | id, agent_run_id, agent_id, action_type, authority_class, policy_version_id, subject_type, subject_id, subject_hash, decision (allowed/blocked/escalated), reason, external_ref, created_at | Consequential-action record |
| `policy_versions` | id, key, version, scope_json, rules_json, status (draft/active/retired), authored_by, approved_by, effective_from, retired_at | Versioned autonomy rules |
| `policy_evaluations` | id, policy_version_id, subject_type, subject_id, input_hash, decision, reason, created_at | Explainability and audit |
| `agent_handoffs` | id, task_id, from_agent_id, to_agent_id, contract_json, status, created_at, accepted_at | Handoff contract |
| `agent_evaluations` | id, agent_id, eval_set, score_json, passed, reviewer, created_at | Quality |
| `tool_registry` | id, key, name, category, version, requires_credentials, cost_model, enabled | Tool catalog |
| `tool_permissions` | agent_id, tool_key, permission (R/D/E/A), scope_json | Enforced by gateway |
| `tool_health` | id, tool_key, checked_at, status, latency_ms, detail | Probes |
| `budgets` | id, scope_type, scope_id, period, limit_minor, spent_minor, alert_thresholds | Cost caps |
| `usage_records` | id, provider, model/tool, units, cost_minor, subject_type, subject_id, created_at | AI/API/hosting usage |

### 4.7 Research and audits

| Table | Key fields | Notes |
|---|---|---|
| `research_runs` | id, program, objective, scope_json, status, started_at, ended_at, budget_minor, requested_by | |
| `research_sources` | id, run_id, source_type, url, terms_note, robots_status, retrieved_at | |
| `research_evidence` | id, run_id, source_id, url, retrieved_at, http_status, content_hash, excerpt, screenshot_file_id, metric_json, confidence, duplicate_of, review_status, created_by | Core evidence |
| `research_findings` | id, run_id, category, claim, evidence_ids_json, confidence, recommendation, status | |
| `competitors` | id, name, domain, region, notes | |
| `competitor_snapshots` | id, competitor_id, captured_at, content_hash, metrics_json, screenshot_file_id | Change tracking |
| `website_audits` | id, url, business_id/lead_id, rubric_version, status, scores_json, run_at, evidence_bundle | |
| `audit_findings` | id, audit_id, category, severity, finding, evidence, recommendation, status | |
| `opportunities` | id, business_id/lead_id, audit_id, scores_json, recommendation, status | May merge with CRM opportunities |

### 4.8 Support, knowledge base and feedback

| Table | Key fields | Notes |
|---|---|---|
| `support_tickets` | id, customer_id, project_id, source, category, severity, subject, description, status, assignee_id, sla_due_at, resolution_summary, verification_state | |
| `ticket_messages` | id, ticket_id, sender_type, sender_id, body, visibility, created_at | Customer/internal split |
| `ticket_events` | id, ticket_id, type, from_value, to_value, actor_id, created_at | Status/priority history |
| `ticket_resolutions` | id, ticket_id, root_cause, fix_summary, evidence, resolved_by, customer_confirmed_at, reopened_at | Verified resolution |
| `csat_responses` | id, ticket_id, score, comment, created_at | |
| `kb_articles` | id, slug, audience, service_level, status, current_version_id, owner_user_id, review_date | |
| `kb_versions` | id, article_id, version, title, body_markdown, content_hash, approved_by, effective_at, retired_at | Immutable |
| `kb_chunks` | id, kb_version_id, heading, content, token_count, ordinal | Retrieval unit |
| `kb_chunks_fts` | FTS5 virtual table (dev) / tsvector (prod) | Search index |

### 4.9 Files and storage

| Table | Key fields | Notes |
|---|---|---|
| `files` | id, customer_id, project_id, uploader_id, original_name, stored_key, mime_declared, mime_detected, size_bytes, sha256, status, pii_class, retention_until | Metadata |
| `file_versions` | id, file_id, version, stored_key, sha256, size_bytes, created_at | Replacement history |
| `upload_sessions` | id, customer_id, project_id, status, expected_size, received_bytes, expires_at, multipart_id | Resumable uploads (future) |
| `scan_results` | id, file_id, scanner, status, detail, scanned_at | Malware/content scan |
| `file_access_log` | id, file_id, actor_type, actor_id, action, ip, created_at | Download audit |

Storage layout (dev):

```
var/
  uploads/
    {customer_id}/{project_id}/{yyyy}/{mm}/{file_id}/
      original.{ext}
      derivative-{variant}.{ext}
  quarantine/
    {file_id}/
  tmp/
```

Rules:

- Never inside `public/` or any directly served directory.
- Random stored names; original name kept only in metadata.
- SHA-256 on write; detect duplicates and tampering.
- Downloads go through an authorised route with `Content-Disposition: attachment` and
  `X-Content-Type-Options: nosniff`.
- Signed URLs in production; short expiry; scope checked before signing.
- Derivatives: thumbnails/previews generated from validated images only.
- Quarantine until validation (and malware scanning when available) completes.

### 4.10 Platform and operations

| Table | Key fields | Notes |
|---|---|---|
| `audit_events` | id, actor_type, actor_id, action, subject_type, subject_id, before_hash, after_hash, request_id, ip, user_agent, created_at | Append-only |
| `approval_requests` | id, action_type, subject_type, subject_id, subject_hash, requested_by, reason, status, expires_at | Customer/business approvals; payment uses `payment_authorizations` |
| `jobs` | id, type, payload_json, status, priority, run_after, attempts, max_attempts, locked_by, locked_at, idempotency_key | DB-backed queue |
| `job_runs` | id, job_id, attempt, status, started_at, ended_at, error_json, logs_ref | |
| `notifications` | id, recipient_type, recipient_id, channel, template, status, sent_at, error | |
| `deployments` | id, environment, version, commit_sha, status, started_at, finished_at, rollback_of, evidence | |
| `backups` | id, type, location, size_bytes, checksum, started_at, finished_at, status, restore_tested_at | |
| `incidents` | id, severity, title, status, customer_impact, customer_safe_summary, assigned_agent_id, started_at, detected_at, last_status_at, resolved_at, closed_at, summary, owner_id | Automatic lifecycle |
| `incident_events` | id, incident_id, type (detected/assigned/root_cause/fix/testing/verified/status_published/escalated/closed/reopened), actor_type, actor_id, detail, evidence, created_at | Append-only timeline |
| `incident_verifications` | id, incident_id, fix_ref, verifier_agent_id, verdict (pass/fail/inconclusive), evidence, created_at | Independent closure evidence |
| `incident_status_publications` | id, incident_id, audience_scope, message, published_by, published_at, next_update_at | Customer-safe status only |
| `qa_runs` | id, project_id, build_ref, status, started_at, finished_at, verdict, evidence_bundle | |
| `qa_findings` | id, qa_run_id, severity, category, description, evidence, status | |
| `feature_flags` | id, key, enabled, scope_json, updated_by | Safe rollout |
| `settings` | key, value_json, updated_by, updated_at | Non-secret config only |

## 5. Key relationships

- `businesses 1—N contacts`, `businesses 1—N leads`, `leads 1—N lead_stage_events`.
- `leads 1—N opportunities`, `leads 1—N quotes`; `quotes 1—N quote_items`; `quotes 1—1 proposals`.
- `projects 1—N milestones`, `project_status_events`, `revisions`, `approvals`, `support_tickets`.
- `projects 1—N conversations`; `conversations 1—N messages`.
- `files` belong to a customer/project and may be referenced by messages, submissions, tickets.
- `form_submissions 1—N form_answers`; submissions link to lead/project and brief.
- `agent_tasks 1—N agent_runs`; tasks optionally link to project/agent; handoffs connect agents.
- `agent_runs 1—N agent_actions`; actions reference a `policy_version`; policy evaluations link to the run.
- `invoices 1—N payment_authorizations`; each executed payment references exactly one used authorization.
- `incidents 1—N incident_events/incident_verifications/incident_status_publications`; closure requires a passing verification.
- `research_runs 1—N research_evidence`; audits 1—N audit_findings; opportunities link audit/lead.
- `kb_articles 1—N kb_versions 1—N kb_chunks`; FTS index derived from chunks.
- `support_tickets 1—N ticket_messages/ticket_events`; 1—1 `ticket_resolutions`.

## 6. State machines

| Entity | States |
|---|---|
| Lead | new → researching → qualified → contacted → conversation → discovery → proposal → negotiation → won/lost/nurture/disqualified |
| Form submission | draft → submitted → analysing → clarification → brief_ready → archived |
| Proposal | draft → policy_check → verified → sent → accepted/declined/expired (non-standard → escalated) |
| Contract | draft → awaiting_signature → signed → active → completed/terminated (human/legal only) |
| Invoice | draft → sent → paid/overdue/void |
| Payment authorization | requested → authorized → used/expired/invalidated (single use) |
| Project | onboarding → active → awaiting_client → awaiting_studio → qa → launch_ready → launch → support → delivered → closed |
| Revision | requested → triaged → included/change_order/rejected → in_progress → done → verified |
| Ticket | new → triaged → in_progress → waiting_customer → verified → resolved → closed → reopened |
| Agent task | queued → assigned → running → waiting_tool → waiting_authorization → succeeded/failed/cancelled |
| Incident | detected → assigned → investigating → mitigating → verifying → resolved → closed (or escalated/reopened) |
| Job | queued → running → succeeded/failed/dead_letter |
| Deployment | pending → deploying → verifying → live/failed → rolled_back |

Transitions are recorded in event tables with actor, reason and timestamp.

## 7. Indexes and constraints (initial)

- Unique: `users.email`, `services.code`, `projects` per customer+slug if needed,
  `form_submissions.idempotency_key`, `jobs.idempotency_key`, `files.sha256+customer_id`.
- Index: `leads(stage, score)`, `activities(subject_type, subject_id, occurred_at)`,
  `messages(conversation_id, created_at)`, `agent_tasks(status, priority)`,
  `research_evidence(run_id, confidence)`, `support_tickets(status, severity, sla_due_at)`,
  `audit_events(created_at)`, `jobs(status, run_after)`.
- Check: money ≥ 0 where applicable; currency length 3; severity/status in allowed set.
- Prevent: deleting a customer with active projects (restrict); editing a sent proposal version.

## 8. Database security

- Row scoping enforced in repository functions: customer reads require `customer_id` from the
  session and a membership check.
- Staff access is role-scoped; support sees only necessary project fields.
- Agents receive task-scoped grants; no raw SQL access.
- Encryption at rest in production (managed Postgres/storage).
- Backups encrypted; keys separate from data.
- PII columns tagged; logs redact by default.
- Audit events immutable; retention per policy.

## 9. Retention and deletion (proposed)

| Data | Retention |
|---|---|
| Lead/contact data | 24 months after last activity, unless lawful basis/contract requires longer |
| Suppression records | Retained while needed to honour opt-out |
| Project and financial records | Contract + statutory period (jurisdiction unresolved) |
| Uploaded files | Project lifetime + support period; delete on request where lawful |
| Chat transcripts | 12 months, configurable |
| Research evidence | 180 days unless cited in an active opportunity |
| Audit logs | 24 months |
| Payment authorizations + financial actions | Contract + statutory period (jurisdiction unresolved); never deleted while a dispute is open |
| Agent action/policy records | 24 months, aggregated thereafter |
| Incident records and verifications | 24 months after closure; security incidents per legal requirement |
| Backups | 30 days rolling, encrypted |
| AI usage records | 12 months (aggregated after) |

Deletion workflow: request → verify identity/authority → identify legal holds → delete/anonymise →
record audit event → confirm. Backups expire on their own schedule; document that limitation.

## 10. Backup and recovery

- Daily database backup plus file storage snapshot (production).
- Encrypted, off-site, access-controlled.
- Restore drill quarterly; record duration and gaps.
- Targets: RPO ≤ 24 h, RTO ≤ 8 h (proposed).
- Test restore into staging; never overwrite production during a drill.
- Document provider-specific steps in runbooks.

## 11. SQLite to PostgreSQL migration

- Use portable types and SQL; avoid SQLite-only syntax outside FTS.
- IDs are text/uuid in both.
- JSON stored as text/JSONB; access via application layer.
- FTS5 (dev) is replaced by PostgreSQL `tsvector`/GIN in production; keep a retrieval interface.
- Sequences are not used; UUIDs avoid identity conflicts.
- Migration runner: ordered SQL files with checksums, applied in a transaction where supported.
- Data export tooling required before production cutover; no silent divergence.

## 12. Reference data

Seed only stable reference data:

- the five services with locked names and order;
- statuses, severities, roles, permissions;
- form definitions per level (versioned);
- tool registry entries;
- KB skeleton (requires approved content before publication);
- no fake businesses, customers, testimonials, projects or metrics.

## 13. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| D1 | Production Postgres provider | Owner | 8 |
| D2 | ORM/query layer choice | Architecture | 1 |
| D3 | Payment provider, authorization thresholds and dual-control configuration | Owner + guardian/legal | 5 |
| D4 | Policy-version authoring/approval workflow and retirement rules | Owner + Architecture | 7 |
| D5 | Incident retention and customer-status publication retention | Owner + legal | 7 |
| D6 | Agent-action audit granularity vs cost/volume | Architecture + Security | 1 |
| D7 | Whether payment authorization records live in the app database or a segregated financial store | Owner + Security | 5 |
| D3 | Migration tool vs custom runner | Architecture | 1 |
| D4 | Retention periods and legal holds | Owner + legal | 3 |
| D5 | Encryption/key management approach | Security | 1 |
| D6 | Object storage provider | Owner | 4 |
| D7 | Malware scanning service | Security | 4 |
| D8 | Multitenancy beyond single brand | Owner | Future |
| D9 | Backup provider and schedule | Owner | 8 |
| D10 | Data residency requirements | Owner + legal | 8 |
