#!/usr/bin/env bash
# Creates a compressed PostgreSQL backup and prunes old ones.
# Usage: DATABASE_URL=postgres://... BACKUP_DIR=./backups RETENTION_DAYS=30 npm run backup
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL is required}"
DIR="${BACKUP_DIR:-./backups}"
KEEP="${RETENTION_DAYS:-30}"
mkdir -p "$DIR"
FILE="$DIR/topically-$(date -u +%Y%m%d-%H%M%S).dump"
pg_dump --format=custom --no-owner --no-privileges --file="$FILE" "${DATABASE_URL_UNPOOLED:-$DATABASE_URL}"
pg_restore --list "$FILE" > /dev/null
if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  openssl enc -aes-256-cbc -pbkdf2 -salt -in "$FILE" -out "$FILE.enc" -pass env:BACKUP_PASSPHRASE
  rm "$FILE"; FILE="$FILE.enc"
fi
if [ -n "${BACKUP_RCLONE_REMOTE:-}" ]; then rclone copy "$FILE" "$BACKUP_RCLONE_REMOTE"; fi
find "$DIR" -name 'topically-*.dump*' -mtime +"$KEEP" -delete
echo "Backup written to $FILE"
