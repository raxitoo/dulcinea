// Adaptador de solicitudes para integraciones autorizadas. Nunca sirve audio,
// acepta URLs de los visitantes ni inicia o cambia la reproducción.
import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto'
import {exigir,sha,secreto,sql} from './base.mjs'

const scope='user-modify-playback-state'
const retorno=()=>(process.env.DUL_PUBLIC_ORIGIN||'https://dulcinea.amplify.app')+'/spotify/retorno'
export const habilitado=()=>/^[0-9a-f]{32}$/i.test(process.env.DUL_SPOTIFY_CLIENT_ID||'')&&/^[0-9a-f]{64}$/i.test(process.env.DUL_SPOTIFY_KEY||'')
const key=()=>Buffer.from(process.env.DUL_SPOTIFY_KEY,'hex')
function proteger(datos){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv)
 const data=Buffer.concat([cipher.update(JSON.stringify(datos),'utf8'),cipher.final()])
 return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64')
}
function abrir(value){
 const buf=Buffer.from(value,'base64'),dec=createDecipheriv('aes-256-gcm',key(),buf.subarray(0,12))
 dec.setAuthTag(buf.subarray(12,28))
 return JSON.parse(Buffer.concat([dec.update(buf.subarray(28)),dec.final()]).toString('utf8'))
}

async function token(campos){
 const res=await fetch('https://accounts.spotify.com/api/token',{method:'POST',redirect:'error',cache:'no-store',
  signal:AbortSignal.timeout(3200),body:new URLSearchParams({...campos,client_id:process.env.DUL_SPOTIFY_CLIENT_ID})})
 if(!res.ok)throw Error('Autorización pendiente')
 const r=await res.json()
 if(!r.access_token||!Number.isFinite(r.expires_in)||r.scope&&!r.scope.split(' ').includes(scope))throw Error('Falta permiso')
 return {access:r.access_token,refresh:r.refresh_token||campos.refresh_token,exp:Date.now()+r.expires_in*1000}
}
export async function iniciarSpotify(q,sesion){
 exigir(habilitado(),'Falta configurar la integración autorizada de Spotify.',409)
 const estado=secreto(),verificador=secreto()
 const challenge=createHash('sha256').update(verificador).digest('base64url')
 await q(`UPDATE sesion_musical SET vinculo=$1,estado=$2,verificador=$3,vence=now()+interval '8 minutes' WHERE id=1`,sha(sesion),sha(estado),proteger(verificador))
 const params=new URLSearchParams({client_id:process.env.DUL_SPOTIFY_CLIENT_ID,response_type:'code',redirect_uri:retorno(),scope,
  state:estado,code_challenge:challenge,code_challenge_method:'S256',show_dialog:'true'})
 return {url:'https://accounts.spotify.com/authorize?'+params}
}
export async function retornoSpotify(q,sesion,params){
 const state=params.get('state')
 exigir(habilitado()&&state,'Vuelve a conectar desde Adminea.',403)
 const [s]=await q('SELECT verificador FROM sesion_musical WHERE vinculo=$1 AND estado=$2 AND vence>now() FOR UPDATE',sha(sesion),sha(state))
 exigir(s,'Solicitud vencida o ya utilizada.',403)
 await q('UPDATE sesion_musical SET verificador=NULL,vinculo=NULL,estado=NULL,vence=NULL WHERE id=1')
 if(!params.get('code'))return false
 let datos
 try{datos=await token({grant_type:'authorization_code',code:params.get('code'),redirect_uri:retorno(),code_verifier:abrir(s.verificador)})}
 catch{return false}
 await q("UPDATE cola_musical SET envio='local' WHERE envio='pendiente'")
 await q(`UPDATE sesion_musical SET credencial=$1,generacion=$2,hasta=now()+interval '12 hours',aviso='' WHERE id=1`,proteger(datos),secreto())
 return true
}
export async function desvincular(q){
 await q(`UPDATE sesion_musical SET credencial=NULL,generacion=NULL,hasta=NULL,estado=NULL,verificador=NULL,vinculo=NULL,vence=NULL,aviso='' WHERE id=1`)
 await q("UPDATE cola_musical SET envio='local' WHERE envio='pendiente'")
}
export async function estadoSpotify(q){
 if(!habilitado())return {disponible:false}
 const [s]=await q("SELECT COALESCE(hasta>now(),false) AS conectado,aviso FROM sesion_musical WHERE id=1")
 return {disponible:true,...s}
}
export async function automatico(q){
 if(!habilitado())return false
 return !!(await q("SELECT 1 FROM sesion_musical WHERE hasta>now() AND aviso='' FOR UPDATE")).length
}
const verificar='Comprueba la cola en Spotify antes de reenviar.'
const avisos={401:'Vuelve a conectar Spotify.',403:'Comprueba el permiso de la aplicación y tu suscripción.',404:'Abre Spotify en el dispositivo activo y comprueba la cola.',429:'Spotify pidió una pausa. Revisa la cola más tarde.'}

