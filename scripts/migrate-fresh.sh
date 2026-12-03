#!/usr/bin/env bash
# Apply migrations twice to an isolated temporary database.
#
# This verifies a clean install and idempotency without touching the working
# database under .data/ or the rest of the repository.
set -euo pipefail

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT

export DATABASE_PATH="$TMP_DIR/foundation.db"
export APP_URL=${APP_URL:-http://127.0.0.1:3000}
export NODE_ENV=${NODE_ENV:-test}

npm run db:migrate
npm run db:migrate
