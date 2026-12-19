#!/usr/bin/env bash
# Sesión privada de Systems Manager, como root. Exclusivo para una máquina nueva.
set -euo pipefail
umask 077
cd /opt/dulcinea
[[ $EUID == 0 && $PWD == /opt/dulcinea ]] || exit 1
host=${1:?falta IP}
bucket=${2:?falta bucket}
[[ $host =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ && $bucket =~ ^dulcinea-v5-archivo-[a-z0-9]+$ ]] || exit 2
echo 'El HTTPS de esta IP usará un certificado público de corta duración de Let’s Encrypt.'
echo 'Lee el acuerdo en https://letsencrypt.org/repository/ antes de continuar.'
read -rp 'Si aceptas las condiciones de Let’s Encrypt, escribe ACEPTO. ' acuerdo
[[ $acuerdo == ACEPTO ]] || exit 1
dnf install -y docker
systemctl enable --now docker
if docker container inspect web >/dev/null 2>&1;then
  echo 'Ya existe un servidor web. Usa la guía de mantenimiento para continuar.';exit 1
fi
if ! docker container inspect caja >/dev/null 2>&1;then
  docker build --pull -t dulcinea:v5 .
  docker pull nginx:alpine\n  docker pull certbot/certbot:latest
  docker network inspect dulcinea >/dev/null 2>&1 || docker network create dulcinea
  docker volume create dulce-datos
  install -d -m 755 ajustes
  echo 0 > ajustes/ia; chmod 644 ajustes/ia
  docker run -d --name caja --network dulcinea --restart unless-stopped \
    --log-driver local --security-opt no-new-privileges \
    -e AWS_DEFAULT_REGION=us-east-2 -e AWS_METADATA_SERVICE_NUM_ATTEMPTS=3 \
    -v dulce-datos:/datos -v "$PWD/ajustes:/ajustes:ro" dulcinea:v5
else
  docker start caja
fi
echo 'Elige una clave nueva y exclusiva para administración. Los caracteres no se muestran.'
docker exec -it caja python app/server.py password
echo 'Anota la semilla en tu autenticador personal como TOTP, 6 cifras y 30 segundos. Es privada.'
docker exec caja python app/server.py clave
read -rp 'Cuando tengas el código en el autenticador, escribe LISTO. ' hecho
[[ "$hecho" == LISTO ]] || { echo 'Alta interrumpida. Repite la línea de instalación.'; exit 1; }
echo "$bucket" > bucket
echo "$host" > dominio
chmod 600 bucket dominio
cat >/etc/systemd/system/dulcinea-copia.service <<'UNIT'
[Unit]
Description=Copia privada de Dulcinea en S3
After=docker.service network-online.target
[Service]
Type=oneshot
ExecStart=/bin/bash /opt/dulcinea/respaldo.sh
UNIT
cat >/etc/systemd/system/dulcinea-copia.timer <<'UNIT'
[Unit]
Description=Copia diaria de Dulcinea
[Timer]
OnCalendar=*-*-* 09:30:00 UTC
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now dulcinea-copia.timer
systemctl start dulcinea-copia.service
mkdir -p letsencrypt validaciones
chmod 755 validaciones
sed "s/IP_DE_AWS/$host/g" frente.conf > web.conf
chmod 644 web.conf
# Solo el directorio de desafíos es público durante la solicitud inicial.
docker run -d --name validar-dulcinea -p 80:80 -v "$PWD/validaciones:/usr/share/nginx/html:ro" nginx:alpine
trap 'docker rm -f validar-dulcinea >/dev/null 2>&1 || true' EXIT
bash certificado.sh alta
docker rm -f validar-dulcinea
trap - EXIT
docker run -d --name web --network dulcinea --restart unless-stopped --log-driver local \
  -p 80:80 -p 443:443 -v "$PWD/web.conf:/etc/nginx/conf.d/default.conf:ro" \
  -v "$PWD/letsencrypt:/etc/letsencrypt:ro" -v "$PWD/validaciones:/var/www/acme:ro" nginx:alpine
cat >/etc/systemd/system/dulcinea-tls.service <<'UNIT'
[Unit]
Description=Renovar certificado IP de Dulcinea
After=network-online.target docker.service
[Service]
Type=oneshot
ExecStart=/bin/bash /opt/dulcinea/certificado.sh
UNIT
cat >/etc/systemd/system/dulcinea-tls.timer <<'UNIT'
[Unit]
Description=Comprobar certificado dos veces al día
[Timer]
OnCalendar=*-*-* 02,14:20:00 UTC
RandomizedDelaySec=900
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now dulcinea-tls.timer
docker exec web nginx -t
curl -fsS --retry 6 --retry-all-errors --retry-delay 3 --connect-to "${host}:443:127.0.0.1:443" "https://$host/carta/" -o /dev/null
echo "Comprueba en dos dispositivos distintos https://$host/ y https://$host/carta/"
echo 'Revisa journalctl -u dulcinea-copia.service -n 15 y systemctl list-timers'
