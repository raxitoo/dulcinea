import sharp from 'sharp'
import jsQR from 'jsqr'
import {exigir,sha} from './base.mjs'
import {qrTipos} from './lectura.mjs'
export async function subir(q,llave,entrada){
 const qr=Object.hasOwn(qrTipos,llave)
 if(entrada==='remove'){await q('DELETE FROM archivos WHERE llave=$1',llave);return ''}
 exigir(entrada&&entrada.length<=700000,'Escoge otra imagen.')
 let cuerpo
 try{
  const foto=sharp(Buffer.from(entrada,'base64'),{limitInputPixels:5000000}).rotate()
  const meta=await foto.metadata()
  if(!['jpeg','png','webp'].includes(meta.format))throw Error()
  if(qr){
   cuerpo=await foto.resize({width:960,height:960,fit:'inside',withoutEnlargement:true}).png().toBuffer()
   const {data,info}=await sharp(cuerpo).ensureAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
   if(!jsQR(new Uint8ClampedArray(data),info.width,info.height))throw Error()
  }else cuerpo=await foto.resize(640,640,{fit:'inside',withoutEnlargement:true}).jpeg({quality:88}).toBuffer()
 }catch{exigir(false,qr?'El QR no se puede leer. Prueba la imagen original.':'No se puede leer la foto.')}
 const tag=sha(cuerpo)
 await q('INSERT INTO archivos(llave,tag,cuerpo) VALUES($1,$2,$3) ON CONFLICT(llave) DO UPDATE SET cuerpo=EXCLUDED.cuerpo,tag=EXCLUDED.tag',llave,tag,cuerpo)
 return 'foto/'+llave+'/'+tag
}
export async function archivo(q,path,user,guest){
 const m=path.match(/^(carta\/)?(foto|qr)\/(\d+|nequi|breb)\/([a-f0-9]{64})$/)
 exigir(m,'Recurso desconocido.',404)
 const [,publica,tipo,id,tag]=m
 if(tipo==='qr'){
  exigir(Object.hasOwn(qrTipos,id),'Medio inválido.',404)
  if(!user)exigir(guest&&(await q("SELECT id FROM pedidos WHERE guest=$1 AND estado='Preparando' AND contenido->>'payment'=$2",guest,qrTipos[id])).length,'Pedido no disponible.',403)
 }else{
  exigir(/^\d{1,9}$/.test(id)&&(user||publica&&(await q("SELECT id FROM productos WHERE id=$1 AND price>0 AND category<>'Oculto'",+id)).length),'Producto no disponible.',404)
 }
 const [f]=await q('SELECT cuerpo FROM archivos WHERE llave=$1 AND tag=$2',id,tag)
 exigir(f,'Imagen no disponible.',404)
 return new Response(f.cuerpo,{headers:{'Content-Type':tipo==='qr'?'image/png':'image/jpeg'}})
}
