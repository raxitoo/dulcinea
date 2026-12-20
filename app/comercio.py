"""Dulcinea. Pedidos públicos, descuentos, cobros e informes sobre la base de la caja."""
import base64, io, hashlib, json, os, re, secrets, time
from datetime import date, timedelta, datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs
from http.cookies import SimpleCookie

if __package__:
    from . import asistente
else:
    import asistente
HERE=Path(__file__).resolve().parent
ZONE=timezone(timedelta(hours=-5))
CATEGORIES=('Cervezas','Licores','Bebidas','Granizados','Peceras','Adicionales','Oculto')
EXPENSES=('Personal','Arriendo','Servicios','Insumos','Transporte','Otros')
PAYMENTS=('Efectivo','Tarjeta','Nequi','Llave Bre-B','PayPal')
METHODS={'nequi':'Nequi','breb':'Llave Bre-B'}
OPERATIONS=('fiel','quitarFiel','expense','voidExpense','paycode','shopSettings','manageOrder')
class Error(ValueError): pass

def setup(c):
    # El llamador ya tiene un bloqueo de escritura. Todas las migraciones son aditivas.
    for sql in [
        """CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY,day TEXT NOT NULL,category TEXT NOT NULL,
        label TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),actor TEXT NOT NULL,request TEXT UNIQUE,void INTEGER DEFAULT 0)""",
        "CREATE TABLE IF NOT EXISTS fieles(id INTEGER PRIMARY KEY,telefono TEXT UNIQUE,desde TEXT)",
        "CREATE INDEX IF NOT EXISTS expenses_day ON expenses(day)",
        "CREATE TABLE IF NOT EXISTS paycodes(kind TEXT PRIMARY KEY, version TEXT NOT NULL, body BLOB NOT NULL)",
        """CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,day TEXT,clock TEXT,guest TEXT,alias TEXT,
        pickup TEXT,payment TEXT,lines TEXT,total INTEGER,discount INTEGER,prize INTEGER,status TEXT,request TEXT,
        created INTEGER,actor TEXT, UNIQUE(guest,request))""",
        "CREATE INDEX IF NOT EXISTS orders_status ON orders(status,id)",
        "CREATE INDEX IF NOT EXISTS orders_guest ON orders(guest,id)",
        "CREATE TABLE IF NOT EXISTS spins(guest TEXT,day TEXT,percent INTEGER,redeemed INTEGER REFERENCES orders(id),PRIMARY KEY(guest,day))",
        "CREATE TABLE IF NOT EXISTS events(bucket TEXT,stamp INTEGER)",
        "CREATE INDEX IF NOT EXISTS times ON events(stamp)",
    ]: c.execute(sql)
    for k in ('carta_activa','ruleta_activa'):
        c.execute("INSERT OR IGNORE INTO config VALUES(?,'0')",(k,))
    if 'category' not in [r[1] for r in c.execute('PRAGMA table_info(products)')]:
        c.execute("ALTER TABLE products ADD COLUMN category TEXT DEFAULT 'Oculto'")
    if 'weborder' not in [r[1] for r in c.execute('PRAGMA table_info(sales)')]:
        c.execute("ALTER TABLE sales ADD COLUMN weborder INTEGER")
    if 'archived' not in [r[1] for r in c.execute('PRAGMA table_info(products)')]:
        c.execute("ALTER TABLE products ADD COLUMN archived INTEGER NOT NULL DEFAULT 0")
    if 'preparations' not in [r[1] for r in c.execute('PRAGMA table_info(orders)')]:
        c.execute("ALTER TABLE orders ADD COLUMN preparations TEXT NOT NULL DEFAULT '[]'")
    if not c.execute("SELECT 1 FROM config WHERE k='carta_v4'").fetchone():
        migrate_menu(c)
        c.execute("INSERT INTO config VALUES('carta_v4','1')")

    if not c.execute("SELECT 1 FROM config WHERE k='carta_v8'").fetchone():
        catalog=json.loads((HERE/'catalogo.json').read_text(encoding='utf8'))
        cambios=json.loads((HERE/'cambios-v8.json').read_text(encoding='utf8'))
        for origen,destino in cambios.items():
            c.execute("UPDATE OR IGNORE products SET name=?,version=version+1 WHERE name=?",(destino,origen))
        for item in catalog:
            c.execute("INSERT OR IGNORE INTO products(name,price,stock,pack,cost,ref,free,photo,category) VALUES(:name,:price,0,1,0,0,:free,'',:category)",item)
            c.execute("UPDATE products SET price=:price WHERE name=:name AND price IN (0,5000) AND name='Cerveza Budweiser'",item)
        c.execute("UPDATE products SET free=1,stock=0,pack=1 WHERE category IN ('Granizados','Peceras')")
        c.execute("INSERT INTO config VALUES('carta_v8','1')")

