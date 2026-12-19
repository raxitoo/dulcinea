#!/usr/bin/env bash
# AWS CloudShell, Bash. Sin claves estáticas. Solo crea una pila nueva por cuenta.
set -euo pipefail
cd "$(dirname "$0")"
export AWS_REGION=us-east-2 AWS_DEFAULT_REGION=us-east-2 AWS_PAGER=""
pila=dulcinea-v5
modo=${1:-revisar}

sha256sum -c servidor.sha256
aws sts get-caller-identity --query 'Account' --output text
aws cloudformation validate-template --template-body file://pila.json --query Description --output text
if [[ "$modo" == revisar ]]; then
  echo 'Verificación terminada. Aún no se han creado recursos.'
  echo 'Para crear infraestructura con cargos, usa bash Dulcinea-AWS-V5.sh crear.'
  exit 0
fi
[[ $modo == crear || $modo == reanudar ]] || exit 2
if [[ $modo == crear ]]; then
  echo 'Se crearán EC2, EBS, una IP pública, S3, red y un rol IAM en us-east-2. Consumen créditos. Comprueba antes que sigues en el plan gratuito.'
  read -rp 'Escribe CREAR para continuar o pulsa Enter para salir. ' ok
  [[ "$ok" == CREAR ]] || exit 0
  aws cloudformation create-stack --stack-name "$pila" --template-body file://pila.json \
    --capabilities CAPABILITY_IAM --tags Key=Proyecto,Value=Dulcinea
fi
aws cloudformation wait stack-create-complete --stack-name "$pila" || { echo 'Consulta CloudFormation > dulcinea-v5 > Eventos.';exit 1; }
salida(){ aws cloudformation describe-stacks --stack-name "$pila" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue | [0]" --output text; }
bucket=$(salida Bucket)
ip=$(salida IP)
id=$(salida Servidor)
[[ $bucket =~ ^dulcinea-v5-archivo-[a-z0-9]+$ && $id == i-* ]] || { echo 'Revisa los identificadores de la pila.';exit 1; }
aws s3 cp servidor.tar.gz "s3://$bucket/servidor.tar.gz" --sse AES256 --only-show-errors
suma=$(cut -d' ' -f1 servidor.sha256)
cat <<FIN
La IP pública en Ohio es $ip
Bucket privado: $bucket
Abre EC2 > $id > Conectar > Session Manager y ejecuta:
sudo -i
mkdir -p /opt/dulcinea && cd /opt/dulcinea
aws s3 cp s3://$bucket/servidor.tar.gz . --region us-east-2
echo '$suma  servidor.tar.gz' | sha256sum -c - && tar xzf servidor.tar.gz && bash instalar.sh $ip $bucket

Acceso del equipo     https://$ip/
Acceso de los clientes https://$ip/carta/
FIN
