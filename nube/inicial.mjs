import {generateKeyPair, exportSPKI,exportPKCS8,compactDecrypt,importPKCS8} from 'jose'
import {Secret} from 'otpauth'
import {sha,exigir} from './base.mjs'
import {marco} from './pantallas.mjs'

// Solo se acepta el lote exacto aprobado para el primer arranque. Sin altas genéricas.
const huella='5bf8898450deea3d9a8d090bffa17bf58009210a56842d1cf305ab2a30e18966'
const alg='RSA-OAEP-256'
export async function preparar(q,post,entrada){
 const [instalacion]=await q('SELECT publica,privada FROM alta WHERE vence>now() FOR UPDATE')
 const [cuenta]=await q('SELECT 1 FROM usuarios LIMIT 1')
 if(!instalacion||cuenta)return marco('<h1>Instalación cerrada</h1><a href="/">Abrir la caja</a>')
 if(!post){
  let pem=instalacion.publica
  if(!pem){
   const par=await generateKeyPair(alg,{modulusLength:3072,extractable:true})
   pem=await exportSPKI(par.publicKey)
   await q('UPDATE alta SET publica=$1,privada=$2',pem,await exportPKCS8(par.privateKey))
  }
  return marco(`<h1>Preparar el equipo</h1><p>Solo se admite la entrega cifrada aprobada para esta caja vacía. Se cierra al registrar las cuentas.</p><p>Clave pública de recepción</p><code style="overflow-wrap:anywhere;font-size:11px">${pem.replace(/-----[^-]+-----|\s/g,'')}</code>
  <form method="post" action="/preparar-equipo">
  <label>Entrega cifrada<input type="file" id="lote" required></label>
  <input type="hidden" name="paquete"><p role="status" id="estado"></p>
  <button type="submit" class="primary" id="instalar" disabled>Registrar las ocho cuentas</button></form>
  <script src="/assets/instalacion.js" defer></script>`)
 }
 exigir(instalacion.privada&&typeof entrada==='string'&&entrada.length<10000,'Revisa la entrega.')
 let datos
 try{
  const key=await importPKCS8(instalacion.privada,alg)
  const {plaintext}=await compactDecrypt(entrada,key,{keyManagementAlgorithms:[alg],contentEncryptionAlgorithms:['A256GCM']})
  datos=new TextDecoder().decode(plaintext)
 }catch{datos=''}
 exigir(sha(datos)===huella,'La entrega no corresponde a esta instalación.',403)
 const lote=JSON.parse(datos)
 const valida=s=>/^[a-f0-9]{64}:[a-f0-9]{128}$/.test(s)
 exigir(lote.equipo.length===7&&valida(lote.clave)&&valida(lote.codigo)&&lote.equipo.every(p=>valida(p.clave)))
 const dominio=lote.equipo[0].email.split('@')[1]
 exigir(lote.equipo.every((p,i)=>p.email==='nea'+(i+1)+'@'+dominio))
 const semilla=new Secret({size:20}).base32
 await q('INSERT INTO usuarios(email,admin,clave,factor,vinculacion) VALUES($1,true,$2,$3,$4)',lote.admin,lote.clave,semilla,lote.codigo)
 for(const p of lote.equipo)await q('INSERT INTO usuarios(email,admin,clave,cambio) VALUES($1,false,$2,true)',p.email,p.clave)
 await q('UPDATE tienda SET dominio_personal=$1 WHERE id=1',dominio)
 await q('DELETE FROM alta')
 const [r]=await q(`SELECT count(*) FILTER(WHERE admin AND factor IS NOT NULL AND vinculacion IS NOT NULL)::int AS jefe,
 count(*) FILTER(WHERE NOT admin AND cambio)::int AS empleados FROM usuarios`)
 exigir(r.jefe===1&&r.empleados===7,'No se completó el alta.')
 return marco('<h1>Equipo registrado</h1><p>1 cuenta de Adminea y 7 cuentas de Dulcipersonal. Se generó la clave de Google Authenticator en el servidor. Falta vincular el teléfono de administración.</p><a href="/activar">Vincular Google Authenticator</a>')
}