def migrate_menu(c):
    """Una sola vez. Las ventas guardan su precio y los retiros mantienen sus claves."""
    catalog=json.loads((HERE/'catalogo.json').read_text(encoding='utf8'))
    changes=json.loads((HERE/'cambios-v4.json').read_text(encoding='utf8'))
    names={r[0] for r in c.execute("SELECT name FROM products")}
    if not names.intersection(set(changes['renombrar']) | {p['name'] for p in catalog}):return
    if {p['name'] for p in catalog}.issubset(names):
        for p in catalog:c.execute("UPDATE products SET category=:category WHERE name=:name",p)
        return
    for name in changes['archivar']:
        c.execute("UPDATE products SET archived=1,category='Oculto',version=version+1 WHERE name=?",(name,))
    for before,after in changes['renombrar'].items():
        if after not in names:
            c.execute("UPDATE products SET name=? WHERE name=?",(after,before))
        else:
            c.execute("UPDATE products SET archived=1,category='Oculto',version=version+1 WHERE name=?",(before,))
    for p in catalog:
        # No inventar existencias al migrar una referencia que no estaba en la base anterior.
        if not c.execute("UPDATE products SET category=:category,price=:price,version=version+1 WHERE name=:name",p).rowcount:
            c.execute("""INSERT INTO products(name,stock,price,pack,cost,ref,free,photo,category)
               VALUES(:name,0,:price,:pack,:cost,:ref,:free,:photo,:category)""",p)

def flags(c):
    opts=dict(c.execute("SELECT k,v FROM config WHERE k IN ('carta_activa','ruleta_activa','vip')"))
    return dict(vip=opts.get('vip',''),active=opts['carta_activa']=='1',wheel=opts['ruleta_activa']=='1')

def codes(c):
    return {r['kind']:'/carta/qr/'+r['kind']+'/'+r['version'] for r in c.execute('SELECT kind,version FROM paycodes')}

def order_info(r):
    d={k:r[k] for k in ('id','day','clock','alias','pickup','payment','total','discount','prize','status')}
    d['lines']=json.loads(r['lines'])
    d['preparations']=json.loads(r['preparations'])
    return d

def extend(c,res):
    admin=res['admin']
    res['practice']=bool(c.execute("SELECT 1 FROM config WHERE k='practica'").fetchone())
    res['qr']=codes(c)
    res['shop']=flags(c)
    query="SELECT * FROM orders WHERE status IN ('Recibido','Preparando') ORDER BY id"
    res['orders']=[order_info(r) for r in c.execute(query)]
    if not admin: return
    res['fieles']=[dict(r) for r in c.execute('SELECT id,telefono,desde FROM fieles ORDER BY id DESC')]
    rs=c.execute("SELECT * FROM orders WHERE day=? AND status IN ('Entregado','Cancelado') ORDER BY id DESC LIMIT 100",(res['day'],))
    res['orders'] += [order_info(r) for r in rs]
    dt=date.fromisoformat(res['day'])
    lo=(dt-timedelta(days=60)).isoformat()
    hi=(dt+timedelta(days=31)).isoformat()
    res['expenses']=[dict(x) for x in c.execute("SELECT id,day,category,label,amount FROM expenses WHERE day BETWEEN ? AND ? AND void=0 ORDER BY day DESC,id DESC",(lo,hi))]
    res['movement']=[dict(x) for x in c.execute("""SELECT day,product,SUM(qty) units,SUM(qty*price) amount
       FROM sales WHERE qty>0 AND day BETWEEN ? AND ? GROUP BY day,product ORDER BY day,product""",(lo,hi))]
    res['lastOut']={r[0]:r[1] for r in c.execute('SELECT product,MAX(day) FROM sales WHERE qty>0 AND day<=? GROUP BY product',(min(res['day'],res['today']),))}

