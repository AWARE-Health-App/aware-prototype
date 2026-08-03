#!/usr/bin/env bash
# =============================================================================
# LocalStack S3 Initialization Script
# =============================================================================
# This script runs automatically when LocalStack is ready
# (placed in /etc/localstack/init/ready.d/ via docker-compose volume mount).
#
# What it does:
#   1. Creates the S3 bucket: aware-health-forecasts-local
#   2. Uploads all seed forecast JSON files from /data/forecasts/
#
# The awslocal CLI wrapper is pre-installed in the LocalStack image and
# automatically routes all commands to the local endpoint (no --endpoint-url needed).
# =============================================================================

set -euo pipefail

BUCKET="aware-health-forecasts-local"
DATA_DIR="/data/forecasts"

echo "[init-s3] Starting S3 initialization..."

# --- Create bucket (idempotent: skip if already exists) ---
if awslocal s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  echo "[init-s3] Bucket '$BUCKET' already exists — skipping creation."
else
  awslocal s3api create-bucket --bucket "$BUCKET"
  echo "[init-s3] ✅ Bucket created: s3://$BUCKET"
fi

# --- Upload seed forecast files ---
if [ -d "$DATA_DIR" ]; then
  for f in "$DATA_DIR"/*.json; do
    [ -f "$f" ] || continue  # Skip if glob matches nothing
    key="forecasts/$(basename "$f")"
    awslocal s3 cp "$f" "s3://$BUCKET/$key" --content-type "application/json"
    echo "[init-s3] ✅ Uploaded: s3://$BUCKET/$key"
  done
else
  echo "[init-s3] WARNING: Data directory '$DATA_DIR' not found — no seed files uploaded."
fi

echo "[init-s3] ✅ S3 initialization complete."
