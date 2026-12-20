import {privateDecrypt} from 'node:crypto'
import catalogo from '../app/catalogo.json' with {type:'json'}

// El paquete solo viaja del despliegue a su base. La página de estado no acepta valores del navegador.
const paquete='glI5vli1z/6aPj68pWbydhi2n4OWIIU0ZUo5WTAvs7pQeYDXb0lnv4YeXilLP4cvN/sCJmBdZ0Hw9ZKNwRllXs4i3OX2I5sgOzJNaU4D1jcHHBsjZbXa5I+hBjA0Nyzi2ClrI1m01e7OhdBHs0/ZJIXGFn11KGAedOTXbqRdL2IHgCnREr8pXr4rFTnAKOocbVAz7MtUJF7Rj+p7+cobdmkVzIs1riz59jvwuunpbytODkY6kJGD8QUhie5FSx6bZ29Agtww4JW9Q4rNS2ykxSY2bgJQJzPhEtidpJKtQyKhOwV0W3qCCOpuK15NEphWjY7lRqt3WJHCafyGTb9Dng=='
export async function recepcion(q){
 const [fila]=await q('SELECT privada, aplicado FROM recepcion WHERE id=1 FOR UPDATE')
 if(fila.aplicado)return 'Conteo confirmado. Recepción cerrada.'
 if(!fila.privada)return 'Sin importación para esta instalación.'
 const datos=privateDecrypt({key:fila.privada,oaepHash:'sha256'},Buffer.from(paquete,'base64'))
 const actualizaciones=[]
 const lista=await q('SELECT id,stock,cost,free,name FROM productos ORDER BY id FOR UPDATE')
 for(let offset=0;offset<datos.length;offset+=7){
  const {name}=catalogo[datos[offset]-1]
  const item=lista.find(p=>p.name===name)
  if(!item||item.free||item.stock!==0||item.cost!==0)return 'Hay movimientos o ajustes. Se conservan todos los registros.'
  actualizaciones.push([datos[offset+1],datos.readUInt32BE(offset+3),datos[offset+2],item.id])
 }
 if(!actualizaciones.length||new Set(actualizaciones.map(x=>x[3])).size!==actualizaciones.length)throw Error('Revisar el paquete')
 for(const valores of actualizaciones){
   const [p]=await q('UPDATE productos SET stock=$1,cost=$2,ref=$3,version=version+1 WHERE id=$4 RETURNING stock,cost,ref',...valores)
   if(!p||p.stock!==valores[0]||p.cost!==valores[1]||p.ref!==valores[2])throw Error('Fallo de verificación')
 }
 await q('UPDATE recepcion SET publica=NULL,privada=NULL,aplicado=now() WHERE id=1')
 return 'Conteo recibido y verificado. Recepción cerrada.'
}
