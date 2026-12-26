import {cambiarPago} from './pagos.mjs'
import {lista,exigir,numero,texto,validarId,fecha} from './base.mjs'
import {diaCaja} from './jornada.mjs'
import {registrar,atender} from './pedidos.mjs'
import {cotizar,cuentaAbierta} from './cuentas.mjs'
import {medios,qrTipos} from './lectura.mjs'
import {equipo} from './acceso.mjs'
import {subir} from './archivos.mjs'

function telefono(valor){
 const raw=String(valor||'').trim()
 exigir(/^\+?[\d\s().-]{8,30}$/.test(raw),'Revisa el número de teléfono.')
 let tel=raw.replace(/\D/g,'')
 if(/^3\d{9}$/.test(tel)&&!raw.startsWith('+'))tel='57'+tel
 exigir(/^[1-9]\d{7,14}$/.test(tel)&&(!tel.startsWith('57')||tel.length===12),'Ingresa el celular de 10 cifras o incluye el código de país.')
 return tel
}
const categorias=['Cervezas','Licores','Granizados','Peceras','Bebidas','Adicionales','Oculto']
const gastos=['Personal','Arriendo','Servicios','Insumos','Transporte','Otros']
const cambio='Otra persona modificó el registro. Actualiza la pantalla.'
async function guardarProducto(q,p){
 if(['Granizados','Peceras'].includes(p.category))p={...p,free:'1',stock:'0',pack:'1'}
 const valores=[texto(p.name),numero(p.price),numero(p.cost),numero(p.ref,0,1),numero(p.pack,1),numero(p.free,0,1),p.free==='1'?0:numero(p.stock),p.category]
 exigir(categorias.includes(p.category))
 let id
 if(p.id){
  id=numero(p.id,1)
  if((await q('SELECT 1 FROM productos WHERE id=$1 AND free<>$2',id,valores[5])).length){
   const reservada=await q('SELECT 1 FROM cuentas_abiertas WHERE lineas @> $1::jsonb LIMIT 1',JSON.stringify([{id}]))
   exigir(!reservada.length,'Cierra las cuentas que incluyen este producto antes de cambiar el control de existencias.')
  }
  const ok=await q('UPDATE productos SET name=$1,price=$2,cost=$3,ref=$4,pack=$5,free=$6,stock=$7,category=$8,version=version+1 WHERE id=$9 AND version=$10 RETURNING id',...valores,id,numero(p.version))
  exigir(ok.length,cambio)
 }else{
  id=(await q('INSERT INTO productos(name,price,cost,ref,pack,free,stock,category) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',...valores))[0].id
 }
 if(p.image)await q('UPDATE productos SET photo=$1 WHERE id=$2',await subir(q,String(id),p.image),id)
}
async function corregir(q,p){
 const [s]=await q('SELECT * FROM ventas WHERE id=$1 AND qty=$2 AND weborder IS NULL AND en_cuenta IS NULL FOR UPDATE',numero(p.id,1),numero(p.old))
 exigir(s,cambio+' Los pedidos entregados no se corrigen aquí.')
 const qty=numero(p.qty)
 const ticket=s.ticket??s.id
 const [resto]=await q('SELECT COALESCE(SUM(qty::bigint*price),0) AS importe FROM ventas WHERE (id=$1 OR ticket=$1) AND en_cuenta IS NULL AND id<>$2',ticket,s.id)
 const total=Number(resto.importe)+qty*s.price
 exigir(total<=1e9,'Divide la operación.')
 const [cabecera]=await q('SELECT id,request FROM ventas WHERE (id=$1 OR ticket=$1) AND en_cuenta IS NULL ORDER BY id LIMIT 1',ticket)
 const [previo]=await q('SELECT COALESCE(sum(importe),0)::integer AS pagado FROM abonos_cuenta WHERE venta=$1',cabecera.id)
 exigir(total>=previo.pagado&&!(s.payment==='Abonos'&&total!==previo.pagado),'Reabre la cuenta para ajustar los productos sin perder los abonos.')
 if(s.payment==='Fiado'){
  const ok=await q('UPDATE fiados SET amount=$1 WHERE request=$2 AND NOT retirado AND paid<=$1 RETURNING id',total-previo.pagado,'sale:'+cabecera.request)
  exigir(ok.length,'Revisa los abonos.')
 }
 const ok=await q('UPDATE productos SET stock=stock+(1-free)*$1,version=version+1 WHERE id=$2 AND (free=1 OR stock+$1>=0) RETURNING id',s.qty-qty,s.product)
 exigir(ok.length,'Existencias insuficientes.')
 await q('UPDATE ventas SET qty=$1 WHERE id=$2',qty,s.id)
}
export async function cambioCaja(q,op,p,user,turno){
 const {day:civil,clock,jornada:today}=turno
 const {admin,email:actor}=user
 exigir(admin||['sale','debt','manageOrder','openSale','closeSale','reopenSale','changePayment','correct'].includes(op),'Acceso solo para administración.',403)
 // Los cierres son del empleado que los registró. El día viene del servidor.
 if(!admin&&['reopenSale','changePayment','correct'].includes(op)){
  const [propia]=await q(`SELECT day,clock,jornada FROM ventas WHERE id=$1 AND actor=$2 AND en_cuenta IS NULL`,numero(p.id,1),actor)
  exigir(propia&&(propia.jornada??diaCaja(propia.day,propia.clock))===today,'Solo puedes corregir tus ventas de la caja actual.',403)
  exigir(p.abono===undefined,'Los abonos registrados se corrigen en Adminea.',403)
 }
 if(!admin&&['openSale','closeSale'].includes(op))
  exigir(!lista(p.ajustes??[]).length,'Los abonos registrados se corrigen en Adminea.',403)
 if(['openSale','closeSale','cancelOpenSale','reopenSale','closeRegister'].includes(op))return cuentaAbierta(q,op,p,actor,turno)
 if(op==='changePayment')return cambiarPago(q,p,actor)
 if(op==='manageOrder')return atender(q,p,actor,turno)
 if(op==='team')return equipo(q,p)
 if(op==='product')return guardarProducto(q,p)
 if(op==='fiel'){
  const nuevo=await q('INSERT INTO fieles(telefono,desde) VALUES($1,$2) ON CONFLICT(telefono) DO NOTHING RETURNING id',telefono(p.telefono),civil)
  exigir(nuevo.length,'Este número ya está registrado.')
  return
 }
 if(op==='quitarFiel'){
  const dato=await q('DELETE FROM fieles WHERE id=$1 AND telefono=$2 RETURNING id',numero(p.id,1),telefono(p.telefono))
  exigir(dato.length,'Actualiza la lista de clientes.')
  return
 }
 if(op==='shopSettings'){
  const vip=p.vip===undefined?null:p.vip.trim()?telefono(p.vip):''
  if(p.michelada!==undefined)await q('UPDATE tienda SET michelada=$1 WHERE id=1',p.michelada===''?null:numero(p.michelada,0,100000000))
  return q('UPDATE tienda SET active=$1,wheel=$2,vip=COALESCE($3,vip),radio=COALESCE($4,radio) WHERE id=1',p.active==='1',p.wheel==='1',vip,p.radio===undefined?null:p.radio==='1')
 }
 if(op==='paycode'){
  exigir(Object.hasOwn(qrTipos,p.kind))
  await subir(q,p.kind,p.remove==='1'?'remove':p.image)
  return
 }
 if(op==='correct')return corregir(q,p)
 if(op==='account'){
  const amount=numero(p.amount),paid=numero(p.paid)
  exigir(paid<=amount,'Revisa el valor abonado.')
  const ok=await q(`UPDATE fiados SET name=$1,amount=$2,paid=$3 WHERE id=$4 AND NOT retirado AND traslado IS NULL AND name=$5 AND amount=$6 AND paid=$7 AND (request NOT LIKE 'sale:%' OR amount=$2) RETURNING id`,texto(p.name),amount,paid,numero(p.id,1),p.oldname,numero(p.oldamount),numero(p.oldpaid))
  exigir(ok.length,'Actualiza la cartera. Corrige el importe de un fiado vinculado desde Ventas.')
  return
 }
 if(op==='voidExpense'){
  exigir((await q('UPDATE gastos SET anulado=true WHERE id=$1 AND NOT anulado RETURNING id',numero(p.id,1))).length,cambio)
  return
 }
 exigir(['sale','debt','expense'].includes(op),'Operación desconocida.',404)
 // El formulario actual puede haberse abierto antes de las 06:00.
 const day=p.jornada==='actual'?today:fecha(p.day,today)
 exigir(admin||day===today,'El personal solo registra en la caja actual.')
 const req=validarId(p.request)
 if(op==='expense'){
  exigir(gastos.includes(p.category))
  return q('INSERT INTO gastos(day,category,label,amount,actor,request) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(request) DO NOTHING',day,p.category,texto(p.name),numero(p.amount,1),actor,req)
 }
 const fiar=(valor,key)=>q('INSERT INTO fiados(day,name,amount,actor,request) VALUES($1,$2,$3,$4,$5) ON CONFLICT(request) DO NOTHING',day,texto(p.name),valor,actor,key)
 if(op==='debt')return fiar(numero(p.amount,1),req)
 if((await q('SELECT id FROM ventas WHERE request=$1',req)).length)return
 exigir(!(await q('SELECT 1 FROM operaciones_cuenta WHERE request=$1',req)).length,'Esta cuenta ya se guardó. Actualiza la pantalla.',409)
 const {payment}=p
 exigir([...medios,'Fiado'].includes(payment),'Revisa el medio de pago.')
 const {lineas,total}=await cotizar(q,p)
 let ticket=null
 for(const [i,l] of lineas.entries()){
  const fila=await registrar(q,{actor,jornada:day,day:day===today?civil:day,clock:day===today?clock:null,req:i?req+':'+i:req,
   prod:l,qty:l.qty,price:l.quoted,name:l.name,payment,ticket,cliente:payment==='Fiado'?texto(p.name):null})
  ticket??=fila
 }
 if(payment==='Fiado')await fiar(total,'sale:'+req)
}
