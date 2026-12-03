#!/usr/bin/env bash
# Exercise repository backup and restore against a synthetic fixture.
# This test runs on Linux CI and Android local shells; it does not use real data.
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
WORK_DIR=$(mktemp -d)
trap 'rm -rf "$WORK_DIR"' EXIT

SOURCE="$WORK_DIR/source"
RESTORED="$WORK_DIR/restored"
mkdir -p "$SOURCE/docs" "$SOURCE/node_modules/example" "$SOURCE/.next" \
  "$SOURCE/.data" "$SOURCE/logs" "$SOURCE/toolbox/storage"

printf 'phase-1 backup test\n' > "$SOURCE/docs/keep.txt"
printf 'nested\n' > "$SOURCE/docs/nested.txt"
printf 'excluded dependency\n' > "$SOURCE/node_modules/example/index.js"
printf 'excluded build\n' > "$SOURCE/.next/build.txt"
printf 'excluded database\n' > "$SOURCE/.data/foundation.db"
printf 'excluded log\n' > "$SOURCE/logs/app.log"
printf 'excluded loose log\n' > "$SOURCE/loose.log"
printf 'excluded research state\n' > "$SOURCE/toolbox/storage/state.json"
printf 'excluded local environment\n' > "$SOURCE/.env"
printf 'excluded production environment\n' > "$SOURCE/.env.production"

SOURCE_DIR="$SOURCE" BACKUP_DIR="$WORK_DIR/backups" \
  bash "$SCRIPT_DIR/backup-repository.sh" > "$WORK_DIR/backup.json"

ARCHIVE=$(sed -n 's/.*"archive": "\(.*\)",/\1/p' "$WORK_DIR/backup.json")
if [ -z "$ARCHIVE" ] || [ ! -f "$ARCHIVE" ]; then
  echo "backup archive was not created" >&2
  exit 1
fi

LISTING="$WORK_DIR/archive.list"
tar -tzf "$ARCHIVE" > "$LISTING"

if grep -Eq \
  '(^|/)(node_modules|\.next|\.data|logs)/|(^|/)toolbox/storage/|\.log$|(^|/)\.env($|\.)' "$LISTING"; then
  echo "backup contains an excluded path" >&2
  grep -E \
    '(^|/)(node_modules|\.next|\.data|logs)/|(^|/)toolbox/storage/|\.log$|(^|/)\.env($|\.)' "$LISTING" >&2
  exit 1
fi

if ! grep -Eq '(^|/)docs/keep.txt$' "$LISTING"; then
  echo "backup is missing required documentation" >&2
  exit 1
fi

bash "$SCRIPT_DIR/restore-repository.sh" "$ARCHIVE" "$RESTORED" > "$WORK_DIR/restore.json"

diff -r "$SOURCE/docs" "$RESTORED/docs"
test ! -e "$RESTORED/node_modules"
test ! -e "$RESTORED/.next"
test ! -e "$RESTORED/.data"
test ! -e "$RESTORED/logs"
test ! -e "$RESTORED/toolbox/storage"
test ! -e "$RESTORED/loose.log"
test ! -e "$RESTORED/.env"
test ! -e "$RESTORED/.env.production"

echo "backup/restore test passed: $ARCHIVE"
