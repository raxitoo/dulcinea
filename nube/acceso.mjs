import {promisify} from 'node:util'
import {scrypt,timingSafeEqual} from 'node:crypto'
import {TOTP,Secret} from 'otpauth'
import QRCode from 'qrcode'
import {exigir,sha,secreto,limitar} from './base.mjs'
import {dominio} from './lectura.mjs'
const derivar=promisify(scrypt)
async function clave(v,sal=secreto()){
 exigir(typeof v==='string'&&v.length>=12&&v.length<=256,'Usa una contraseña nueva de entre 12 y 256 caracteres.')
 const key=await derivar(v,sal,64,{N:32768,r:8,p:1,maxmem:64*1024*1024})
 return sal+':'+key.toString('hex')
}
async function coincide(v,digest){
 if(typeof v!=='string'||v.length<12||v.length>256)return false
 const prueba=await clave(v,digest?.split(':')[0])
 return !!digest&&digest.length===prueba.length&&timingSafeEqual(Buffer.from(digest),Buffer.from(prueba))
}
const factor=secret=>new TOTP({issuer:'Dulcinea',label:'Adminea',secret:Secret.fromBase32(secret)})
const paso=()=>Math.floor(Date.now()/30000)
function validar(secret,otp){
 if(!/^\d{6}$/.test(otp||''))return null
 const delta=factor(secret).validate({token:otp,window:1})
 return delta===null?null:paso()+delta
}
export const verificador=async (semilla=new Secret({size:20}).base32)=>({
 semilla,qr:await QRCode.toDataURL(factor(semilla).toString(),{width:210,margin:3})
})
export async function estadoAlta(q){
 const [u]=await q('SELECT vinculacion IS NOT NULL AS pendiente FROM usuarios WHERE admin')
 if(u)return u.pendiente?'pendiente':'lista'
 return (await q('SELECT 1 FROM alta LIMIT 1')).length?'nueva':'lista'
}
const error={error:'Revisa tus datos de acceso o el código del autenticador.'}
// La cookie y el servidor tienen el mismo plazo. Ninguna IP concede acceso.
export const plazoSesion=90*86400
export async function renovar(q,token){
 return (await q(`UPDATE sesiones SET fin=now()+$2*interval '1 second'
  WHERE token=$1 AND fin>now() AND fin<now()+($2-86400)*interval '1 second'
  RETURNING 1`,sha(token),plazoSesion)).length>0
}
async function sesion(q,email){
 const cookie=secreto()
 await q('DELETE FROM sesiones WHERE fin<=now()')
 await q('DELETE FROM confirmaciones WHERE email=$1 OR vence<=now()',email)
 await q('DELETE FROM limites WHERE fin<=now() OR llave=$1',sha('cuenta:'+email))
 await q(`INSERT INTO sesiones(token,email,csrf,fin) VALUES($1,$2,$3,now()+$4*interval '1 second')`,sha(cookie),email,secreto(),plazoSesion)
 return {cookie}
}
async function desafio(q,u){
 const ticket=secreto()
 await q(`INSERT INTO confirmaciones(email,token,vence) VALUES($1,$2,now()+interval '5 minutes')
 ON CONFLICT(email) DO UPDATE SET token=EXCLUDED.token,vence=EXCLUDED.vence`,u.email,sha(ticket))
 return {ticket,admin:u.admin,extra:u.admin?await verificador(u.factor):null}
}
export async function iniciar(q,f,ip,primerAcceso=false){
 const email=(f.email||'').trim().toLowerCase()
 await limitar(q,'acceso:'+ip,35,300)
 if(!/^[^\s@]{1,80}@[^\s@]{1,130}\.[^\s@]{2,20}$/.test(email))return error
 await limitar(q,'cuenta:'+email,14,300)
 const estado=await estadoAlta(q)
 if(primerAcceso&&estado==='nueva'){
  const [alta]=await q('SELECT codigo FROM alta WHERE codigo=$1 FOR UPDATE',f.codigo?.trim()||'')
  if(!alta||!/^[A-Z2-7]{32}$/.test(f.factor))return error
  const indice=validar(f.factor,f.otp)
  if(indice===null)return error
  const digest=await clave(f.password)
  await q('INSERT INTO usuarios(email,admin,clave,factor,ultimo) VALUES($1,true,$2,$3,$4)',email,digest,f.factor,indice)
  await q('DELETE FROM alta')
  return sesion(q,email)
 }
 const [u]=await q('SELECT * FROM usuarios WHERE email=$1 AND active FOR UPDATE',email)
 const correcta=await coincide(f.password,u?.clave)
 if(primerAcceso){
  const valido=await coincide(f.codigo?.trim(),u?.vinculacion)
  if(estado!=='pendiente'||!u?.admin||!correcta||!valido)return error
  return desafio(q,u)
 }
 if(estado==='pendiente')return {error:'Primero vincula Google Authenticator con la cuenta de administración.',pendiente:true}
 if(!u||!correcta||(f.perfil==='personal'&&u.admin)||(f.perfil==='admin'&&!u.admin))return error
 if(u.admin){
  const indice=validar(u.factor,f.otp)
  if(indice===null||indice<=Number(u.ultimo)||u.vinculacion)return error
  await q('UPDATE usuarios SET ultimo=$1 WHERE email=$2',indice,email)
 }else if(u.cambio)return desafio(q,u)
 return sesion(q,email)
}
export async function terminar(q,p,ip,ticket){
 if(!/^[a-f0-9]{64}$/.test(ticket||''))return {caducado:true}
 await limitar(q,'confirmar:'+ip,40,300)
 await limitar(q,'proceso:'+ticket,6,300)
 const [u]=await q(`SELECT u.* FROM usuarios u JOIN confirmaciones c USING(email)
 WHERE c.token=$1 AND c.vence>now() AND u.active FOR UPDATE OF u,c`,sha(ticket))
 if(!u)return {caducado:true}
 if(u.admin&&u.vinculacion){
  const indice=validar(u.factor,p.otp)
  if(indice===null||indice<=Number(u.ultimo))return {admin:true,extra:await verificador(u.factor),error:'Prueba con un código nuevo de seis dígitos.'}
  await q('UPDATE usuarios SET ultimo=$1,vinculacion=NULL WHERE email=$2',indice,u.email)
 }else if(!u.admin&&u.cambio){
  if(!p.nueva||p.nueva.length<12||p.nueva.length>256||p.nueva!==p.repetir||await coincide(p.nueva,u.clave)){
   return {admin:false,error:'Escribe dos veces una nueva clave de 12 a 256 caracteres, diferente de la temporal.'}
  }
  await q('UPDATE usuarios SET clave=$1,cambio=false WHERE email=$2',await clave(p.nueva),u.email)
 }else return {caducado:true}
 await q('DELETE FROM sesiones WHERE email=$1',u.email)
 return sesion(q,u.email)
}
export async function equipo(q,p){
 const [tienda]=await q('SELECT dominio_personal FROM tienda WHERE id=1')
 const directo=tienda?.dominio_personal
 const nick=(p.nick||'').trim().toLowerCase()
 exigir(/^[a-z0-9._-]{1,35}$/.test(nick),'Revisa el apodo.')
 const email=nick+(directo?'@'+directo:'nea@'+dominio())
 exigir(!(await q('SELECT email FROM usuarios WHERE email=$1 AND admin',email)).length)
 if(p.disable==='1')exigir((await q('UPDATE usuarios SET active=false WHERE email=$1 AND NOT admin RETURNING email',email)).length,'Revisa el usuario.')
 else await q(`INSERT INTO usuarios(email,admin,clave,cambio) VALUES($1,false,$2,$3)
 ON CONFLICT(email) DO UPDATE SET clave=EXCLUDED.clave,active=true,cambio=EXCLUDED.cambio WHERE NOT usuarios.admin`,email,await clave(p.password),!!directo)
 await q('DELETE FROM confirmaciones WHERE email=$1',email)
 await q('DELETE FROM sesiones WHERE email=$1',email)
}
export async function entrar(q,token){
 if(!token)return
 return (await q('SELECT s.email,s.csrf,u.admin FROM sesiones s JOIN usuarios u USING(email) WHERE s.token=$1 AND s.fin>now() AND u.active AND NOT u.cambio AND u.vinculacion IS NULL',sha(token)))[0]
}

