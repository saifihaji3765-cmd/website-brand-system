# Backup and Recovery — Phase 1

| Field | Value |
|---|---|
| Document ID | P1-BACKUP-01 |
| Version | 1.3 — owner backup deferral recorded |
| Date | 2026-12-03 |
| Status | Local plaintext and encrypted backup/restore verified; separate off-device backup **DEFERRED BY OWNER** on 2026-12-03 |
| Scope | Repository source archives and SQLite foundation database |
| Backup location used | `/data/data/com.termux/files/usr/tmp/opencode/backups/` |
| Related | `PHASE_1_IMPLEMENTATION_REPORT.md`, `DATABASE_SCHEMA_REFERENCE.md`, `BUILD_AND_CI_RUNBOOK.md` |

> No production data exists in Phase 1. This document proves that the source tree and development
> database can be archived and restored. It does not establish a production RPO/RTO, encrypted
> off-site storage, point-in-time recovery or a managed database backup service.
>
> **Owner decision (2026-12-03):** no separate paid or third-party backup service is provisioned at
> this stage. GitHub remains the remote source-control platform only. It preserves repository
> history; it does **not** automatically back up databases, user-uploaded files, project assets,
> local runtime data, secrets or credentials. Those categories require separate controls.

---

## 0. Owner decision — off-device backup deferred

| Field | Value |
|---|---|
| Status | **DEFERRED BY OWNER** — 2026-12-03 |
| Decision | Do not create a paid backup account, provision a bucket, purchase a service, or upload backup data |
| Source control | GitHub remains the remote source-control platform; repository history only |
| Preserved work | Existing local backup scripts, encrypted bundle scripts, restore scripts and recovery files are unchanged |
| Accepted risk | Device loss, theft or malware can destroy both the local archive and any locally held key; there is no off-device disaster-recovery copy |
| Deferred decisions | Provider, region, budget cap, bucket name, object lock/versioning, credential scope, key custody/escrow, retention, RPO/RTO and restore-drill cadence |
| Reopen condition | Explicit owner approval of provider, region, budget, destination and key custody |

### 0.1 What GitHub does and does not back up

| Data category | Covered by GitHub repository history? | Current Phase 1 handling |
|---|---|---|
| Tracked source, tests, docs, workflow | Yes, via commits and tags | Committed and pushed to `main` |
| Database (`.data/*.db`, WAL/SHM) | No | Local `VACUUM INTO` copies only; never committed |
| User-uploaded files and project assets | No | No uploads exist in Phase 1; future uploads need their own storage/backup control |
| Local runtime data, logs, build output | No | Excluded from Git and archives; remain device-local |
| Secrets and credentials | No — and must never be committed | `.env.example` only; real values remain outside the repository |

Do not describe GitHub source control as disaster recovery for any row above except tracked repository
history. Do not claim an off-device encrypted copy exists.

---

## 1. Backup assets

| Asset | Method | Tool |
|---|---|---|
| Repository source | Compressed tar archive excluding generated/dependency data | `scripts/backup-repository.sh` |
| Encrypted bundle | AES-256-GCM encrypted source archive plus optional SQLite copy with checksums | `scripts/encrypted-backup.sh` / `scripts/encrypted-backup.mjs` |
| Foundation database | SQLite `VACUUM INTO` consistent copy | `npm run db:backup` / `backupDatabase()` |
| Pre-Phase 1 workspace | Full verified archive before implementation | Recorded in §2 |

Backups are never committed. `.gitignore` excludes `*.db`, `.data/`, `logs/`, dependency trees,
build output and generated browser artefacts.

---

## 2. Pre-Phase 1 backup

| Field | Value |
|---|---|
| Archive | `/data/data/com.termux/files/usr/tmp/opencode/backups/website-brand-pre-phase1-20261202T190632.tar.gz` |
| SHA-256 | `03087148787052684ca96cc5cee1c4ac7736c615d91808869889dc32ca68dc62` |
| Contents | Full pre-implementation workspace, including `toolbox/node_modules` and `.venv` dependency trees; no local database, `.env` or logs |
| Restore test | Extracted into a temporary directory; zero path/hash differences; no path traversal |

This archive is the recovery point for the pre-implementation workspace.

---

## 3. Repository backup

### 3.1 Create

```bash
# Default: ~/backups/website-brand-<timestamp>.tar.gz
npm run backup

# Explicit destination or directory
BACKUP_DIR=/path/to/backups npm run backup
bash scripts/backup-repository.sh /path/to/backups/phase1.tar.gz
```

The script writes:

```text
<archive>.tar.gz
<archive>.tar.gz.sha256
<archive>.tar.gz.list
```

It prints a JSON summary with source, archive, checksum and entry count, and verifies the archive
with `gzip -t` and `sha256sum -c` before returning success.

### 3.2 Excluded content

