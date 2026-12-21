'use strict';
/* Componentes compartidos. El navegador solo usa los datos que le entrega la sesión actual. */
const Dulce=(()=>{
const solid={
 sales:'M10.6 1h2.8v2.2c2.5.1 4.5 1 6 2.2l-2 3.1c-1.3-.9-2.6-1.5-4-1.7v3.5c4.3.9 6.7 2.2 6.7 5.5 0 3.2-2.6 5.2-6.7 5.5V23h-2.8v-1.9a14 14 0 0 1-7-2.8L6 15a12 12 0 0 0 4.6 2.4v-3.7C6 12.6 4 11.4 4 8.1c0-2.9 2.4-4.9 6.6-5ZM10.6 6.6C7.8 6.8 7.5 9 10.6 9.7Zm2.8 7.6v3.4c3-.2 3.1-2.7 0-3.4Z',
 calendar:'M5 3h1V2a1.2 1.2 0 0 1 2.4 0v1h7.2V2A1.2 1.2 0 0 1 18 2v1h1a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-.8 6v10q0 .8.8.8h14q.8 0 .8-.8V9Zm2.5 2.1H9v2.3H6.7Zm4.2 0h2.3v2.3h-2.3Zm4.2 0h2.3v2.3h-2.3Zm-8.4 4H9v2.3H6.7Zm4.2 0h2.3v2.3h-2.3Z',
 grid:'M3 5.5A2.5 2.5 0 0 1 5.5 3h3A2.5 2.5 0 0 1 11 5.5v3A2.5 2.5 0 0 1 8.5 11h-3A2.5 2.5 0 0 1 3 8.5Zm10 0A2.5 2.5 0 0 1 15.5 3h3A2.5 2.5 0 0 1 21 5.5v3a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 13 8.5ZM3 15.5A2.5 2.5 0 0 1 5.5 13h3a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 1 8.5 21h-3A2.5 2.5 0 0 1 3 18.5Zm10 0a2.5 2.5 0 0 1 2.5-2.5h3a2.5 2.5 0 0 1 2.5 2.5v3a2.5 2.5 0 0 1-2.5 2.5h-3a2.5 2.5 0 0 1-2.5-2.5Z',
 user:'M12 2a4.75 4.75 0 1 0 0 9.5A4.75 4.75 0 1 0 12 2ZM3 19.4C3 15.5 7 13 12 13s9 2.5 9 6.4c0 2-1.85 2.2-9 2.2s-9-.2-9-2.2Z',
 team:'M8.5 3a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6ZM1 19c0-3.4 3.5-5.8 7.5-5.8s7.5 2.4 7.5 5.8c0 1.4-1 1.8-7.5 1.8S1 20.4 1 19ZM14 4a4 4 0 1 1-.5 6.7A6 6 0 0 0 14 4Zm1 9c5-1 8 2.7 8 5.8 0 1.4-.8 2-5.6 2 .8-3.4-.6-6.2-2.4-7.8Z',
 bag:'M4 7h3a5 5 0 0 1 10 0h3l1.3 12a2.5 2.5 0 0 1-2.5 2.7H5.2a2.5 2.5 0 0 1-2.5-2.7Zm5 0h6a3 3 0 0 0-6 0ZM7 10a5 5 0 0 0 10 0h-2a3 3 0 0 1-6 0Z',
 box:'M2.4 6.5 11 2a2.5 2.5 0 0 1 2 0l2.8 1.4-9.3 5Zm6.4 3.1 9.2-5 3.8 2L12 12ZM2 8.6l9 5V23l-7.4-4.2a3 3 0 0 1-1.6-2.5ZM13 13.6l9-5v7.7a3 3 0 0 1-1.6 2.5L13 23Z',
 card:'M1 8V6.5A2.5 2.5 0 0 1 3.5 4h17A2.5 2.5 0 0 1 23 6.5V8Zm0 2.5h22v7a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 1 17.5ZM4 14v2.6h6V14Z',
 wallet:'M2 6c0-1.4 1-2.4 2.5-2.8L16 1.5c1-.2 1.7.5 1.7 1.4v1.7L5 6.2h15a2 2 0 0 1 2 2v2h-5a4 4 0 0 0 0 8h5v1.2a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3ZM17 12h6v4.4h-6a2.2 2.2 0 0 1 0-4.4Z',
 bars:'M3 20v-7a2.3 2.3 0 0 1 4.6 0v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm6.7 0V8.6a2.3 2.3 0 0 1 4.6 0V20a1 1 0 0 1-1 1h-2.6a1 1 0 0 1-1-1Zm6.7 0V4.3a2.3 2.3 0 0 1 4.6 0V20a1 1 0 0 1-1 1h-2.6a1 1 0 0 1-1-1Z',
 sparkle:'M9.9 3.2c.27-.94 1.48-.94 1.75 0 1.35 5.3 2.91 7.16 8.13 8.52.98.27.98 1.47 0 1.77-5.22 1.36-6.78 3.22-8.13 8.52-.27.94-1.48.94-1.75 0-1.35-5.3-2.91-7.16-8.13-8.52-.98-.3-.98-1.5 0-1.77C7 10.36 8.55 8.5 9.9 3.2ZM19 0q.9 4 4.9 4.9Q20 5.8 19 10q-1-4.2-5-5.1Q18 4 19 0Z',
 bell:'M19 9.8c0-4.1-2.8-7-5.7-7.2V2a1.3 1.3 0 0 0-2.6 0v.6C7.8 2.8 5 5.7 5 9.8c0 4.9-3.1 5.3-3.1 7.1 0 1.5 1.5 1.65 10.1 1.65s10.1-.15 10.1-1.65c0-1.8-3.1-2.2-3.1-7.1ZM9 20h6a3 3 0 0 1-6 0Z'
};
const outline={
 eye:'M1.7 12Q5.25 5 12 5t10.3 7Q18.75 19 12 19T1.7 12ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0Z',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',close:'M5 5l14 14M5 19 19 5',send:'M3 10v4m4.5-9v14M12 2v20m4.5-15v10m4.5-7v4',
 coin:'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20ZM15.2 8.6c-1.8-2-6.2-1.4-6.2 1.2 0 3.2 6.2 1.1 6.2 4.5 0 2.5-4.3 3.2-6.6 1.1M12 5.9v1.5m0 9.3v1.4',
 sales:'M5 20V5q0-2 2-2h10q2 0 2 2v16l-3-2-4 2-4-2-3 2ZM9 8h6m-6 4h6m-6 4h3',
 wheel:'M12 3a9 9 0 1 0 .001 0ZM12 3v5m0 8v5M3 12h5m8 0h5M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3M12 10a2 2 0 1 0 .001 0Z',
 beer:'M5 7v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V7m0 2h2q3 0 3 3v2q0 3-3 3h-2M9 11v6m3-6v6M5 8c-3-1-2-5 1-5q3-2 6 0c5-1 6 4 3 5Z',
 bottle:'M10 3h4m-4 0v5l-3 4v7a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-7l-3-4V3M7 13h10M7 18h10',
 ice:'M4 10h16M6 10a6 6 0 0 1 12 0m-12 0 2 11h8l2-11M13 5l2-4h3',
 bowl:'M6 6h12a8.5 8.5 0 1 1-12 0ZM4 11q4 2 8 0t8 0M14 8l3-6h3',
 soda:'M5 6h14l-2 14H7ZM7 11h11M13 12l4-10h3',
 extras:'M7 3v7m-3.5-3.5h7M16 11v10m-5-5h10M18 4v3m-1.5-1.5h3M5 16v3m-1.5-1.5h3',
 search:'M17.8 10.2a7.6 7.6 0 1 1-15.2 0 7.6 7.6 0 0 1 15.2 0Zm-2.1 5.5 5.6 5.6',
 history:'M3 12a9 9 0 1 0 2-6L3 8m0-5v5h5m4-1v5l3 2'
};
const hues={grid:'rose',sales:'gold',box:'wine',wallet:'cream',card:'rose',sparkle:'aurora',beer:'gold',bottle:'wine',bowl:'rose',ice:'rose',soda:'cream',extras:'coral',bars:'cyan',coin:'gold',bag:'rose',wheel:'gold',history:'cream',user:'cream',team:'gold',plus:'rose'};
const svg=(n,size=22)=>`<svg class="dglyph" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${solid[n]?'currentColor':'none'}" stroke="${solid[n]?'none':'currentColor'}" stroke-width="${['plus','close','minus','send'].includes(n)?2.65:2}" fill-rule="evenodd" stroke-linejoin="round" stroke-linecap="round"><path d="${solid[n]||outline[n]||solid.sparkle}"/></svg>`;
const tile=(n,h=hues[n]||'rose')=>`<span aria-hidden="true" class="floatIcon ic-${h}">${svg(n)}</span>`;
const glyph=(n,size=20)=>solid[n]||outline[n]?svg(n,size):'';
const norm=str=>String(str||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\da-z]+/g,' ').trim();
const price=n=>'$'+Number(n).toLocaleString('es-CO',{maximumFractionDigits:0});
const training={
 precio:['precio cuanto vale cuesta cuesta un producto','cuanto me sale el granizado de pina','ver la carta precio bebidas tamaños presentaciones valor sabores ver menu'],
 pago:['como puedo pagar que medios de pago aceptan nequi bre b llave tarjeta qr efectivo paypal','quiero pagar donde encuentro el codigo de cobro'],
 pedidos:['como va mi pedido estado pedidos en curso mesa','cuantos pedidos pendientes hay preparar aceptar atender pedido entregar confirmar cobro'],
 elegir:['recomiendame sugiere elegir que pido compartir personas somos amigos presupuesto tengo mil pesos lucas','que tomar para un grupo de amigos bebidas sin alcohol opciones baratas'],
 ruleta:['ruleta descuento girar premio gane giro gratis promocion'],
 adicionales:['que adicionales hay extra extras tajin chamoy perlas shot'],
 carrito:['cuanto llevo en mi carrito canasta total pedido que voy a pagar mi cuenta'],
 venta:['quiero registrar una venta nueva como vender cobrar en caja'],
 fiar:['como dejar un fiado nueva deuda fiar anotar credito agregar deudor'],
 stock:['cuanto queda disponible existencias cuantas hay inventario stock unidades quedan'],
 ventas:['cuanto vendimos ingresos ventas del dia esta semana este mes dinero vendido facturamos facturacion resumen venta balance dulcicard'],
 gastos:['cuanto gastamos total gastos egresos costos pagados salidas de dinero'],
 personal:['cuanto pagamos al personal nomina empleados pago del turno sueldos salarios'],
 cartera:['cuanto me deben fiados cartera por cobrar deudores saldo pendiente wallet'],
 top:['que se vende mas cuales son los productos mas vendidos lo mas vendido que mas sale top rotacion'],
 bajo:['que sale menos los productos menos vendidos baja rotacion que menos se vende'],
 quietos:['productos estancados sin ventas que no se vende sin movimiento inventario parado'],
 reponer:['que falta reponer productos agotados debo comprar alertas inventario bajo stock minimo']
};
// Clasificador local por vecinos de ejemplos en español, con palabras y trigramas ponderados por frecuencia inversa.
const common=['precio','pago','pedidos'];
const permitted={cliente:common.concat(['elegir','ruleta','adicionales','carrito']),personal:common.concat(['venta','fiar','stock']),admin:common.concat(['venta','fiar','stock','ventas','gastos','personal','cartera','top','bajo','quietos','reponer'])};
function vector(s){
 const map=new Map();
 for(const w of norm(s).split(' ').filter(x=>x.length>2&&!['los','del','por','que','con','una','las','esta','cuanto','como','para','hoy','del'].includes(x))){
  map.set(w,2);for(let i=0;i<=w.length-3;i++)map.set('~'+w.slice(i,i+3),.64);
 }return map
}
const samples=Object.entries(training).flatMap(([k,docs])=>docs.map(d=>[k,vector(d)])),df=new Map();
for(const [,m] of samples)for(const w of m.keys())df.set(w,(df.get(w)||0)+1);
function weighted(v){
 let len=0;for(const [w,f] of v){const a=f*(1+Math.log((samples.length+1)/(1+(df.get(w)||0))));v.set(w,a);len+=a*a}
 for(const [w,f] of v)v.set(w,f/Math.sqrt(len||1));return v;
}
for(const [,v] of samples)weighted(v);
function classify(q,role){
 let label='ayuda',score=.105;const v=weighted(vector(q));
 for(const [k,w] of samples){if(!permitted[role].includes(k))continue;
 let sim=0;for(const [p,a] of v)sim+=a*(w.get(p)||0);
 if(sim>score){score=sim;label=k}}
 return label
}
const cats=['Cervezas','Licores','Granizados','Peceras','Bebidas','Adicionales'];
const ico=['beer','bottle','ice','bowl','soda','extras'];
const names={admin:'Administración',personal:'Personal',cliente:'Clientes'};
const quick={
 cliente:['Somos 5 con $50.000','¿Qué granizados hay?','¿Cómo uso la ruleta?','¿Cómo va mi pedido?'],
 admin:['Ventas de la semana','¿Qué se vende más este mes?','Gastos de hoy','¿Qué hace falta reponer?','¿Cuánto me deben?'],
 personal:['¿Qué pedidos hay?','¿Cómo registro un fiado?','Precio de Mero Drama','¿Cómo cobro por Nequi?']
};
const intro={cliente:'¿Qué se te antoja? Dime para cuántas personas y cuánto quieres gastar.',personal:'Te ayudo a consultar precios, atender pedidos y registrar ventas o fiados.',admin:'Puedo revisar ventas, rotación, gastos, fiados y existencias. Elige una consulta o escríbeme.'};
function respond(question,ctx,remote={}){
 const {role,d}=ctx,q=norm(question),pub=role==='cliente',boss=role==='admin'&&d.admin;
 const out=(text,label='',action='',id='',rank='')=>({text,label,action,id,rank});
 const priv=/ventas|gastos?|fiado|sueldo|administ|costos|utilida|compras|contra|emplead|claves|deben|stock|cartera|saldo/.test(q);
 if(pub&&priv||!pub&&!boss&&/vendimos|ventas (de|del|hoy)|gastos|administ|nomina|sueldo|utilida|costos|me deben|saldo|factur/.test(q))return out('Esa consulta es privada. '+intro[role]);
 const full=q.replace(/\b(birras?|polas?|cervezas?)\b/g,'cervezas');
 const cat=cats.find(c=>full.includes(norm(c).slice(0,-1)))||(/licor|tequila|aguardiente|trago/.test(q)?'Licores':'');
 const available=p=>pub?p.available:p.free||p.stock>0;
 const items=d.products.filter(p=>p.price>0&&(!pub||p.category!=='Oculto'));
 const matches=items.filter(p=>{
  const simple=norm(p.name.split(' · ')[0]).replace(/^pecera |^media de |^botella de /,'');
  return (' '+q+' ').includes(' '+simple+' ')||simple.includes('mora azul')&&q.includes('mora')||simple.includes('bombombum')&&q.includes('bombom')
 }).filter(p=>!q.includes('media de')||norm(p.name).startsWith('media')).filter(p=>!q.includes('botella de')||norm(p.name).startsWith('botella')).filter(p=>!/1[06] oz/.test(q)||p.category!=='Granizados'||q.includes(norm(p.name.split(' · ')[1])));
 const menu=matches.length?matches:items.filter(x=>x.category===cat);
 const amount=question.toLowerCase().replace(/(\d)[.,](?=\d{3}\b)/g,'$1').match(/(?:\$\s*)?(\d{1,7})\s*(mil|k\b|lukas|lucas|pesos)|\b(\d{4,7})\b/);
 const budget=amount?Number(amount[3]||amount[1])*(/mil|k|lukas|lucas/.test(amount[2]||'')?1000:1):0;
 const group=Number(q.match(/(?:somos|para|grupo de)\s+(\d+)\b|(\d+)\s*(?:personas|amigos|vasos)/)?.slice(1).find(Boolean)||0);
 let k=permitted[role].includes(remote.intent)?remote.intent:classify(q,role);
 if(pub&&/carrito|canasta|cuanto llevo|mi cuenta/.test(q))k='carrito';
 else if(pub&&/ruleta|giro|premio|descuento/.test(q))k='ruleta';
 else if(pub&&/adicion|extras/.test(q))k='adicionales';
 else if(pub&&(/recom|presup|compartir|sin alcohol/.test(q)||group||budget))k='elegir';
 else if(/pedido|mesa|preparando/.test(q))k='pedidos';
 else if(/nequi|bre b|paypal|medios|qr/.test(q))k='pago';
 else if(boss&&/estancad|sin (salida|movimiento|venta)|no se vend/.test(q))k='quietos';
 else if(boss&&/repon|agotad|comprar|alertas/.test(q))k='reponer';
 else if(boss&&/menos (sale|vend)|vende menos|vendido menos/.test(q))k='bajo';
 else if(boss&&/mas (sale|vend)|vende mas|vendido mas|top|rotacion/.test(q))k='top';
 else if(boss&&/nomina|personal|salarios|sueldos/.test(q))k='personal';
 else if(boss&&/gast|egreso/.test(q))k='gastos';
 else if(boss&&/me deben|cartera|wallet|saldo pendiente|por cobrar/.test(q))k='cartera';
 else if(boss&&/ventas|vendimos|ingresos|factur|dulcicard/.test(q))k='ventas';
 else if(!pub&&/fiad|fiar|deudor/.test(q))k='fiar';
 else if(!pub&&/quedan|stock|inventario|existencias/.test(q))k='stock';
 else if(menu.length||/precios|carta|graniza|sabores/.test(q))k='precio';
 if(!permitted[role].includes(k))k='ayuda';
 const sum=(rows,f)=>rows.reduce((a,x)=>a+f(x),0);
 const lines=p=>p.name+'  ·  '+price(p.price)+(available(p)?'':'  ·  Agotado');
 if(k==='pedidos'){
  const orders=d.orders.filter(o=>pub||['Recibido','Preparando'].includes(o.status));
  if(!orders.length)return out(pub?'Todavía no has enviado un pedido desde aquí.':'La barra no tiene pedidos en curso.',pub?'Explorar carta':'Ver pedidos',pub?'menu':'pedidos');
  return out(orders.slice(0,4).map(o=>'#'+o.id+'  ·  '+o.status+'  ·  '+price(o.total)).join('\n'),'Ver pedidos',pub?'status':'pedidos')
 }
 if(k==='pago')return out('Puedes usar efectivo, tarjeta, Nequi, Llave Bre-B o PayPal. '+(pub?'Para Nequi y Bre-B, revisa el QR cuando la barra acepte tu pedido. Si no aparece, pídeselo al equipo.':'En Nueva venta selecciona el medio. Comprueba el ingreso en tu cuenta antes de confirmar el cobro.'),pub?'Mi pedido':'Nueva venta',pub?'cart':'sale');
 if(pub){
  if(k==='ruleta')return out(!d.shop.active||!d.shop.wheel?'La ruleta está en pausa.':d.used?'Ya usaste el premio de hoy.':(d.percent?'Tienes un '+d.percent+' % de descuento. ':'Gira una vez al día para ganar 5 %, 10 % o 15 %. ')+'Aplica al precio base de los granizados. Los adicionales se cobran completos.',d.shop.active&&d.shop.wheel?'Ver ruleta':'Ver granizados',d.shop.active&&d.shop.wheel?'wheel':'tab','Granizados');
  if(k==='carrito'){const t=ctx.totals;return out(t.n?'Tu pedido suma '+price(t.amount)+(t.rebate?' con un ahorro de '+price(t.rebate):'')+'.':'Tu carrito está vacío.','Mi pedido','cart')}
  if(k==='adicionales')return out(items.filter(x=>x.category==='Adicionales'&&(!cat||cat==='Adicionales'||norm(x.name).includes(norm(cat).slice(0,-1)))).map(lines).join('\n')||'Consulta los extras disponibles en Adicionales.','Ver adicionales','tab','Adicionales');
  if(k==='elegir'){
    const target=/sin alcohol/.test(q)?'Bebidas':cat||(group>1?'Peceras':'Granizados');
    const list=items.filter(p=>p.category===target&&available(p)&&(!budget||p.price<=budget)&&(!group||target!=='Peceras'||parseFloat((p.name.split(' · ')[1]||'').replace(',','.'))>=group)).sort((a,b)=>a.price-b.price);
    if(!list.length)return out('No encuentro una opción en '+target.toLowerCase()+' que cumpla eso. Prueba otro presupuesto o tamaño.','Revisar carta','tab',target);
    const p=list[0];
    return out((target==='Peceras'?'Para compartir te sugiero ':'Te sugiero ')+lines(p)+'.'+(budget?'\nQuedan '+price(budget-p.price)+' de tu presupuesto por una unidad.':'')+(target==='Granizados'?'\nTambién puedes elegir piña colada o mora azul y arándanos, según disponibilidad.':''),'Ver esta opción','details',p.id);
  }
 }
 if(!pub){
  if(k==='venta')return out('Abre Nueva venta, elige el producto, los adicionales y la cantidad. Verifica el pago y guarda una sola vez.','Nueva venta','sale');
  if(k==='fiar')return out('Si entregas un producto, en Nueva venta elige Fiado y escribe el nombre. La deuda se crea con la venta. Usa Agregar fiado solo para una deuda independiente.','Nueva venta','sale');
  if(k==='stock'&&menu.length)return out(menu.map(p=>p.name+'  ·  '+(p.free?'Siempre disponible':p.stock+' uds.')).join('\n'),boss?'Abrir inventario':'Nueva venta',boss?'inventario':'sale');
  if(k==='stock'&&!boss)return out('Dime qué producto buscas. El personal consulta los productos disponibles de la caja.','Nueva venta','sale');
 }
 if(boss){
   const end=d.day,dt=new Date(end+'T12:00Z');
   const range=q.includes('semana')?'week':q.includes('mes')?'month':q.includes('hoy')?'day':remote.period||'day';
   if(range==='week')dt.setUTCDate(dt.getUTCDate()-(dt.getUTCDay()+6)%7);
   if(range==='month')dt.setUTCDate(1);
   const start=dt.toISOString().slice(0,10),select=x=>x.day>=start&&x.day<=end;
   const date=x=>x.split('-').reverse().join('/');
   const period=(start===end?date(end):date(start)+' a '+date(end))+'\n';
   if(d.day!==d.today&&/hoy|esta semana|este mes/.test(q))return out('Estás en la fecha '+date(end)+'. Vuelve a hoy para consultar el período actual.','Ir a hoy','today');
   if(/ayer|anterior|pasad[oa]|otro dia|manana/.test(q))return out('Elige primero la fecha de corte en el calendario de caja. Luego pregunta por el día, la semana o el mes.','Abrir calendario','date');
   if(k==='ventas'){const t=d.totals.filter(select);return out(period+'Ventas por '+price(sum(t,x=>x.amount))+' en '+sum(t,x=>x.units)+' unidades. Incluye fiados.','Wallet · Informes','informes',range)}
   if(k==='gastos'||k==='personal'){const g=d.expenses.filter(select),pay=sum(g.filter(x=>x.category==='Personal'),x=>x.amount);return out(period+(k==='gastos'?'Gastos por '+price(sum(g,x=>x.amount))+'. ':'')+'Pagos de personal por '+price(pay)+'.','Abrir gastos','gastos',range)}
   if(k==='cartera')return out('Saldo vigente por cobrar en Wallet · '+price(sum(d.debts,x=>x.amount-x.paid))+'.','Abrir Wallet','cartera');
   if(k==='reponer'||k==='stock'){const low=d.products.filter(x=>!x.free&&x.stock<x.pack);return out(low.length?'Por reponer según el mínimo de caja\n'+low.slice(0,8).map(x=>x.name+' · '+x.stock+' uds.').join('\n'):'Ningún producto está por debajo del mínimo de caja.','Revisar inventario','inventario')}
   if(['top','bajo','quietos'].includes(k)){
    const all=d.products.map(p=>({...p,n:sum(d.movement.filter(x=>select(x)&&x.product===p.id),x=>x.units)})).filter(p=>k==='quietos'?!p.free&&p.stock>0&&!p.n:p.n>0).sort((a,b)=>k==='top'?b.n-a.n:a.n-b.n);
    return out(period+({top:'Más vendidos',bajo:'Menos vendidos con salidas',quietos:'En stock sin ventas'})[k]+'\n'+(all.slice(0,5).map(p=>p.name+' · '+(k==='quietos'?p.stock+' en stock':p.n+' uds.')).join('\n')||'Sin registros para este período.'),'Wallet · Informes','informes',range,k)
   }
 }
 if(k==='precio'||menu.length){
  if(!menu.length&&!/sabores|graniza|precios|carta/.test(q))return out('Dime el nombre de una bebida de la carta para consultar su precio.',pub?'Ver carta':'Nueva venta',pub?'menu':'sale');
  const list=menu.length?menu:items.filter(x=>x.category==='Granizados');
  const shown=list.filter(p=>!cat||p.category===cat||p.category==='Adicionales'&&norm(p.name).endsWith(norm(cat).slice(0,-1)));
  return out((shown.length?shown:list).slice(0,10).map(lines).join('\n')||'Prueba con el nombre de otra bebida.',pub?'Ver en la carta':'Nueva venta',pub?'tab':'sale',cat||list[0]?.category||'Granizados')
 }
 return out(intro[role]);
}
let openPanel;
function init(get,go){
 const root=document.createElement('dialog');
 root.id='dulceDialog';root.setAttribute('aria-label','Dulce · Asistente de IA');document.body.append(root);
 let working=false;
 function close(){root.close()}
 openPanel=()=>{
  if(root.open)return;
  const ctx=get(),role=ctx.role,cloud=!!ctx.d.cloudAI;
  root.innerHTML=`<div class="aiHeader">${tile('sparkle')}<div><strong>Dulce</strong><small>Asistente de IA · ${names[role]}</small></div><button type="button" aria-label="Cerrar asistente" class="aiClose">${svg('close',17)}</button></div>
   <div class="aiLog" aria-live="polite"></div><div class="suggestions"></div>
   <form class="aiForm"><input autocomplete="off" type="text" aria-label="Escribe tu pregunta" placeholder="Pregúntale a Dulce…" maxlength="280" required><button aria-label="Enviar pregunta">${svg('send',20)}</button></form>
   <div class="aiHint">${cloud?'IA de AWS activa · La consulta se envía a Bedrock.':'IA local · Consultas de '+names[role].toLowerCase()+'.'} Evita datos personales o claves.</div>`;
  const log=root.querySelector('.aiLog'),form=root.querySelector('form'),inp=form.querySelector('input'),sugs=root.querySelector('.suggestions');
  function write(text,mine=false){
   const el=document.createElement('div');el.className='bubble'+(mine?' mine':'');el.textContent=text;log.append(el);log.scrollTop=log.scrollHeight;return el
  }
  write(intro[role]);
  async function ask(text){
    if(working||!text.trim())return;
    working=true;inp.value='';form.querySelector('button').disabled=true;write(text,true);
    const waiting=write('Consultando…');let meta={};
    try{
      if(cloud&&ctx.query&&!/@|https?:|(?:\d[\s.-]*){7,}|clave|contrase|secreto|token|autenticador|password|c[eé]dula/i.test(text)){
        try{meta=await ctx.query(text)}catch{}
      }
      const now=get();if(!root.open||!log.isConnected||now.role!==role)return;
      const result=respond(text,now,meta);
      waiting.textContent=result.text;
      if(result.label){
        const a=document.createElement('button');a.type='button';if(result.action==='wheel'){a.innerHTML=svg('eye',22);a.title=a.ariaLabel=result.label;a.setAttribute('aria-label',result.label);a.className='eye5'}else a.textContent=result.label;
        a.onclick=()=>{close();go(result.action,result.id,result.rank)};waiting.append(a)
      }
      const cap=document.createElement('small');cap.textContent=meta.engine==='bedrock'?'Amazon Bedrock · Datos de la app':'IA local · Datos de la app';waiting.append(cap);
    }catch{waiting.textContent='Vuelve a abrir la consulta cuando carguen los datos.'}
    finally{log.scrollTop=log.scrollHeight;form.querySelector('button').disabled=false;working=false}
  }
  for(const s of quick[role]){const b=document.createElement('button');b.textContent=s;b.type='button';b.onclick=()=>ask(s);sugs.append(b)}
  root.querySelector('.aiClose').onclick=close;
  form.onsubmit=e=>{e.preventDefault();ask(inp.value)};
  root.showModal();
 };
// El asistente conserva su posición al cambiar de sección sin ocupar un sitio en la cápsula.
 const orb=document.createElement('button');
 orb.className='aiOrb';orb.type='button';orb.dataset.dulce='';
 orb.setAttribute('aria-label','Dulce · Asistente de IA');
 orb.title='Pregúntale a Dulce · Arrastra para mover';
 orb.innerHTML=svg('sparkle',28);
 document.body.append(orb);
 flotante(orb,'dulce-position',()=>openPanel());
}
// Cada control conserva su posición y sus gestos en su propia instancia.
function flotante(orb,key,abrir,radio=false){
 let origin,skip=0;
 const side=radio?'rightOrb':'leftOrb';
 const guardar=()=>{
  try{localStorage.setItem(key,JSON.stringify({y:parseFloat(orb.style.getPropertyValue('--alto'))/100,left:radio?!orb.classList.contains(side):orb.classList.contains(side)}))}catch{}
 };
 function place(y,left){
  const safe=Math.min(Math.max(.13,y),.82);
  orb.style.setProperty('--alto',safe*100+'%');
  orb.classList.toggle(side,radio?!left:left);
 }
 function separar(){
  if(!document.body.classList.contains('client5'))return;
  const otro=document.querySelector(radio?'.aiOrb':'.radioOrb');
  if(!otro||!orb.offsetWidth||!otro.offsetWidth)return;
  const a=orb.getBoundingClientRect(),b=otro.getBoundingClientRect();
  if(a.left<b.right+6&&b.left<a.right+6&&a.top<b.bottom+8&&b.top<a.bottom+8){
   // Solo corregir el que se está moviendo. El otro no recibe escrituras.
   orb.classList.toggle(side);
   if(!orb.style.getPropertyValue('--alto'))orb.style.setProperty('--alto',100*(a.top+a.height/2)/innerHeight+'%');
   guardar();
  }
 }
 try{const pos=JSON.parse(localStorage.getItem(key));if(pos&&Number.isFinite(pos.y)&&typeof pos.left==='boolean')place(pos.y,pos.left)}catch{}
 if(radio){
  window.addEventListener('resize',()=>requestAnimationFrame(separar));
 }
 orb.onpointerdown=e=>{
  if(e.button||!e.isPrimary)return;
  skip=0;
  origin=[e.clientX,e.clientY,e.pointerId];
  orb.setPointerCapture?.(e.pointerId);
 };
 orb.onpointermove=e=>{
  if(!origin||e.pointerId!==origin[2]||Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<7)return;
  orb.classList.add('dragging');
  place(e.clientY/innerHeight,e.clientX<innerWidth/2);
 };
 orb.onpointerup=orb.onpointercancel=orb.onlostpointercapture=e=>{
  if(!origin||origin[2]!==e.pointerId)return;
  if(orb.classList.contains('dragging')){
   skip=performance.now()+380;orb.classList.remove('dragging');
   separar();guardar();
  }
  origin=null;
 };
 orb.onclick=e=>{e.stopPropagation();if(e.detail&&performance.now()<skip)return;abrir()};
}
return {init,flotante,show:()=>openPanel?.(),tile,svg,glyph,respond,classify,cats,ico};
})();
