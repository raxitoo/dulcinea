// El paquete de Amplify para la carta contiene únicamente esta carpeta.
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const recursos={
 assets:'Dulcinea.png Nunito-400.ttf Nunito-700.ttf perfil.png dulce.js intro.css ondas.js movimiento.js cristal.css dulciclientes.png monograma.png logo.png',
 carta:'192.png Dulcinea.png app.webmanifest carta.css radio.css sw.js carta.js beneficios.js radio.js seleccion.json portada.jpg bebidas.jpg cervezas.jpg granizados.jpg licores.jpg peceras.jpg simbolo.jpg'
}
for(const [ruta,nombres] of Object.entries(recursos)){
 await mkdir('public/'+ruta,{recursive:true})
 for(const nombre of nombres.split(' ')){
  const file=ruta+'/'+nombre
  await copyFile('../app/'+file,'public/'+file)
 }
}
const html=(await readFile('../app/carta/index.html','utf8')).replace(/(href|src)="(?!\/)/g,'$1="/carta/')
const lista=JSON.parse(await readFile('public/carta/seleccion.json','utf8'))
if(lista.length!==80||new Set(lista.map(t=>t.id)).size!==80||lista.filter(t=>t.artist==='RAXT').length!==3||lista.some(t=>Object.keys(t).sort().join()!=='artist,id,title'))throw Error('Revisar canciones y premios')
await writeFile('inicio.mjs','// Generado con preparar.mjs\nexport const html='+JSON.stringify(html)+'\nexport const pistas=new Set('+JSON.stringify(lista.map(t=>t.id))+')\n')