def bounded(value,limit=100):
    clean=' '.join(str(value).split())
    if not 1<=len(clean)<=limit: raise Error('Comprueba el nombre y la longitud del texto.')
    return clean

def positive(v,maxv=10**9):
    if isinstance(v,bool) or not re.fullmatch(r'[1-9][0-9]{0,9}',str(v)) or int(v)>maxv:
        raise Error('Revisa el valor entero.')
    return int(v)

def nonce(p):
    v=p.get('request','')
    if not re.fullmatch(r'[a-zA-Z0-9_-]{16,96}',v): raise Error('Actualiza la página y vuelve a intentarlo.')
    return v

def qrimage(image):
    from PIL import Image
    try:
        import zxingcpp
    except (ImportError,OSError):
        raise Error('El servidor necesita instalar el lector zxing-cpp para validar este QR.')
    try:
        blob=base64.b64decode(image,validate=True)
        if len(blob)>480000: raise ValueError()
        with Image.open(io.BytesIO(blob),formats=['PNG','JPEG','WEBP']) as original:
            if max(original.size)>2000 or min(original.size)<100: raise ValueError()
            im=original.convert('RGBA')
            bg=Image.new('RGB',im.size,'white')
            bg.paste(im,mask=im.getchannel('A'))
            qr=zxingcpp.read_barcodes(bg,formats=zxingcpp.BarcodeFormat.QRCode)
            if len(qr)!=1 or not qr[0].valid: raise ValueError()
            out=io.BytesIO()
            bg.save(out,format='PNG',optimize=True)
            if len(out.getvalue())>2500000: raise ValueError()
            return out.getvalue()
    except (OSError,ValueError,TypeError,RuntimeError,Image.DecompressionBombError):
        raise Error('Se requiere un único QR legible. Usa la imagen oficial y conserva el margen claro.')

def celular(v):
    import re
    raw=v.strip()
    if not re.fullmatch(r'\+?[\d\s().-]{8,30}',raw): raise Error('Revisa el teléfono.')
    num=re.sub(r'\D','',raw)
    if not raw.startswith('+') and re.fullmatch(r'3\d{9}',num): num='57'+num
    if not re.fullmatch('[1-9][0-9]{7,14}',num) or (num.startswith('57') and len(num)!=12): raise Error('Número inválido.')
    return num

def update(c,path,p,email,today,first):
    if path=='expense':
        if p.get('category') not in EXPENSES: raise Error('Revisa el tipo de gasto.')
        day=date.fromisoformat(p.get('day','')).isoformat()
        if not first<=day<=today: raise Error('Escoge una fecha de operación hasta hoy.')
        c.execute("""INSERT OR IGNORE INTO expenses(day,category,label,amount,actor,request)
                     VALUES(?,?,?,?,?,?)""",(day,p['category'],bounded(p.get('name','')),positive(p.get('amount')),email,nonce(p)))
    elif path=='voidExpense':
        if not c.execute("UPDATE expenses SET void=1 WHERE id=? AND void=0",(positive(p.get('id')),)).rowcount:
            raise Error('El gasto ya no está activo.')
    elif path=='paycode':
        kind=p.get('kind')
        if kind not in METHODS: raise Error('Elige el medio de pago.')
        if p.get('remove')=='1':
            c.execute('DELETE FROM paycodes WHERE kind=?',(kind,))
        else:
            body=qrimage(p.get('image',''))
            c.execute("INSERT OR REPLACE INTO paycodes VALUES(?,?,?)",(kind,secrets.token_hex(12),body))
    elif path=='fiel':
        if not c.execute('INSERT OR IGNORE INTO fieles(telefono,desde) VALUES(?,?)',(celular(p.get('telefono','')),today)).rowcount: raise Error('Este número ya está registrado.')
    elif path=='quitarFiel':
        if not c.execute('DELETE FROM fieles WHERE id=? AND telefono=?',(positive(p.get('id')),celular(p.get('telefono','')))).rowcount: raise Error('Actualiza la lista de clientes.')
    elif path=='shopSettings':
        if 'vip' in p: c.execute("INSERT OR REPLACE INTO config(k,v) VALUES('vip',?)",(celular(p['vip']) if p['vip'].strip() else '',))
        for key,f in [('carta_activa','active'),('ruleta_activa','wheel')]:
            c.execute('UPDATE config SET v=? WHERE k=?',('1' if p.get(f)=='1' else '0',key))
    elif path=='manageOrder':
        manage(c,p,email,today)

