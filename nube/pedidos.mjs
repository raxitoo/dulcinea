import cupones from '../app/carta/beneficios.js'
import {verificarPremio} from './radio.mjs'
import {randomInt} from 'node:crypto'
import {exigir,numero,texto,lista,validarId} from './base.mjs'
import {medios,vigente,tienda} from './lectura.mjs'

export async function buscar(q,id){
 const [p]=await q('SELECT * FROM productos WHERE id=$1',numero(id,1))
 exigir(p,'Producto desconocido.')
 return p
}
export function verificarExtra(p,e){
 const tag={Granizados:'Granizado',Peceras:'Pecera'}[p.category]
 exigir(tag&&e.category==='Adicionales'&&e.name.endsWith(' · '+tag)&&e.price>0,'El adicional no corresponde a la bebida.')
}
export async function moverStock(q,id,unidades){
 const ok=await q('UPDATE productos SET stock=stock-(1-free)*$1,version=version+1 WHERE id=$2 AND (free=1 OR stock>=$1) RETURNING id',unidades,id)
 exigir(ok.length,'Existencias insuficientes.')
}
export async function registrar(q,datos){
 await moverStock(q,datos.prod.id,datos.qty)
 return insertarVenta(q,datos)
}
// Para cerrar una cuenta las existencias ya se reservaron al guardar cada ronda.
export async function insertarVenta(q,{actor,day,clock,jornada,req,prod,qty,price,payment,name,order=null,ticket=null,cliente=null,cuenta=null}){
 exigir((price>0||(price===0&&order&&prod.category==='Granizados'))&&price*qty<=1e9,'Revisa precio y cantidad.')
 const [fila]=await q(`INSERT INTO ventas(day,clock,product,name,price,qty,cost,ref,payment,actor,request,weborder,ticket,cliente,cuenta,jornada)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,day,clock,prod.id,name,price,qty,prod.cost,prod.ref,payment,actor,req,order,ticket,cliente,cuenta,jornada)
 return fila.id
}
export async function cliente(q,op,p,guest,{day,clock,jornada}){
 if(op==='pedido'){
  validarId(p.request)
  if((await q('SELECT id FROM pedidos WHERE guest=$1 AND request=$2',guest,p.request)).length)return
 }
 const shop=await tienda(q)
 exigir(shop.active,'La barra ha pausado los pedidos.')
 if(op==='giro'){
  exigir(shop.wheel,'La ruleta está en pausa.')
  await q('INSERT INTO sorteos(guest,day,percent) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',guest,day,[5,10,15][randomInt(3)])
  return
 }
 exigir(op==='pedido'&&p.age==='1'&&medios.includes(p.payment),'Confirma la edad y el método de pago.')
 const pendientes=await q(`SELECT guest FROM pedidos WHERE ${vigente}`)
 exigir(!pendientes.some(r=>r.guest===guest),'Ya hay un pedido en curso.')
 exigir(pendientes.length<120,'Hay muchos pedidos. Consulta a la barra.')
 const [premio]=await q('SELECT percent FROM sorteos WHERE guest=$1 AND day=$2 AND canje IS NULL',guest,day)
 const radio=p.radio?numero(p.radio,1,24):0
 if(radio)exigir(shop.radio,'La promoción ya terminó. Actualiza tu pedido.')
 const pct=!radio&&shop.wheel&&premio?premio.percent:0
 let total=0,discount=0
 const lines=[],preparations=[],cantidades=new Map()
 for(const row of lista(p.cart)){
  exigir(row&&typeof row==='object')
  const b=await buscar(q,row.id),qty=numero(row.qty,1,50)
  exigir(b.price===numero(row.price,1)&&b.category!=='Oculto'&&(b.free||b.stock>=qty),'Revisa las existencias y el precio actual.')
  exigir(!cantidades.has(b.id),'Producto repetido.')
  const ahorro=b.category==='Granizados'?Math.round(b.price*pct/100):0
  const price=b.price-ahorro
  discount+=ahorro*qty;total+=qty*price
  lines.push({id:b.id,name:b.name,category:b.category,original:b.price,price,qty})
  cantidades.set(b.id,qty)
 }
 let pase=null
 if(radio){
  pase=cupones.calcular(verificarPremio(radio,p.pase,guest,day),lines)
  exigir(pase,'Faltan productos para esta promoción.')
  discount=pase.ahorro
  total-=discount
 }
 const cervezas=new Map()
 for(const grupo of lista(p.groups)){
  exigir(grupo&&typeof grupo==='object')
  const b=lines.find(x=>x.id===grupo.id),qty=numero(grupo.qty,1,50)
  exigir(b&&b.category!=='Adicionales')
  cantidades.set(b.id,cantidades.get(b.id)-qty)
  if(b.category==='Cervezas'){
   const estilo=grupo.estilo===undefined?'clasica':grupo.estilo
   exigir(['clasica','vaso','michelada'].includes(estilo),'Elige una presentación válida para la cerveza.')
   const recargo=estilo==='vaso'?500:estilo==='michelada'?shop.michelada:0
   exigir(recargo!=null,'La michelada aún no está disponible.')
   const tipo={clasica:'Clásica',vaso:'En vaso',michelada:'Michelada'}[estilo]
   if(!cervezas.has(b.id))cervezas.set(b.id,[])
   cervezas.get(b.id).push({tipo,qty,recargo})
   total+=recargo*qty
  }else exigir(grupo.estilo===undefined,'La presentación solo corresponde a cervezas.')
  const extras=[],ids=lista(grupo.extra,10)
  exigir(new Set(ids).size===ids.length)
  for(const id of ids){
   const e=lines.find(x=>x.id===id)
   exigir(e);verificarExtra(b,e)
   cantidades.set(e.id,cantidades.get(e.id)-qty)
   extras.push(e.name.split(' · ')[0])
  }
  if(extras.length)preparations.push({name:b.name,qty,extras})
 }
 exigir([...cantidades.values()].every(n=>n===0),'Revisa las cantidades y adicionales.')
 exigir(total===numero(p.total,radio?0:1),'El total cambió. Revisa el pedido.')
 // Los descuentos se calculan sobre la referencia, nunca sobre las preparaciones.
 for(const [id,grupos] of cervezas){
  const indice=lines.findIndex(l=>l.id===id),b=lines[indice],detalle=[]
  let premio=pase?.producto===id?pase.premio.uds:0
  for(const {tipo,qty,recargo} of grupos){
   const unidades=Math.min(qty,premio)
   const fila={...b,name:b.name+' · '+tipo,baseName:b.name,price:b.price+recargo}
   if(unidades)detalle.push({...fila,price:fila.price-pase.cada,qty:unidades})
   if(qty>unidades)detalle.push({...fila,qty:qty-unidades})
   premio-=unidades
  }
  lines.splice(indice,1,...detalle)
 }
 if(pase&&!cervezas.has(pase.producto)){
  const linea=lines.find(l=>l.id===pase.producto)
  if(linea.qty>pase.premio.uds)lines.push({...linea,qty:linea.qty-pase.premio.uds})
  linea.qty=pase.premio.uds
  linea.price-=pase.cada
 }
 const detalle={alias:texto(p.alias,40),pickup:texto(p.pickup,40),payment:p.payment,total,discount,prize:pase?pase.premio.pct:discount?pct:0,lines,preparations,...(pase?{beneficio:pase.premio.titulo}:{})}
 const [o]=await q(`INSERT INTO pedidos(day,clock,guest,request,estado,contenido,jornada) VALUES($1,$2,$3,$4,'Recibido',$5,$6) RETURNING id`,day,clock,guest,p.request,JSON.stringify(detalle),jornada)
 if(pase){
  const [reserva]=await q('INSERT INTO cupones_radio(day,guest,premio,pedido) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING premio',day,guest,radio,o.id)
  exigir(reserva,'Este premio ya se reservó o usaste otra promoción hoy. Actualiza tu pedido.',409)
 }else if(discount)await q('UPDATE sorteos SET canje=$1 WHERE guest=$2 AND day=$3 AND canje IS NULL',o.id,guest,day)
}
export async function atender(q,p,actor,{day,clock,jornada}){
 const [r]=await q(`SELECT * FROM pedidos WHERE id=$1 AND ${vigente} FOR UPDATE`,numero(p.id,1))
 exigir(r&&['Preparando','Cancelado','Entregado'].includes(p.status),'Ese pedido ya se cerró o cambió.')
 if(p.status==='Entregado'){
  const fiar=p.payment==='Fiado',abierta=p.payment==='Cuenta abierta'
  exigir(p.confirmed==='1'&&(medios.includes(p.payment)||fiar||abierta),'Confirma el medio y la entrega.')
  const nombre=fiar||abierta?texto(p.name):null
  const total=numero(r.contenido.total,nombre?1:0)
  const anticipo=p.anticipo?numero(p.anticipo,0,total):0
  exigir(!anticipo||(nombre&&medios.includes(p.via)),'Revisa el abono y el medio de pago.')
  exigir(!fiar||anticipo<total,'El pedido ya está cubierto. Regístralo como pagado.')
  const lineas=[]
  for(const l of r.contenido.lines){
   const prod=await buscar(q,l.id)
   exigir(prod.name===(l.baseName??l.name)&&prod.category===l.category&&prod.price===l.original,'Cambió el producto. Verifica el pedido.')
   lineas.push({id:l.id,qty:l.qty,name:l.name,category:prod.category,quoted:l.price,extras:[],especial:true,cost:prod.cost,ref:prod.ref})
  }
  exigir(lineas.reduce((sum,l)=>sum+l.qty*l.quoted,0)===total,'Revisa el importe del pedido.')
  // La entrega reserva una sola vez. Al cerrar, las líneas guardadas conservan precios y premios.
  let cuenta=null
  if(abierta||anticipo){
   exigir(lineas.length<=50,'Divide el pedido en dos cuentas.')
   const [fila]=await q(`INSERT INTO cuentas_abiertas(cliente,lineas,total,day,clock,pedido,jornada)
    VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,nombre,JSON.stringify(lineas),total,day,clock,r.id,jornada)
   cuenta=fila.id
  }
  let ticket=null,primera
  for(const [i,l] of lineas.entries()){
   if(abierta){await moverStock(q,l.id,l.qty);continue}
   const req='pedido:'+r.id+':'+l.id+':'+i
   primera??=req
   const id=await registrar(q,{actor,day,clock,jornada,req,prod:l,qty:l.qty,price:l.quoted,payment:p.payment,name:l.name,order:r.id,cliente:nombre,ticket,cuenta})
   ticket??=id
  }
  if(anticipo)await q('INSERT INTO abonos_cuenta(cuenta,venta,importe,medio,day,clock,actor,jornada) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',cuenta,ticket,anticipo,p.via,day,clock,actor,jornada)
  if(fiar){
   if(cuenta)await q('DELETE FROM cuentas_abiertas WHERE id=$1',cuenta)
   await q('INSERT INTO fiados(day,name,amount,actor,request) VALUES($1,$2,$3,$4,$5)',jornada,nombre,total-anticipo,actor,'sale:'+primera)
  }
  r.contenido.payment=p.payment
 }else if(p.status==='Cancelado'){
  await q('DELETE FROM cupones_radio WHERE pedido=$1',r.id)
  await q('UPDATE sorteos SET canje=NULL WHERE canje=$1 AND day=$2',r.id,day)
 }
 await q('UPDATE pedidos SET estado=$1,actor=$2,contenido=$3 WHERE id=$4',p.status,actor,JSON.stringify(r.contenido),r.id)
}
