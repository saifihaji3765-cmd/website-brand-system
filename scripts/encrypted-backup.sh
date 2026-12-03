#!/usr/bin/env bash
# Create an encrypted, portable Phase 1 backup bundle.
#
# Usage:
#   scripts/encrypted-backup.sh <key-file> <output-directory>
#
# Environment:
#   DATABASE_PATH  Optional SQLite database to include through `npm run db:backup`
#   SOURCE_DIR     Optional source tree override for scripts/backup-repository.sh
#
# The source archive is created in a temporary directory, bundled with an
# optional consistent database copy, encrypted with AES-256-GCM, and written
# outside the repository. Plaintext staging data is removed on exit.
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: $0 <key-file> <output-directory>" >&2
  exit 2
fi

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/.." && pwd)
KEY_FILE=$1
OUTPUT_DIR=$2

if [ ! -f "$KEY_FILE" ]; then
  echo "key file not found: $KEY_FILE" >&2
  exit 2
fi

mkdir -p "$(dirname "$OUTPUT_DIR")"
OUTPUT_PARENT=$(cd "$(dirname "$OUTPUT_DIR")" && pwd)
OUTPUT_DIR="$OUTPUT_PARENT/$(basename "$OUTPUT_DIR")"
case "$OUTPUT_DIR" in
  "$REPO_ROOT" | "$REPO_ROOT"/*)
    echo "output directory must be outside the repository: $OUTPUT_DIR" >&2
    exit 2
    ;;
esac
mkdir -p "$OUTPUT_DIR"

WORK_DIR=$(mktemp -d "${TMPDIR:-/tmp}/website-brand-encrypted-backup.XXXXXX")
trap 'rm -rf "$WORK_DIR"' EXIT

SOURCE_DIR="${SOURCE_DIR:-$REPO_ROOT}" \
  BACKUP_DIR="$WORK_DIR" \
  bash "$SCRIPT_DIR/backup-repository.sh" "$WORK_DIR/source.tar.gz" > "$WORK_DIR/source.json"

BUNDLE_CONTENTS=(source.tar.gz source.tar.gz.sha256 source.tar.gz.list)

if [ -n "${DATABASE_PATH:-}" ]; then
  if [ ! -f "$DATABASE_PATH" ]; then
    echo "database not found: $DATABASE_PATH" >&2
    exit 2
  fi
  DATABASE_ABSOLUTE=$(cd "$(dirname "$DATABASE_PATH")" && pwd)/$(basename "$DATABASE_PATH")
  APP_URL="${APP_URL:-http://127.0.0.1:3000}" \
    DATABASE_PATH="$DATABASE_ABSOLUTE" \
    npm run db:backup -- "$WORK_DIR/foundation.db" > "$WORK_DIR/database.json"
  DATABASE_SHA=$(node -e '
    const fs = require("node:fs");
    const result = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    if (typeof result.checksum !== "string" || !/^[a-f0-9]{64}$/.test(result.checksum)) {
      process.exit(1);
    }
    process.stdout.write(result.checksum);
  ' "$WORK_DIR/database.json")
  printf '%s  foundation.db\n' "$DATABASE_SHA" > "$WORK_DIR/foundation.db.sha256"
  BUNDLE_CONTENTS+=(foundation.db foundation.db.sha256)
fi

tar -czf "$WORK_DIR/bundle.tar.gz" -C "$WORK_DIR" "${BUNDLE_CONTENTS[@]}"

TIMESTAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUTPUT_FILE="$OUTPUT_DIR/website-brand-backup-$TIMESTAMP.tar.gz.enc"
node "$SCRIPT_DIR/encrypted-backup.mjs" encrypt "$KEY_FILE" "$WORK_DIR/bundle.tar.gz" "$OUTPUT_FILE"
