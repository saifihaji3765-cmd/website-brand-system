#!/usr/bin/env bash
# Restore an encrypted Phase 1 backup bundle into an isolated directory.
#
# Usage:
#   scripts/restore-encrypted-backup.sh <key-file> <encrypted-file> <target-directory>
#
# The target directory must be empty or must not exist. The working repository
# and database are never written to.
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "usage: $0 <key-file> <encrypted-file> <target-directory>" >&2
  exit 2
fi

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/.." && pwd)
KEY_FILE=$1
ENCRYPTED_FILE=$2
TARGET=$3

if [ ! -f "$KEY_FILE" ]; then
  echo "key file not found: $KEY_FILE" >&2
  exit 2
fi
if [ ! -f "$ENCRYPTED_FILE" ]; then
  echo "encrypted file not found: $ENCRYPTED_FILE" >&2
  exit 2
fi

mkdir -p "$(dirname "$TARGET")"
TARGET_PARENT=$(cd "$(dirname "$TARGET")" && pwd)
TARGET="$TARGET_PARENT/$(basename "$TARGET")"
case "$TARGET" in
  "$REPO_ROOT" | "$REPO_ROOT"/*)
    echo "restore target must be outside the repository: $TARGET" >&2
    exit 2
    ;;
esac
if [ -d "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
  echo "target directory is not empty: $TARGET" >&2
  exit 2
fi
mkdir -p "$TARGET"

WORK_DIR=$(mktemp -d "${TMPDIR:-/tmp}/website-brand-encrypted-restore.XXXXXX")
trap 'rm -rf "$WORK_DIR"' EXIT

if [ -f "$ENCRYPTED_FILE.sha256" ]; then
  (
    cd "$(dirname "$ENCRYPTED_FILE")"
    sha256sum -c "$(basename "$ENCRYPTED_FILE").sha256"
  )
fi

node "$SCRIPT_DIR/encrypted-backup.mjs" restore \
  "$KEY_FILE" "$ENCRYPTED_FILE" "$WORK_DIR/bundle.tar.gz" > "$WORK_DIR/decrypt.json"

mkdir -p "$WORK_DIR/unpacked"
tar -xzf "$WORK_DIR/bundle.tar.gz" -C "$WORK_DIR/unpacked"

if [ ! -f "$WORK_DIR/unpacked/source.tar.gz" ]; then
  echo "encrypted bundle does not contain a source archive" >&2
  exit 1
fi

bash "$SCRIPT_DIR/restore-repository.sh" \
  "$WORK_DIR/unpacked/source.tar.gz" "$TARGET/source" > "$TARGET/source-restore.json"

DATABASE_INCLUDED=false
DATABASE_INTEGRITY=not-run
if [ -f "$WORK_DIR/unpacked/foundation.db" ]; then
  DATABASE_INCLUDED=true
  if [ -f "$WORK_DIR/unpacked/foundation.db.sha256" ]; then
    (
      cd "$WORK_DIR/unpacked"
      sha256sum -c foundation.db.sha256
    )
  fi
  mkdir -p "$TARGET/database"
  cp "$WORK_DIR/unpacked/foundation.db" "$TARGET/database/foundation.db"
  if [ -f "$WORK_DIR/unpacked/foundation.db.sha256" ]; then
    cp "$WORK_DIR/unpacked/foundation.db.sha256" "$TARGET/database/foundation.db.sha256"
  fi
  if command -v sqlite3 > /dev/null 2>&1; then
    DATABASE_INTEGRITY=$(sqlite3 "$TARGET/database/foundation.db" "PRAGMA integrity_check;")
  fi
fi

printf '{\n'
printf '  "encrypted": "%s",\n' "$(cd "$(dirname "$ENCRYPTED_FILE")" && pwd)/$(basename "$ENCRYPTED_FILE")"
printf '  "target": "%s",\n' "$TARGET"
printf '  "sourceFiles": %s,\n' "$(find "$TARGET/source" -type f | wc -l | tr -d ' ')"
printf '  "databaseIncluded": %s,\n' "$DATABASE_INCLUDED"
printf '  "databaseIntegrity": "%s"\n' "$DATABASE_INTEGRITY"
printf '}\n'
