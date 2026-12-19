import {mkdir,readFile,writeFile,readdir,copyFile} from 'node:fs/promises'
await mkdir('.nube',{recursive:true})
const html=async name=>(await readFile('app/'+name,'utf8')).replaceAll('"assets/','"/assets/')
const plantillas={equipo:await html('caja.html'),carta:await html('carta/index.html')}
await writeFile('.nube/plantillas.mjs','export default '+JSON.stringify(plantillas)+'\n')
for(const carpeta of ['assets','carta']){
 const origen='app/'+carpeta, destino='public/'+carpeta
 await mkdir(destino,{recursive:true})
 for(const file of await readdir(origen)){
  if(/\.(png|jpg|ttf|gif|js|css|webmanifest|svg|txt)$/.test(file))await copyFile(origen+'/'+file,destino+'/'+file)
 }
}
