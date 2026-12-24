// El paquete de Amplify para la carta contiene únicamente esta carpeta.
import {verificarCatalogo} from './validar.mjs'
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const recursos={
 assets:'navidad.js GreatVibes.ttf OFL-GreatVibes.txt raxt.png firma.css firma.js ceege.svg Dulcinea.png Nunito-400.ttf Nunito-700.ttf perfil.png dulce.js intro.css ondas.js movimiento.js cristal.css dulciclientes.png monograma.png logo.png',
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
verificarCatalogo('../app/carta/seleccion.json')
await writeFile('inicio.mjs','// Generado con preparar.mjs\nimport canciones from "./public/carta/seleccion.json" with {type:"json"}\nexport const html='+JSON.stringify(html)+'\nexport const pistas=new Set(canciones.map(t=>t.id))\n')
