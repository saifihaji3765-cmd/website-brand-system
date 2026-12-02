#!/usr/bin/env bash
# Exercise repository backup and restore against a synthetic fixture.
# This test runs on Linux CI and Android local shells; it does not use real data.
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
WORK_DIR=$(mktemp -d)
trap 'rm -rf "$WORK_DIR"' EXIT

SOURCE="$WORK_DIR/source"
RESTORED="$WORK_DIR/restored"
mkdir -p "$SOURCE/docs" "$SOURCE/node_modules/example" "$SOURCE/.next" "$SOURCE/.data" "$SOURCE/logs"

printf 'phase-1 backup test\n' > "$SOURCE/docs/keep.txt"
printf 'nested\n' > "$SOURCE/docs/nested.txt"
printf 'excluded dependency\n' > "$SOURCE/node_modules/example/index.js"
printf 'excluded build\n' > "$SOURCE/.next/build.txt"
printf 'excluded database\n' > "$SOURCE/.data/foundation.db"
printf 'excluded log\n' > "$SOURCE/logs/app.log"

SOURCE_DIR="$SOURCE" BACKUP_DIR="$WORK_DIR/backups" \
  bash "$SCRIPT_DIR/backup-repository.sh" > "$WORK_DIR/backup.json"

ARCHIVE=$(sed -n 's/.*"archive": "\(.*\)",/\1/p' "$WORK_DIR/backup.json")
if [ -z "$ARCHIVE" ] || [ ! -f "$ARCHIVE" ]; then
  echo "backup archive was not created" >&2
  exit 1
fi

if tar -tzf "$ARCHIVE" | grep -Eq '(^|/)(node_modules|\.next|\.data|logs)/'; then
  echo "backup contains an excluded directory" >&2
  exit 1
fi

bash "$SCRIPT_DIR/restore-repository.sh" "$ARCHIVE" "$RESTORED" > "$WORK_DIR/restore.json"

diff -r "$SOURCE/docs" "$RESTORED/docs"
test ! -e "$RESTORED/node_modules"
test ! -e "$RESTORED/.next"
test ! -e "$RESTORED/.data"
test ! -e "$RESTORED/logs"

echo "backup/restore test passed: $ARCHIVE"
