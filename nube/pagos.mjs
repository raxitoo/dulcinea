import {exigir,numero,texto,validarId,sha} from './base.mjs'
import {diaCaja} from './jornada.mjs'
import {medios} from './lectura.mjs'

// http.mjs ya serializó las escrituras de la tienda dentro de una transacción.
export const abonado=lista=>lista.reduce((s,a)=>s+a.importe,0)
export async function comprobarVenta(q,p){
 const id=numero(p.id,1),version=numero(p.version)
 const [linea]=await q('SELECT id,ticket,weborder FROM ventas WHERE id=$1 AND en_cuenta IS NULL',id)
 const aviso='La venta cambió. Actualiza la pantalla y vuelve a abrirla.'
 exigir(linea,aviso,409)
 const filas=linea.weborder?
  await q('SELECT * FROM ventas WHERE weborder=$1 AND en_cuenta IS NULL ORDER BY id FOR UPDATE',linea.weborder):
  await q('SELECT * FROM ventas WHERE (id=$1 OR ticket=$1) AND en_cuenta IS NULL ORDER BY id FOR UPDATE',linea.ticket??id)
 const [venta]=filas
 const total=filas.reduce((n,l)=>n+l.price*l.qty,0)
 exigir(total>0,'Una venta anulada o sin valor no admite cambios de pago.')
 exigir(filas.every(l=>l.payment===p.old&&l.revision_pago===version)&&numero(p.total,1)===total,aviso,409)
 const abonos=await q('SELECT * FROM abonos_cuenta WHERE venta=$1 ORDER BY id FOR UPDATE',venta.id)
 const saldo=total-abonado(abonos)
 exigir(saldo>=0,aviso,409)
 const clave='sale:'+venta.request
 let deuda
 if(venta.payment==='Fiado'){
  ;[deuda]=await q('SELECT * FROM fiados WHERE request=$1 AND NOT retirado AND traslado IS NULL FOR UPDATE',clave)
  exigir(deuda&&deuda.amount===saldo,'Revisa el saldo de este fiado en Wallet.',409)
 }
 return {venta,filas,total,abonos,saldo,deuda,clave}
}
export async function cambiarPago(q,p,actor){
 const req=validarId(p.request),id=numero(p.id,1),version=numero(p.version)
 const {payment,old}=p
 const parcial=p.abono!==undefined
 exigir((parcial?medios:[...medios,'Fiado']).includes(payment)&&payment!==(parcial?p.anterior:old),'Elige un medio de pago diferente.')
 const nombre=payment==='Fiado'?texto(p.name):null
 const huella=sha(JSON.stringify([actor,id,old,version,p.total,payment,nombre,...(parcial?[p.abono,p.anterior]:[])]))
 const [previo]=await q('SELECT huella FROM cambios_pago WHERE request=$1',req)
 if(previo){
  exigir(previo.huella===huella,'Este cambio ya se guardó. Revisa la venta.',409)
  return
 }
 const {venta,filas,abonos,saldo,deuda,clave}=await comprobarVenta(q,p)
 let importe=saldo
 if(parcial){
  const parte=abonos.find(a=>a.id===numero(p.abono,1))
  exigir(parte&&parte.medio===p.anterior&&medios.includes(parte.medio),'Revisa el abono elegido.',409)
  importe=parte.importe
  await q('UPDATE abonos_cuenta SET medio=$1 WHERE id=$2',payment,parte.id)
 }else{
  exigir(saldo>0,'El total ya se cubrió con abonos. Elige un abono.')
  if(deuda){
   exigir(!deuda.paid,'Este fiado ya tiene abonos. Registra el pago restante en Wallet para conservarlos.',409)
   await q('UPDATE fiados SET retirado=true WHERE id=$1',deuda.id)
  }else if(nombre){
   const registrado=await q(`INSERT INTO fiados(day,name,amount,actor,request) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(request) DO UPDATE SET retirado=false,name=EXCLUDED.name,amount=EXCLUDED.amount,actor=EXCLUDED.actor
    WHERE fiados.retirado AND fiados.paid=0 RETURNING id`,venta.jornada??diaCaja(venta.day,venta.clock),nombre,saldo,actor,clave)
   exigir(registrado.length,'Hay un fiado vinculado. Revisa Wallet.',409)
  }
  if(venta.weborder){
   const pedido=await q(`UPDATE pedidos SET contenido=jsonb_set(contenido,'{payment}',to_jsonb($1::text))
    WHERE id=$2 AND estado='Entregado' AND contenido->>'payment'=$3 RETURNING id`,payment,venta.weborder,old)
   exigir(pedido.length,'El pedido cambió. Vuelve a abrirlo.',409)
  }
 }
 await q(`UPDATE ventas SET payment=$1,cliente=COALESCE($2,cliente),revision_pago=revision_pago+1
  WHERE id=ANY($3::integer[])`,parcial?old:payment,nombre,filas.map(l=>l.id))
 await q('INSERT INTO cambios_pago(venta,anterior,nuevo,importe,actor,request,huella) VALUES($1,$2,$3,$4,$5,$6,$7)',
  venta.id,parcial?p.anterior:old,payment,importe,actor,req,huella)
}
