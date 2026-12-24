"""Compila la demo independiente de Dulciclientes. No lee los archivos de acceso de la empresa."""
from pathlib import Path
import json,re,base64,shutil
base=Path(__file__).resolve().parents[1]
src=base/'app/carta'
out=base/'Dulciclientes'
out.mkdir(exist_ok=True)
def embed(name):
    f=base/name.removeprefix('/') if name.startswith('/') else src/name
    if name.startswith('/assets/'):f=base/'app'/name[1:]
    typ={'.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml'}[f.suffix]
    return 'data:'+typ+';base64,'+base64.b64encode(f.read_bytes()).decode()
products=[]
for i,p in enumerate(json.loads((base/'app/catalogo.json').read_text(encoding='utf8')),1):
    if p['category']!='Oculto' and p['price']>0:
        products.append(dict(id=i,name=p['name'],category=p['category'],price=p['price'],available=True,photo=''))
style=re.sub(r'url\(([^)]+)\)',lambda m:'url('+embed(m[1])+')',(src/'carta.css').read_text(encoding='utf8'))
script=(src/'carta.js').read_text(encoding='utf8').replace('const demoCatalog=null;', 'const demoCatalog='+json.dumps(products,ensure_ascii=False).replace('</','<\\/')+';')
html=(src/'index.html').read_text(encoding='utf8')
html=re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>','',html)
html=html.replace('<link rel="stylesheet" href="carta.css">','<style>'+style+'</style>').replace('/assets/logo.png',embed('/assets/logo.png')).replace('<script src="carta.js"></script>','<script>'+script+'</script>')
html=html.replace('<link rel="stylesheet" href="/assets/cristal.css">','<style>'+(base/'app/assets/cristal.css').read_text(encoding='utf8')+'</style>').replace('<script src="/assets/dulce.js"></script>','<script>'+(base/'app/assets/dulce.js').read_text(encoding='utf8')+'</script>')
def recurso(n):
    return (base/'app/assets'/n).read_text(encoding='utf8')
firma=recurso('firma.css').replace('url(ceege.svg)','url('+embed('/assets/ceege.svg')+')')
html=html.replace('<link rel="stylesheet" href="/assets/firma.css">','<style>'+firma+'</style>')
html=html.replace('<script defer src="/assets/firma.js"></script>','<script>'+recurso('firma.js')+'</script>')
fuentes={k:embed('/assets/'+k+'.png') for k in ('monograma','logo','Dulcinea')}
animacion=recurso('movimiento.js').replace("'assets/'+name+'.png'",'('+json.dumps(fuentes)+')[name]').replace("location.protocol==='file:'||!portada?file:'/'+file","file")
html=html.replace('<link rel="stylesheet" href="/assets/intro.css">','<style>'+recurso('intro.css')+'</style>')
html=html.replace('<script src="/assets/ondas.js" data-portada></script>','<script data-portada>'+recurso('ondas.js')+'</script>')
html=html.replace('<script defer src="/assets/movimiento.js"></script>','<script>'+animacion+'</script>')
html=html.replace('<link rel="stylesheet" href="radio.css">','<style>'+(src/'radio.css').read_text()+'</style>')
html=html.replace('<link rel="stylesheet" href="musica.css">','<style>'+(src/'musica.css').read_text()+'</style>')
for lib in ['beneficios.js','musica.js','radio.js']:
    code=(src/lib).read_text().replace('const localTracks=null;', 'const localTracks='+(src/'seleccion.json').read_text()+';')
    html=html.replace('<script src="'+lib+'"></script>','<script>'+code+'</script>')
for n in ['dulciclientes.png','perfil.png','Dulcinea.png']:
    html=html.replace('/assets/'+n,embed('/assets/'+n))
for t in ['"stock":','"cost":','"ref":','@prueba.invalid','@equipo.example.org','inicio.json','Accesos-personal']:
    assert t not in html,t
(out/'Dulcinea.html').write_text(html,encoding='utf8')
print(len(products),'referencias en la carta de demostración', len(html),'caracteres')
