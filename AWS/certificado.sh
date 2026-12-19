#!/usr/bin/env bash
# Instalar con consentimiento del titular. La renovación comprueba la nueva cadena antes de recargar.
set -euo pipefail
cd /opt/dulcinea
ip=$(cat dominio)
[[ $ip =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || exit 2
args=(-v "$PWD/letsencrypt:/etc/letsencrypt" -v "$PWD/validaciones:/var/www/acme" certbot/certbot:latest)
if [[ ${1:-} == alta ]];then
  if [[ ! -f letsencrypt/live/dulcinea/fullchain.pem ]]; then
    docker run --rm "${args[@]}" certonly --non-interactive --agree-tos --register-unsafely-without-email \
        --webroot -w /var/www/acme --preferred-profile shortlived --ip-address "$ip" --cert-name dulcinea
  fi
else
  docker run --rm "${args[@]}" renew --cert-name dulcinea --non-interactive --quiet
  docker exec web nginx -t
  docker exec web nginx -s reload
fi
openssl x509 -in letsencrypt/live/dulcinea/fullchain.pem -noout -enddate -checkend 86400
