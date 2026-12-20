'use strict';
// Las promociones son de Dulcinea. Su uso nunca requiere reproducir ni guardar música.
(function(root){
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
 function calcular(id,filas){
  const premio=fichas.find(x=>x.id===Number(id));
  if(!premio)return null;
  const usa=filas.filter(x=>x.qty>=premio.uds&&(x.name===premio.producto||
    premio.producto.endsWith(' oz')&&x.category==='Granizados'&&x.name.endsWith(' · '+premio.producto)))
    .sort((a,b)=>a.id-b.id)[0];
  if(!usa)return null;
  const cada=Math.round(usa.price*premio.pct/100);
  return {premio,producto:usa.id,cada,ahorro:cada*premio.uds};
 }
 const api={fichas,calcular};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.CuponesDN=api;
})(typeof window!=='undefined'?window:null);
