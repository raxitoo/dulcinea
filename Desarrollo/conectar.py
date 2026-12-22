"""Genera los dos puntos de entrada HTTPS antes de compilar los clientes."""
from pathlib import Path
import base64
raiz=Path(__file__).resolve().parents[1]
assets=raiz/'app'/'assets'
svg='data:image/svg+xml;base64,'+base64.b64encode((assets/'ceege.svg').read_bytes()).decode()
css=(assets/'firma.css').read_text(encoding='utf8').replace('url(ceege.svg)','url('+svg+')')
firma=(assets/'firma.js').read_text(encoding='utf8')
for carpeta,nombre,ruta in [('Clientes','Dulcinea','/'),('Dulciclientes','Dulciclientes','/carta/')]:
    url='https://dulcinea.amplify.app/' if carpeta=='Clientes' else 'https://dulciclientes.amplify.app/'
    logo=base64.b64encode((raiz/carpeta/'Iconos'/'192.png').read_bytes()).decode()
    html=f'''<!doctype html><html lang="es-CO"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{nombre}</title><meta name="author" content="Developed by dulcinea.dnd S.A.S &amp; Ceege"><meta name="application-version" content="10.16.2026">
<style>body{{min-height:95vh;display:grid;place-content:center;text-align:center;color:#ffe6bf;background:#160610;font:16px system-ui}}img{{border-radius:24px}}a{{display:block;font-weight:700;background:#de105a;color:white;border-radius:28px;padding:14px 26px;text-decoration:none}}firma-dn{{margin:28px auto 0}}{css}</style></head>
<body><main><img width="90" alt="" src="data:image/png;base64,{logo}"><h1>{nombre}</h1><p>Conectando con el negocio…</p>
<a href="{url}">Abrir {nombre}</a><firma-dn></firma-dn></main><script>{firma}
location.replace("{url}")</script></body></html>'''
    (raiz/carpeta/'Dulcinea.html').write_text(html,encoding='utf-8')
