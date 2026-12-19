"""Genera la infraestructura y el paquete de producción sin accesos, movimientos ni existencias."""
from pathlib import Path
import json, tarfile, tempfile, os, shutil, zipfile, hashlib, subprocess
here=Path(__file__).resolve().parent
root=here.parent
os.chdir(here)
ref=lambda name:{'Ref':name}
attr=lambda name,key:{'Fn::GetAtt':[name,key]}
sub=lambda s:{'Fn::Sub':s}
resources={}
def add(name,kind,props,**extra):
    resources[name]={'Type':'AWS::'+kind,'Properties':props,**extra}
    return ref(name)
vpc=add('Red','EC2::VPC',dict(CidrBlock='10.76.0.0/16',EnableDnsSupport=True,EnableDnsHostnames=True))
ig=add('Salida','EC2::InternetGateway',{})
add('Conexion','EC2::VPCGatewayAttachment',dict(VpcId=vpc,InternetGatewayId=ig))
subnet=add('Subred','EC2::Subnet',dict(VpcId=vpc,CidrBlock='10.76.1.0/24',MapPublicIpOnLaunch=False))
table=add('Tabla','EC2::RouteTable',dict(VpcId=vpc))
add('Internet','EC2::Route',dict(RouteTableId=table,DestinationCidrBlock='0.0.0.0/0',GatewayId=ig),DependsOn='Conexion')
add('Ruta','EC2::SubnetRouteTableAssociation',dict(RouteTableId=table,SubnetId=subnet))
sg=add('Web','EC2::SecurityGroup',dict(VpcId=vpc,GroupDescription='Dulcinea HTTP para HTTPS y certificados',
    SecurityGroupIngress=[dict(IpProtocol='tcp',FromPort=p,ToPort=p,CidrIp='0.0.0.0/0') for p in (80,443)]))
bucket=add('Archivo','S3::Bucket',dict(
    PublicAccessBlockConfiguration=dict(BlockPublicAcls=True,BlockPublicPolicy=True,IgnorePublicAcls=True,RestrictPublicBuckets=True),
    BucketEncryption={'ServerSideEncryptionConfiguration':[{'ServerSideEncryptionByDefault':{'SSEAlgorithm':'AES256'}}]},
    VersioningConfiguration={'Status':'Enabled'},
    LifecycleConfiguration={'Rules':[dict(Id='CopiasDiarias',Prefix='copias/',Status='Enabled',ExpirationInDays=35,NoncurrentVersionExpirationInDays=7)]}),
    DeletionPolicy='Retain',UpdateReplacePolicy='Retain')
add('SoloTLS','S3::BucketPolicy',dict(Bucket=bucket,PolicyDocument={'Version':'2012-10-17','Statement':[{
    'Effect':'Deny','Principal':'*','Action':'s3:*','Resource':[attr('Archivo','Arn'),sub('${Archivo.Arn}/*')],
    'Condition':{'Bool':{'aws:SecureTransport':'false'}}}]}))
role=add('Rol','IAM::Role',dict(
    AssumeRolePolicyDocument={'Version':'2012-10-17','Statement':[dict(Effect='Allow',Principal={'Service':'ec2.amazonaws.com'},Action='sts:AssumeRole')]},
    ManagedPolicyArns=['arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore'],
    Policies=[dict(PolicyName='Dulcinea',PolicyDocument={'Version':'2012-10-17','Statement':[
        dict(Effect='Allow',Action='s3:GetObject',Resource=[sub('${Archivo.Arn}/servidor.tar.gz'),sub('${Archivo.Arn}/recuperar.sqlite3')]),
        dict(Effect='Allow',Action='s3:PutObject',Resource=sub('${Archivo.Arn}/copias/*')),
        dict(Effect='Allow',Action='bedrock:InvokeModel',Resource='arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-micro-v1:0')
    ]})]))