// Confirmar la reserva en PostgreSQL antes de cualquier envío externo. Un POST sin
// respuesta nunca se repite automáticamente, incluso si llega otra solicitud.
const enDB=(tx,fn)=>tx(async db=>{
 const q=sql(db)
 await q('SET LOCAL search_path=pg_catalog,dulcinea')
 return fn(q)
})
async function siguiente(q){
 const [s]=await q("SELECT credencial,generacion FROM sesion_musical WHERE hasta>now() AND aviso='' FOR UPDATE")
 if(!s)return
 const [t]=await q(`SELECT id,tema,envio,intento<now()-interval '30 seconds' AS anterior FROM cola_musical
  WHERE envio='enviando' OR (estado='espera' AND envio='pendiente' AND creado>now()-interval '12 hours')
  ORDER BY (envio='enviando') DESC,id LIMIT 1 FOR UPDATE`)
 if(!t)return
 if(t.envio==='enviando'){
  if(t.anterior){
   await q("UPDATE cola_musical SET envio='revisar' WHERE id=$1",t.id)
   await q('UPDATE sesion_musical SET aviso=$1 WHERE id=1',verificar)
  }
  return
 }
 await q("UPDATE cola_musical SET envio='enviando',intento=now() WHERE id=$1",t.id)
 return {...s,...t}
}
export async function despachar(tx){
 if(!habilitado())return
 const limite=Date.now()+5400
 for(let n=0;n<5&&Date.now()<limite;n++){
  const fila=await enDB(tx,siguiente)
  if(!fila)return
  let error='Vuelve a conectar Spotify.'
  try{
   let datos=abrir(fila.credencial)
   if(datos.exp<Date.now()+60000){
    if(!datos.refresh)throw Error('Autorización vencida')
    datos=await token({grant_type:'refresh_token',refresh_token:datos.refresh})
    const sigue=await enDB(tx,q=>q('UPDATE sesion_musical SET credencial=$1 WHERE generacion=$2 AND hasta>now() RETURNING id',proteger(datos),fila.generacion))
    if(!sigue.length)throw Error('Conexión finalizada')
   }
   error=verificar
   const uri=encodeURIComponent('spotify:track:'+fila.tema)
   const res=await fetch('https://api.spotify.com/v1/me/player/queue?uri='+uri,{method:'POST',cache:'no-store',redirect:'error',
    signal:AbortSignal.timeout(2600),headers:{Authorization:'Bearer '+datos.access}})
   error=res.status===204?'':avisos[res.status]||verificar
  }catch{/* Los tokens y las respuestas del proveedor nunca van a los registros. */}
  await enDB(tx,async q=>{
   if(error)await q('UPDATE sesion_musical SET aviso=$1 WHERE generacion=$2',error,fila.generacion)
   await q("UPDATE cola_musical SET envio=$1 WHERE id=$2 AND envio='enviando'",error?'revisar':'enviado',fila.id)
  })
  if(error)return
 }
}
