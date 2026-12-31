#!/usr/bin/env bash
# Apply pending supabase/migrations to the linked remote.
# Requires: SUPABASE_PROJECT_REF plus SUPABASE_ACCESS_TOKEN, OR SUPABASE_DB_URL.
# Do not default to a stale project ref.
set -euo pipefail
if [[ -z "${SUPABASE_PROJECT_REF:-}" && -z "${SUPABASE_DB_URL:-}" ]]; then
  echo "Set SUPABASE_PROJECT_REF to the current project, or SUPABASE_DB_URL."
  exit 2
fi
REF="${SUPABASE_PROJECT_REF:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
if [[ -n "${SUPABASE_DB_URL:-}" ]]; then
  npx --yes supabase db push --db-url "$SUPABASE_DB_URL" --include-all
  exit 0
fi
if [[ -n "${SUPABASE_ACCESS_TOKEN:-}" ]]; then
  npx --yes supabase link --project-ref "$REF" -p "${SUPABASE_DB_PASSWORD:-}" <<< "" || true
  npx --yes supabase db push
  exit 0
fi
echo "Set SUPABASE_DB_URL or SUPABASE_ACCESS_TOKEN (+ DB password for link)."
exit 2
