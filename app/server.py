"""Dulcinea • aplicación WSGI y herramientas de administración local."""
import re, getpass, base64, hashlib, hmac, html, json, os, secrets, sqlite3, struct, sys, time
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit

if __package__:
    from . import comercio, asistente
else:
    import comercio, asistente
BASE = Path(__file__).resolve().parent
DATA = Path(os.environ.get("DUL_DATA", BASE.parent / "datos"))
START = date(2026, 12, 12)
ADMIN = os.getenv('DUL_ADMIN','admin@example.org').strip().lower()
DOMAIN = os.getenv("DUL_DOMAIN","equipo.example.org").lower()
PAYMENTS=("Efectivo","Tarjeta","Nequi","Llave Bre-B","PayPal","Fiado")
def verifier(password):
    if len(password)<12: raise Invalid("Usa al menos 12 caracteres.")
    salt=secrets.token_bytes(16)
    return json.dumps([salt.hex(),hashlib.pbkdf2_hmac("sha256",password.encode(),salt,600000).hex()])
ZONE = timezone(timedelta(hours=-5))
def today():
    return max(START, datetime.now(ZONE).date())
def db():
    con = sqlite3.connect(DATA / "dulcinea.sqlite3", timeout=12)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    return con
def provision(c,profile):
    if c.execute("SELECT 1 FROM config WHERE k='perfiles_v3'").fetchone():return
    if profile.get('admin')!=ADMIN or len(profile['staff'])!=3: raise Invalid('Revisa el archivo de inicio.')
    for cred in [profile['verifier'],*profile['staff'].values()]:
        salt,digest=json.loads(cred)
        if not re.fullmatch('[0-9a-f]{32}',salt) or not re.fullmatch('[0-9a-f]{64}',digest): raise Invalid('Verificador inválido.')
    for account,digest in profile['staff'].items():
        if not re.fullmatch(r'[a-z0-9._-]{1,35}nea@dulcineadnd\.co',account): raise Invalid('Perfil inválido.')
        c.execute('INSERT INTO team(email,password,active) VALUES(?,?,1)',(account,digest))
    c.execute("UPDATE config SET v=? WHERE k='password'",(profile['verifier'],))
    c.execute("INSERT INTO config VALUES('perfiles_v3','1')")

