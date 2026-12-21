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
const firmar=(clave,datos)=>createHmac('sha256',clave).update(JSON.stringify(datos)).digest('hex')
let ultima
function configuracion(dia){
 let c
 try{c=JSON.parse(process.env.DUL_PORTADAS)}catch{}
 exigir(/^[a-f0-9]{64}$/.test(c?.sal)&&pistas.size>=2*fichas.length&&/^\d{4}-\d{2}-\d{2}$/.test(dia),
  'No podemos consultar la portada. Vuelve a intentarlo más tarde.',503)
 if(ultima?.dia===dia&&ultima.sal===c.sal)return ultima
 const clave=Buffer.from(c.sal,'hex')
 // El día lo determina la caja en hora de Colombia. Dos grupos disjuntos evitan repetir
 // portadas en días consecutivos. El orden de la playlist no influye en el sorteo.
 const mitad=(Date.parse(dia+'T00:00:00Z')/86400000)%2
 const grupo=id=>parseInt(firmar(clave,['grupo',id])[0],16)%2
 const candidatos=[...pistas].filter(id=>grupo(id)===mitad)
 const n=fichas.length
 if(candidatos.length<n||pistas.size-candidatos.length<n){
  // Si la separación fuera muy desigual, dividir un orden privado en mitades.
  const orden=ordenar([...pistas],clave,'reserva')
  candidatos.splice(0,candidatos.length,...orden.filter((_,i)=>i%2===mitad))
 }
 const elegidas=ordenar(candidatos,clave,'portadas',dia).slice(0,n)
 const premios=ordenar(fichas.map(f=>f.id),clave,'premios',dia)
 ultima={dia,sal:c.sal,clave,temas:new Map(elegidas.map((id,i)=>[id,premios[i]]))}
 return ultima
}
function ordenar(ids,clave,uso,dia=''){
 return ids.map(id=>({id,k:firmar(clave,[uso,dia,id])}))
  .sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:0).map(t=>t.id)
}
function pase(clave,guest,day,id,tema){
 return firmar(clave,[guest,day,id,tema])
}
export function reverso(tema,guest,day){
 exigir(pistas.has(tema),'Elige un tema de la radio.')
 const {clave,temas}=configuracion(day)
 const ficha=fichas.find(f=>f.id===temas.get(tema))
 return {tema,ficha:ficha?{...ficha,pase:tema+'.'+pase(clave,guest,day,ficha.id,tema),dia:day}:null}
}
export function verificarPremio(id,codigo,guest,day){
 const {clave}=configuracion(day)
 const ficha=fichas.find(f=>f.id===id)
 // Un pase ya emitido sigue siendo válido ese día aunque se renueve la lista.
 const partes=typeof codigo==='string'&&/^([A-Za-z0-9]{22})\.([a-f0-9]{64})$/.exec(codigo)
 exigir(ficha&&partes&&timingSafeEqual(Buffer.from(partes[2],'hex'),Buffer.from(pase(clave,guest,day,id,partes[1]),'hex')),
  'Vuelve a girar la portada antes de usar la promoción.')
 return ficha
}