perfil=add('Perfil','IAM::InstanceProfile',dict(Roles=[role]))
server=add('Caja','EC2::Instance',dict(
    IamInstanceProfile=perfil,InstanceType='t3.micro',ImageId=ref('Linux'),SecurityGroupIds=[sg],SubnetId=subnet,
    MetadataOptions=dict(HttpEndpoint='enabled',HttpTokens='required',HttpPutResponseHopLimit=2),
    Tags=[dict(Key='Name',Value='Dulcinea-V5')],
    BlockDeviceMappings=[dict(DeviceName='/dev/xvda',Ebs=dict(VolumeType='gp3',VolumeSize=16,Encrypted=True,DeleteOnTermination=False))]),
    DependsOn=['Internet','Ruta'])
ip=add('Direccion','EC2::EIP',dict(Domain='vpc',InstanceId=server),DependsOn='Conexion')
template={'AWSTemplateFormatVersion':'2010-09-09','Description':'Dulcinea V5 - Caja y carta en un solo servidor en us-east-2',
          'Parameters':{'Linux':{'Type':'AWS::SSM::Parameter::Value<AWS::EC2::Image::Id>','Default':'/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64'}},
          'Resources':resources,'Outputs':{k:dict(Value=v) for k,v in dict(Servidor=server,IP=ip,Bucket=bucket).items()}}
Path('pila.json').write_text(json.dumps(template,indent=2)+'\n')
with tempfile.TemporaryDirectory() as temp:
    tmp=Path(temp)
    shutil.copytree(root/'app',tmp/'app',ignore=shutil.ignore_patterns('__pycache__','*.pyc','*.sqlite*','*.env','precios-v3.json'))
    p=tmp/'app/catalogo.json'
    items=json.loads(p.read_text(encoding='utf8'))
    for a in items:a.update(stock=0,cost=0,ref=0)
    p.write_text(json.dumps(items,ensure_ascii=False,indent=2),encoding='utf8')
    for f in ['LICENSE.txt']:shutil.copy2(root/f,tmp/f)
    for f in ['instalar.sh','respaldo.sh','recuperar.sh','certificado.sh','frente.conf']:shutil.copy2(f,tmp/f)
    (tmp/'requirements.txt').write_text((root/'requirements.txt').read_text().strip()+'\nboto3>=1.35.90,<2\n')
    docker=(root/'Dockerfile').read_text().split('CMD [')[0]+"""CMD ["sh","-c","export DUL_BEDROCK=$(cat /ajustes/ia 2>/dev/null || echo 0); exec python app/server.py"]\n"""
    (tmp/'Dockerfile').write_text(docker)
    # El contenedor se ejecuta sin privilegios. Normalizamos permisos antes de crear el paquete.
    for x in (tmp/'app').rglob('*'):x.chmod(0o755 if x.is_dir() else 0o644)
    (tmp/'app').chmod(0o755)
    dest=tmp/'servidor.tar.gz' 
    with tarfile.open(dest,'w:gz') as archive:
        for x in sorted(tmp.iterdir()):
            if x!=dest:archive.add(x,arcname=x.name)
    checksum=hashlib.sha256(dest.read_bytes()).hexdigest()+'  servidor.tar.gz\n'
    # Un archivo para CloudShell. El ZIP queda reservado a los instaladores.
    import base64,textwrap
    pre="""#!/usr/bin/env bash
# Dulcinea 5 · Ejecutar desde AWS CloudShell con Bash. No contiene accesos.
# 'revisar' comprueba el paquete sin crear infraestructura.
# 'crear' pide conformidad antes de crear recursos. 'reanudar' lee una pila existente.
set -euo pipefail
umask 077
carpeta=$(mktemp -d)
trap 'rm -rf -- "$carpeta"' EXIT
cd "$carpeta"
"""
    for item in [Path('lanzar.sh'),Path('pila.json')]:
        pre+="cat > "+item.name+" <<'DULFIN'\n"+item.read_text().rstrip()+"\nDULFIN\n"
    pre+="printf '%s\\n' '"+checksum.strip()+"' > servidor.sha256\n"
    pre+="base64 -d > servidor.tar.gz <<'DULFIN'\n"+base64.encodebytes(dest.read_bytes()).decode().rstrip()+"\nDULFIN\n"
    pre+='bash lanzar.sh "$@"\n'
    target=here/'Dulcinea-AWS-V5.sh'
    target.write_text(pre)
    target.chmod(0o700)
    print('Producción ·',len(items),'productos,',len(resources),'recursos. SHA256',checksum.split()[0])
