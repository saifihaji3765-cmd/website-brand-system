# Deployment and Hosting

| Field | Value |
|---|---|
| Document ID | ARCH-13 |
| Version | 1.2 — Cloudflare Pages direction recorded |
| Date | 2026-12-03 |
| Status | Direction selected; deployment not authorized |
| Production host | Cloudflare Pages — selected direction only; no account, project or deployment |
| Current host | Android 13 / Termux — development only, **not production** |

---

## 1. Current reality

Verified constraints on the Android device:

- TypeScript 7.0.2 cannot run: `@typescript/typescript-android-arm64` is missing.
- Next.js Turbopack is unsupported on android/arm64.
- A webpack build succeeds only before a `tsconfig.json` exists; subsequent builds fail invoking
  `tsc`.
- Playwright is unsupported; only Chromium + CDP works.
- ~2.7 GB RAM available with one Chromium; background execution and battery are constrained.
- No stable public ingress, TLS termination, DDoS protection or managed backup is configured.

**Conclusion:** the phone is suitable for development, review, research and orchestration. It is
not the production web host, database, object store or always-on worker.

## 2. Production requirements

| Requirement | Target (proposed) |
|---|---|
| Public site availability | 99.5% launch, 99.9% later |
| TLS | Managed, auto-renewed |
| Performance | Global CDN/edge; budgets in `QA_AND_DELIVERY.md` |
| Data | Managed PostgreSQL, encrypted, point-in-time recovery |
| Files | Private object storage, signed access, versioning |
| Email | Transactional provider with SPF/DKIM/DMARC |
| Deployments | Reproducible, logged, reversible |
| Security | Least privilege, secret manager, headers/CSP, WAF/rate limits |
| Observability | Logs, metrics, errors, uptime, cost alerts |
| Region | Close to the primary market (unresolved) |
| Compliance | Data-processing terms, retention and deletion |

## 3. Environments

| Environment | Purpose | Data | Access | Deploy |
|---|---|---|---|---|
| Local | Development, design, content | Synthetic only | Developer | Manual |
| CI | Authoritative checks | Ephemeral | Automation | On PR/push |
| Preview | Per-PR/client review | Synthetic or approved client data | Authenticated/unguessable | Automatic |
| Staging | Release rehearsal, UAT | Synthetic/anonymised | Team + client as needed | Automatic from main |
| Production | Public site, portal, intake | Real customer data | Restricted | Policy-checked automation with independent QA |
| Worker | Research/audit jobs | Research evidence | Service identity | Manual/CI |

Preview deployments that contain client work must be protected (auth or unguessable URL) and
`noindex`.

## 4. Hosting options

> **Owner decision (2026-12-03):** Cloudflare Pages is the selected hosting direction for the public
> website. This is a direction only: no account, project, domain, build, preview, production
> deployment or paid plan is authorized. The options below remain the earlier evaluation and must be
> reconciled with ADR-035 before Phase 2 implementation. Private controllers, credentials, internal
> dashboards and client data stay outside the public repository and public hosting project.

| Option | Advantages | Disadvantages | Status |
|---|---|---|---|
| **A. Managed Next.js platform** + managed Postgres + object storage | Low ops, preview deploys, CDN/TLS, fast start | Recurring cost, platform limits, lock-in, vendor dependency | **Recommended for launch (proposed)** |
| **B. Container/VPS** + managed Postgres + object storage | Control, predictable runtime, portable | Patching, hardening, backups, scaling, on-call burden | Viable later |
| **C. Hybrid**: static marketing on CDN, app/API on container | Strong marketing performance, isolated app | Two deployment surfaces, more complexity | Optional later |
| **D. Android self-host** | No hosting fee | Unreliable, insecure, no SLA, background limits | **Rejected** |

Decision factors: budget (unresolved), team capacity, data residency, ability to run background
workers, 3D asset bandwidth, and whether serverless limits fit uploads/AI jobs.

## 5. Recommended production shape (proposed)

