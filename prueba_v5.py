"""Dos clientes HTTP, un servidor. Ensayo de recetas, inventario y reenvíos sin base real."""
import http.cookiejar,json,re,secrets,tempfile,threading,time
from urllib.request import build_opener,HTTPCookieProcessor,Request
from urllib.error import HTTPError
from urllib.parse import urlencode
from wsgiref.simple_server import make_server,WSGIRequestHandler
from pathlib import Path
from app import server as s
class Silencio(WSGIRequestHandler):
    def log_message(self,*args): pass
def nuevo():return build_opener(HTTPCookieProcessor(http.cookiejar.CookieJar()))
from collections import Counter
from unittest.mock import patch
import os


def comprobar():
    with tempfile.TemporaryDirectory() as temp:
        s.DATA=Path(temp)
        s.init()
        with s.closing(s.db()) as seed,seed:seed.execute("UPDATE products SET stock=10 WHERE free=0")
        with s.closing(s.db()) as c,c:
            pwd=secrets.token_urlsafe(32)
            c.execute("UPDATE config SET v=? WHERE k='password'",(s.verifier(pwd),))
            otp=s.otp(s.setting(c,'totp'),int(time.time())//30)
            c.execute("UPDATE config SET v='1' WHERE k IN ('carta_activa','ruleta_activa')")
        with make_server('127.0.0.1',0,s.app,handler_class=Silencio) as http:
            t=threading.Thread(target=http.serve_forever,daemon=True)
            t.start()
            try:
                base='http://127.0.0.1:'+str(http.server_port)+'/'
                def call(session,path,body=None,expect=200):
                    headers={'X-Carta':'1'} if path.startswith('carta/') else ({} if path=='login' else {'X-Dulcinea':'1'})
                    req=Request(base+path,None if body is None else urlencode(body).encode(),headers)
                    try:response=session.open(req,timeout=8)
                    except HTTPError as e:response=e
                    with response:
                        assert response.status==expect,(path,response.status)
                        return json.load(response) if response.headers.get_content_type()=='application/json' else response.read()
                a,g=nuevo(),nuevo()
                csrf=re.search('name="csrf" value="([^"]+)',call(a,'login',dict(email=s.ADMIN,password=pwd,otp=otp)).decode())[1]
                client=lambda:call(g,'carta/datos')
                back=lambda:call(a,'datos')
                call(g,'datos',expect=401)
                items=client()['products']
                for path in ('assets/dulce.js','assets/cristal.css','carta/carta.js'):
                    blob=call(g,path)
                    assert len(blob)>2000
                    assert '↗'.encode() not in blob and '→'.encode() not in blob
                call(g,'asistente',dict(question='ventas'),401)
                call(a,'asistente',dict(question='ventas'),403)
                call(nuevo(),'carta/asistente',dict(question='ventas'),403)
                with patch.dict(os.environ,{'DUL_BEDROCK':'0'}):
                    assert call(a,'asistente',dict(question='ventas',csrf=csrf))=={'engine':'local'}
                    assert call(g,'carta/asistente',dict(question='ruleta'))=={'engine':'local'}
                worker=nuevo()
                secret=secrets.token_urlsafe(28)
                with s.closing(s.db()) as c,c:s.mutate(c,'team',dict(nick='prueba',password=secret),s.ADMIN)
                nonce=re.search('name="csrf" value="([^"]+)',call(worker,'login',dict(email='pruebanea@'+s.DOMAIN,password=secret)).decode())[1]
                limited=call(worker,'datos')
                assert not set(limited).intersection({'expenses','totals','movement','debts','team'})
                assert 'cost' not in limited['products'][0]
                call(worker,'expense',dict(csrf=nonce),403)
                with patch.dict(os.environ,{'DUL_BEDROCK':'1'}),patch.object(s.asistente,'runtime') as model:
                    results=[]
                    def classify(**params):
                        assert set(params)=={'modelId','messages','system','inferenceConfig'}
                        assert params['messages'][0]['content']==[{'text':'prueba de consulta'}]
                        results.append(params['system'][0]['text'])
                        return {'output':{'message':{'content':[{'text':json.dumps(dict(intent='ventas',period='week'))}]}}}
                    model.return_value.converse.side_effect=classify
                    common=dict(role='admin',question='prueba de consulta')
                    assert call(g,'carta/asistente',common)=={'engine':'local'}
                    assert call(worker,'asistente',dict(common,csrf=nonce))=={'engine':'local'}
                    assert call(a,'asistente',dict(common,csrf=csrf))=={'engine':'bedrock','intent':'ventas','period':'week'}
                    assert len(results)==3
                    assert all(r in v for r,v in zip(['cliente','personal','admin'],results))
                    assert call(a,'asistente',dict(question='clave privada',csrf=csrf))=={'engine':'local'}
                    for _ in range(7):call(a,'asistente',dict(common,csrf=csrf))
                    assert len(results)==8
                    with s.closing(s.db()) as c:assert c.execute("SELECT count(*) FROM cuota_ia").fetchone()[0]==8
                print('OK · sesión por perfil, CSRF, respuestas fuera del rol, pregunta sensible, cuotas y Bedrock simulado.')

                assert Counter(p['category'] for p in items)==dict(Cervezas=10,Licores=10,Granizados=6,Peceras=3,Bebidas=3,Adicionales=7)
                assert {p['name']:p['price'] for p in items}=={p['name']:p['price'] for p in back()['products'] if p['price']}
                assert any('rosada' in p['name'].lower() for p in items)
                for name in ['cervezas','licores','peceras','granizados','bebidas']:
                    assert call(g,'carta/'+name+'.jpg')==(s.BASE/'carta'/(name+'.jpg')).read_bytes()
                def item(name):return next(x for x in items if x['name']==name)
                def ident(n):return item(n)['id']
                def send(pairs,total,fail=False):
                    ids=Counter(); groups=[]
                    for name,extras,q in pairs:
                        groups.append(dict(id=ident(name),extra=list(map(ident,extras)),qty=q))
                        for p in [name]+extras:ids[p]+=q
                    rows=[dict(id=ident(n),price=item(n)['price'],qty=q) for n,q in ids.items()]
                    fields=dict(request=secrets.token_hex(16),alias='Ensayo',pickup='Mesa 3',age=1,payment='Nequi',cart=json.dumps(rows),groups=json.dumps(groups),total=total)
                    if fail:return call(g,'carta/pedido',fields,400)
                    for _ in range(2):result=call(g,'carta/pedido',fields)['orders'][0]
                    active=[o for o in back()['orders'] if o['status']=='Recibido']
                    assert len(active)==1 and active[0]['total']==result['total']==total
                    assert active[0]['preparations']==result['preparations']
                    oid=result['id']
                    cmd=dict(csrf=csrf,id=oid,status='Preparando',payment='Nequi')
                    call(a,'manageOrder',cmd)
                    assert client()['orders'][0]['status']=='Preparando'
                    for _ in range(2):call(a,'manageOrder',dict(cmd,status='Entregado',confirmed=1))
                    assert client()['orders'][0]['status']=='Entregado'
                    assert sum(r['qty']*r['price'] for r in back()['sales'] if r['weborder']==oid)==total
                    return result
                bowls=['Pecera Dulce y Nea · 3,5 vasos','Pecera Mero Drama · 5 vasos','Pecera Qué Visaje · 8 vasos']
                for n,p in zip(bowls,[25000,45000,60000]):
                    assert item(n)['price']==p
                    send([(n,[],1)],p)
                b=bowls[1];taj='Tajín · Pecera';ch='Chamoy · Granizado';sl='Granizado Piña colada · 16 oz'
                send([(b,[ch],1)],47000,True)
                send([(b,[taj],1)],46000,True)
                assert send([(b,[taj],1)],50000)['preparations'][0]['extras']==['Tajín']
                pct=call(g,'carta/giro',dict(giro=1))['percent']
                combo=send([(b,[taj],1),(sl,[ch],1)],68000-160*pct)
                assert combo['discount']==160*pct
                manual=dict(csrf=csrf,id=ident(b),qty=1,extras=json.dumps([ident(taj)]),payment='Fiado',name='Ejemplo',request=secrets.token_hex(14),day=back()['day'],quoted=50000)
                for _ in range(2):call(a,'sale',manual)
                assert back()['debts'][0]['amount']==50000 and len(back()['debts'])==1
                assert sum(p['stock'] for p in back()['products'])==sum(10 for p in back()['products'] if not p['free'])
                before=back()
                cerveza=ident('Cerveza Águila')
                one=dict(id=cerveza,qty=2,quoted=5000,extras=[])
                two=dict(id=ident(sl),qty=1,quoted=18000,extras=[ident(ch)])
                ticket=dict(day=before['day'],payment='Fiado',name='Carrito',csrf=csrf,cart=json.dumps([one,two]),total=28000,request=secrets.token_hex(16))
                for bad in [dict(cart='[]'),dict(cart=json.dumps([one,dict(two,qty=-1)])),dict(total=22000),dict(cart=json.dumps([one,dict(one,qty=10)]),total=60000)]:
                    call(a,'sale',dict(ticket,**bad),400)
                assert back()['sales']==before['sales'] and back()['products']==before['products']
                for _ in range(2):call(a,'sale',ticket)
                after=back()
                second,first=after['sales'][:2]
                assert second['ticket']==first['id']==first['ticket']
                assert len(after['debts'])==len(before['debts'])+1 and after['debts'][0]['amount']==28000
                assert after['totals'][0]['entries']==before['totals'][0]['entries']+1
                assert after['totals'][0]['amount']==before['totals'][0]['amount']+28000
                call(a,'correct',dict(csrf=csrf,id=first['id'],old=2,qty=0))
                assert back()['debts'][0]['amount']==18000 and back()['totals'][0]['entries']==after['totals'][0]['entries']
                call(a,'correct',dict(csrf=csrf,id=second['id'],old=1,qty=0))
                assert back()['debts'][0]['amount']==0 and back()['totals']==before['totals']
                assert next(p for p in back()['products'] if p['id']==cerveza)['stock']==10
                print('OK · carrito, venta única, reversión por error, reenvío y corrección del fiado.')
                product=next(p for p in back()['products'] if p['name']==b)
                call(a,'product',dict(product,csrf=csrf,price=47000))
                assert next(p['price'] for p in client()['products'] if p['name']==b)==47000
                s.init()
                assert next(p['price'] for p in client()['products'] if p['name']==b)==47000
                print('OK · 39 referencias con precio, cinco fotos, peceras, mesa y caja, adicionales, giro, reenvíos, fiado y precio compartido.')
            finally:
                http.shutdown();t.join()
if __name__=='__main__':comprobar()
