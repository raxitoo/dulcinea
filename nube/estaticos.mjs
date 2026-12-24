import {mkdir,readFile,writeFile,readdir,copyFile} from 'node:fs/promises'
import {verificarCatalogo} from '../carta-publica/validar.mjs'
verificarCatalogo('app/carta/seleccion.json')
await mkdir('.nube',{recursive:true})
const html=async name=>(await readFile('app/'+name,'utf8')).replaceAll('"assets/','"/assets/')
const plantillas={postal:await readFile('nube/postal.js','utf8'),entrada:await html('assets/entrada.html'),equipo:await html('caja.html'),carta:(await html('carta/index.html'))
 .replaceAll('href="192.png"','href="/carta/192.png"')
 .replace('href="app.webmanifest"','href="/carta/app.webmanifest"')
 .replace('href="carta.css"','href="/carta/carta.css"')
 .replace('href="musica.css"','href="/carta/musica.css"')
 .replace('src="musica.js"','src="/carta/musica.js"')
 .replace('href="radio.css"','href="/carta/radio.css"')
 .replace('src="beneficios.js"','src="/carta/beneficios.js"')
 .replace('src="radio.js"','src="/carta/radio.js"')
 .replace('src="carta.js"','src="/carta/carta.js"')}
await writeFile('.nube/plantillas.mjs','export default '+JSON.stringify(plantillas)+'\n')
for(const carpeta of ['assets','carta']){
 const origen='app/'+carpeta, destino='public/'+carpeta
 await mkdir(destino,{recursive:true})
 for(const file of await readdir(origen)){
  if(file==="seleccion.json"||/\.(png|jpg|ttf|gif|js|css|webmanifest|svg|txt)$/.test(file))await copyFile(origen+'/'+file,destino+'/'+file)
 }
}
