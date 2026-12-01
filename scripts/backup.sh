#!/usr/bin/env bash
# Nightly encrypted dump, kept 30 days (TD10). Needs pg_dump and openssl.
set -euo pipefail
: "${DATABASE_URL:?}" "${BACKUP_PASSPHRASE:?}"
DIR="${BACKUP_DIR:-./backups}"; mkdir -p "$DIR"
OUT="$DIR/rispl-$(date -u +%Y%m%dT%H%M%SZ).sql.gz.enc"
pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip -9 | \
  openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_PASSPHRASE -out "$OUT"
find "$DIR" -name 'rispl-*.sql.gz.enc' -mtime +30 -delete
echo "Wrote $OUT"
