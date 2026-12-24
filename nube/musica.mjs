import {exigir,validarId,lista,numero,limitar} from './base.mjs'
import {automatico,estadoSpotify,desvincular} from './spotify.mjs'
import catalogo from '../app/carta/seleccion.json' with {type:'json'}

const temas=new Map(catalogo.map(t=>[t.id,t]))
const reciente="creado > now()-interval '12 hours'"
const cambio='La cola cambió. Actualízala antes de continuar.'
export async function verCola(q,guest=null){
 const [tienda]=await q('SELECT peticiones,perfil_musical FROM tienda WHERE id=1')
 const items=await q(`SELECT id,tema,titulo,artista,estado,envio,visita=$1 AS mia FROM cola_musical
   WHERE estado<>'fin' AND ${reciente} ORDER BY (estado='sonando') DESC,id`,guest||'')
 return {abierta:tienda.peticiones,items,...(guest?{}:{perfil:tienda.perfil_musical,spotify:await estadoSpotify(q)})}
}

// Bloqueo separado de caja. Los pedidos, abonos y ventas no esperan a esta cola.
async function bloquear(q){
 await q('SELECT pg_advisory_xact_lock(24012026)')
 await q("DELETE FROM cola_musical WHERE creado<now()-interval '24 hours'")
 await q(`UPDATE cola_musical SET estado='fin' WHERE estado<>'fin' AND NOT (${reciente})`)
}
export async function solicitar(q,p,guest){
 const request=validarId(p.request),ids=lista(p.temas,5)
 exigir(ids.length&&ids.every(id=>temas.has(id))&&new Set(ids).size===ids.length,'Elige de una a cinco canciones distintas de la radio.')
 await bloquear(q)
 const anteriores=await q('SELECT tema FROM cola_musical WHERE visita=$1 AND solicitud=$2 ORDER BY posicion',guest,request)
 if(anteriores.length){
  exigir(anteriores.map(t=>t.tema).join()===ids.join(),cambio,409)
  return
 }
 const {abierta,items}=await verCola(q,guest)
 exigir(abierta,'La barra pausó las solicitudes.',409)
 exigir(items.filter(t=>t.mia&&t.estado==='espera').length+ids.length<=5,'Puedes tener hasta cinco canciones en espera.',409)
 exigir(!items.some(t=>ids.includes(t.tema)),'Una canción ya está en la cola. Revisa tu lista.',409)
 await limitar(q,'musica:'+guest,10,600)
 const pistas=ids.map(id=>temas.get(id))
 const envio=await automatico(q)?'pendiente':'local'
 await q(`INSERT INTO cola_musical(visita,solicitud,posicion,tema,titulo,artista,envio)
  SELECT $1,$2,n,(obj->>'id'),(obj->>'title'),(obj->>'artist'),$4
  FROM jsonb_array_elements($3::jsonb) WITH ORDINALITY AS t(obj,n) ORDER BY n`,guest,request,JSON.stringify(pistas),envio)
}
export async function controlar(q,p){
 await bloquear(q)
 if(p.op==='desconectar')return desvincular(q)
 if(p.op==='sincronizar')return
 if(p.op==='perfil'){
  const m=typeof p.perfil==='string'&&p.perfil.match(/^https:\/\/open\.spotify\.com\/(?:intl-[A-Za-z-]+\/)?user\/([a-zA-Z0-9._~-]{1,150})\/?(?:[?#][^\s]*)?$/)
  exigir(p.perfil===''||m&&!['.','..'].includes(m[1]),'Usa el enlace del perfil de usuario de Spotify.')
  await q('UPDATE tienda SET perfil_musical=$1 WHERE id=1',m?'https://open.spotify.com/user/'+m[1]:'')
  return
 }
 if(p.op==='pausar'||p.op==='abrir'){
  await q('UPDATE tienda SET peticiones=$1 WHERE id=1',p.op==='abrir')
  return
 }
 exigir(['actual','quitar','terminar'].includes(p.op))
 const id=numero(p.id,1,2147483647)
 const [fila]=await q('SELECT estado,envio FROM cola_musical WHERE id=$1 FOR UPDATE',id)
 exigir(fila?.estado===(p.op==='terminar'?'sonando':'espera'),cambio,409)
 exigir(fila.envio!=='enviando','Espera la confirmación de Spotify.',409)
 if(p.op==='actual'){
  const [previa]=await q("SELECT id FROM cola_musical WHERE estado='sonando'")
  exigir((previa?.id||0)===numero(p.anterior,0,2147483647),cambio,409)
  await q("UPDATE cola_musical SET estado='fin' WHERE estado='sonando'")
 }
 await q('UPDATE cola_musical SET estado=$1 WHERE id=$2',p.op==='actual'?'sonando':'fin',id)
}
