#!/usr/bin/env bash
# Restore a repository backup created by scripts/backup-repository.sh.
#
# Usage:
#   scripts/restore-repository.sh <archive.tar.gz> <target-directory>
#
# The target directory must be empty or must not exist. When a sibling
# .sha256 file exists, the archive is verified before extraction.
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: $0 <archive.tar.gz> <target-directory>" >&2
  exit 2
fi

ARCHIVE=$1
TARGET=$2

if [ ! -f "$ARCHIVE" ]; then
  echo "archive not found: $ARCHIVE" >&2
  exit 2
fi

if [ -f "$ARCHIVE.sha256" ]; then
  (
    cd "$(dirname "$ARCHIVE")"
    sha256sum -c "$(basename "$ARCHIVE").sha256"
  )
fi

if [ -d "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
  echo "target directory is not empty: $TARGET" >&2
  exit 2
fi

mkdir -p "$TARGET"
tar -xzf "$ARCHIVE" -C "$TARGET"

printf '{\n'
printf '  "archive": "%s",\n' "$ARCHIVE"
printf '  "target": "%s",\n' "$(cd "$TARGET" && pwd)"
printf '  "restoredFiles": %s\n' "$(find "$TARGET" -type f | wc -l | tr -d ' ')"
printf '}\n'
