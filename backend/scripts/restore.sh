#!/usr/bin/env bash
# Puts a backup into an EMPTY database, then prints how many rows each table has. It never overwrites a database in use.
# Usage: RESTORE_URL=… scripts/restore.sh <file.dump.age> <private key file>
set -euo pipefail
: "${RESTORE_URL:?missing}"
url=${RESTORE_URL/postgresql+psycopg:/postgresql:}
file=${1:?give the backup file}; key=${2:?give the private key file}
tables=$(psql "$url" -XAtc "select count(*) from information_schema.tables where table_schema = 'public'")
[ "$tables" = 0 ] || { echo "This database already has $tables tables. Restore into an empty one." >&2; exit 1; }
age -d -i "$key" "$file" | pg_restore --no-owner --no-privileges --exit-on-error --single-transaction -d "$url"
"$(dirname "$0")/count_rows.sh" "$url"
