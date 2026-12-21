import {readFileSync} from 'node:fs'
import {deepStrictEqual} from 'node:assert/strict'

const raxt=['3MlzV3nJOBXalFNT0FJsav','7lSptbFwYCGDzshmGHlMti','6UjhdrnB0A3oHiYvR4goLS']
const jumpa='2mnXxnrX5vCGolNkaFvVeM'
export function validar(lista){
 if(!Array.isArray(lista)||lista.length!==80||lista.some(t=>!t||
    Object.keys(t).sort().join()!=='artist,id,title'||typeof t.id!=='string'||!/^[A-Za-z0-9]{22}$/.test(t.id)||
    typeof t.title!=='string'||!t.title.trim()||typeof t.artist!=='string'||!t.artist.trim()))
  throw Error('Dulcinea Radio necesita 80 temas con identificador, título y artista.')
 const ids=new Set(lista.map(t=>t.id))
 if(ids.size!==80||![...raxt,jumpa].every(id=>ids.has(id))||
    lista.some(t=>raxt.includes(t.id)!==/\bRAXT\b/i.test(t.artist)||
     (t.id===jumpa)!==/^la jumpa$/i.test(t.title.trim())))
  throw Error('Revisa los duplicados, los tres temas de RAXT y La Jumpa.')
 return lista
}
export function verificarCatalogo(origen){
 const lista=validar(JSON.parse(readFileSync(new URL('./public/carta/seleccion.json',import.meta.url),'utf8')))
 if(origen)deepStrictEqual(lista,validar(JSON.parse(readFileSync(origen,'utf8'))),'La carta y el servidor requieren la misma selección.')
}
