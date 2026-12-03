#!/usr/bin/env bash
# Create a verified, compressed backup of the repository source tree.
#
# Usage:
#   scripts/backup-repository.sh [destination.tar.gz]
#
# Environment:
#   SOURCE_DIR  Directory to archive (default: repository root)
#   BACKUP_DIR  Directory for the default archive name (default: ~/backups)
#
# The archive excludes dependency trees, build output, local databases, logs
# and generated browser artefacts. A SHA-256 checksum and a file listing are
# written next to the archive.
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SOURCE_DIR=$(cd "${SOURCE_DIR:-$SCRIPT_DIR/..}" && pwd)
BACKUP_DIR=${BACKUP_DIR:-"$HOME/backups"}
DESTINATION=${1:-"$BACKUP_DIR/website-brand-$(date +%Y%m%d-%H%M%S).tar.gz"}

mkdir -p "$(dirname "$DESTINATION")"
DESTINATION="$(cd "$(dirname "$DESTINATION")" && pwd)/$(basename "$DESTINATION")"

EXCLUDES=(
  --exclude=node_modules
  --exclude=.venv
  --exclude=.next
  --exclude=out
  --exclude=dist
  --exclude=coverage
  --exclude=.turbo
  --exclude=.data
  --exclude=logs
  --exclude='*.log'
  --exclude=toolbox/storage
  --exclude=.env
  --exclude='.env.*'
  --exclude=playwright-report
  --exclude=test-results
  --exclude=browser-profiles
  --exclude=lighthouse-report
  --exclude='*.db'
  --exclude='*.db-shm'
  --exclude='*.db-wal'
  --exclude='*.sqlite'
  --exclude='*.sqlite3'
)

tar "${EXCLUDES[@]}" -czf "$DESTINATION" -C "$SOURCE_DIR" .
(
  cd "$(dirname "$DESTINATION")"
  sha256sum "$(basename "$DESTINATION")" > "$(basename "$DESTINATION").sha256"
  sha256sum -c "$(basename "$DESTINATION").sha256"
)
gzip -t "$DESTINATION"
tar -tzf "$DESTINATION" > "$DESTINATION.list"
test -s "$DESTINATION.list"

printf '{\n'
printf '  "source": "%s",\n' "$SOURCE_DIR"
printf '  "archive": "%s",\n' "$DESTINATION"
printf '  "checksum": "%s",\n' "$(cut -d' ' -f1 "$DESTINATION.sha256")"
printf '  "files": %s\n' "$(wc -l < "$DESTINATION.list" | tr -d ' ')"
printf '}\n'
