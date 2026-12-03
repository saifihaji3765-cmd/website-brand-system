#!/usr/bin/env bash
# Exercise encrypted backup creation, integrity rejection and isolated restore.
# The test uses synthetic source and database fixtures; it never touches real data.
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
WORK_DIR=$(mktemp -d "${TMPDIR:-/tmp}/website-brand-encrypted-test.XXXXXX")
trap 'rm -rf "$WORK_DIR"' EXIT

SOURCE="$WORK_DIR/source"
mkdir -p "$SOURCE/docs" "$SOURCE/.data" "$SOURCE/.next"
printf 'phase-1 encrypted backup test\n' > "$SOURCE/docs/keep.txt"
printf 'nested\n' > "$SOURCE/docs/nested.txt"
printf 'excluded local environment\n' > "$SOURCE/.env"
printf 'excluded production environment\n' > "$SOURCE/.env.production"
printf 'excluded database\n' > "$SOURCE/.data/foundation.db"
printf 'excluded build\n' > "$SOURCE/.next/build.txt"

DATABASE="$WORK_DIR/foundation.db"
node --input-type=module -e '
  import { DatabaseSync } from "node:sqlite";
  const db = new DatabaseSync(process.argv[1]);
  db.exec("CREATE TABLE probe(value TEXT)");
  db.prepare("INSERT INTO probe VALUES (?)").run("db-sentinel");
  db.close();
' "$DATABASE"

node "$SCRIPT_DIR/encrypted-backup.mjs" keygen "$WORK_DIR/backup.key" > "$WORK_DIR/key.json"
KEY_MODE=$(node -e '
  const fs = require("node:fs");
  process.stdout.write((fs.statSync(process.argv[1]).mode & 0o777).toString(8));
' "$WORK_DIR/backup.key")
if [ "$KEY_MODE" != "600" ]; then
  echo "key file mode is $KEY_MODE, expected 600" >&2
  exit 1
fi

SOURCE_DIR="$SOURCE" DATABASE_PATH="$DATABASE" \
  bash "$SCRIPT_DIR/encrypted-backup.sh" "$WORK_DIR/backup.key" "$WORK_DIR/backups" \
  > "$WORK_DIR/backup.json"

ENCRYPTED=$(node -e '
  const fs = require("node:fs");
  const result = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  if (typeof result.output !== "string") process.exit(1);
  process.stdout.write(result.output);
' "$WORK_DIR/backup.json")

if [ ! -f "$ENCRYPTED" ] || [ ! -f "$ENCRYPTED.sha256" ]; then
  echo "encrypted archive or checksum was not created" >&2
  exit 1
fi
if grep -a -q "phase-1 encrypted backup test" "$ENCRYPTED"; then
  echo "plaintext source content was found in the encrypted file" >&2
  exit 1
fi

bash "$SCRIPT_DIR/restore-encrypted-backup.sh" \
  "$WORK_DIR/backup.key" "$ENCRYPTED" "$WORK_DIR/restore" > "$WORK_DIR/restore.json"

diff -r "$SOURCE/docs" "$WORK_DIR/restore/source/docs"
test ! -e "$WORK_DIR/restore/source/.env"
test ! -e "$WORK_DIR/restore/source/.env.production"
test ! -e "$WORK_DIR/restore/source/.data"
test ! -e "$WORK_DIR/restore/source/.next"
test -f "$WORK_DIR/restore/database/foundation.db"

DATABASE_VALUE=$(node --input-type=module -e '
  import { DatabaseSync } from "node:sqlite";
  const db = new DatabaseSync(process.argv[1]);
  const row = db.prepare("SELECT value FROM probe").get();
  db.close();
  process.stdout.write(String(row.value));
' "$WORK_DIR/restore/database/foundation.db")
if [ "$DATABASE_VALUE" != "db-sentinel" ]; then
  echo "restored database content did not match" >&2
  exit 1
fi

node -e '
  const fs = require("node:fs");
  const bytes = fs.readFileSync(process.argv[1]);
  bytes[bytes.length - 1] ^= 1;
  fs.writeFileSync(process.argv[2], bytes, { mode: 0o600 });
' "$ENCRYPTED" "$WORK_DIR/tampered.enc"

if node "$SCRIPT_DIR/encrypted-backup.mjs" restore \
  "$WORK_DIR/backup.key" "$WORK_DIR/tampered.enc" "$WORK_DIR/tampered.tar.gz" \
  > /dev/null 2>&1; then
  echo "tampered encrypted file was accepted" >&2
  exit 1
fi
test ! -e "$WORK_DIR/tampered.tar.gz"

echo "encrypted backup/restore test passed: $ENCRYPTED"
