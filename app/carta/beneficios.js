'use strict';
// Las promociones son de Dulcinea. Su uso nunca requiere reproducir ni guardar música.
(function(root){
 function calcular(premio,filas){
  if(!premio)return null;
  const usa=filas.filter(x=>x.qty>=premio.uds&&(x.name===premio.producto||
    premio.producto.endsWith(' oz')&&x.category==='Granizados'&&x.name.endsWith(' · '+premio.producto)))
    .sort((a,b)=>a.id-b.id)[0];
  if(!usa)return null;
  const cada=Math.round(usa.price*premio.pct/100);
  return {premio,producto:usa.id,cada,ahorro:cada*premio.uds};
 }
 const api={calcular};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.CuponesDN=api;
})(typeof window!=='undefined'?window:null);
