#!/usr/bin/env bash
# Restauración manual y explícita. El operador coloca antes su copia elegida como recuperar.sqlite3.
set -euo pipefail
umask 077
cd /opt/dulcinea
bucket=$(cat bucket)
d=$(mktemp -d)
trap 'rm -f "$d/recuperar.sqlite3"; rmdir "$d"' EXIT
aws s3 cp "s3://$bucket/recuperar.sqlite3" "$d/" --region us-east-2 --only-show-errors
sha256sum "$d/recuperar.sqlite3"
read -rp 'Tras verificar la copia y cerrar los pedidos, escribe RESTAURAR para sustituir la caja. ' decision
[[ $decision == RESTAURAR ]] || exit 0
docker stop web
systemctl stop dulcinea-copia.timer
trap 'rm -f "$d/recuperar.sqlite3"; rmdir "$d";systemctl start dulcinea-copia.timer;docker start web' EXIT
bash respaldo.sh
docker cp "$d/recuperar.sqlite3" caja:/tmp/recuperar.sqlite3
docker exec --user 0 caja chown caja /tmp/recuperar.sqlite3
docker exec caja python app/server.py restore /tmp/recuperar.sqlite3
docker exec caja rm -f /tmp/recuperar.sqlite3
docker restart caja
echo 'Se cerraron las sesiones. Revisa la caja recuperada y borra el objeto de transferencia en S3.'
