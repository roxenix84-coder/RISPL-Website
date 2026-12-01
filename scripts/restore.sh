#!/usr/bin/env bash
# Restore an encrypted dump into the database named by DATABASE_URL. Use a scratch database to test.
set -euo pipefail
: "${DATABASE_URL:?}" "${BACKUP_PASSPHRASE:?}"
FILE="${1:?usage: restore.sh <dump.sql.gz.enc>}"
openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in "$FILE" | gunzip | psql "$DATABASE_URL" -v ON_ERROR_STOP=1
echo "Restored $FILE"
