import {exigir,numero,texto,lista,validarId,fecha} from './base.mjs'
import {registrar,buscar,atender,verificarExtra} from './pedidos.mjs'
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
  const ok=await q('UPDATE productos SET name=$1,price=$2,cost=$3,ref=$4,pack=$5,free=$6,stock=$7,category=$8,version=version+1 WHERE id=$9 AND version=$10 RETURNING id',...valores,id,numero(p.version))
  exigir(ok.length,cambio)
 }else{
  id=(await q('INSERT INTO productos(name,price,cost,ref,pack,free,stock,category) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',...valores))[0].id
 }
 if(p.image)await q('UPDATE productos SET photo=$1 WHERE id=$2',await subir(q,String(id),p.image),id)
}
async function corregir(q,p){
 const [s]=await q('SELECT * FROM ventas WHERE id=$1 AND qty=$2 AND weborder IS NULL FOR UPDATE',numero(p.id,1),numero(p.old))
 exigir(s,cambio+' Los pedidos entregados no se corrigen aquí.')
 const qty=numero(p.qty)
 exigir(qty*s.price<=1e9)
 if(s.payment==='Fiado'){
  const ok=await q('UPDATE fiados SET amount=$1 WHERE request=$2 AND paid<=$1 RETURNING id',qty*s.price,'sale:'+s.request)
  exigir(ok.length,'Revisa los abonos.')
 }
 const ok=await q('UPDATE productos SET stock=stock+(1-free)*$1,version=version+1 WHERE id=$2 AND (free=1 OR stock+$1>=0) RETURNING id',s.qty-qty,s.product)
 exigir(ok.length,'Existencias insuficientes.')
 await q('UPDATE ventas SET qty=$1 WHERE id=$2',qty,s.id)
}
export async function cambioCaja(q,op,p,user,today,clock){
 const {admin,email:actor}=user
 exigir(admin||['sale','debt','manageOrder'].includes(op),'Acceso solo para administración.',403)
 if(op==='manageOrder')return atender(q,p,actor,today,clock)
 if(op==='team')return equipo(q,p)
 if(op==='product')return guardarProducto(q,p)
 if(op==='fiel'){
  const nuevo=await q('INSERT INTO fieles(telefono,desde) VALUES($1,$2) ON CONFLICT(telefono) DO NOTHING RETURNING id',telefono(p.telefono),today)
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
  const ok=await q(`UPDATE fiados SET name=$1,amount=$2,paid=$3 WHERE id=$4 AND name=$5 AND amount=$6 AND paid=$7 AND (request NOT LIKE 'sale:%' OR amount=$2) RETURNING id`,texto(p.name),amount,paid,numero(p.id,1),p.oldname,numero(p.oldamount),numero(p.oldpaid))
  exigir(ok.length,'Actualiza la cartera. Corrige el importe de un fiado vinculado desde Ventas.')
  return
 }
 if(op==='voidExpense'){
  exigir((await q('UPDATE gastos SET anulado=true WHERE id=$1 AND NOT anulado RETURNING id',numero(p.id,1))).length,cambio)
  return
 }
 exigir(['sale','debt','expense'].includes(op),'Operación desconocida.',404)
 const day=fecha(p.day,today)
 exigir(admin||day===today,'El personal solo registra hoy.')
 const req=validarId(p.request)
 if(op==='expense'){
  exigir(gastos.includes(p.category))
  return q('INSERT INTO gastos(day,category,label,amount,actor,request) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(request) DO NOTHING',day,p.category,texto(p.name),numero(p.amount,1),actor,req)
 }
 const fiar=(valor,key)=>q('INSERT INTO fiados(day,name,amount,actor,request) VALUES($1,$2,$3,$4,$5) ON CONFLICT(request) DO NOTHING',day,texto(p.name),valor,actor,key)
 if(op==='debt')return fiar(numero(p.amount,1),req)
 if((await q('SELECT id FROM ventas WHERE request=$1',req)).length)return
 const prod=await buscar(q,p.id),qty=numero(p.qty,1)
 const {payment}=p
 exigir([...medios,'Fiado'].includes(payment)&&prod.price>0)
 const extras=lista(p.extras||'[]',10)
 let {price,name}=prod
 exigir(new Set(extras.map(Number)).size===extras.length)
 for(const id of extras){
  const e=await buscar(q,id);verificarExtra(prod,e)
  exigir(e.free,'Este adicional se descuenta como venta individual.')
  price+=e.price;name+=' + '+e.name.split(' · ')[0]
 }
 exigir(numero(p.quoted,1)===price&&price*qty<=1e9,'Revisa el total de la venta.')
 await registrar(q,{actor,day,clock:day===today?clock:null,req,prod,qty,price,name,payment})
 if(payment==='Fiado')await fiar(qty*price,'sale:'+req)
}
