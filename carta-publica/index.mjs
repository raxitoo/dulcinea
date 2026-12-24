// Único origen de precios, pedidos, descuentos y disponibilidad.
const aws='https://dulcinea.amplify.app'
import {reproductor} from './spotify.mjs'
import {html,pistas} from './inicio.mjs'
const csp="default-src 'self'; script-src 'self'; frame-src 'self' https://open.spotify.com; connect-src 'self' https://open.spotify.com/oembed; img-src 'self' blob: data: https://*.scdn.co https://*.spotifycdn.com; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
const portadas=new Map()
async function caratula(id){
 if(!pistas.has(id))return problema(404,'Tema no disponible.')
 try{
  let item=portadas.get(id)
  if(!item||item.vence<Date.now()){
   const url='https://open.spotify.com/oembed?url='+encodeURIComponent('https://open.spotify.com/track/'+id)
   const r=await fetch(url,{signal:AbortSignal.timeout(5200),headers:{Accept:'application/json'},redirect:'error'})
   if(!r.ok)throw Error('HTTP '+r.status)
   const image=(await r.json()).thumbnail_url
   const u=new URL(image)
   if(u.protocol!=='https:'||!/(?:^|\.)(?:scdn\.co|spotifycdn\.com)$/.test(u.hostname))throw Error('Formato de portada')
   item={image,vence:Date.now()+1800000}
   portadas.set(id,item)
  }
  return Response.json({image:item.image},{headers:{'Cache-Control':'public, max-age=1800, s-maxage=1800'}})
 }catch(e){console.warn('Portada Spotify',e.name, /^HTTP [0-9]{3}$/.test(e.message)?e.message:'');return Response.json({image:null},{headers:{'Cache-Control':'public, max-age=45'}})}
}
const media=/^\/carta\/(?:foto\/\d+|qr\/(?:breb|nequi))\/[a-f0-9]{64}$/
const problema=(status,error)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}})
export default { async fetch(request){
 const {pathname,origin}=new URL(request.url)
 const path=['/','/carta','/carta/'].includes(pathname)?'/carta/':pathname
 const escritura=['/carta/solicitar','/carta/pedido','/carta/giro','/carta/reverso'].includes(path)
 const datos=path==='/carta/datos'||path==='/carta/musica'||escritura
 if(path==='/carta/'&&['GET','HEAD'].includes(request.method)){
  return new Response(request.method==='HEAD'?null:html,{headers:{
   'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
   'Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':csp,'Cache-Control':'public, max-age=0, s-maxage=30, must-revalidate'
  }})
 }
 if(path==='/carta/reproductor'&&request.method==='GET')return reproductor()
 if(path.startsWith('/carta/portada/')&&request.method==='GET')return caratula(path.slice('/carta/portada/'.length))
 if(!datos&&!media.test(path))return problema(404,'Sección no disponible.')
 if(escritura?request.method!=='POST':!['GET','HEAD'].includes(request.method))return problema(405,'Método no válido.')
 if(datos&&request.headers.get('x-carta')!=='1')return problema(403,'Abre la carta de nuevo.')
 const h=new Headers({'User-Agent':'Dulciclientes/10.16.2026 (+https://dulcinea.amplify.app/carta/)'})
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
  const resp=await fetch(aws+path,{method:request.method,headers:h,body,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(escritura?14000:7800)})
  if(resp.status>=300&&resp.status<400)return problema(502,'Vuelve a abrir la carta.')
  const out=new Headers({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'private, no-store'})
  for(const k of ['content-type','content-security-policy','x-frame-options'])if(resp.headers.has(k))out.set(k,resp.headers.get(k))
  const auth=(resp.headers.getSetCookie?.()||[resp.headers.get("set-cookie")||""]).join("; ").match(/(?:^|; *)\b(__Host-visita=[a-f0-9]{64})(?=;|$)/)
  if(auth&&datos)out.set('Set-Cookie',auth[1]+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000')
  return new Response(resp.body,{headers:out,status:resp.status})
 }catch{return problema(502,'Reintenta en unos segundos.')}
}}