| Excluded | Reason |
|---|---|
| `node_modules/`, `.venv/` | Reinstallable dependency trees |
| `.next/`, `out/`, `dist/`, `coverage/`, `.turbo/` | Build and test output |
| `.data/`, `*.db`, `*.sqlite*` | Local databases; backed up separately |
| `logs/`, `*.log` | Local runtime logs |
| `.env`, `.env.*` | Local environment values and secrets |
| `playwright-report/`, `test-results/`, `browser-profiles/`, `lighthouse-report/` | Generated test evidence |
| `toolbox/storage/` | Local research state |

`.git/` is **not** excluded, so a backup taken after repository initialisation includes Git
history. The pre-implementation archive in §2 was created before Git initialisation and therefore
does not contain `.git/`.

The earlier verified Phase 1 archive in §3.3 included three `toolbox/storage/` files despite this
document listing that path as excluded. Phase 1A adds the exclusion to the script and
`npm run test:backup` now asserts that dependency trees, build output, logs, `.env`, `.env.*`,
`toolbox/storage/`, databases and loose `*.log` files are absent before and after restore.

### 3.3 Verified Phase 1 archive

| Field | Value |
|---|---|
| Created | 2026-12-02 20:06 local |
| Source commit | `e4789c7` — `docs: record Phase 1 implementation evidence` |
| Archive | `/data/data/com.termux/files/usr/tmp/opencode/backups/website-brand-phase1-final-20261202T2006.tar.gz` |
| SHA-256 | `25c14111771739d9fc8bc2eb8c6cf31030d84461fdd17498f1e45fcbf1e4be0c` |
| Entries | 378 |
| Restored files | 233 |
| Restore target | `/data/data/com.termux/files/usr/tmp/opencode/restore-drill-phase1-final-20261202` |

The archive captures the complete Phase 1 source and Git history through commit `e4789c7`. This
document records the archive checksum in a subsequent documentation-only commit.

Restore drill checked:

- checksum `OK`,
- `package.json` present,
- `docs/phase-1/PHASE_1_IMPLEMENTATION_REPORT.md` present,
- `.git` present with both Phase 1 commits,
- `node_modules`, `.data`, `.next` and `logs` absent.

### 3.4 Restore

```bash
bash scripts/restore-repository.sh \
  /path/to/backups/website-brand-phase1-final-20261202T2006.tar.gz \
  /path/to/empty/restore-directory
```

The restore script:

1. Requires exactly two arguments.
2. Refuses a missing archive.
3. Verifies `<archive>.sha256` when present.
4. Refuses a non-empty target.
5. Extracts and prints the restored file count.

To replace a working tree, restore into a new directory and inspect before switching. Never extract
over the only copy.

---

### 3.5 Encrypted portable bundle

The plaintext tar archive is useful locally but must not be moved off-device unencrypted. The
encrypted bundle wraps the source archive and, when `DATABASE_PATH` is supplied, a consistent
SQLite copy.

```bash
npm run backup:keygen -- /secure/path/website-brand-backup.key
chmod 600 /secure/path/website-brand-backup.key

DATABASE_PATH=/absolute/path/.data/foundation.db \
  npm run backup:encrypt -- /secure/path/website-brand-backup.key /secure/backups

npm run backup:decrypt -- \
  /secure/path/website-brand-backup.key \
  /secure/backups/website-brand-backup-<timestamp>.tar.gz.enc \
  /secure/restore-drill
```

| Property | Implementation |
|---|---|
| Encryption | AES-256-GCM with a random 96-bit IV and authenticated header |
| Key | 32 random bytes, mode `0600`, must be outside the repository; group/other access is rejected |
| Integrity | GCM authentication tag plus SHA-256 of the plaintext archive and the encrypted file |
| Bundle | Source archive, source checksum/listing and optional `foundation.db` plus checksum |
| Transport | `<bundle>.sha256` is written beside the encrypted file |
| Restore | Verifies checksum, decrypts, restores source into `target/source`, copies DB into `target/database` |
| Isolation | Refuses non-empty targets and targets inside the repository; never writes the working database |

The regression test `npm run test:encrypted-backup` creates synthetic source and database fixtures,
round-trips them, checks excluded paths, verifies database content and confirms that a one-byte
tamper is rejected. It passed locally on 2026-12-03.

Key custody is not yet assigned. The encrypted file and its key are still on the same device, so
device loss still destroys both. A separate off-device backup is **DEFERRED BY OWNER** on
2026-12-03: no account, bucket, charge or upload was created. Do not claim disaster recovery or an
off-site encrypted copy. The toolchain is preserved and can be reused if the owner later approves a
destination and key custody.

---

## 4. Database backup

### 4.1 Create

```bash
APP_URL=http://127.0.0.1:3000 \
DATABASE_PATH=/absolute/path/.data/foundation.db \
npm run db:backup -- /path/to/backups/foundation-db-20261202.db
```

Output:

```json
{"path":"/path/to/backups/foundation-db-20261202.db","sizeBytes":212992,"checksum":"79c9c6c48da902ee88edab1d1ab8f1877740f228cb3c9367735fab9bb63a220e"}
```