```
Users
  │ HTTPS
  ▼
CDN / Edge (TLS, caching, WAF/rate limits)
  │
  ├── Next.js web app (public site + portal + API)
  │        │
  │        ├── Managed PostgreSQL (primary + PITR)
  │        ├── Object storage (private uploads/assets)
  │        ├── Transactional email provider
  │        └── AI providers (budgeted, server-side only)
  │
  ├── Worker service (research, audits, AI analysis, reports)
  │        └── Sandboxed Chromium
  │
  └── Observability (logs, errors, uptime, cost alerts)
```

The web app must not run long research/audit jobs inline; those go to the worker/queue.

## 6. CI/CD pipeline

```
Pull request
  → install from lockfile
  → secret scan + dependency audit + license check
  → typecheck (Linux) + lint + format check
  → unit/integration tests (ephemeral DB)
  → production build
  → E2E + axe (Playwright on Linux)
  → preview deploy
  → Lighthouse audit on preview
  → review + merge

Main branch
  → repeat checks
  → staging deploy
  → smoke tests
  → deployment policy check (independent QA, backup, rollback, risk tier)
  → production deploy (recorded)
  → post-deploy smoke + monitoring
```

### 6.1 TypeScript/build strategy

| Context | Approach |
|---|---|
| Linux CI | Authoritative typecheck/build; TypeScript native Linux binary or pinned TS version |
| Android local | Pin a pure-JS TypeScript release (5.x) **or** rely on CI — requires an approved package change |
| Build mode | Turbopack on Linux; webpack fallback on Android if needed |
| Gate | No merge without CI typecheck/build |

This resolves the verified blocker without pretending the Android toolchain is healthy.

## 7. Database and storage

- Managed PostgreSQL with automated backups and point-in-time recovery.
- Separate migration credentials from runtime credentials.
- Migrations run before deploy, with a backup/snapshot and rollback plan.
- Private object storage; public assets served via CDN with immutable caching.
- Uploads use signed direct-to-storage uploads in production; validation/quarantine before
  promotion to the served bucket.
- Lifecycle rules for temp/quarantine files; versioning for important assets.

## 8. Domain, DNS, TLS and email

- Apex + `www` with a single canonical redirect.
- DNS provider with API access and MFA; registrar lock.
- Managed TLS with auto-renewal; HSTS after verification.
- Staging/preview on separate subdomains with `noindex`.
- Email: dedicated subdomain, SPF, DKIM, DMARC (`p=none` → `quarantine` → `reject` as confidence
  grows), bounce/complaint webhooks, suppression sync.
- Mailbox for human replies monitored; no sending from an unmonitored address.

## 9. Deploy process and authorization

1. Release candidate tagged with commit SHA.
2. CI gates pass (typecheck, tests, build, E2E, a11y, security, performance).
3. Independent QA verdict recorded; security sign-off for high-risk changes.
4. Backup/snapshot taken and rollback path verified.
5. Deployment policy check passes: risk tier, QA verdict, backup, rollback, monitoring, notification.
6. Deploy; monitor error rate and health checks.
7. Run post-deploy smoke tests.
8. Record deployment in `deployments` with version, status, policy version and evidence.
9. Announce/monitor; rollback if thresholds breach.

Routine releases deploy without owner approval. High-risk releases (for example a change that could
affect payment/legal/security scope, data migration with irreversible steps, or a first production
launch) follow the escalation policy and may require owner acceptance. No agent can verify its own
release, and no direct production edits or unlogged hotfixes are allowed.

## 10. Security headers and CSP

Baseline headers:

```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'self';
  object-src 'none'; form-action 'self'; ...
```

CSP must be finalised at implementation:

- nonce/hash-based scripts; avoid `unsafe-inline`;
- `connect-src` limited to the app and approved providers;
- `img-src` includes `data:`/`blob:` only as needed for 3D thumbnails;
- `worker-src 'self' blob:` if workers are used;
- `script-src 'wasm-unsafe-eval'` only if a WASM decoder requires it;
- no third-party scripts without review;
- test in report-only mode before enforcing.

