import { createDatabaseConnector } from '@aws-amplifygen3/db-js'
import pg from 'pg'
import { createHash,randomBytes } from 'node:crypto'

let pool
async function conectar(){
 const cfg=await createDatabaseConnector().pgConfig()
 const p=new pg.Pool({...cfg,max:3,keepAlive:true,idleTimeoutMillis:35000,connectionTimeoutMillis:4600,query_timeout:8500})
 p.on('error',()=>console.error('Se cerró una conexión inactiva a PostgreSQL'))
 return p
}
export async function transaccion(trabajo){
 if(!pool)pool=conectar().catch(e=>{pool=null;throw e})
 const db=await (await pool).connect()
 try{
  await db.query('BEGIN')
  const resultado=await trabajo(db)
  await db.query('COMMIT')
  return resultado
 }catch(e){await db.query('ROLLBACK');throw e}
 finally{db.release()}
}
export const sql=db=>async (texto,...args)=>(await db.query(texto,args)).rows
export const sha=valor=>createHash('sha256').update(valor).digest('hex')
export const secreto=()=>randomBytes(32).toString('hex')
export class Aviso extends Error { constructor(mensaje,status=400){super(mensaje);this.status=status} }
export function exigir(ok,mensaje='Revisa los datos.',estado=400){if(!ok)throw new Aviso(mensaje,estado)}
export const hora=()=>new Date(Date.now()-18000000).toISOString()
export const inicio='2026-12-12'
export function fecha(d,limite){
 exigir(/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=inicio&&d<=limite&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d),'Revisa la fecha.')
 return d
}
export function numero(x,min=0,max=1000000000){
 exigir(/^\d{1,10}$/.test(x)&&Number(x)>=min&&Number(x)<=max,'Revisa el importe o las unidades.')
 return Number(x)
}
export function texto(x,n=100){
 exigir(typeof x==='string'&&x.trim()&&x.trim().length<=n&&!/[\u0000-\u001f]/.test(x),'Escribe un nombre o concepto válido.')
 return x.trim()
}
export function validarId(x){
 exigir(typeof x==='string'&&/^[A-Za-z0-9_-]{16,100}$/.test(x),'Recarga el formulario.')
 return x
}
export function lista(t,max=50){
 let a
 try{a=typeof t==='string'?JSON.parse(t):t}catch{}
 exigir(Array.isArray(a)&&a.length<=max,'Revisa los productos.')
 return a
}
export async function limitar(q,id,max,segundos){
 const [dato]=await q(`INSERT INTO limites(llave,cuenta,fin) VALUES($1,1,now()+$2*interval '1 second')
 ON CONFLICT(llave) DO UPDATE SET cuenta=CASE WHEN limites.fin<now() THEN 1 ELSE limites.cuenta+1 END,
 fin=CASE WHEN limites.fin<now() THEN EXCLUDED.fin ELSE limites.fin END RETURNING cuenta`,sha(id),segundos)
 exigir(dato.cuenta<=max,'Demasiados intentos. Espera unos minutos.',429)
}
