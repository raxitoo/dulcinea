"""Regenera la demo y el HTML autónomo sin leer datos de operación."""
from pathlib import Path
import mimetypes,re,base64,json,os,shutil
os.chdir(Path(__file__).resolve().parents[1])
p=Path("Web-demo")
a=p/"assets"
src=Path("app")
a.mkdir(parents=True,exist_ok=True)
data=Path("Desarrollo/demo.js").read_text(encoding='utf-8')
before,rest=data.split("const catalog=",1)
_,after=rest.split(";\n  function seed",1)
assert 'demo:true' in data.replace(' ','') and 'fetch(' not in data, "Conserva el adaptador local en Web-demo/assets/conexion.js"
items=json.loads((src/"catalogo.json").read_text(encoding="utf-8"))
assert items and all(isinstance(x["price"],int) and x['price']>=0 and x['stock']>=0 for x in items)
items=[dict(item,stock=0 if item['free'] else 30,cost=0,ref=0) for item in items]
catalog=json.dumps(items,ensure_ascii=False).replace("</","<\\/")
(a/"conexion.js").write_text(before+'const catalog='+catalog+';\n  function seed'+after,encoding='utf-8')
shutil.copyfile(src/"caja.html",p/"index.html")
for res in (src/"assets").iterdir():
 if res.is_file() and res.name not in ('conexion.js','acceso.js') and res.suffix in ('.png','.jpg','.gif','.css','.js','.svg','.ttf','.txt','.webmanifest'):
  shutil.copyfile(res,a/res.name)
def uri(n):return 'data:'+(mimetypes.guess_type(n)[0] or 'application/octet-stream')+';base64,'+base64.b64encode((a/n).read_bytes()).decode()
h=(p/'index.html').read_text(encoding='utf-8').replace('<title>Dulcinea · Administración</title>','<title>Dulcinea · Administración</title><meta name="cliente-dulcinea" content="local">')
h=re.sub('<link rel="(?:manifest|apple-touch-icon|preload|icon)".*?>','',h)
css=re.sub(r'url\(([^)]+)\)',lambda m:'url('+uri(m[1])+')',(a/'app.css').read_text(encoding='utf-8'))
h=h.replace('<link rel="stylesheet" href="assets/app.css">','<style>'+css+'</style>').replace('assets/carga.gif',uri('carga.gif'))
h=h.replace('<link rel="stylesheet" href="assets/cristal.css">','<style>'+(a/'cristal.css').read_text(encoding='utf8')+'</style>')
h=h.replace('<link rel="stylesheet" href="assets/intro.css">','<style>'+(a/'intro.css').read_text(encoding='utf8')+'</style>')
firma=(a/'firma.css').read_text(encoding='utf8').replace('url(ceege.svg)','url('+uri('ceege.svg')+')')
(a/'firma.css').write_text(firma,encoding='utf8')
h=h.replace('<link rel="stylesheet" href="assets/firma.css">','<style>'+firma+'</style>')
js='const files='+json.dumps({f.name:uri(f.name) for f in sorted(a.iterdir()) if f.suffix in ('.jpg','.png')})+';\n'
for n in re.findall('script defer src="assets/(.*?)"',h):
 t=(a/n).read_text(encoding='utf-8').replace("'assets/'+name+'.png'","files[name+'.png']").replace('assets/\'+file+\'',"'+files[file]+'")
 for k in ['logo.png','monograma.png','dulcicard.png','perfil.png','adminea.png','dulcipersonal.png']:t=t.replace('assets/'+k,"${files['"+k+"']}")
 js+=t+'\n;\n'
h=re.sub(r'<script defer .*?</script>','',h).replace('</body>','<script>'+js+'</script></body>')
Path('Clientes/Dulcinea.html').write_text(h,encoding='utf-8')
print(f"Generados Web-demo y Clientes/Dulcinea.html con {len(items)} productos.")