// Operación de recuperación solicitada desde el entorno privado de AWS.
// No hay parámetros de cliente. Una orden consumida no vuelve a ejecutarse ni al revertir el despliegue.
export async function revincular(q){
 const digest=process.env.DUL_REVINCULAR
 if(!/^[a-f0-9]{64}:[a-f0-9]{128}$/.test(digest||''))return
 const [ticket]=await q("INSERT INTO limites(llave,cuenta,fin) VALUES($1,1,'infinity') ON CONFLICT DO NOTHING RETURNING cuenta",sha('vincular:'+digest))
 if(!ticket)return
 await q('SELECT id FROM tienda WHERE id=1 FOR UPDATE')
 const admin=await q('UPDATE usuarios SET factor=$1,ultimo=-1,vinculacion=$2 WHERE admin AND active RETURNING email',new Secret({size:20}).base32,digest)
 exigir(admin.length===1,'Confirma que exista una cuenta de administración activa.')
 await q('DELETE FROM confirmaciones')
 await q('DELETE FROM sesiones')
 await q('DELETE FROM limites WHERE llave=$1',sha('cuenta:'+admin[0].email))
}

export async function confirmarApertura(q,email,otp){
 await limitar(q,'apertura:'+email,5,300)
 const [u]=await q('SELECT factor,ultimo FROM usuarios WHERE email=$1 AND admin AND active AND vinculacion IS NULL FOR UPDATE',email)
 if(!u)return false
 const indice=validar(u.factor,otp)
 if(indice===null||indice<=Number(u.ultimo))return false
 await q('UPDATE usuarios SET ultimo=$1 WHERE email=$2',indice,email)
 return true
}