## 11. Caching and delivery

- Hashed static assets: immutable, one-year cache.
- HTML: short TTL or ISR; purge on deploy.
- Private API/portal: `no-store`; never CDN-cached.
- Images: responsive formats (AVIF/WebP), width-based `srcset`, lazy loading below the fold.
- Fonts: self-hosted, subset, `font-display: swap`, preload only critical weights.
- Third-party scripts: avoid; if required, load after interaction and document the performance cost.
- 3D assets: immutable CDN caching with content hashes.

## 12. 3D asset delivery

- GLB/GLTF with Draco or meshopt compression; KTX2/Basis textures where supported.
- Assets versioned and served from the CDN with long cache; no unversioned overwrites.
- Lazy-load the scene; preload only the poster/first frame.
- Budget: initial 3D payload target to be set per level; no unbounded asset downloads.
- Fallback assets (image/video) served immediately.
- Range requests supported for large assets.
- Licence/provenance recorded for every model, texture and sound.

Tooling for compression is currently **missing**; production 3D requires adding and verifying it.

## 13. Rollback

- Keep the previous deployment artefact available.
- Database migrations must be backward-compatible for one release (expand/contract pattern).
- Rollback procedure: revert traffic/artefact, verify health, confirm data integrity.
- If a migration is destructive, restore from snapshot instead of code rollback.
- Record rollback reason and follow-up fix.
- Practice rollback in staging before launch.

## 14. Runbooks (to be written)

- Deploy and verify.
- Roll back a release.
- Restore database/files.
- Rotate a leaked secret.
- Disable agents/research/chatbot (kill switch).
- Handle provider outage (email, AI, hosting).
- Respond to cost spike.
- Recover domain/DNS/TLS.
- Handle email deliverability failure.
- Investigate a security incident.
- Delete/export customer data.

Runbooks live with the code, are versioned and tested.

## 15. Cost controls

- Set provider budgets and alerts at 70/90/100%.
- Cap AI and browser jobs; pause non-critical automation on anomaly.
- Use storage lifecycle rules; avoid duplicate assets.
- Monitor bandwidth/egress, especially 3D.
- Review hosting plan limits before launch campaigns.
- Record hosting and AI costs in the monitoring system.
- No paid tier upgrade without owner/guardian budget authorization.

## 16. Launch plan

1. Freeze content and scope.
2. Run full QA/security/performance gates.
3. Customer approval recorded.
4. Provision production DB/storage/email; verify DNS/TLS.
5. Restore/seed only approved reference data (no fake customers).
6. Deploy and smoke test.
7. Verify analytics/consent, forms, 3D fallback, portal auth.
8. Enable monitoring/alerts/backups.
9. Monitor closely for 72 hours; triage issues.
10. Publish launch communication only with approved claims.

## 17. Acceptance criteria

- [ ] Production host selected and documented.
- [ ] CI is authoritative and green.
- [ ] No production deploy without policy checks, independent QA and a rollback plan.
- [ ] Database/storage/email provisioned with least privilege.
- [ ] Backups and restore drill verified.
- [ ] Security headers/CSP verified.
- [ ] Monitoring/alerts active.
- [ ] Runbooks written and tested.
- [ ] Cost budgets and kill switches configured.
- [ ] Android is not serving production traffic.

## 18. Unresolved

| ID | Question | Owner | Phase |
|---|---|---|---|
| H1 | Cloudflare Pages direction selected; account/plan/deployment approval pending | Owner | 2 |
| H2 | Region/data residency | Owner + legal | 8 |
| H3 | Database/storage providers | Owner | 8 |
| H4 | Email provider and domain | Owner | 4 |
| H5 | Monitoring/error-tracking vendors | Owner | 8 |
| H6 | Worker host for research/audit | Owner | 8 |
| H7 | CI provider | Owner | 1 |
| H8 | Backup retention and DR targets | Owner | 8 |
| H9 | Domain/DNS registrar | Owner | 2 |
| H10 | Monthly infrastructure budget | Owner | 2 |
