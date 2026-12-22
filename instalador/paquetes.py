"""Construye solo paquetes de instalación. Las fuentes y el servidor viajan por separado."""
from pathlib import Path
import os,subprocess,shutil,zipfile,hashlib,plistlib,json,struct,tempfile,sys
D=Path(__file__).resolve().parents[1]
os.chdir(D)
b=Path(os.environ.get('DUL_TOOLS','build')).resolve()
out=Path(os.environ.get('DUL_OUT','dist/instaladores')).resolve()
out.mkdir(exist_ok=True,parents=True)
def run(*args):
 return subprocess.check_output(args,stderr=subprocess.STDOUT)
def put(src,dst):
 dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
def mac_universal(src,name,dst):
 app=name+'.app'
 put(src/'Mac-amd64'/app/'Contents/Info.plist',dst/app/'Contents/Info.plist')
 put(src/'Mac-amd64'/app/'Contents/Resources/Dulcinea.icns',dst/app/'Contents/Resources/Dulcinea.icns')
 assert plistlib.loads((dst/app/'Contents/Info.plist').read_bytes())['CFBundleExecutable']==name
 data=bytearray(struct.pack('>II',0xcafebabe,2)+bytes(40))
 for i,cpu in enumerate(('amd64','arm64')):
  m=(src/('Mac-'+cpu)/app/'Contents/MacOS'/name).read_bytes()
  magic,arch,sub=struct.unpack_from('<III',m)
  assert magic==0xfeedfacf and arch==[0x01000007,0x0100000C][i]
  data.extend(bytes((-len(data))%16384))
  struct.pack_into('>IIIII',data,8+i*20,arch,sub,len(data),len(m),14)
  data.extend(m)
 path=dst/app/'Contents/MacOS'/name;path.parent.mkdir(exist_ok=True);path.write_bytes(data);path.chmod(0o755)
 for i,cpu in enumerate(('amd64','arm64')):
  arch,sub,off,size,align=struct.unpack_from('>IIIII',data,8+i*20)
  assert off%16384==0 and data[off:off+size]==(src/('Mac-'+cpu)/app/'Contents/MacOS'/name).read_bytes()
def win(src,name,admin,dst):
 with tempfile.TemporaryDirectory() as tmp:
  tmp=Path(tmp)
  x=(D/'instalador/demo.nsi').read_text()
  x=x.replace('Dulcinea',name).replace(r'..\Clientes\Iconos\\'.replace('\\\\','\\')+name+'.ico',str(D/'Clientes/Iconos/Dulcinea.ico'))
  x=x.replace(r'..\LICENSE.txt',str(D/'LICENSE.txt')).replace(r'..\app\assets\OFL-Nunito.txt',str(D/'app/assets/OFL-Nunito.txt'))
  x=x.replace('!include "MUI2.nsh"','!include "MUI2.nsh"\n!include "x64.nsh"')
  role=('Administración y personal' if admin else 'Clientes')
  x=x.replace('Name "'+name+'"','Name "'+name+' · '+role+'"')
  x=x.replace('Instalar '+name+'"','Instalar '+name+' · '+role+'"')
  if not admin:
   x=x.replace(r'\Demo'+chr(92),r'\Carta'+chr(92)).replace('Dulciclientes\\Demo"','Dulciclientes\\Carta"')
  x=x.replace('OutFile "..\\Instalar-'+name+'.exe"','OutFile "instala.exe"')
  x=x.replace(' File "..\\Clientes\\'+name+'.exe"',f''' ${{If}} ${{IsNativeARM64}}
  SetOutPath "$PLUGINSDIR"
  SetOutPath "$INSTDIR"
  File /oname={name}.exe "{src/(name+'-ARM64.exe')}"
 ${{Else}}
  File /oname={name}.exe "{src/(name+'.exe')}"
 ${{EndIf}}'''.replace('${{If}}', '$'+'{If}').replace('${{Else}}', '$'+'{Else}').replace('${{EndIf}}', '$'+'{EndIf}').replace('${{IsNativeARM64}}','$'+'{IsNativeARM64}'))
  x=x.replace('  SetOutPath "$PLUGINSDIR"\n  SetOutPath "$INSTDIR"\n','')
  assert str(src) in x
  (tmp/'demo.nsi').write_text(x)
  os.environ['NSISDIR']=str(b/'nsis/usr/share/nsis')
  try:run(b/'nsis/usr/bin/makensis','-V2','-INPUTCHARSET','UTF8',tmp/'demo.nsi')
  except subprocess.CalledProcessError as e:print(e.output.decode()[:720]);raise
  seven=b/'nsis/usr/lib/7zip/7z'
  run(seven,'t',tmp/'instala.exe')
  run(seven,'x','-y','-aou','-o'+str(tmp/'prueba'),tmp/'instala.exe')
  files=[f.read_bytes() for f in (tmp/'prueba').rglob('*.exe')]
  assert all((src/n).read_bytes() in files for n in (name+'.exe',name+'-ARM64.exe')),[(x.name,x.stat().st_size) for x in (tmp/'prueba').rglob('*.exe')]
  put(tmp/'instala.exe',dst/('Instalar-'+name+'.exe'))
