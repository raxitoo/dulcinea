import {exigir,numero,texto,validarId,sha} from './base.mjs'
import {medios} from './lectura.mjs'

// El bloqueo de tienda y la transacción se toman en http.mjs antes de entrar.
// Se usa la primera línea del ticket o del pedido como clave de un único fiado.
export async function cambiarPago(q,p,actor){
 const req=validarId(p.request),id=numero(p.id,1),version=numero(p.version)
 const {payment,old}=p
 exigir([...medios,'Fiado'].includes(payment)&&payment!==old,'Elige un medio de pago diferente.')
 const nombre=payment==='Fiado'?texto(p.name):null
 const huella=sha(JSON.stringify([actor,id,old,version,p.total,payment,nombre]))
 const [previo]=await q('SELECT huella FROM cambios_pago WHERE request=$1',req)
 if(previo){
  exigir(previo.huella===huella,'Este cambio ya se guardó. Revisa la venta.',409)
  return
 }
 const [linea]=await q('SELECT id,ticket,weborder FROM ventas WHERE id=$1',id)
 const aviso='La venta cambió. Actualiza la pantalla y vuelve a abrirla.'
 exigir(linea,aviso,409)
 const filas=linea.weborder?
  await q('SELECT * FROM ventas WHERE weborder=$1 ORDER BY id FOR UPDATE',linea.weborder):
  await q('SELECT * FROM ventas WHERE id=$1 OR ticket=$1 ORDER BY id FOR UPDATE',linea.ticket??id)
 const [venta]=filas
 const total=filas.reduce((n,l)=>n+l.price*l.qty,0)
 exigir(total>0,'Una venta anulada o sin valor no admite cambios de pago.')
 exigir(filas.every(l=>l.payment===old&&l.revision_pago===version)&&numero(p.total,1)===total,aviso,409)
 const clave='sale:'+venta.request
 if(old==='Fiado'){
  const [deuda]=await q('SELECT id,paid,amount FROM fiados WHERE request=$1 AND NOT retirado FOR UPDATE',clave)
  exigir(deuda&&deuda.amount===total,'Revisa el saldo de este fiado en Wallet.',409)
  exigir(!deuda.paid,'Este fiado ya tiene abonos. Registra el pago restante en Wallet para conservarlos.',409)
  await q('UPDATE fiados SET retirado=true WHERE id=$1',deuda.id)
 }else if(nombre){
  const registrado=await q(`INSERT INTO fiados(day,name,amount,actor,request) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(request) DO UPDATE SET retirado=false,name=EXCLUDED.name,amount=EXCLUDED.amount,actor=EXCLUDED.actor
    WHERE fiados.retirado AND fiados.paid=0 RETURNING id`,venta.day,nombre,total,actor,clave)
  exigir(registrado.length,'Hay un fiado vinculado. Revisa Wallet.',409)
 }
 await q(`UPDATE ventas SET payment=$1,cliente=COALESCE($2,cliente),revision_pago=revision_pago+1
  WHERE id=ANY($3::integer[])`,payment,nombre,filas.map(l=>l.id))
 if(linea.weborder){
  const pedido=await q(`UPDATE pedidos SET contenido=jsonb_set(contenido,'{payment}',to_jsonb($1::text))
   WHERE id=$2 AND estado='Entregado' AND contenido->>'payment'=$3 RETURNING id`,payment,linea.weborder,old)
  exigir(pedido.length,aviso,409)
 }
 await q('INSERT INTO cambios_pago(venta,anterior,nuevo,importe,actor,request,huella) VALUES($1,$2,$3,$4,$5,$6,$7)',
  venta.id,old,payment,total,actor,req,huella)
}
