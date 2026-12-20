import {privateDecrypt} from 'node:crypto'
import catalogo from '../app/catalogo.json' with {type:'json'}

// El paquete solo viaja del despliegue a su base. La página de estado no acepta valores del navegador.
const paquete=process.env.DUL_APERTURA
export async function recepcion(q){
 const [fila]=await q('SELECT privada, aplicado FROM recepcion WHERE id=1 FOR UPDATE')
 if(fila.aplicado)return 'Conteo confirmado. Recepción cerrada.'
 if(!paquete||!fila.privada)return 'Sin importación para esta instalación.'
 const datos=privateDecrypt({key:fila.privada,oaepHash:'sha256'},Buffer.from(paquete,'base64'))
 const actualizaciones=[]
 const lista=await q('SELECT id,stock,cost,free,name,ref,version FROM productos ORDER BY id FOR UPDATE')
 // El conteo es una foto en la hora local del negocio. Restar solo salidas posteriores.
 const salidas=await q(`SELECT product, SUM(qty)::integer AS uds FROM ventas
  WHERE day>'2026-12-19' OR (day='2026-12-19' AND clock>'23:26') GROUP BY product`)
 const historial=[]
 for(let offset=0;offset<datos.length;offset+=7){
  const {name}=catalogo[datos[offset]-1]
  const item=lista.find(p=>p.name===name)
  if(!item||item.free)return 'Hay una diferencia en el catálogo. Se conserva la información.'
  const stock=datos[offset+1]-(salidas.find(row=>row.product===item.id)?.uds||0)
  if(stock<0)return 'Hay más ventas que unidades contadas. Se conserva la información.'
  const coste=datos.readUInt32BE(offset+3),ref=datos[offset+2]
  const previo=item.cost>0&&(!coste||ref===1)
  historial.push({antes:item,conteo:datos[offset+1],saldo:stock})
  actualizaciones.push([stock,previo?item.cost:coste,previo?item.ref:ref,item.id])
 }
 if(!actualizaciones.length||new Set(actualizaciones.map(x=>x[3])).size!==actualizaciones.length)throw Error('Revisar el paquete')
 for(const valores of actualizaciones){
   const [p]=await q('UPDATE productos SET stock=$1,cost=$2,ref=$3,version=version+1 WHERE id=$4 RETURNING stock,cost,ref',...valores)
   if(!p||p.stock!==valores[0]||p.cost!==valores[1]||p.ref!==valores[2])throw Error('Fallo de verificación')
 }
 await q('UPDATE recepcion SET publica=NULL,privada=NULL,aplicado=now(),historial=$1::jsonb WHERE id=1',JSON.stringify(historial))
 return 'Conteo recibido y verificado. Recepción cerrada.'
}
