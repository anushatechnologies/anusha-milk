#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/tmp/dairyflow_backups"
BACKUP_FILE="${BACKUP_DIR}/dairyflow_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is not set."
  exit 1
fi

echo "[Backup] Dumping PostgreSQL to ${BACKUP_FILE}..."
pg_dump "${DATABASE_URL}" | gzip > "${BACKUP_FILE}"

if [ -n "${S3_BUCKET_NAME:-}" ]; then
  echo "[Backup] Uploading to s3://${S3_BUCKET_NAME}/backups/..."
  aws s3 cp "${BACKUP_FILE}" "s3://${S3_BUCKET_NAME}/backups/dairyflow_${TIMESTAMP}.sql.gz"
fi

# Retain local backups for 7 days
find "${BACKUP_DIR}" -type f -name "*.sql.gz" -mtime +7 -delete
echo "[Backup] Completed successfully."