def manage(c,p,email,today):
    row=c.execute("SELECT * FROM orders WHERE id=?",(positive(p.get('id')),)).fetchone()
    if not row: raise Error('Pedido inexistente.')
    to=p.get('status','')
    if row['status']==to:return
    if row['status'] not in ('Recibido','Preparando') or to not in ('Preparando','Entregado','Cancelado'):
        raise Error('Ese pedido ya está cerrado.')
    if to=='Entregado':
        payment=p.get('payment')
        if p.get('confirmed')!='1' or payment not in PAYMENTS:
            raise Error('Confirma el ingreso del dinero y el medio de pago.')
        for item in json.loads(row['lines']):
            q,pid=item['qty'],item['id']
            if not c.execute("""UPDATE products SET stock=stock-?*(1-free),version=version+1
               WHERE id=? AND archived=0 AND (free=1 OR stock>=?) AND price=? AND name=? AND category=?""",
               (q,pid,q,item['original'],item['name'],item['category'])).rowcount:
                raise Error('Cambió el precio, el producto o el stock de '+item['name']+'. Revisa el pedido antes de cobrar.')
            prod=c.execute('SELECT * FROM products WHERE id=?',(pid,)).fetchone()
            c.execute("""INSERT INTO sales(day,product,name,qty,price,actor,request,clock,payment,cost,ref,weborder)
                         VALUES(?,?,?,?,?,?,?,?,?,?,?,?)""",
                         (today,pid,item['name'],q,item['price'],email,'pedido:'+str(row['id'])+':'+str(pid),
                          datetime.now(ZONE).strftime('%H:%M'),payment,prod['cost'],prod['ref'],row['id']))
        c.execute("UPDATE orders SET payment=? WHERE id=?",(payment,row['id']))
    if to=='Cancelado':
        c.execute("UPDATE spins SET redeemed=NULL WHERE redeemed=? AND day=?",(row['id'],today))
    c.execute('UPDATE orders SET status=?,actor=? WHERE id=?',(to,email,row['id']))

def public_data(c,key,today):
    opts=flags(c)
    spin=c.execute("SELECT percent,redeemed FROM spins WHERE day=? AND guest=?",(today,key)).fetchone()
    rows=c.execute("""SELECT id,name,category,price,(stock>0 OR free) available,photo FROM products
                      WHERE archived=0 AND price>0 AND category!='Oculto' ORDER BY id""")
    products=[]
    for r in rows:
        entry=dict(r)
        # Solo las fotos cargadas por la administración se exponen en la carta del negocio.
        entry['photo']='/carta/'+entry['photo'] if entry['photo'].startswith('foto/') else ''
        products.append(entry)
    orders=c.execute("SELECT * FROM orders WHERE guest=? AND (day=? OR status IN ('Recibido','Preparando')) ORDER BY id DESC LIMIT 8",(key,today))
    recent=[order_info(o) for o in orders]
    qrs=codes(c)
    visible={k:v for k,v in qrs.items() if any(o['status']=='Preparando' and o['payment']==METHODS[k] for o in recent)}
    return dict(cloudAI=asistente.enabled(),practice=bool(c.execute("SELECT 1 FROM config WHERE k='practica'").fetchone()),today=today,products=products,orders=recent,qr=visible,shop=opts,
                percent=spin[0] if spin else 0,used=bool(spin and spin[1]))

def spin_once(c,key,today):
    if not flags(c)['wheel']: raise Error('La ruleta está en pausa.')
    c.execute("INSERT OR IGNORE INTO spins(guest,day,percent) VALUES(?,?,?)",(key,today,secrets.choice((5,10,15))))

