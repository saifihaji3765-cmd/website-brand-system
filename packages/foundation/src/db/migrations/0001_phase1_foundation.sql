-- Phase 1 foundation schema.
-- SQLite is the development database. Production PostgreSQL support requires a
-- separate dialect-specific migration when the production provider is decided.

CREATE TABLE policies (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'retired')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE policy_versions (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version >= 1),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
  content_json TEXT NOT NULL CHECK (json_valid(content_json)),
  content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
  authored_by TEXT NOT NULL,
  approved_by TEXT,
  effective_from TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  retired_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (policy_id, version),
  CHECK (status <> 'active' OR (approved_by IS NOT NULL AND approved_by <> authored_by)),
  CHECK (status <> 'retired' OR retired_at IS NOT NULL),
  FOREIGN KEY (policy_id) REFERENCES policies(id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX ux_policy_versions_one_active
  ON policy_versions(policy_id)
  WHERE status = 'active';

CREATE INDEX ix_policy_versions_policy_status
  ON policy_versions(policy_id, status);

CREATE TABLE agents (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  purpose TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'disabled')),
  authority_class TEXT NOT NULL DEFAULT 'A' CHECK (authority_class = 'A'),
  current_policy_version_id TEXT,
  tool_allowlist_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tool_allowlist_json)),
  data_scope_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(data_scope_json)),
  max_retries INTEGER NOT NULL DEFAULT 2 CHECK (max_retries BETWEEN 0 AND 2),
  timeout_seconds INTEGER NOT NULL DEFAULT 300 CHECK (timeout_seconds BETWEEN 1 AND 86400),
  daily_budget_minor INTEGER CHECK (daily_budget_minor IS NULL OR daily_budget_minor >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  disabled_at TEXT,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (status <> 'disabled' OR disabled_at IS NOT NULL),
  FOREIGN KEY (current_policy_version_id) REFERENCES policy_versions(id) ON DELETE RESTRICT
);

CREATE INDEX ix_agents_status_authority ON agents(status, authority_class);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  parent_task_id TEXT,
  agent_id TEXT,
  policy_version_id TEXT,
  type TEXT NOT NULL,
  objective TEXT NOT NULL,
  input_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(input_json)),
  acceptance_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(acceptance_json)),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN (
      'queued', 'assigned', 'running', 'waiting_tool', 'waiting_authorization',
      'succeeded', 'failed', 'cancelled', 'dead_letter'
    )),
  priority INTEGER NOT NULL DEFAULT 50 CHECK (priority BETWEEN 0 AND 100),
  authority_class TEXT NOT NULL DEFAULT 'A' CHECK (authority_class IN ('A', 'B', 'C', 'D')),
  idempotency_key TEXT NOT NULL UNIQUE,
  request_id TEXT NOT NULL,
  run_after TEXT,
  deadline TEXT,
  started_at TEXT,
  finished_at TEXT,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 3),
  timeout_seconds INTEGER NOT NULL DEFAULT 300 CHECK (timeout_seconds BETWEEN 1 AND 86400),
  cost_minor INTEGER NOT NULL DEFAULT 0 CHECK (cost_minor >= 0),
  tokens INTEGER NOT NULL DEFAULT 0 CHECK (tokens >= 0),
  result_json TEXT CHECK (result_json IS NULL OR json_valid(result_json)),
  error_code TEXT,
  error_message TEXT,
  error_retryable INTEGER CHECK (error_retryable IS NULL OR error_retryable IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (attempts <= max_attempts),
  CHECK (status <> 'succeeded' OR finished_at IS NOT NULL),
  FOREIGN KEY (parent_task_id) REFERENCES tasks(id) ON DELETE RESTRICT,
  FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE RESTRICT,
  FOREIGN KEY (policy_version_id) REFERENCES policy_versions(id) ON DELETE RESTRICT
);

