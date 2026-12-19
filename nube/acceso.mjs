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
const factor=secret=>new TOTP({issuer:'Dulcinea',label:'Adminea',secret:Secret.fromBase32(secret)})
const paso=()=>Math.floor(Date.now()/30000)
export const verificador=async ()=>{
 const semilla=new Secret({size:20}).base32
 return {semilla,qr:await QRCode.toDataURL(factor(semilla).toString(),{width:210,margin:3})}
}
export async function iniciar(q,f,ip,primerAcceso=false){
 const email=(f.email||'').trim().toLowerCase()
 const error={error:'Revisa tus datos de acceso o el código del autenticador.'}
 await limitar(q,'acceso:'+ip,35,300)
 await limitar(q,'cuenta:'+email,14,300)
 if(!/^[^\s@]{1,80}@[^\s@]{1,130}\.[^\s@]{2,20}$/.test(email))return error
 if(primerAcceso){
  const [alta]=await q('SELECT codigo FROM alta WHERE codigo=$1 FOR UPDATE',f.codigo?.trim()||'')
  if(!alta||!/^[A-Z2-7]{32}$/.test(f.factor)||factor(f.factor).validate({token:f.otp||'',window:1})===null)return error
  const digest=await clave(f.password)
  await q('INSERT INTO usuarios(email,admin,clave,factor,ultimo) VALUES($1,true,$2,$3,$4)',email,digest,f.factor,paso())
  await q('DELETE FROM alta')
 }else{
  const [u]=await q('SELECT * FROM usuarios WHERE email=$1 AND active FOR UPDATE',email)
  const password=f.password||''
  if(password.length<12||password.length>256)return error
  const digest=await clave(password,u?.clave.split(':')[0])
  if(!u||!timingSafeEqual(Buffer.from(u.clave),Buffer.from(digest)))return error
  if(u.admin){
   const delta=factor(u.factor).validate({token:f.otp||'',window:1})
   if(delta===null||paso()+delta<=Number(u.ultimo))return error
   await q('UPDATE usuarios SET ultimo=$1 WHERE email=$2',paso()+delta,email)
  }
 }
 const cookie=secreto()
 await q('DELETE FROM sesiones WHERE fin<=now()')
 await q('DELETE FROM limites WHERE fin<=now() OR llave=$1',sha('cuenta:'+email))
 await q(`INSERT INTO sesiones(token,email,csrf,fin) VALUES($1,$2,$3,now()+interval '12 hours')`,sha(cookie),email,secreto())
 return {cookie}
}
export async function equipo(q,p){
 exigir(/^[a-z0-9._-]{1,35}$/i.test(p.nick||''),'Revisa el apodo.')
 const email=p.nick.toLowerCase()+'nea@'+dominio()
 exigir(!(await q('SELECT email FROM usuarios WHERE email=$1 AND admin',email)).length)
 if(p.disable==='1')await q('UPDATE usuarios SET active=false WHERE email=$1 AND NOT admin',email)
 else await q('INSERT INTO usuarios(email,admin,clave) VALUES($1,false,$2) ON CONFLICT(email) DO UPDATE SET clave=EXCLUDED.clave,active=true WHERE NOT usuarios.admin',email,await clave(p.password))
 await q('DELETE FROM sesiones WHERE email=$1',email)
}
export async function entrar(q,token){
 if(!token)return
 return (await q('SELECT s.email,s.csrf,u.admin FROM sesiones s JOIN usuarios u USING(email) WHERE s.token=$1 AND s.fin>now() AND u.active',sha(token)))[0]
}
