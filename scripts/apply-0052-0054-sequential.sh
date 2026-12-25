#!/usr/bin/env bash
# Apply 0052, then 0053, then 0054 — one at a time, with read-only checks.
# Does not DROP. Does not activate real Pay. Requires explicit confirmation.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CURRENT_REF="lhtcvnzstuqnawrfxxtd"
STALE_REF="vhqwitbrpqaiutjbundo"

if [[ "${APPLY_CONFIRM:-}" != "0052-0054" ]]; then
  echo "Refusing to apply. Set APPLY_CONFIRM=0052-0054 after snapshot + Founder authorization."
  echo "Dry sequence only:"
  echo "  1. PREFLIGHT_0052.sql"
  echo "  2. 0052_founder_delegation_ops_completion.sql"
  echo "  3. POSTCHECK_0052.sql"
  echo "  4. PREFLIGHT_0053_0054.sql"
  echo "  5. 0053_email_outbox_worker.sql"
  echo "  6. POSTCHECK_0053.sql"
  echo "  7. PREFLIGHT_0054.sql"
  echo "  8. 0054_email_outbox_retry_idempotency.sql"
  echo "  9. POSTCHECK_0054.sql"
  exit 2
fi

if [[ -z "${SUPABASE_DB_URL:-}" ]]; then
  echo "Set SUPABASE_DB_URL to the current project database. Do not use the anon key."
  exit 2
fi

if [[ "${SUPABASE_PROJECT_REF:-$CURRENT_REF}" == "$STALE_REF" ]]; then
  echo "Refusing stale project ref $STALE_REF. Use $CURRENT_REF."
  exit 2
fi

if [[ -n "${SUPABASE_PROJECT_REF:-}" && "${SUPABASE_PROJECT_REF}" != "$CURRENT_REF" ]]; then
  echo "SUPABASE_PROJECT_REF=${SUPABASE_PROJECT_REF} does not match current project $CURRENT_REF."
  exit 2
fi

if ! command -v psql >/dev/null 2>&1; then
  echo "psql is required for sequential apply and checks."
  exit 2
fi

run_sql() {
  local file="$1"
  echo "==> $file"
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f "$file"
}

run_sql scripts/sql/PREFLIGHT_0052.sql
run_sql supabase/migrations/0052_founder_delegation_ops_completion.sql
run_sql scripts/sql/POSTCHECK_0052.sql

run_sql scripts/sql/PREFLIGHT_0053_0054.sql
run_sql supabase/migrations/0053_email_outbox_worker.sql
run_sql scripts/sql/POSTCHECK_0053.sql

run_sql scripts/sql/PREFLIGHT_0054.sql
run_sql supabase/migrations/0054_email_outbox_retry_idempotency.sql
run_sql scripts/sql/POSTCHECK_0054.sql

echo "0052, 0053 and 0054 applied. Review postcheck output before starting the email worker."