`backupDatabase()` uses `VACUUM INTO`, which creates a consistent standalone database without
copying `-wal` or `-shm` sidecars. The checksum is SHA-256 over the resulting file.

### 4.2 Verify

```bash
sqlite3 /path/to/backups/foundation-db-20261202.db \
  "PRAGMA integrity_check; SELECT MAX(version) FROM schema_migrations;"
# ok
# 2
```

The automated test `packages/foundation/tests/backup.test.ts` also restores the copy, queries
records, checks `PRAGMA integrity_check = ok`, and confirms audit details remain redacted.

### 4.3 Phase 1A isolated migration drill

The working database was backed up and left untouched. A copy was upgraded to migration `2`, then
backed up and restored again:

| Step | Value |
|---|---|
| Working database SHA-256 before and after the drill | `db3e4ada0d3229ef79264b9b60bfbaa649c96fcc3eff60c79ac662116b8957b7` |
| Pre-migration backup SHA-256 | `79c9c6c48da902ee88edab1d1ab8f1877740f228cb3c9367735fab9bb63a220e` |
| Isolated upgrade output | `applied: [2]`, `alreadyApplied: [1]`, `currentVersion: 2` |
| Post-migration backup SHA-256 | `35ae0f4cb99434c7e520375b4f92bc1c31f2d83ec2ab0b75595cee5f047640c7` |
| Integrity and restore checks | `ok`; 10 tables; 12 triggers; 2 health rows |
| Restored copy SHA-256 | identical to the post-migration backup |

The drill proves upgrade and restore mechanics without overwriting the only working database. A
later local application smoke test appended two health observations to the working database; its
schema version remained `1` and its integrity check remained `ok`. No migration or restore wrote to
the working path. The current working database SHA-256 recorded on 2026-12-03 before and after the
execution pass is `64136f4860569e3eecc37c0324644f325dea859872cb7531645364088a4e218d`; the hash above is
the earlier Phase 1A drill value and is retained as historical evidence.

### 4.4 Restore

The backup is a complete SQLite database file:

```bash
cp /path/to/backups/foundation-db-20261202.db /absolute/path/.data/foundation.db
```

Before replacing:

1. Stop the application.
2. Move the current database aside; do not delete it.
3. Copy the backup into place.
4. Run `PRAGMA integrity_check`.
5. Run `npm run db:migrate` only if the backup predates a required migration.
6. Start the app and check `/api/health`.

SQLite WAL sidecars from the old database must not be mixed with the restored file. Remove or move
`foundation.db-wal` and `foundation.db-shm` only after preserving the current database.

---

## 5. Recovery scenarios

| Scenario | Procedure |
|---|---|
| Source file deleted or corrupted | Restore the latest repository archive into a new directory; inspect; copy the affected file; commit the fix |
| Bad commit | `git revert` or `git restore`; use the archive only if Git history is also lost |
| Database corrupted | Stop app, preserve current files, restore the latest `VACUUM INTO` copy, run integrity check |
| Bad migration | Restore the pre-migration database backup; fix the migration in a new version; re-run |
| Accidental dependency change | Restore `package.json` and `package-lock.json`, run `npm ci` |
| Secret committed | Rotate the secret first; remove from history only with an approved plan; assume exposure |
| Device lost | Restore repository and database archives to a new environment; reinstall dependencies; re-run migrations and tests |
| Encrypted bundle restore | Decrypt into a new empty directory outside the repository, verify source and database checksums, run integrity checks, then inspect before switching |
| Lost encryption key | **Not recoverable** unless an approved escrow copy exists; preserve key custody and test escrow before relying on the backup |
| Off-device loss | **Not covered** — the verified archives currently exist on the same device only |

---

## 6. Retention and off-device requirements

Phase 1 does not define production retention. Before production use, the owner must decide:

- backup frequency and retention period,
- encryption at rest and in transit,
- off-device and off-provider copies,
- access control and audit of restores,
- RPO and RTO,
- point-in-time recovery for the production database,
- deletion and legal-hold handling,
- restore-drill cadence and evidence retention.

**Current gap:** the verified plaintext and encrypted archives are on-device only. The encrypted
bundle is ready for transfer, but no remote destination, account, billing or key custody has been
approved. Do not call off-device backup complete until an encrypted copy is stored remotely, the
key is held separately, and a clean restore is exercised from that remote copy.

**Owner decision:** these items are deferred, not satisfied. No provider, region, budget cap,
bucket, object-lock/versioning setting, restore cadence or key custody has been approved. Reopen this
section only on explicit owner authorization; until then the risk in §0 remains accepted.

---

## 7. Safety rules

- Back up before a migration, dependency change, destructive command or repository rewrite.
- Never delete the only backup.
- Never commit an archive, database, `.env` or credential.
- Verify a restore, not only archive creation.
- Keep the encryption key outside the repository and never include it in a backup, shell history or chat log.
- Keep checksums with archives and record them in the change log.
- Do not run `git clean -fdx`, `rm -rf` or `npm audit fix --force` without a verified restore point.
- Treat a committed secret as compromised and rotate it.
