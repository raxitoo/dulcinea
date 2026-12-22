import {exigir,sha} from './base.mjs'
import {confirmarApertura} from './acceso.mjs'

// Todos los POST de la caja y de la carta ya serializan las escrituras con el bloqueo de tienda.
// Un pedido anterior entregado después del corte pertenece a la nueva caja.
const pedidos=`SELECT p.id FROM pedidos p WHERE p.id<=$2
 AND NOT EXISTS (SELECT 1 FROM ventas v WHERE v.weborder=p.id AND v.id>$1)`
const vinculados=`SELECT 'sale:'||request FROM ventas WHERE id<=$1 AND payment='Fiado'`
const salidas=`SELECT product,SUM(qty) AS cantidad FROM ventas
 WHERE id<=$1 AND qty>0 GROUP BY product`

export async function apertura(q,user,op,p){
 exigir(user.admin,'Acceso solo para administración.',403)
 const [corte]=await q('SELECT venta_hasta,pedido_hasta FROM apertura_caja WHERE id=1 FOR UPDATE')
 exigir(corte,'El reinicio ya se completó o no hay movimientos iniciales.',409)
 const {venta_hasta:v,pedido_hasta:o}=corte
 const [resumen]=await q(`WITH ordenes AS (${pedidos}), deudas AS (SELECT * FROM fiados WHERE request IN (${vinculados}))
 SELECT (SELECT COUNT(DISTINCT COALESCE(ticket,id)) FROM ventas WHERE id<=$1) AS ventas,
 (SELECT COALESCE(SUM(price::bigint*qty),0) FROM ventas WHERE id<=$1) AS importe,
 (SELECT COUNT(*) FROM ordenes) AS pedidos,
 (SELECT COUNT(*) FROM deudas) AS fiados,
 (SELECT COALESCE(SUM(paid),0) FROM deudas) AS abonos,
 (SELECT COALESCE(SUM(cantidad),0) FROM (${salidas}) s JOIN productos p ON p.id=s.product WHERE p.free=0) AS unidades,
 (SELECT COUNT(*) FROM cupones_radio WHERE pedido IN (SELECT id FROM ordenes))+
 (SELECT COUNT(*) FROM sorteos WHERE canje IN (SELECT id FROM ordenes)) AS canjes,
 (SELECT COUNT(DISTINCT COALESCE(ticket,id)) FROM ventas WHERE id>$1) AS posteriores`,v,o)
 const revision=sha(JSON.stringify([user.csrf,corte,resumen]))
 if(op==='revisarApertura')return {resumen,revision}
 exigir(op==='reiniciarVentas'&&p.confirmar==='REINICIAR'&&p.revision===revision,
  'Revisa las cifras y vuelve a abrir el reinicio si cambiaron.',409)
 // Los fallos del segundo factor deben contar incluso cuando no se autoriza la operación.
 if(!await confirmarApertura(q,user.email,p.otp))return {error:'Usa un código nuevo de tu autenticador.'}
 await q(`UPDATE productos p SET stock=p.stock+s.cantidad,version=p.version+1
  FROM (${salidas}) s WHERE p.id=s.product AND p.free=0`,v)
 await q(`DELETE FROM fiados WHERE request IN (${vinculados})`,v)
 await q(`DELETE FROM cupones_radio WHERE pedido IN (${pedidos})`,v,o)
 await q(`UPDATE sorteos SET canje=NULL WHERE canje IN (${pedidos})`,v,o)
 await q('DELETE FROM ventas WHERE id<=$1',v)
 await q(`DELETE FROM pedidos WHERE id IN (${pedidos})`,v,o)
 await q('DELETE FROM apertura_caja WHERE id=1')
 return {ok:true}
}
