"""Crea una IPA de pruebas para firmar sin incluir perfiles ajenos."""
from pathlib import Path
import os,sys,zipfile,stat,plistlib,struct
base=Path(__file__).resolve().parent
mach=Path(sys.argv[1]).read_bytes()
assert struct.unpack_from('<III',mach)[:2]==(0xfeedfacf,0x0100000C)
assert struct.unpack_from('<I',mach,12)[0]==2
p=32
device=False
for n in range(struct.unpack_from('<I',mach,16)[0]):
    typ,size=struct.unpack_from('<II',mach,p)
    if typ==0x32:device=struct.unpack_from('<I',mach,p+8)[0]==2
    p+=size
assert device,"Se requiere iPhoneOS arm64, no un simulador"
info=plistlib.loads((base/'Info.plist').read_bytes())
assert info['CFBundleExecutable']=='Dulcinea'
out=base/'Dulciclientes-para-firmar.ipa'
prefix='Payload/Dulcinea.app/'
def item(name,data,mode=0o644):
    z=zipfile.ZipInfo(prefix+name)
    z.date_time=(2026,12,18,12,0,0)
    z.create_system=3
    z.external_attr=(stat.S_IFREG|mode)<<16
    f.writestr(z,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=8)
with zipfile.ZipFile(out,'w') as f:
    item('Dulcinea',mach,0o755)
    item('Info.plist',plistlib.dumps(info))
    item('index.html',(base.parent/'Dulcinea.html').read_bytes())
    for n,size in [('AppIcon60x60@2x',120),('AppIcon60x60@3x',180),('AppIcon76x76@2x~ipad',152),('AppIcon83.5x83.5@2x~ipad',167)]:
        item(n+'.png',(base.parents[1]/'Clientes'/'Iconos'/(str(size)+'.png')).read_bytes())
with zipfile.ZipFile(out) as z:
    assert z.testzip() is None and z.read(prefix+'index.html')==(base.parent/'Dulcinea.html').read_bytes()
print('Paquete iPhoneOS y recursos comprobados. Requiere firmar la IPA.')
