import {fecha,inicio} from './base.mjs'
import {corte,desplazar,enJornada,enDiaSQL,diaSQL} from './jornada.mjs'
export const medios=['Efectivo','Tarjeta','Nequi','Llave Bre-B','PayPal']
export const qrTipos={nequi:'Nequi',breb:'Llave Bre-B'}
export const dominio=()=>process.env.DUL_DOMAIN||'dulcineadnd.co'
export const vigente="estado IN ('Recibido','Preparando')"
const pedido=({id,day,clock,estado,contenido})=>({id,day,clock,status:estado,...contenido})
const pedidoCaja=fila=>({...pedido(fila),...enJornada({day:fila.day,clock:fila.clock,jornada:fila.jornada})})
export const tienda=async q=>(await q('SELECT active,wheel,vip,radio,michelada FROM tienda WHERE id=1'))[0]
async function qr(q,pedidos){
 const códigos=await q("SELECT llave,tag FROM archivos WHERE llave IN ('nequi','breb')")
 return Object.fromEntries(códigos.filter(r=>!pedidos||pedidos.some(o=>o.status==='Preparando'&&o.payment===qrTipos[r.llave])).map(r=>[r.llave,`/carta/qr/${r.llave}/${r.tag}`]))
}
export async function carta(q,guest,today){
 const shop=await tienda(q)
 const products=await q(`SELECT id,name,price,category,(free=1 OR stock>0) available,
 CASE WHEN photo='' THEN '' ELSE '/carta/'||photo END AS photo FROM productos WHERE category<>'Oculto' AND price>0 ORDER BY id`)
 const orders=(await q(`SELECT * FROM pedidos WHERE guest=$1 AND (day=$2 OR ${vigente}) ORDER BY id DESC LIMIT 8`,guest,today)).map(pedido)
 const [g]=await q('SELECT percent,canje FROM sorteos WHERE guest=$1 AND day=$2',guest,today)
 const redimidos=shop.radio?await q('SELECT premio,guest=$1 AS mio FROM cupones_radio WHERE day=$2',guest,today):[]
 return {products,orders,shop,radio:{agotados:redimidos.map(x=>x.premio),usado:redimidos.some(x=>x.mio)},qr:orders.some(o=>o.status==='Preparando')?await qr(q,orders):{},percent:g?.percent||0,used:!!g?.canje,today,cloudAI:false,practice:false}
}
export async function caja(q,user,seleccion,{jornada:today,adelantada}){
 const {admin}=user,day=admin?fecha(seleccion||today,'9998-12-31'):today
 const orders=(await q(`SELECT * FROM pedidos WHERE ${vigente} ORDER BY id`)).map(pedidoCaja)
 const datos={today,corte,adelantada,firstDay:inicio,day,admin,orders,shop:await tienda(q),qr:await qr(q),cloudAI:false,practice:false}
 const actor=admin?null:user.email,siguiente=desplazar(day,1)
 const anterior=desplazar(day,-1)
 // Al tocar otro día, el calendario utiliza la lectura del mes sin recargar la caja.
 const desde=admin?desplazar(day,-31):anterior,hasta=admin?desplazar(day,31):day
 const cortes=await q('SELECT day,fecha,clock FROM cierres_caja WHERE day BETWEEN $1 AND $2 ORDER BY day',desde,hasta)
 if(admin)datos.cierres=Object.fromEntries(cortes.map(c=>[c.day,c]))
 datos.cierre=cortes.find(c=>c.day===day)
 datos.aperturaManual=cortes.find(c=>c.day===anterior)
 const filtro=[day,siguiente,actor]
 datos.openSales=(await q('SELECT id,cliente,day,clock,jornada,version,total,lineas,origen,pedido FROM cuentas_abiertas ORDER BY id DESC')).map(({lineas,...c})=>({
  ...enJornada(c),cart:lineas.map(({id,qty,quoted,extras,name,especial})=>({id,qty,quoted,extras,name,especial}))
 }))
 datos.sales=(await q(`SELECT id,COALESCE(ticket,id) AS ticket,revision_pago,cliente,cuenta,day,clock,jornada,product,name,price,qty,${admin?'cost,ref,':''}payment,actor,weborder FROM ventas WHERE en_cuenta IS NULL AND ${enDiaSQL()} AND ($3::text IS NULL OR actor=$3) ORDER BY id DESC`,...filtro)).map(enJornada)
 datos.walletVentas=Object.fromEntries((await q(`SELECT v.id,f.paid,f.name FROM ventas v JOIN fiados f ON f.request='sale:'||v.request
  WHERE ${enDiaSQL('v.')} AND ($3::text IS NULL OR v.actor=$3) AND v.en_cuenta IS NULL AND NOT f.retirado AND f.traslado IS NULL`,...filtro)).map(f=>[f.id,{paid:f.paid,name:f.name}]))
 const abiertas=new Map(datos.openSales.map(c=>[c.id,c])),ventas=new Map(datos.sales.map(v=>[v.id,v]))
 if(admin)datos.abonosDia=[]
 for(const fila of await q(`SELECT id,cuenta,venta,day,clock,jornada,importe,medio FROM abonos_cuenta
  WHERE venta IS NULL OR ($3::text IS NULL AND ${enDiaSQL()}) OR venta IN (SELECT id FROM ventas WHERE ${enDiaSQL()} AND en_cuenta IS NULL AND ($3 IS NULL OR actor=$3)) ORDER BY id`,...filtro)){
  const a=enJornada(fila)
  const destino=a.venta?ventas.get(a.venta):abiertas.get(a.cuenta)
  if(destino)(destino.abonos??=[]).push(a)
  if(admin&&a.day===day&&a.medio!=='Wallet')datos.abonosDia.push(a)
 }
 if(!admin){
  datos.products=await q(`SELECT id,name,price,stock,free,photo,category FROM productos WHERE ((stock>0 OR free=1) AND price>0) OR id IN (SELECT (item->>'id')::integer FROM cuentas_abiertas CROSS JOIN LATERAL jsonb_array_elements(lineas) item) ORDER BY name`)
  return datos
 }
 orders.push(...(await q(`SELECT * FROM pedidos WHERE ${enDiaSQL()} AND NOT (${vigente}) ORDER BY id DESC LIMIT 100`,day,siguiente)).map(pedidoCaja))
 datos.products=await q('SELECT * FROM productos ORDER BY name')
 const [config]=await q('SELECT dominio_personal,EXISTS(SELECT 1 FROM apertura_caja) AS apertura FROM tienda WHERE id=1')
 datos.apertura=config.apertura
 datos.directo=!!config.dominio_personal
 datos.domain=config.dominio_personal||dominio()
 datos.team=await q('SELECT email,active,cambio FROM usuarios WHERE NOT admin ORDER BY email')
 datos.fieles=await q('SELECT id,telefono,desde::text AS desde FROM fieles ORDER BY id DESC')
 // Vincular por el comprobante original, nunca por nombre o fecha. Se conservan
 // las presentaciones y los precios de la venta incluso si cambió el catálogo.
 datos.debts=await q(`SELECT f.id,f.name,COALESCE(${diaSQL('v.')},f.day) AS day,f.amount,f.paid,COALESCE(v.ticket,v.id) AS ticket,v.weborder,
  json_agg(json_build_object('name',l.name,'qty',l.qty,'price',l.price,'product',l.product)
    ORDER BY l.id) FILTER (WHERE l.id IS NOT NULL) AS lineas
  FROM fiados f
  LEFT JOIN ventas v ON v.request=substr(f.request,6) AND f.request LIKE 'sale:%' AND v.en_cuenta IS NULL
  LEFT JOIN ventas l ON l.en_cuenta IS NULL AND l.qty>0 AND l.payment='Fiado'
   AND COALESCE('pedido:'||l.weborder,'venta:'||COALESCE(l.ticket,l.id))=
       COALESCE('pedido:'||v.weborder,'venta:'||COALESCE(v.ticket,v.id))
  WHERE NOT f.retirado AND f.traslado IS NULL GROUP BY f.id,v.id ORDER BY f.id DESC`)
 datos.abonosTrasladados=Number((await q('SELECT COALESCE(SUM(paid),0) AS total FROM fiados WHERE traslado IS NOT NULL'))[0].total)
 const margen=d=>desplazar(day,d)
 const rango=[margen(-65),margen(31)]
 datos.expenses=await q('SELECT id,day,category,label,amount FROM gastos WHERE NOT anulado AND day BETWEEN $1 AND $2 ORDER BY day DESC,id DESC',...rango)
 // Acotar primero el índice de fechas civiles, incluyendo la madrugada del día siguiente.
 const periodo=`WITH movimientos AS (SELECT ${diaSQL()} AS day,product,qty,price,COALESCE(ticket,id) AS ticket
  FROM ventas WHERE en_cuenta IS NULL AND qty>0 AND (jornada BETWEEN $1 AND $2 OR (jornada IS NULL AND day BETWEEN $1 AND $3)))`
 const limites=[...rango,margen(32)]
 datos.movement=await q(`${periodo} SELECT day,product,sum(qty)::float8 units,sum(qty::bigint*price)::float8 amount
  FROM movimientos WHERE day BETWEEN $1 AND $2 GROUP BY day,product`,...limites)
 datos.totals=await q(`${periodo} SELECT day,sum(qty)::float8 units,count(DISTINCT ticket)::integer entries,sum(qty::bigint*price)::float8 amount
  FROM movimientos WHERE day BETWEEN $1 AND $2 GROUP BY day ORDER BY day`,...limites)
 datos.lastOut=Object.fromEntries((await q(`SELECT product,max(${diaSQL()}) salida FROM ventas
  WHERE en_cuenta IS NULL AND qty>0 AND ${diaSQL()}<=$1 GROUP BY product`,day>today?today:day)).map(r=>[r.product,r.salida]))
 return datos
}
