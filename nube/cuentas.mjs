import {comprobarVenta,abonado} from './pagos.mjs'
import {exigir,numero,texto,lista,validarId,sha} from './base.mjs'
import {insertarVenta,moverStock,verificarExtra} from './pedidos.mjs'
import {enDiaSQL,desplazar} from './jornada.mjs'
import {medios} from './lectura.mjs'

// Tanto la venta inmediata como cada ronda usan el catálogo y los precios del servidor.
// Una línea guardada conserva su precio. Solo las unidades nuevas necesitan cotización.
export async function cotizar(q,p,previas=[]){
 const filas=p.cart===undefined?[p]:lista(p.cart)
 exigir(filas.length,'Agrega un producto al carrito.')
 const ids=new Set(),usadas=new Set()
 const lineas=filas.map(f=>{
  exigir(f&&typeof f==='object'&&!Array.isArray(f))
  if(p.cart!==undefined)exigir(['id','qty','quoted'].every(k=>Number.isInteger(f[k]))&&(!Object.hasOwn(f,'extras')||(Array.isArray(f.extras)&&f.extras.every(Number.isInteger))))
  const id=numero(f.id,1),qty=numero(f.qty,1),quoted=numero(f.quoted,f.idx===undefined?1:0)
  const extras=lista(f.extras??[],10).map(x=>numero(x,1))
  exigir(new Set(extras).size===extras.length,'Adicional repetido.')
  ids.add(id)
  for(const extra of extras)ids.add(extra)
  let previa
  if(f.idx!==undefined){
   const idx=numero(f.idx,0,49)
   previa=previas[idx]
   exigir(previa&&!usadas.has(idx)&&previa.id===id&&previa.quoted===quoted&&previa.extras.join()===extras.join(),'Revisa la cuenta original.')
   usadas.add(idx)
  }
  return {id,qty,quoted,extras,previa}
 })
 const productos=await q('SELECT * FROM productos WHERE id=ANY($1::integer[]) ORDER BY id FOR UPDATE',[...ids])
 exigir(productos.length===ids.size,'Actualiza los productos.')
 const catalogo=new Map(productos.map(prod=>[prod.id,prod]))
 let total=0
 const calculadas=lineas.map(({id,qty,quoted,extras,previa})=>{
  total+=quoted*qty
  exigir(total<=1e9,'Revisa el precio y las unidades. Divide la venta en dos operaciones.')
  if(previa&&qty<=previa.qty)return {...previa,qty}
  exigir(!previa?.especial,'Agrega las unidades nuevas por separado.')
  const prod=catalogo.get(id)
  let {price,name,cost,ref}=prod
  exigir(price>0,'Falta el precio.')
  for(const extra of extras){
   const e=catalogo.get(extra)
   verificarExtra(prod,e)
   exigir(e.free,'Este adicional se descuenta como venta individual.')
   price+=e.price;name+=' + '+e.name.split(' · ')[0]
   cost=cost&&e.cost?cost+e.cost:0
   ref=ref||e.ref
  }
  exigir(quoted===price,'Revisa el precio y las unidades de '+prod.name+'.')
  return previa?{...previa,qty}:{id,qty,quoted,extras,name,cost,ref}
 })
 if(p.cart!==undefined)exigir(numero(p.total,1)===total,'El total cambió. Revisa el carrito.')
 return {lineas:calculadas,total}
}

async function reservar(q,antes,despues){
 const cambios=new Map()
 for(const l of antes)cambios.set(l.id,(cambios.get(l.id)||0)-l.qty)
 for(const l of despues)cambios.set(l.id,(cambios.get(l.id)||0)+l.qty)
 for(const [id,delta] of cambios)if(delta)await moverStock(q,id,delta)
}

async function ingresar(q,cuenta,importe,medio,{day,clock,jornada},actor){
 await q('INSERT INTO abonos_cuenta(cuenta,importe,medio,day,clock,actor,jornada) VALUES($1,$2,$3,$4,$5,$6,$7)',cuenta,importe,medio,day,clock,actor,jornada)
}

