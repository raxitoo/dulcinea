import {apertura} from './apertura.mjs'
import {transaccion,sql,sha,secreto,hora,exigir,Aviso,limitar} from './base.mjs'
import {postal,portada,login,panel,menu,noDisponible,confirmar} from './pantallas.mjs'
import {entrar,iniciar,estadoAlta,terminar,revincular} from './acceso.mjs'
import {caja,carta} from './lectura.mjs'
import {cliente} from './pedidos.mjs'
import {cambioCaja} from './operaciones.mjs'
import {reverso} from './radio.mjs'
import {archivo} from './archivos.mjs'

const go=url=>new Response(null,{status:303,headers:{location:url}})
const json=(obj,status=200)=>Response.json(obj,{status})
const cookie=(nombre,token,duracion)=>`__Host-${nombre}=${token}; Path=/; Secure; Max-Age=${duracion}; HttpOnly; SameSite=Lax`
const getCookie=(req,nombre)=>(req.headers.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('__Host-'+nombre+'='))?.split('=')[1]
function privado(res){
 res.headers.set('Cache-Control','private, no-store, max-age=0')
 res.headers.set('X-Content-Type-Options','nosniff')
 res.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; object-src 'none'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.headers.set('Referrer-Policy','same-origin')
 res.headers.set('X-Frame-Options','DENY')
 return res
}
async function servir(req,tx){
 const url=new URL(req.url)
 const perfil=url.searchParams.get('perfil')
 const inicial=()=>['admin','personal'].includes(perfil)?login(false,'','lista',perfil):portada()
 const path=url.pathname.slice(1),post=req.method==='POST'
 if(!post){
  if(path==='carta'||path==='carta/')return menu()
  if(path==='equipo'||path==='equipo/')return go('/')
  if(!path&&perfil!=='admin'&&!getCookie(req,'caja'))return inicial()
  if(!['','datos','salud','carta/datos','activar','postal-navidad'].includes(path)&&!/^((carta\/)?foto|carta\/qr)\//.test(path))return json({error:'Ruta desconocida.'},404)
 }
 const sesion=getCookie(req,'caja'),visita=getCookie(req,'visita')
 const ip=req.headers.get('cloudfront-viewer-address')?.replace(/:\d+$/,'')||req.headers.get('x-forwarded-for')?.split(',').at(-1).trim()||'local'
 let p={}
 if(post){
  const host=process.env.DUL_PUBLIC_ORIGIN||'https://dulcinea.amplify.app'
  const origin=req.headers.get('origin')
  exigir(origin===host||(origin===url.origin&&/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)),'Origen no autorizado.',403)
  exigir(req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'),'Formato no admitido.',415)
  exigir(Number(req.headers.get('content-length'))<=1100000,'La imagen es muy grande.',413)
  const raw=await req.text()
  exigir(raw.length<=1100000,'La solicitud es demasiado grande.',413)
  p=Object.fromEntries(new URLSearchParams(raw))
 }
 return tx(async db=>{
  const q=sql(db)
  await q('SET LOCAL search_path = pg_catalog, dulcinea')
  const ahora=hora(),today=ahora.slice(0,10),clock=ahora.slice(11,16)
  if(path==='salud'){
   await revincular(q)
   await q('SELECT id FROM tienda WHERE id=1')
   return json({ok:true,version:'10.16.2026'})
  }
  if(!post&&path==='activar')return login(true,'',await estadoAlta(q))
  if(post&&path==='confirmar'){
   const r=await terminar(q,p,ip,getCookie(req,'vinculo'))
   if(r.caducado)return login(false,'El enlace venció. Vuelve a empezar.')
   if(!r.cookie)return confirmar(r)
   const res=go('/')
   res.headers.append('Set-Cookie',cookie('vinculo','',0))
   res.headers.append('Set-Cookie',cookie('caja',r.cookie,43200))
   return res
  }
  if(post&&(path==='login'||path==='activar')){
   const acceso=await iniciar(q,p,ip,path==='activar')
   if(acceso.ticket){
    const fase=confirmar(acceso)
    fase.headers.set('Set-Cookie',cookie('vinculo',acceso.ticket,300))
    return fase
   }
   if(acceso.error)return login(path==='activar'||acceso.pendiente,acceso.error,await estadoAlta(q),p.perfil)
   const res=go('/')
   res.headers.set('Set-Cookie',cookie('caja',acceso.cookie,43200))
   return res
  }
  if(['carta/datos','carta/giro','carta/pedido','carta/reverso'].includes(path)){
   exigir(post===(path!=='carta/datos')&&req.headers.get('x-carta')==='1','Vuelve a abrir la carta.',403)
   const key=/^[a-f0-9]{64}$/.test(visita)?visita:secreto(),guest=sha(key)
   if(post){
    exigir(key===visita,'Activa las cookies y vuelve a abrir la carta.',403)
    if(path==='carta/reverso'){
     await limitar(q,'portada:'+guest,60,60)
     return json(reverso(p.tema,guest,today))
    }
    await limitar(q,'carta:'+ip,100,60)
    await q('SELECT id FROM tienda WHERE id=1 FOR UPDATE')
    await cliente(q,path.split('/')[1],p,guest,today,clock)
   }
   const res=json(await carta(q,guest,today))
   if(key!==visita)res.headers.set('Set-Cookie',cookie('visita',key,2592000))
   return res
  }
  const user=await entrar(q,sesion)
  const navidad=today==='2026-12-24'&&user?.admin===true
  if(!post&&path==='postal-navidad')return navidad?postal():json({error:'Ruta desconocida.'},404)
  if(!post&&path===''){
   if(user)return panel(user,navidad)
   // En el primer acceso el negocio todavía no dispone de un código TOTP.
   if(perfil==='admin'&&await estadoAlta(q)==='pendiente')return go('/activar')
   return inicial()
  }
  if(!post&&path.startsWith('carta/')||!post&&path.startsWith('foto/'))return archivo(q,path,user,visita&&sha(visita))
  exigir(user,'Vuelve a ingresar.',401)
  if(!post&&path==='datos')return json(await caja(q,user,url.searchParams.get('day'),today))
  exigir(post&&user.csrf===p.csrf,'Recarga la página.',403)
  if(path==='logout'){
   await q('DELETE FROM sesiones WHERE token=$1',sha(sesion))
   const res=json({ok:true});res.headers.set('Set-Cookie',cookie('caja','',0));return res
  }
  await q('SELECT id FROM tienda WHERE id=1 FOR UPDATE')
  exigir(await entrar(q,sesion),'Sesión cerrada.',401)
  if(path==='revisarApertura'||path==='reiniciarVentas'){
   const resultado=await apertura(q,user,path,p)
   return json(resultado,resultado.error?403:200)
  }
  await cambioCaja(q,path,p,user,today,clock)
  return json({ok:true})
 })
}
export async function atenderHTTP(req,tx=transaccion){
 try{return privado(await servir(req,tx))}
 catch(e){
  if(e instanceof Aviso)return privado(json({error:e.message},e.status))
  if(e.code==='23505')return privado(json({error:'Ese registro ya existe. Actualiza la pantalla.'},409))
  console.error('Dulcinea · conexión',e.code||e.name)
  if(['/','/login','/activar','/confirmar'].includes(new URL(req.url).pathname))return privado(noDisponible())
  return privado(json({error:'Verifica la base de datos del servidor y vuelve a intentarlo.'},503))
 }
}