def submit(c,key,p,today,now):
    req=nonce(p)
    if c.execute("SELECT id FROM orders WHERE guest=? AND request=?",(key,req)).fetchone(): return
    if c.execute("SELECT id FROM orders WHERE guest=? AND status IN ('Preparando','Recibido')",(key,)).fetchone():
        raise Error('Ya tienes un pedido en curso. Revisa su estado.')
    if c.execute("SELECT COUNT(*) FROM orders WHERE status IN ('Preparando','Recibido')").fetchone()[0]>=120:
        raise Error('Hay muchos pedidos. Contacta con la barra.')
    items=json.loads(p.get('cart','[]'))
    if not isinstance(items,list) or not 1<=len(items)<=50: raise Error('Revisa los productos del pedido.')
    payment=p.get('payment')
    if payment not in PAYMENTS:raise Error('Elige el medio de pago.')
    if p.get('age')!='1':raise Error('Confirma que tienes 18 años o más.')
    spin=c.execute("SELECT percent FROM spins WHERE day=? AND guest=? AND redeemed IS NULL",(today,key)).fetchone()
    pct=spin[0] if spin and flags(c)['wheel'] else 0
    total=saved=0
    seen=set()
    lines=[]
    for item in items:
        if not isinstance(item,dict): raise Error('Revisa el carrito.')
        pid,qty=positive(item.get('id')),positive(item.get('qty'),50)
        if pid in seen:raise Error('Producto repetido.')
        seen.add(pid)
        product=c.execute("SELECT * FROM products WHERE id=? AND archived=0 AND category!='Oculto' AND price>0",(pid,)).fetchone()
        if not product or not (product['free'] or product['stock']>=qty):
            raise Error('Inventario insuficiente. Actualiza la carta o reduce las unidades.')
        price=product['price']
        if price!=positive(item.get('price')):raise Error('Cambió un precio. Actualiza la carta.')
        rebate=(price*pct+50)//100 if product['category']=='Granizados' else 0
        saved+=qty*rebate
        total+=qty*(price-rebate)
        lines.append(dict(id=pid,name=product['name'],category=product['category'],qty=qty,price=price-rebate,original=price))
    if total!=positive(p.get("total")): raise Error('El descuento o el total cambió. Revisa la carta y confirma de nuevo.')
    # Las recetas solo describen qué extra corresponde a cada bebida. Los importes se calculan arriba.
    groups=json.loads(p.get('groups','[]'))
    by_id={i['id']:i for i in lines}
    if not isinstance(groups,list) or len(groups)>50:raise Error('Revisa las preparaciones.')
    details=[]
    counts={}
    for group in groups:
        if not isinstance(group,dict): raise Error('Revisa la preparación.')
        pid=positive(group.get('id'))
        base=by_id.get(pid)
        qty=positive(group.get('qty'),50)
        extra=group.get('extra',[])
        if not base or base['category']=='Adicionales' or not isinstance(extra,list) or len(extra)>10:
            raise Error('Elige la bebida de cada adicional.')
        target={'Peceras':'Pecera','Granizados':'Granizado'}.get(base['category'])
        labels=[]
        counts[pid]=counts.get(pid,0)+qty
        for eid in extra:
            eid=positive(eid)
            e=by_id.get(eid)
            if not target or not e or e['category']!='Adicionales' or not e['name'].endswith(' · '+target) or e['name'] in labels:
                raise Error('Ese adicional no corresponde a la bebida.')
            labels.append(e['name'])
            counts[eid]=counts.get(eid,0)+qty
        if labels:details.append(dict(name=base['name'],qty=qty,extras=[l.rsplit(' · ',1)[0] for l in labels]))
    if (groups or any(i['category']=='Adicionales' for i in lines)) and counts!={i['id']:i['qty'] for i in lines}:
        raise Error('Vuelve a elegir los adicionales de cada bebida.')
    oid=c.execute("""INSERT INTO orders(day,clock,guest,alias,pickup,payment,lines,total,discount,prize,status,request,created)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",(today,datetime.now(ZONE).strftime('%H:%M'),key,bounded(p.get('alias',''),40),
        bounded(p.get('pickup',''),40),payment,json.dumps(lines,ensure_ascii=False),total,saved,pct if saved else 0,
        'Recibido',req,now)).lastrowid
    c.execute("UPDATE orders SET preparations=? WHERE id=?",(json.dumps(details,ensure_ascii=False),oid))
    if saved:c.execute("UPDATE spins SET redeemed=? WHERE guest=? AND day=? AND redeemed IS NULL",(oid,key,today))

FILES={'carta':'index.html','carta/carta.css':'carta.css','carta/carta.js':'carta.js',
       'carta/app.webmanifest':'app.webmanifest','carta/sw.js':'sw.js'}
FILES.update({'carta/'+f:f for f in ('192.png','Dulcinea.png','portada.jpg','peceras.jpg','granizados.jpg','simbolo.jpg','licores.jpg','bebidas.jpg','cervezas.jpg')})
CONTENT={'html':'text/html; charset=utf-8','js':'text/javascript; charset=utf-8','css':'text/css; charset=utf-8',
         'webmanifest':'application/manifest+json','jpg':'image/jpeg','png':'image/png'}

def route(c,env,path,method,today,now,secure,send,redirect,user):
    def reply(msg,status='200 OK',extra=()):
        return send(json.dumps(msg,ensure_ascii=False),status,extra,'application/json; charset=utf-8')
    if path=='carta' and not env['PATH_INFO'].endswith('/'):return redirect('/carta/')
    if method=='GET' and path in FILES:
        n=FILES[path]
        return send((HERE/'carta'/n).read_bytes(),mime=CONTENT[n.split('.')[-1]])
    cookies=SimpleCookie()
    cookies.load(env.get('HTTP_COOKIE',''))
    guest=cookies.get('dul_pedido')
    raw=guest.value if guest else ''
    fresh=not re.fullmatch('[a-zA-Z0-9_-]{43}',raw)
    if fresh:raw=secrets.token_urlsafe(32)
    extra=[('Set-Cookie','dul_pedido='+raw+'; Max-Age=2592000; HttpOnly; Path=/carta/; SameSite=Strict'+secure)] if fresh else []
    key=hashlib.sha256(raw.encode()).hexdigest()
    if method=='GET' and path.startswith('carta/foto/'):
        row=c.execute("""SELECT body FROM photos JOIN products ON products.id=photos.product
                      WHERE archived=0 AND photo=? AND price>0 AND category!='Oculto'""",(path[6:],)).fetchone()
        return send(row[0],mime='image/jpeg') if row else send('','404 Not Found')
    if method=='GET' and path.startswith('carta/qr/'):
        m=re.fullmatch(r'carta/qr/(nequi|breb)/([0-9a-f]{24})',path)
        if m and (user or c.execute("SELECT 1 FROM orders WHERE guest=? AND status='Preparando' AND payment=?",(key,METHODS[m[1]])).fetchone()):
            row=c.execute('SELECT body FROM paycodes WHERE kind=? AND version=?',m.groups()).fetchone()
            if row: return send(row[0],mime='image/png')
        return send('','404 Not Found')
    if method=='GET' and path=='carta/datos':
        c.execute('BEGIN')
        return reply(public_data(c,key,today),extra=extra)
    if method!='POST' or path not in ('carta/giro','carta/pedido','carta/asistente'):return reply({'error':'Ruta inválida.'},'404 Not Found')
    if fresh or env.get('HTTP_X_CARTA')!='1' or env.get('HTTP_SEC_FETCH_SITE','same-origin') not in ('same-origin','none'):
        return reply({'error':'Abre la carta en tu navegador y permite las cookies.'},'403 Forbidden')
    n=int(env.get('CONTENT_LENGTH') or '0')
    if not 0<n<8193:return reply({'error':'Revisa el envío.'},'400 Bad Request')
    p={k:v[0] for k,v in parse_qs(env['wsgi.input'].read(n).decode(),max_num_fields=12).items()}
    if path=='carta/asistente':
        return reply(asistente.process(c,'cliente',key,p,today))
    c.execute('BEGIN IMMEDIATE')
    if not flags(c)['active']: raise Error('Los pedidos están en pausa.')
    bucket=hashlib.sha256((env.get('REMOTE_ADDR','')+'|'+today).encode()).hexdigest()
    c.execute("DELETE FROM events WHERE stamp<?",(now-60,))
    if c.execute('SELECT COUNT(*) FROM events WHERE bucket=?',(bucket,)).fetchone()[0]>=120:
        return reply({'error':'Espera un momento antes de volver a intentar.'},'429 Too Many Requests')
    c.execute('INSERT INTO events VALUES(?,?)',(bucket,now))
    if path=='carta/giro':spin_once(c,key,today)
    else:submit(c,key,p,today,now)
    return reply(public_data(c,key,today))
