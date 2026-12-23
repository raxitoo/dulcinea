import {exigir,numero,texto,lista,validarId,sha} from './base.mjs'
import {insertarVenta,moverStock,verificarExtra} from './pedidos.mjs'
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
  const id=numero(f.id,1),qty=numero(f.qty,1),quoted=numero(f.quoted,1)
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

export async function cuentaAbierta(q,op,p,actor,day,clock){
 // cambioCaja ya comprobó el rol y bloqueó tienda dentro de la transacción.
 const req=validarId(p.request)
 const huella=sha(JSON.stringify([op,actor,p.id,p.version,p.name,p.cart,p.total,p.payment]))
 const [repetida]=await q('SELECT huella FROM operaciones_cuenta WHERE request=$1',req)
 if(repetida){
  exigir(repetida.huella===huella,'Esta operación ya se guardó. Actualiza la pantalla.',409)
  return
 }
 exigir(!(await q('SELECT 1 FROM ventas WHERE request=$1',req)).length,'Esta venta ya se registró. Actualiza la pantalla.',409)
 let cuenta
 if(p.id!==undefined||op!=='openSale'){
  const [fila]=await q('SELECT * FROM cuentas_abiertas WHERE id=$1 FOR UPDATE',numero(p.id,1))
  exigir(fila&&fila.version===numero(p.version,1),'La cuenta ya cambió o se cerró. Actualiza la pantalla y vuelve a abrirla.',409)
  cuenta=fila
 }
 const previas=cuenta?.lineas??[]
 if(op==='cancelOpenSale'){
  await reservar(q,previas,[])
 }else{
  const nombre=texto(p.name)
  exigir(p.cart!==undefined,'Revisa el carrito.')
  const {lineas,total}=await cotizar(q,p,previas)
  await reservar(q,previas,lineas)
  if(op==='openSale'){
   if(cuenta){
    await q('UPDATE cuentas_abiertas SET cliente=$1,lineas=$2,total=$3,version=version+1 WHERE id=$4',nombre,JSON.stringify(lineas),total,cuenta.id)
   }else{
    await q('INSERT INTO cuentas_abiertas(cliente,lineas,total,day,clock) VALUES($1,$2,$3,$4,$5)',nombre,JSON.stringify(lineas),total,day,clock)
   }
  }else{
   exigir([...medios,'Fiado'].includes(p.payment),'Revisa el medio de pago.')
   let ticket=null
   const clave='cuenta:'+cuenta.id
   for(const [i,l] of lineas.entries()){
    const fila=await insertarVenta(q,{actor,day,clock,req:i?clave+':'+i:clave,prod:l,qty:l.qty,price:l.quoted,
     name:l.name,payment:p.payment,ticket,cliente:nombre,cuenta:cuenta.id})
    ticket??=fila
   }
   if(p.payment==='Fiado')await q('INSERT INTO fiados(day,name,amount,actor,request) VALUES($1,$2,$3,$4,$5)',day,nombre,total,actor,'sale:'+clave)
  }
 }
 if(op!=='openSale')await q('DELETE FROM cuentas_abiertas WHERE id=$1',cuenta.id)
 await q('INSERT INTO operaciones_cuenta(request,huella) VALUES($1,$2)',req,huella)
}