def init(seed=True):
    DATA.mkdir(parents=True, exist_ok=True)
    with closing(db()) as c, c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY,v TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,price INTEGER NOT NULL,stock INTEGER NOT NULL,pack INTEGER NOT NULL,version INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS sales(id INTEGER PRIMARY KEY,day TEXT,product INTEGER REFERENCES products(id),name TEXT,qty INTEGER,price INTEGER,actor TEXT,request TEXT UNIQUE);
        CREATE TABLE IF NOT EXISTS debts(id INTEGER PRIMARY KEY,day TEXT,name TEXT,amount INTEGER,paid INTEGER DEFAULT 0,actor TEXT,request TEXT UNIQUE);
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT,csrf TEXT,expires INTEGER);
        CREATE TABLE IF NOT EXISTS failures(ip TEXT,t INTEGER);
        """)
        c.execute("BEGIN IMMEDIATE")
        c.execute("CREATE TABLE IF NOT EXISTS photos(product INTEGER PRIMARY KEY REFERENCES products(id),digest TEXT NOT NULL,body BLOB NOT NULL)")
        c.execute("CREATE TABLE IF NOT EXISTS team(email TEXT PRIMARY KEY,password TEXT,active INTEGER)")
        c.execute("DELETE FROM sessions WHERE email!=? AND email NOT IN (SELECT email FROM team WHERE active=1)",(ADMIN,))
        for table,columns in [('products',['cost INTEGER DEFAULT 0','ref INTEGER DEFAULT 0','free INTEGER DEFAULT 0','photo TEXT DEFAULT ""']),('sales',['payment TEXT','cost INTEGER','ref INTEGER','ticket INTEGER REFERENCES sales(id)'])]:
            for col in columns:
                if col.split()[0] not in {r['name'] for r in c.execute(f"PRAGMA table_info({table})")}:
                    c.execute(f"ALTER TABLE {table} ADD COLUMN {col}")
        c.execute("CREATE INDEX IF NOT EXISTS sales_ticket ON sales(ticket) WHERE ticket IS NOT NULL")
        fresh=not c.execute("SELECT 1 FROM config WHERE k='password'").fetchone()
        if seed and not c.execute('SELECT 1 FROM products UNION ALL SELECT 1 FROM sales UNION ALL SELECT 1 FROM config LIMIT 1').fetchone():
            c.executemany("INSERT INTO products(name,stock,price,pack,cost,ref,free,photo) VALUES(:name,:stock,:price,:pack,:cost,:ref,:free,:photo)",json.loads((BASE/'catalogo.json').read_text(encoding='utf8')))
        # Las ventas antiguas conservan su fecha. No se les atribuye una hora ficticia.
        if 'clock' not in {row['name'] for row in c.execute("PRAGMA table_info(sales)")}:
            c.execute("ALTER TABLE sales ADD COLUMN clock TEXT")
        c.execute("CREATE INDEX IF NOT EXISTS sales_day ON sales(day)")
        c.execute("INSERT OR IGNORE INTO config VALUES('totp',?)",(base64.b32encode(secrets.token_bytes(20)).decode(),))
        c.execute("INSERT OR IGNORE INTO config VALUES('last_step','0')")
        c.execute("INSERT OR IGNORE INTO config VALUES('password',?)",(verifier(secrets.token_hex(32)),) if not c.execute("SELECT 1 FROM config WHERE k='password'").fetchone() else ('',))
        comercio.setup(c)
        private=BASE.parent / 'Privado' / 'inicio.json'
        if seed and fresh and private.is_file():
            provision(c,json.loads(private.read_text(encoding='utf8')))

def setting(c,k): return c.execute("SELECT v FROM config WHERE k=?",(k,)).fetchone()[0]
def otp(key,step):
    digest=hmac.digest(base64.b32decode(key),struct.pack(">Q",step),"sha1")
    return f"{(struct.unpack_from('>I',digest,digest[-1]&15)[0]&0x7fffffff)%1000000:06}"
def esc(s): return html.escape(str(s),quote=True)
def layout(title,body):
    return f"""<!doctype html><html lang="es-CO"><head><meta charset=utf-8>
    <meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">
    <meta name="theme-color" content="#0c0b0e"><meta name="color-scheme" content="dark">
    <link rel=stylesheet href="/assets/app.css"><link rel="stylesheet" href="/assets/cristal.css"><link rel=icon href="/assets/monograma.png">
    <link rel="preload" href="/assets/monograma.png" as="image"><link rel="preload" href="/assets/logo.png" as="image">
    <title>Dulcinea</title><link rel="manifest" href="/assets/app.webmanifest"><link rel="apple-touch-icon" href="/assets/monograma-fucsia.png"><script defer src="/assets/movimiento.js"></script><script defer src="/assets/acceso.js"></script><meta name="author" content="Developed by dulcinea.dnd S.A.S &amp; Ceege">
  <meta name="application-version" content="10.16.2026">
  <link rel="stylesheet" href="/assets/firma.css">
  <script defer src="/assets/firma.js"></script>
