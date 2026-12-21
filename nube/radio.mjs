// El catálogo público nunca contiene las asociaciones entre premios y temas.
import {createHmac,timingSafeEqual} from 'node:crypto'
import {exigir} from './base.mjs'
import temas from '../app/carta/seleccion.json' with { type:'json' }

const fichas=[
  [1,'Granizado de 10 oz gratis','10 oz',100,1],
  [3,'20 % en seis Míticas Original','Cerveza Mítica Original',20,6],
  [4,'15 % en un granizado de 16 oz','16 oz',15,1],
  [5,'25 % en una botella de Antioqueño','Aguardiente Antioqueño · Botella',25,1],
  [7,'5 % en una Pecera Mero Drama','Pecera Mero Drama · 5 vasos',5,1],
  [8,'15 % en un granizado de 10 oz','10 oz',15,1],
  [9,'10 % en dos Míticas Ligeras','Cerveza Mítica Ligera',10,2],
  [11,'10 % en una botella de Putumayo','Aguardiente Putumayo · Botella',10,1],
  [12,'5 % en una Pecera Dulce y Nea','Pecera Dulce y Nea · 3,5 vasos',5,1],
  [14,'15 % en dos Coronitas','Cerveza Coronita',15,2],
  [15,'20 % en seis Míticas Ligeras','Cerveza Mítica Ligera',20,6],
  [17,'10 % en una Pecera Qué Visaje','Pecera Qué Visaje · 8 vasos',10,1],
  [19,'10 % en un granizado de 16 oz','16 oz',10,1],
  [21,'5 % en una botella de Amarillo','Aguardiente Amarillo · Botella',5,1],
  [24,'10 % en dos cervezas Águila','Cerveza Águila',10,2]
 ].map(([id,titulo,producto,pct,uds])=>({id,titulo,producto,pct,uds}));

const pistas=new Set(temas.map(t=>t.id))
function configuracion(){
 let c
 try{c=JSON.parse(process.env.DUL_PORTADAS)}catch{}
 const filas=Object.entries(c?.temas||{})
 exigir(/^[a-f0-9]{64}$/.test(c?.sal)&&filas.length===fichas.length&&
  filas.every(([id])=>pistas.has(id))&&fichas.every(f=>filas.some(([,i])=>i===f.id)),
  'No podemos consultar la portada. Vuelve a intentarlo más tarde.',503)
 return c
}
function pase(c,guest,day,id,tema){
 return createHmac('sha256',Buffer.from(c.sal,'hex')).update(JSON.stringify([guest,day,id,tema])).digest('hex')
}
export function reverso(tema,guest,day){
 exigir(pistas.has(tema),'Elige un tema de la radio.')
 const c=configuracion()
 const ficha=fichas.find(f=>f.id===c.temas[tema])
 return {tema,ficha:ficha?{...ficha,pase:pase(c,guest,day,ficha.id,tema),dia:day}:null}
}
export function verificarPremio(id,codigo,guest,day){
 const c=configuracion()
 const tema=Object.keys(c.temas).find(k=>c.temas[k]===id)
 exigir(tema&&typeof codigo==='string'&&/^[a-f0-9]{64}$/.test(codigo)&&
  timingSafeEqual(Buffer.from(codigo,'hex'),Buffer.from(pase(c,guest,day,id,tema),'hex')),
  'Vuelve a girar la portada antes de usar la promoción.')
 return fichas.find(f=>f.id===id)
}