CREATE INDEX ix_tasks_status_priority_run_after ON tasks(status, priority, run_after);
CREATE INDEX ix_tasks_agent_status ON tasks(agent_id, status);
CREATE INDEX ix_tasks_request_id ON tasks(request_id);
CREATE INDEX ix_tasks_parent ON tasks(parent_task_id);

CREATE TABLE agent_actions (
  id TEXT PRIMARY KEY,
  task_id TEXT,
  agent_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  authority_class TEXT NOT NULL CHECK (authority_class IN ('A', 'B', 'C', 'D')),
  policy_version_id TEXT NOT NULL,
  subject_type TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_hash TEXT,
  decision TEXT NOT NULL CHECK (decision IN ('allowed', 'blocked', 'escalated')),
  reason TEXT NOT NULL,
  request_id TEXT NOT NULL,
  authorization_request_id TEXT,
  external_ref TEXT,
  details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (decision <> 'allowed' OR authority_class = 'A'),
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE RESTRICT,
  FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE RESTRICT,
  FOREIGN KEY (policy_version_id) REFERENCES policy_versions(id) ON DELETE RESTRICT,
  FOREIGN KEY (authorization_request_id) REFERENCES authorization_requests(id) ON DELETE RESTRICT
);

CREATE INDEX ix_agent_actions_agent_created ON agent_actions(agent_id, created_at);
CREATE INDEX ix_agent_actions_task_created ON agent_actions(task_id, created_at);
CREATE INDEX ix_agent_actions_policy ON agent_actions(policy_version_id);
CREATE INDEX ix_agent_actions_request_id ON agent_actions(request_id);
CREATE INDEX ix_agent_actions_authorization ON agent_actions(authorization_request_id);

CREATE TABLE authorization_requests (
  id TEXT PRIMARY KEY,
  action_type TEXT NOT NULL
    CHECK (action_type IN ('charge', 'refund', 'payout', 'terms_change', 'bank_account_change', 'other_restricted')),
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'authorized', 'used', 'expired', 'invalidated', 'denied')),
  amount_minor INTEGER NOT NULL DEFAULT 0 CHECK (amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (length(currency) = 3),
  counterparty TEXT NOT NULL,
  purpose TEXT NOT NULL,
  subject_type TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_hash TEXT NOT NULL CHECK (length(subject_hash) = 64),
  invoice_ref TEXT,
  requested_by_type TEXT NOT NULL CHECK (requested_by_type IN ('owner', 'guardian', 'staff', 'agent', 'system')),
  requested_by_id TEXT NOT NULL,
  authorized_by_type TEXT CHECK (authorized_by_type IS NULL OR authorized_by_type IN ('owner', 'guardian')),
  authorized_by_id TEXT,
  authorized_at TEXT,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  invalidated_at TEXT,
  invalidated_reason TEXT,
  provider_reference TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (action_type <> 'charge' OR amount_minor > 0),
  CHECK (
    (authorized_by_type IS NULL AND authorized_by_id IS NULL AND authorized_at IS NULL)
    OR
    (authorized_by_type IS NOT NULL AND authorized_by_id IS NOT NULL AND authorized_at IS NOT NULL)
  ),
  CHECK (status <> 'authorized' OR authorized_at IS NOT NULL),
  CHECK (status <> 'used' OR (authorized_at IS NOT NULL AND used_at IS NOT NULL)),
  CHECK (status <> 'invalidated' OR invalidated_at IS NOT NULL),
  CHECK (used_at IS NULL OR status = 'used'),
  CHECK (invalidated_at IS NULL OR status = 'invalidated'),
  CHECK (authorized_by_id IS NULL OR requested_by_type <> 'agent' OR authorized_by_id <> requested_by_id)
);

CREATE INDEX ix_authorization_requests_status_expiry
  ON authorization_requests(status, expires_at);
CREATE INDEX ix_authorization_requests_subject
  ON authorization_requests(subject_type, subject_id);

CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('user', 'owner', 'guardian', 'staff', 'customer', 'agent', 'system')),
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  subject_type TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  before_hash TEXT,
  after_hash TEXT,
  policy_version_id TEXT,
  request_id TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (policy_version_id) REFERENCES policy_versions(id) ON DELETE RESTRICT
);

CREATE INDEX ix_audit_events_created ON audit_events(created_at);
CREATE INDEX ix_audit_events_actor ON audit_events(actor_type, actor_id);
CREATE INDEX ix_audit_events_subject ON audit_events(subject_type, subject_id);
CREATE INDEX ix_audit_events_request_id ON audit_events(request_id);
CREATE INDEX ix_audit_events_policy_version ON audit_events(policy_version_id);

CREATE TABLE incidents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('S1', 'S2', 'S3')),
  status TEXT NOT NULL DEFAULT 'detected'
    CHECK (status IN (
      'detected', 'assigned', 'investigating', 'mitigating', 'verifying',
      'resolved', 'closed', 'escalated', 'reopened'
    )),
  scope TEXT NOT NULL,
  customer_impact TEXT NOT NULL,
  customer_safe_summary TEXT NOT NULL DEFAULT '',
  assigned_agent_id TEXT,
  owner_id TEXT,
  fix_author TEXT,
  root_cause TEXT,
  resolution_summary TEXT,
  resolution_evidence_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(resolution_evidence_json)),
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'pass', 'fail', 'inconclusive')),
  verified_by TEXT,
  verified_at TEXT,
  detected_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  started_at TEXT,
  resolved_at TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (verified_by IS NULL OR fix_author IS NULL OR verified_by <> fix_author),
  CHECK (
    status NOT IN ('resolved', 'closed')
    OR (verification_status = 'pass' AND verified_by IS NOT NULL AND verified_at IS NOT NULL AND resolved_at IS NOT NULL)
  ),
  CHECK (status <> 'closed' OR closed_at IS NOT NULL),
  FOREIGN KEY (assigned_agent_id) REFERENCES agents(id) ON DELETE RESTRICT
);

CREATE INDEX ix_incidents_status_severity ON incidents(status, severity);
CREATE INDEX ix_incidents_created ON incidents(created_at);

CREATE TABLE system_health_events (
  id TEXT PRIMARY KEY,
  component TEXT NOT NULL,
  check_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('healthy', 'degraded', 'unhealthy')),
  message TEXT NOT NULL DEFAULT '',
  latency_ms INTEGER CHECK (latency_ms IS NULL OR latency_ms >= 0),
  request_id TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(details_json)),
  observed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX ix_system_health_component_observed
  ON system_health_events(component, observed_at);
CREATE INDEX ix_system_health_status_observed
  ON system_health_events(status, observed_at);

-- Audit and agent-action records are append-only. Status changes live on the
-- mutable records; their evidence must never be rewritten.
CREATE TRIGGER trg_audit_events_no_update
BEFORE UPDATE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'audit_events is append-only');
END;

CREATE TRIGGER trg_audit_events_no_delete
BEFORE DELETE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'audit_events is append-only');
END;

CREATE TRIGGER trg_agent_actions_no_update
BEFORE UPDATE ON agent_actions
BEGIN
  SELECT RAISE(ABORT, 'agent_actions is append-only');
END;

CREATE TRIGGER trg_agent_actions_no_delete
BEFORE DELETE ON agent_actions
BEGIN
  SELECT RAISE(ABORT, 'agent_actions is append-only');
END;

CREATE TRIGGER trg_system_health_events_no_update
BEFORE UPDATE ON system_health_events
BEGIN
  SELECT RAISE(ABORT, 'system_health_events is append-only');
END;

CREATE TRIGGER trg_system_health_events_no_delete
BEFORE DELETE ON system_health_events
BEGIN
  SELECT RAISE(ABORT, 'system_health_events is append-only');
END;
