// Único origen de precios, pedidos, descuentos y disponibilidad.
const aws='https://dulcinea.amplify.app'
const assets=/^\/assets\/(?:Nunito-(?:300|400|700)\.ttf|(?:cristal|intro)\.css|(?:dulce|movimiento|ondas)\.js|(?:dulciclientes|perfil|192|Dulcinea|monograma|logo)\.png)$/
const menu=/^\/carta\/(?:192\.png|Dulcinea\.png|app\.webmanifest|carta\.(?:css|js)|sw\.js|(?:cervezas|bebidas|licores|portada|granizados|peceras|simbolo)\.jpg)$/
const media=/^\/carta\/(?:foto\/\d+|qr\/(?:breb|nequi))\/[a-f0-9]{64}$/
const problema=(status,error)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}})
export default { async fetch(request){
 const {pathname,origin}=new URL(request.url)
 const path=['/','/carta','/carta/'].includes(pathname)?'/carta/':pathname
 const escritura=['/carta/pedido','/carta/giro'].includes(path)
 const datos=path==='/carta/datos'||escritura
 if(!datos&&path!=='/carta/'&&!assets.test(path)&&!menu.test(path)&&!media.test(path))return problema(404,'Sección no disponible.')
 if(escritura?request.method!=='POST':!['GET','HEAD'].includes(request.method))return problema(405,'Método no válido.')
 if(datos&&request.headers.get('x-carta')!=='1')return problema(403,'Abre la carta de nuevo.')
 const h=new Headers({'User-Agent':'Dulciclientes/8.0 (+https://dulcinea.amplify.app/carta/)'})
 if(datos)h.set('X-Carta','1')
 let body
 if(escritura){
  if(!['https://dulciclientes.amplify.app',origin].includes(request.headers.get('origin'))||!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return problema(403,'Abre el enlace oficial de la carta.')
  if(Number(request.headers.get('content-length'))>120000)return problema(413,'Pedido muy grande.')
  body=await request.text()
  if(body.length>120000)return problema(413,'Pedido muy grande.')
  h.set('Origin',aws)
  h.set('Content-Type','application/x-www-form-urlencoded')
 }
 if(datos||media.test(path)){
  const id=(request.headers.get('cookie')||'').match(/(?:^|;\s*)(__Host-visita=[a-f0-9]{64})(?:;|$)/)
  if(id)h.set('Cookie',id[1])
 }
 try{
  const resp=await fetch(aws+path,{method:request.method,headers:h,body,redirect:'manual'})
  if(resp.status>=300&&resp.status<400)return problema(502,'Vuelve a abrir la carta.')
  const out=new Headers({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'private, no-store'})
  for(const k of ['content-type','content-security-policy','x-frame-options'])if(resp.headers.has(k))out.set(k,resp.headers.get(k))
  const auth=(resp.headers.getSetCookie?.()||[resp.headers.get("set-cookie")||""]).join("; ").match(/(?:^|; *)\b(__Host-visita=[a-f0-9]{64})(?=;|$)/)
  if(auth&&datos)out.set('Set-Cookie',auth[1]+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000')
  return new Response(resp.body,{headers:out,status:resp.status})
 }catch{return problema(502,'Reintenta en unos segundos.')}
}}
