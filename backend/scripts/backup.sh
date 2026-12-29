#!/usr/bin/env bash
# Saves an encrypted copy of the database. Only the holder of the private key can open it.
# Usage: DATABASE_URL=… BACKUP_PUBLIC_KEY=age1… scripts/backup.sh <folder>
# Make the key pair once, on a trusted computer: age-keygen -o snf-backup-key.txt
set -euo pipefail
: "${DATABASE_URL:?missing}" "${BACKUP_PUBLIC_KEY:?missing}"
url=${DATABASE_URL/postgresql+psycopg:/postgresql:}
file="${1:?give a folder}/snf-$(date -u +%Y%m%dT%H%M%SZ).dump.age"
umask 077
trap 'rm -f "$file.part"' EXIT
pg_dump --format=custom --no-owner --no-privileges "$url" | age -r "$BACKUP_PUBLIC_KEY" -o "$file.part"
mv "$file.part" "$file"
echo "$file"
