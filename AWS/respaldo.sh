#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/dulcinea
bucket=$(cat bucket)
marca=$(date -u +%Y%m%dT%H%M%SZ)
temporal=$(mktemp -d)
f="dulcinea-${marca}-$$.sqlite3"
limpiar(){ docker exec caja rm -f "/tmp/$f" || true;rm -f "$temporal/$f";rmdir "$temporal"; }
trap limpiar EXIT
docker exec caja python app/server.py backup "/tmp/$f"
docker cp "caja:/tmp/$f" "$temporal/$f"
test -s "$temporal/$f"
sha256sum "$temporal/$f"
aws s3 cp "$temporal/$f" "s3://$bucket/copias/$f" --region us-east-2 --sse AES256 --only-show-errors
echo "Guardado $f en copias/"