</head>
    <body class="auth"><main>{body}<firma-dn></firma-dn></main></body></html>"""

class Invalid(ValueError): pass
def num(p,key,minimum=0):
    try: n=int(p[key])
    except (KeyError,ValueError): raise Invalid("Revisa el campo numérico.")
    if not minimum<=n<=1000000000: raise Invalid("Cantidad fuera del rango permitido.")
    return n
def name(p):
    value=p.get("name","").strip()
    if not 1<=len(value)<=100: raise Invalid("Escribe un nombre de hasta 100 caracteres.")
    return value
def day(value):
    try: d=date.fromisoformat(value)
    except ValueError: raise Invalid("Revisa la fecha.")
    if d.year>9998: raise Invalid("Selecciona un año válido.")
    if d<START: raise Invalid("El calendario empieza el 12 de diciembre de 2026.")
    return d.isoformat()
def field(label,key,value="",kind="text",attrs=""):
    return f'<label>{label}<input type="{kind}" name="{key}" value="{esc(value)}" {attrs}></label>'
def hidden(k,v): return f'<input type=hidden name="{k}" value="{esc(v)}">'
def login(message='',perfil='admin'):
    segundo='' if perfil=='personal' else '<label>Código del autenticador<input name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="Solo para administración"></label>'
    warning = f'<p role="alert" class="warning">{esc(message)}</p>' if message else ''
    return layout("Ingresar", f"""
    <section class="login">
      <img class="authbrand" src="/assets/logo.png" alt="Dulcinea">
      <h1>{'Dulcipersonal' if perfil=='personal' else 'Adminea'}</h1>
              <p class="muted">Accede a tu caja con la cuenta del negocio.</p>

      {warning}
      <form method="post" action="/login">
        {field("Correo electrónico","email",kind="email",attrs="required autocomplete=username autocapitalize=none")}
        <label>Contraseña<span class="pwd"><input id="password" name="password" type="password" required autocomplete="current-password"><button type="button" aria-pressed="false" id="show">Mostrar</button></span></label>
        {segundo}
        <button class="primary" type="submit">Ingresar</button>
      </form>
    </section>""")

def dashboard(user):
    template=(BASE/'caja.html').read_text(encoding='utf-8')
    return template.replace('"assets/', '"/assets/').replace('<!--session-->',hidden("csrf",user['csrf']))

def snapshot(c,user,selected):
    """Produce una lectura coherente. Solo el administrador recibe los informes."""
    admin=user['email']==ADMIN
    def rows(sql,*args):
        return [dict(r) for r in c.execute(sql,args)]
    result=dict(admin=admin,cloudAI=asistente.enabled(),day=selected,firstDay=START.isoformat(),today=today().isoformat())
    comercio.extend(c,result)
    if not admin:
        result['products']=rows("SELECT id,name,stock,price,photo,free,category FROM products WHERE archived=0 AND (stock>0 OR free) AND price>0 ORDER BY name")
        return result
    result['team']=rows("SELECT email,active FROM team ORDER BY email")
    result['domain']=DOMAIN
    result['products']=rows("SELECT * FROM products WHERE archived=0 ORDER BY name")
    result['debts']=rows("SELECT id,day,name,amount,paid FROM debts ORDER BY id DESC")
    result['sales']=rows("SELECT id,COALESCE(ticket,id) AS ticket,day,product,name,qty,price,clock,payment,actor,cost,ref,weborder FROM sales WHERE day=? ORDER BY id DESC",selected)
    # Una fila por día, incluyendo el mes anterior y las semanas que cruzan de mes.
    current=date.fromisoformat(selected)
    first=min(current-timedelta(days=60),(current.replace(day=1)-timedelta(days=1)).replace(day=1))
    last=min(date.max.toordinal(),current.toordinal()+31)
    result['totals']=rows("""SELECT day, SUM(qty*price) AS amount, SUM(qty) AS units, COUNT(DISTINCT COALESCE(ticket,id)) AS entries
        FROM sales WHERE day BETWEEN ? AND ? AND qty>0 GROUP BY day ORDER BY day""",
        first.isoformat(),date.fromordinal(last).isoformat())
    return result

ASSETS={
    'ondas.js':'text/javascript; charset=utf-8','entrada.css':'text/css; charset=utf-8','intro.css':'text/css; charset=utf-8','dulce.js':'text/javascript; charset=utf-8','cristal.css':'text/css; charset=utf-8',
    '11.png':'image/png','logo.png':'image/png','monograma.png':'image/png','carga.gif':'image/gif','app.css':'text/css; charset=utf-8',
    'movimiento.js':'text/javascript; charset=utf-8','acceso.js':'text/javascript; charset=utf-8','app.js':'text/javascript; charset=utf-8',
    'model.js':'text/javascript; charset=utf-8','conexion.js':'text/javascript; charset=utf-8',
    'firma.css':'text/css; charset=utf-8','firma.js':'text/javascript; charset=utf-8','ceege.svg':'image/svg+xml',
    'tarjeta.svg':'image/svg+xml','Nunito-300.ttf':'font/ttf','Nunito-400.ttf':'font/ttf','Nunito-700.ttf':'font/ttf',
    'monograma-fucsia.png':'image/png'
}
ASSETS.update({x.name:'image/png' for x in (BASE/'assets').glob('*.png')})
ASSETS.update({x.name:'image/jpeg' for x in (BASE/'assets').glob('*.jpg') if x.stem.isdigit()})
ASSETS['app.webmanifest']='application/manifest+json'
def mutate(c,path,p,email):
    if path in comercio.OPERATIONS:
        if email!=ADMIN and path!='manageOrder': raise Invalid('Acceso solo para administración.')
        return comercio.update(c,path,p,email,today().isoformat(),START.isoformat())
    if path=='team':
        nick=p.get('nick','').strip().lower()
        if not re.fullmatch('[a-z0-9._-]{1,35}',nick): raise Invalid("Revisa el nick.")
        account=nick+'nea@'+DOMAIN
        if p.get('disable')=='1':
            c.execute('UPDATE team SET active=0 WHERE email=?',(account,))
        else:
            c.execute('INSERT OR REPLACE INTO team VALUES(?,?,1)',(account,verifier(p.get('password',''))))
        c.execute('DELETE FROM sessions WHERE email=?',(account,))
        return
    if path in ('sale','debt'):
        stamp=day(p.get('day',''))
        if stamp>today().isoformat() or (email!=ADMIN and stamp!=today().isoformat()): raise Invalid("El personal solo registra hoy. No se permiten fechas futuras.")
        nonce=p.get('request','')
        if not 16<=len(nonce)<=100: raise Invalid("Recarga el formulario.")
        table='sales' if path=='sale' else 'debts'
        if not re.fullmatch('[A-Za-z0-9_-]+',nonce): raise Invalid("Identificador inválido.")
        if c.execute(f"SELECT 1 FROM {table} WHERE request=?",(nonce,)).fetchone(): return
    if path=='sale':
        method=p.get('payment','Efectivo')
        if method not in PAYMENTS: raise Invalid("Medio de pago inválido.")
        multiple='cart' in p
        lines=json.loads(p['cart']) if multiple else [p]
        if not isinstance(lines,list) or not 1<=len(lines)<=50: raise Invalid('Revisa el carrito.')
        now=datetime.now(ZONE)
        clock=now.strftime("%H:%M") if stamp==now.date().isoformat() else None
        total,ticket=0,None
        for index,line in enumerate(lines):
            if not isinstance(line,dict) or (multiple and any(type(line.get(k)) is not int for k in ('id','qty','quoted'))):
                raise Invalid('Revisa los productos y las unidades.')
            pid,qty=num(line,'id',1),num(line,'qty',1)
            if not c.execute("UPDATE products SET stock=stock-?*(1-free),version=version+1 WHERE id=? AND archived=0 AND (free OR stock>=?)",(qty,pid,qty)).rowcount: raise Invalid("Existencias insuficientes. Revisa el inventario.")
            item=c.execute("SELECT * FROM products WHERE id=?",(pid,)).fetchone()
            if not item['price']: raise Invalid("Falta el precio.")
            # La preparación de mostrador es una unidad y se corrige junto con sus extras bajo pedido.
            ids=line.get('extras',[]) if multiple else json.loads(p.get('extras','[]'))
            if not isinstance(ids,list) or len(ids)>10 or any(type(i)!=int or not 0<i<2**31 for i in ids) or len(ids)!=len(set(ids)):
                raise Invalid('Revisa los adicionales.')
            tag={'Peceras':'Pecera','Granizados':'Granizado'}.get(item['category'])
            item=dict(item)
            for i in ids:
                ext=c.execute("SELECT * FROM products WHERE id=? AND archived=0 AND category='Adicionales' AND free=1 AND price>0",(i,)).fetchone()
                if not tag or not ext or not ext['name'].endswith(' · '+tag): raise Invalid('El adicional no corresponde a esta bebida.')
                item['price']+=ext['price']
                item['name']+=' + '+ext['name'].rsplit(' · ',1)[0]
                item['cost']=(item['cost']+ext['cost']) if item['cost'] and ext['cost'] else 0
                item['ref']=int(bool(item['ref'] or ext['ref']))
            if (multiple or 'quoted' in line) and num(line,'quoted',1)!=item['price']:
                raise Invalid("El precio cambió. Actualiza el panel y confirma el nuevo total.")
            total+=qty*item['price']
            if total>1000000000: raise Invalid("Divide la operación.")
            key=nonce if index==0 else f'{nonce}:{index}'
            row=c.execute("INSERT INTO sales(day,product,name,qty,price,actor,request,clock,payment,cost,ref,ticket) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                          (stamp,pid,item['name'],qty,item['price'],email,key,clock,method,item["cost"],item["ref"],ticket))
            if ticket is None: ticket=row.lastrowid
        if multiple and total!=num(p,'total',1): raise Invalid('El total cambió. Revisa el carrito.')
        if method=='Fiado':
            c.execute("INSERT INTO debts(day,name,amount,actor,request) VALUES(?,?,?,?,?)",(stamp,name(p),total,email,'sale:'+nonce))
    elif path=='debt':
        c.execute("INSERT INTO debts(day,name,amount,actor,request) VALUES(?,?,?,?,?)",(stamp,name(p),num(p,'amount',1),email,nonce))
    elif path=='product':
        if p.get('category') in ('Granizados','Peceras'):p=dict(p,free='1',stock='0',pack='1')
        free=int(p.get('free')=='1')
        if 'id' in p and c.execute('SELECT 1 FROM products p JOIN sales s ON p.id=s.product WHERE p.id=? AND p.free!=?',(num(p,'id'),free)).fetchone(): raise Invalid("Ese producto ya tiene ventas. Crea otro para cambiar el tipo de control.")
        vals=(name(p),num(p,'price'),0 if free else num(p,'stock'),num(p,'pack',1),num(p,'cost') if 'cost' in p else 0,int(p.get('ref')=='1'),free)
        if 'id' not in p: pid=c.execute("INSERT INTO products(name,price,stock,pack,cost,ref,free) VALUES(?,?,?,?,?,?,?)",vals).lastrowid
        elif not c.execute("UPDATE products SET name=?,price=?,stock=?,pack=?,cost=?,ref=?,free=?,version=version+1 WHERE id=? AND archived=0 AND version=?",vals+(num(p,'id'),num(p,'version'))).rowcount: raise Invalid("El inventario cambió. Vuelve al panel para ver el valor actual.")
        pid=num(p,'id',1) if 'id' in p else pid
        if 'category' in p:
            if p['category'] not in comercio.CATEGORIES: raise Invalid('Elige la sección de la carta.')
            c.execute('UPDATE products SET category=? WHERE id=?',(p['category'],pid))
        if 'image' in p:
            pid=num(p,'id',1) if 'id' in p else pid
            code=p['image']
            if code=='remove':
                c.execute('DELETE FROM photos WHERE product=?',(pid,))
                c.execute("UPDATE products SET photo='' WHERE id=?",(pid,))
            else:
                import io
                from PIL import Image
                try:
                    raw=base64.b64decode(code,validate=True)
                    if len(raw)>180000: raise ValueError()
                    with Image.open(io.BytesIO(raw),formats=['JPEG']) as im:
                        if max(im.size)>640: raise ValueError()
                        out=io.BytesIO()
                        im.convert('RGB').save(out,format='JPEG',quality=90)
                        body=out.getvalue()
                except (OSError,ValueError,Image.DecompressionBombError) as exc:
                    raise Invalid("No se pudo guardar la foto. Prueba con otra imagen.") from exc
                key=hashlib.sha256(body).hexdigest()
                c.execute("INSERT OR REPLACE INTO photos VALUES(?,?,?)",(pid,key,body))
                c.execute("UPDATE products SET photo=? WHERE id=?",('foto/'+str(pid)+'/'+key,pid))
    elif path=='correct':
        s=c.execute("SELECT * FROM sales WHERE id=?",(num(p,'id'),)).fetchone()
        if not s or s['qty']!=num(p,'old'): raise Invalid("Recarga la venta.")
        if s['weborder']: raise Invalid('Un pedido entregado se conserva completo. Revisa el pedido en caja.')
        qty=num(p,'qty')
        ticket=s['ticket'] or s['id']
        rest=c.execute("SELECT COALESCE(SUM(qty*price),0) FROM sales WHERE (id=? OR ticket=?) AND id<>?",(ticket,ticket,s['id'])).fetchone()[0]
        total=rest+qty*s['price']
        if total>1000000000: raise Invalid("Divide la operación.")
        if s['payment']=='Fiado':
            key=c.execute("SELECT request FROM sales WHERE id=?",(ticket,)).fetchone()[0]
            if not c.execute("UPDATE debts SET amount=? WHERE request=? AND paid<=?",(total,'sale:'+key,total)).rowcount: raise Invalid("Revisa primero los abonos.")
        delta=qty-s['qty']
        if not c.execute("UPDATE products SET stock=stock-?*(1-free),version=version+1 WHERE id=? AND (free OR stock>=?)",(delta,s['product'],delta)).rowcount: raise Invalid("Existencias insuficientes.")
        c.execute("UPDATE sales SET qty=? WHERE id=?",(qty,s['id']))
    elif path=='account':
        paid,amount=num(p,'paid'),num(p,'amount',1)
        if c.execute("SELECT 1 FROM debts WHERE id=? AND request LIKE 'sale:%' AND amount!=?",(num(p,'id'),amount)).fetchone(): raise Invalid("Corrige el importe en Ventas.")
        if paid>amount: raise Invalid("El abono supera la deuda.")
        if not c.execute("UPDATE debts SET name=?,paid=?,amount=? WHERE id=? AND paid=? AND amount=? AND name=?",(name(p),paid,amount,num(p,'id'),num(p,'oldpaid'),num(p,'oldamount'),p.get('oldname',''))).rowcount: raise Invalid("Recarga el registro antes de editarlo.")
def app(env,start):
    from http.cookies import SimpleCookie
    path=env.get('PATH_INFO','/').strip('/')
    method=env['REQUEST_METHOD']
    def send(body,status='200 OK',extra=(),mime='text/html; charset=utf-8'):
        if isinstance(body,str): body=body.encode()
        cache='private, max-age=3600' if not path.startswith('carta/qr/') and mime.startswith(('image/', 'font/')) else 'no-store'
        start(status,[('Content-Type',mime),('Cache-Control',cache),('X-Content-Type-Options','nosniff'),('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"),*extra])
        return [body]
    api=path.startswith('carta/') or path=='datos' or env.get('HTTP_X_DULCINEA')=='1'
    def reply(values,status='200 OK'):
        return send(json.dumps(values,ensure_ascii=False),status,mime='application/json; charset=utf-8')
    def error(msg,status):
        if api: return reply({"error":msg},status)
        if path=='login': return send(login(msg),status)
        return send(layout("Aviso",f'<section class="login"><h1>{esc(msg)}</h1><a class="primary" href="/">Volver al panel</a></section>'),status)
    def redirect(url='/',headers=()): return send('', '303 See Other',[('Location',url),*headers])
    secure='; Secure' if os.environ.get('DUL_HTTPS')=='1' else ''
    def cookie(val,age): return ('Set-Cookie',f'dul_session={val}; Path=/; HttpOnly; SameSite=Strict; Max-Age={age}'+secure)
    if method=='GET' and path=='admin' and env.get('PATH_INFO','').endswith('/'):
        query=parse_qs(env.get('QUERY_STRING','')).get('day',[''])[0]
        return redirect('/?'+urlencode({'day':query}) if query else '/')
    if path.startswith('assets/') and path[7:] in ASSETS:
        return send((BASE/path).read_bytes(),mime=ASSETS[path[7:]])
    if method not in ('GET','POST'): return error("Método no permitido","405 Method Not Allowed")
    try:
        with closing(db()) as c, c:
            cookies=SimpleCookie()
            cookies.load(env.get('HTTP_COOKIE',''))
            token=cookies.get('dul_session')
            hashed=hashlib.sha256((token.value if token else '').encode()).hexdigest()
            now=int(time.time())
            user=c.execute("SELECT * FROM sessions WHERE token=? AND expires>?",(hashed,now)).fetchone()
            if path=='carta' or path.startswith('carta/'):
                origin=env.get('HTTP_ORIGIN')
                if method=='POST' and origin and urlsplit(origin).netloc!=env.get('HTTP_HOST'):
                    return error('Origen inválido','403 Forbidden')
                return comercio.route(c,env,path,method,today().isoformat(),now,secure,send,redirect,user)
            if method=='GET':
                if path.startswith('foto/'):
                    photo=c.execute("SELECT body FROM photos JOIN products ON products.id=photos.product WHERE archived=0 AND photo=? AND (? OR (price>0 AND (stock>0 OR free)))",(path,user['email']==ADMIN)).fetchone() if user else None
                    if not photo: return send('','404 Not Found')
                    return send(photo['body'],mime='image/jpeg')
                if path not in ('','admin','datos'): return error("Página desconocida","404 Not Found")
                if not user:
                    if api: return error("La sesión venció. Vuelve a ingresar.","401 Unauthorized")
                    perfil=parse_qs(env.get('QUERY_STRING','')).get('perfil',[''])[0]
                    if perfil in ('admin','personal'): return send(login('',perfil))
                    return send((BASE/'assets'/'entrada.html').read_text(encoding='utf-8'))
                selected=day(parse_qs(env.get('QUERY_STRING','')).get('day',[today().isoformat()])[0])
                if path=='datos':
                    c.execute("BEGIN")
                    return reply(snapshot(c,user,selected))
                return send(dashboard(user))
            origin=env.get('HTTP_ORIGIN')
            if origin and urlsplit(origin).netloc!=env.get('HTTP_HOST'): return error("Origen inválido","403 Forbidden")
            length=int(env.get('CONTENT_LENGTH') or '0')
            if not 0<length<=(800000 if path in ("product","paycode") and user and user["email"]==ADMIN else 8192): return error("Formulario inválido","400 Bad Request")
            p={k:v[0] for k,v in parse_qs(env['wsgi.input'].read(length).decode(),keep_blank_values=True,max_num_fields=25).items()}
            if path=='login':
                ip=env.get('REMOTE_ADDR','local')
                c.execute('DELETE FROM failures WHERE t<?',(now-300,))
                if c.execute('SELECT count(*) FROM failures WHERE ip=?',(ip,)).fetchone()[0]>=15: return error("Espera cinco minutos para volver a intentar.","429 Too Many Requests")
                email=p.get('email','').strip().lower()
                profile=c.execute("SELECT password FROM team WHERE email=? AND active=1",(email,)).fetchone()
                salt,want=json.loads(profile[0] if profile else setting(c,'password'))
                got=hashlib.pbkdf2_hmac('sha256',p.get('password','').encode(),bytes.fromhex(salt),600000).hex()
                valid=(email==ADMIN or profile is not None) and secrets.compare_digest(want,got)
                if valid and email==ADMIN:
                    code=p.get('otp','')
                    last=int(setting(c,'last_step'))
                    match=next((i for i in range(now//30-1,now//30+2) if i>last and otp(setting(c,'totp'),i)==code),None)
                    valid=match is not None
                    if valid: c.execute("UPDATE config SET v=? WHERE k='last_step'",(str(match),))
                if not valid:
                    c.execute("INSERT INTO failures VALUES(?,?)",(ip,now))
                    return error("Revisa el correo, la contraseña y, para administración, el código vigente.","401 Unauthorized")
                c.execute("DELETE FROM sessions WHERE expires<=?",(now,))
                raw=secrets.token_urlsafe(40)
                c.execute("INSERT INTO sessions VALUES(?,?,?,?)",(hashlib.sha256(raw.encode()).hexdigest(),email,secrets.token_urlsafe(32),now+28800))
                return redirect(headers=[cookie(raw,28800)])
            if not user: return error("Inicia sesión.","401 Unauthorized")
            if not secrets.compare_digest(user['csrf'],p.get('csrf','')): return error("Recarga el formulario.","403 Forbidden")
            if path=='asistente':
                if not api:return error('Solicitud incompleta','400 Bad Request')
                return reply(asistente.process(c,'admin' if user['email']==ADMIN else 'personal',user['email'],p,today().isoformat()))
            if path=='logout':
                c.execute("DELETE FROM sessions WHERE token=?",(hashed,))
                return redirect(headers=[cookie('',0)])
            if path not in ('sale','debt','product','correct','account','team')+comercio.OPERATIONS: return error("Página desconocida","404 Not Found")
            if user['email']!=ADMIN and path not in ('sale','debt','manageOrder'): return error("Acceso reservado a administración.","403 Forbidden")
            c.execute("BEGIN IMMEDIATE")
            if not c.execute("SELECT 1 FROM sessions WHERE token=?",(hashed,)).fetchone(): raise Invalid("Sesión cerrada.")
            mutate(c,path,p,user['email'])
            if api: return reply({'ok':True})
            return redirect('/?'+urlencode({'day':p.get('day',today().isoformat())}))
    except comercio.Error as e: return error(str(e),'400 Bad Request')
    except (TypeError,RecursionError): return error('Revisa el contenido de la solicitud.','400 Bad Request')
    except sqlite3.IntegrityError: return error("Ya existe un producto con ese nombre.","409 Conflict")
    except (Invalid,ValueError,UnicodeError) as e: return error(str(e) if isinstance(e,Invalid) else "Solicitud inválida.","400 Bad Request")
    except sqlite3.OperationalError: return error("Almacenamiento ocupado o no disponible. Reintenta.","503 Service Unavailable")
if __name__=='__main__':
    init()
    command=sys.argv[1] if len(sys.argv)>1 else 'serve'
    if command=='perfiles':
        with closing(db()) as c,c:
            c.execute('BEGIN IMMEDIATE')
            if c.execute("SELECT 1 FROM config WHERE k='perfiles_v3'").fetchone():
                sys.exit('La versión actual ya tiene perfiles. Los accesos se conservan.')
            if c.execute('SELECT 1 FROM sales UNION ALL SELECT 1 FROM debts UNION ALL SELECT 1 FROM team UNION ALL SELECT 1 FROM sessions LIMIT 1').fetchone():
                sys.exit('Ya existe una caja en uso. Gestiona sus accesos desde Administración.')
            provision(c,json.load(sys.stdin))
        print('Perfiles creados. Ahora configura el autenticador.')
    elif command=='password':
        password=getpass.getpass("Nueva contraseña de administración (mínimo 12 caracteres) ")
        if password!=getpass.getpass("Repite la contraseña "): sys.exit("No coincide.")
        with closing(db()) as c,c:
            c.execute("UPDATE config SET v=? WHERE k='password'",(verifier(password),))
            c.execute("DELETE FROM sessions WHERE email=?",(ADMIN,))
    elif command=='clave':
        with closing(db()) as c: print(setting(c,'totp'))
    elif command=='restore':
        source=Path(sys.argv[2]).resolve()
        if not source.is_file() or source==(DATA/'dulcinea.sqlite3').resolve():sys.exit('Revisa el archivo indicado.')
        with closing(sqlite3.connect(source)) as saved,closing(db()) as dest:
            if saved.execute('PRAGMA integrity_check').fetchone()[0]!='ok':sys.exit("Copia dañada")
            saved.execute("SELECT id,price,stock FROM products LIMIT 1")
            saved.execute("SELECT k FROM config WHERE k='totp'").fetchone()
            saved.backup(dest)
            dest.execute("DELETE FROM sessions")
            dest.commit()
        init()
    elif command=='backup':
        target=Path(sys.argv[2])
        if target.exists(): sys.exit("El archivo de destino ya existe.")
        with closing(db()) as c, closing(sqlite3.connect(target)) as dest:
            c.backup(dest)
            dest.execute("DELETE FROM sessions")
            dest.commit()
    elif command=='serve':
        from waitress import serve
        serve(app,host=os.getenv('DUL_HOST','127.0.0.1'),port=int(os.getenv('DUL_PORT','3180')),max_request_body_size=800000)
    else: sys.exit("Comando desconocido.")