def linux(src,name,admin,dst):
 for arch in ['amd64','arm64']:
  with tempfile.TemporaryDirectory() as tmp:
   tmp=Path(tmp);root=tmp/'deb';pkg=name.lower()
   put(src/('Linux-'+arch)/name,root/'usr/bin'/pkg)
   (root/'usr/bin'/pkg).chmod(0o755)
   put(D/'Clientes/Iconos/192.png',root/('usr/share/icons/hicolor/192x192/apps/'+pkg+'.png'))
   put(D/'LICENSE.txt',root/'usr/share/doc'/pkg/'copyright')
   put(D/'app/assets/OFL-Nunito.txt',root/'usr/share/doc'/pkg/'OFL-Nunito.txt')
   (root/'DEBIAN').mkdir()
   (root/'DEBIAN/control').write_text(f'''Package: {pkg}
Version: 10.16.2026-1
Architecture: {arch}
Section: utils
Priority: optional
Depends: xdg-utils
Maintainer: dulcinea.dnd S.A.S & Ceege <soporte@example.invalid>
Description: {name} para {"el equipo" if admin else "clientes"} con acceso HTTPS al negocio
 Developed by dulcinea.dnd S.A.S & Ceege
''')
   menu=root/'usr/share/applications';menu.mkdir(parents=True)
   (menu/(pkg+'.desktop')).write_text(f'''[Desktop Entry]
Name={name}
Comment=Developed by dulcinea.dnd S.A.S & Ceege · v10.16.2026
Exec=/usr/bin/{pkg}
Terminal=false
Icon={pkg}
Type=Application
Categories=Office;
''')
   dst.mkdir(exist_ok=True,parents=True);target=dst/(pkg+'_'+arch+'.deb')
   run('dpkg-deb','--root-owner-group','-Zgzip','-b',root,target)
   run('dpkg-deb','-x',target,tmp/'extraido')
   assert (tmp/'extraido/usr/bin'/pkg).read_bytes()==(src/('Linux-'+arch)/name).read_bytes()
for name,f,admin in [('Dulcinea','Administracion',True),('Dulciclientes','Dulciclientes',False)]:
 src=D/('Clientes' if admin else 'Dulciclientes')
 dst=out/('Administracion-y-Personal' if admin else 'Clientes')
 html=(src/'Dulcinea.html').read_bytes()
 assert all(t.encode() in html for t in ['https://dulcinea.amplify.app/' if admin else 'https://dulciclientes.amplify.app/','location.replace('])
 assert b'10.16.2026' in html and b'dulcinea.dnd S.A.S &amp; Ceege' in html
 assert b'<firma-dn' not in html and b'firma.js' not in html
 assert not any(t.encode() in html for t in ['↗','→','@gmail.com','"stock": 200','"cost": 90000'])
 for ext,subdir,target,member in [('.ipa','iPhone-iPad/Requiere-firma','iPhone-iPad-Requiere-firma','Payload/Dulcinea.app/index.html'),('.apk','Android','Android','assets/index.html')]:
  path=src/('iOS' if ext=='.ipa' else '.')/(name+('-para-firmar' if ext=='.ipa' else '')+ext)
  with zipfile.ZipFile(path) as z:
   assert z.testzip()==None and z.read(member)==html
   if ext=='.ipa':
    assert plistlib.loads(z.read('Payload/Dulcinea.app/Info.plist'))['CFBundleShortVersionString']=='10.16.2026'
   else:
    tools=Path(os.environ.get('TOOLS',b/'android/android-15'))
    run(tools/'apksigner','verify',path)
    run(tools/'zipalign','-c','-p','4',path)
    assert b"versionName='10.16.2026'" in run(tools/'aapt','dump','badging',path)
  put(path,dst/target/path.name)
 for cpu in ('amd64','arm64'):
  for q in (src/('Mac-'+cpu)/(name+'.app')/'Contents/MacOS'/name,src/('Linux-'+cpu)/name, src/(name+('-ARM64' if cpu=='arm64' else '')+'.exe')):
   assert html in q.read_bytes()
 assert run(src/'Linux-amd64'/name,'--verificar').decode().strip()==hashlib.sha256(html).hexdigest()
 linux(src,name,admin,dst/'Linux')
 mac_universal(src,name,dst/'macOS')
 win(src,name,admin,dst/'Windows')
 print(f, 'OK · APK, IPA para firmar, macOS universal, Windows x64 y ARM64, DEB amd64 y arm64.',flush=True)
pack=out.parent/'Dulcinea-10.16.2026.zip'
with zipfile.ZipFile(pack,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for path in sorted(out.rglob('*')):
  if path.is_file():
   assert path.suffix in ('.exe','.apk','.ipa','.deb') or '.app/Contents/' in path.as_posix()
   z.write(path,path.relative_to(out))
with zipfile.ZipFile(pack) as z:
 assert z.testzip()==None and len(z.namelist())==16
 assert all(z.read(n)==(out/n).read_bytes() for n in z.namelist())
print(pack,pack.stat().st_size,hashlib.sha256(pack.read_bytes()).hexdigest())
