-- Phase 1A integrity hardening.
--
-- Policy version content is append-only: a policy change requires a new
-- version, never an in-place rewrite. Incident verification and closure
-- evidence is immutable after verification and closure.

CREATE TRIGGER trg_policy_versions_no_update
BEFORE UPDATE ON policy_versions
BEGIN
  SELECT RAISE(ABORT, 'policy_versions is append-only');
END;

CREATE TRIGGER trg_policy_versions_no_delete
BEFORE DELETE ON policy_versions
BEGIN
  SELECT RAISE(ABORT, 'policy_versions is append-only');
END;

CREATE TRIGGER trg_incidents_verified_evidence_immutable
BEFORE UPDATE ON incidents
WHEN (OLD.status IN ('resolved', 'closed') OR OLD.verification_status = 'pass')
  AND (
    NEW.resolution_evidence_json IS NOT OLD.resolution_evidence_json
    OR NEW.resolution_summary IS NOT OLD.resolution_summary
    OR NEW.verified_by IS NOT OLD.verified_by
    OR NEW.verified_at IS NOT OLD.verified_at
    OR NEW.customer_safe_summary IS NOT OLD.customer_safe_summary
    OR NEW.fix_author IS NOT OLD.fix_author
    OR NEW.root_cause IS NOT OLD.root_cause
    OR NEW.verification_status IS NOT OLD.verification_status
  )
BEGIN
  SELECT RAISE(ABORT, 'verified or closed incident evidence is immutable');
END;

CREATE TRIGGER trg_incidents_resolved_transition
BEFORE UPDATE ON incidents
WHEN OLD.status = 'resolved' AND NEW.status NOT IN ('resolved', 'closed', 'reopened')
BEGIN
  SELECT RAISE(ABORT, 'resolved incidents may only be closed or reopened');
END;

CREATE TRIGGER trg_incidents_closed_records_immutable
BEFORE UPDATE ON incidents
WHEN OLD.status = 'closed'
  AND (
    NEW.status NOT IN ('closed', 'reopened')
    OR NEW.closed_at IS NOT OLD.closed_at
    OR NEW.resolved_at IS NOT OLD.resolved_at
  )
BEGIN
  SELECT RAISE(ABORT, 'closed incident records are immutable except for reopening');
END;

CREATE TRIGGER trg_incidents_closed_no_delete
BEFORE DELETE ON incidents
WHEN OLD.status IN ('resolved', 'closed')
BEGIN
  SELECT RAISE(ABORT, 'resolved or closed incidents cannot be deleted');
END;