async function reabrir(q,p,actor,turno){
 const {day,clock,jornada}=turno
 const {venta,filas,abonos,saldo,deuda,total}=await comprobarVenta(q,p)
 const nombre=texto(p.name),origen=venta.ticket??venta.id
 // El pago previo puede ser real, parcial o un registro equivocado. No se infiere.
 const recibido=numero(p.recibido,0,deuda?0:saldo)
 if(recibido)exigir(medios.includes(p.via),'Selecciona el medio del abono.')
 const lineas=filas.filter(l=>l.qty>0).map(l=>({
  id:l.product,qty:l.qty,quoted:l.price,name:l.name,cost:l.cost,ref:l.ref,
  extras:[],especial:!!l.weborder||l.name.includes(' + ')
 }))
 exigir(lineas.length<=50&&lineas.every(l=>l.id),'Revisa las referencias de la venta.')
 // Las únicas líneas gratuitas admitidas son premios de granizado ya entregados.
 for(const l of lineas)if(l.quoted===0){
  const [producto]=await q('SELECT category FROM productos WHERE id=$1',l.id)
  exigir(venta.weborder&&producto?.category==='Granizados','Revisa el premio del pedido.')
  l.category=producto.category
 }
 const [cuenta]=await q(`INSERT INTO cuentas_abiertas(cliente,lineas,total,day,clock,origen,pedido,jornada)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,nombre,JSON.stringify(lineas),total,day,clock,origen,venta.weborder,jornada)
 // Las unidades ya se descontaron al vender. Ahora pasan a estar reservadas.
 await q('UPDATE ventas SET en_cuenta=$1 WHERE id=ANY($2::integer[])',cuenta.id,filas.map(l=>l.id))
 if(venta.weborder)await q(`UPDATE pedidos SET contenido=jsonb_set(contenido,'{payment}',to_jsonb('Cuenta abierta'::text)) WHERE id=$1`,venta.weborder)
 if(abonos.length)await q('UPDATE abonos_cuenta SET cuenta=$1,venta=NULL WHERE venta=$2',cuenta.id,venta.id)
 if(deuda){
  exigir(numero(p.wallet??0)===deuda.paid,'Los abonos cambiaron. Actualiza la venta.',409)
  await q('UPDATE fiados SET traslado=$1 WHERE id=$2',cuenta.id,deuda.id)
  // Wallet solo conserva un acumulado. No inventar medio ni fecha de cobro.
  if(deuda.paid)await ingresar(q,cuenta.id,deuda.paid,'Wallet',{...turno,clock:null},actor)
 }
 if(recibido)await ingresar(q,cuenta.id,recibido,p.via,venta,actor)
}

async function guardar(q,op,p,actor,turno){
 const {day,clock,jornada}=turno
 if(op==='reopenSale')return reabrir(q,p,actor,turno)
 let cuenta
 if(p.id!==undefined||op!=='openSale'){
  const [fila]=await q('SELECT * FROM cuentas_abiertas WHERE id=$1 FOR UPDATE',numero(p.id,1))
  exigir(fila&&fila.version===numero(p.version,1),'La cuenta ya cambió o se cerró. Actualiza la pantalla y vuelve a abrirla.',409)
  cuenta=fila
 }
 const previas=cuenta?.lineas??[]
 const abonos=cuenta?await q('SELECT * FROM abonos_cuenta WHERE cuenta=$1 AND venta IS NULL ORDER BY id FOR UPDATE',cuenta.id):[]
 if(op==='cancelOpenSale'){
  exigir(!abonos.length&&!cuenta.pedido,'No se puede cancelar una cuenta con abonos o con un pedido ya entregado.')
  await reservar(q,previas,[])
  return q('DELETE FROM cuentas_abiertas WHERE id=$1',cuenta.id)
 }
 const nombre=texto(p.name)
 exigir(p.cart!==undefined,'Revisa el carrito.')
 const {lineas,total}=await cotizar(q,p,previas)
 const anticipo=p.anticipo?numero(p.anticipo,1):0
 if(anticipo)exigir(medios.includes(p.via),'Elige cómo recibiste el abono.')
 const saldo=total-abonado(abonos)-anticipo
 exigir(saldo>=0,'El total no puede ser menor que lo abonado. Revisa el importe y los productos.')
 const ajustes=lista(p.ajustes??[],abonos.length)
 for(const cambio of ajustes){
  const a=abonos.find(a=>a.id===cambio?.id)
  exigir(a&&medios.includes(a.medio)&&medios.includes(cambio.medio),'Revisa el medio del abono.')
  await q('UPDATE abonos_cuenta SET medio=$1 WHERE id=$2',cambio.medio,a.id)
 }
 await reservar(q,previas,lineas)
 if(op==='openSale'){
  if(cuenta){
   await q('UPDATE cuentas_abiertas SET cliente=$1,lineas=$2,total=$3,version=version+1 WHERE id=$4',nombre,JSON.stringify(lineas),total,cuenta.id)
  }else{
   ;[cuenta]=await q('INSERT INTO cuentas_abiertas(cliente,lineas,total,day,clock,jornada) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',nombre,JSON.stringify(lineas),total,day,clock,jornada)
  }
 }
 if(anticipo)await ingresar(q,cuenta.id,anticipo,p.via,turno,actor)
 if(op==='openSale')return
 const payment=saldo?p.payment:'Abonos'
 exigir(saldo?[...medios,'Fiado'].includes(payment):p.payment!=='Fiado','Revisa el saldo y el medio de pago.')
 return finalizar(q,cuenta,lineas,nombre,saldo,payment,actor,turno)
}

// Las rondas ya reservaron las unidades. Tanto el cierre individual como el de caja
// deben usar el mismo comprobante y trasladar los mismos abonos sin mover stock.
async function finalizar(q,cuenta,lineas,nombre,saldo,payment,actor,{day,clock,jornada}){
 let ticket=cuenta.origen,primera
 const clave='cuenta:'+cuenta.id
 for(const [i,l] of lineas.entries()){
  const fila=await insertarVenta(q,{actor,day,clock,jornada,req:i?clave+':'+i:clave,prod:l,qty:l.qty,price:l.quoted,
   name:l.name,payment,ticket,cliente:nombre,cuenta:cuenta.id,order:cuenta.pedido})
  ticket??=fila
  primera??=fila
 }
 await q('UPDATE abonos_cuenta SET venta=$1 WHERE cuenta=$2 AND venta IS NULL',primera,cuenta.id)
 if(payment==='Fiado')await q('INSERT INTO fiados(day,name,amount,actor,request) VALUES($1,$2,$3,$4,$5)',jornada,nombre,saldo,actor,'sale:'+clave)
 if(cuenta.pedido)await q("UPDATE pedidos SET contenido=jsonb_set(contenido,'{payment}',to_jsonb($1::text)) WHERE id=$2",payment,cuenta.pedido)
 await q('DELETE FROM cuentas_abiertas WHERE id=$1',cuenta.id)
}

// El bloqueo de tienda de http.mjs serializa entregas, abonos y cierres.
async function cerrarCaja(q,p,actor,turno){
 const {jornada,day,clock,adelantada}=turno
 const aviso='Las cuentas cambiaron. Actualiza la caja y vuelve a revisar los saldos.'
 exigir(!adelantada&&p.day===jornada,'Cambió la jornada de caja. Actualiza la pantalla y revisa los saldos antes de cerrar.',409)
 const cuentas=await q('SELECT * FROM cuentas_abiertas ORDER BY id DESC FOR UPDATE')
 const pagos=await q('SELECT cuenta,SUM(importe)::integer AS total FROM abonos_cuenta WHERE venta IS NULL GROUP BY cuenta')
 const totales=new Map(pagos.map(a=>[a.cuenta,a.total]))
 const resumen=cuentas.map(c=>[c.id,c.version,c.total,totales.get(c.id)||0])
 exigir(p.resumen===JSON.stringify(resumen),aviso,409)
 // Comprobar también las ventas inmediatas que pudieran entrar durante la confirmación.
 // Los formularios anteriores solo permitían cerrar cuando había cuentas abiertas.
 if(!cuentas.length||p.ventas!==undefined){
  const filas=await q(`SELECT id,qty,price,revision_pago FROM ventas
    WHERE en_cuenta IS NULL AND ${enDiaSQL()} ORDER BY id DESC`,jornada,desplazar(jornada,1))
  exigir(p.ventas===JSON.stringify(filas.map(l=>[l.id,l.qty,l.price,l.revision_pago])),aviso,409)
 }
 for(const c of cuentas){
  const saldo=c.total-(totales.get(c.id)||0)
  exigir(saldo>=0&&c.lineas.reduce((n,l)=>n+l.qty*l.quoted,0)===c.total,'Revisa los importes de la cuenta #'+c.id+'.',409)
  await finalizar(q,c,c.lineas,c.cliente,saldo,saldo?'Fiado':'Abonos',actor,turno)
 }
 // Registrar el corte al final de la misma transacción que liquida las cuentas.
 await q('INSERT INTO cierres_caja(day,fecha,clock,actor,request) VALUES($1,$2,$3,$4,$5)',jornada,day,clock,actor,p.request)
}

export async function cuentaAbierta(q,op,p,actor,turno){
 const req=validarId(p.request)
 const extra=[p.old,p.recibido,p.wallet,p.anticipo,p.via,p.ajustes]
 const huella=op==='closeRegister'?sha(JSON.stringify([op,actor,p.day,p.resumen])):sha(JSON.stringify([op,actor,p.id,p.version,p.name,p.cart,p.total,p.payment,...(extra.every(x=>x===undefined)?[]:extra)]))
 const [repetida]=await q('SELECT huella FROM operaciones_cuenta WHERE request=$1',req)
 if(repetida){
  exigir(repetida.huella===huella,'Esta operación ya se guardó. Actualiza la pantalla.',409)
  return
 }
 exigir(!(await q('SELECT 1 FROM ventas WHERE request=$1',req)).length,'Esta venta ya se registró. Actualiza la pantalla.',409)
 if(op==='closeRegister')await cerrarCaja(q,p,actor,turno)
 else await guardar(q,op,p,actor,turno)
 await q('INSERT INTO operaciones_cuenta(request,huella) VALUES($1,$2)',req,huella)
}
