'use strict';
(()=>{
// La carta se abre exclusivamente desde el monograma, también al relanzar la app.
const entrada=document.getElementById('bienvenida');
let saliendo=false;
function volverAlInicio(){
 if(!entrada||saliendo)return;
 if(!entrada.hidden){window.motion?.intro();return}
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 window.RadioDN?.parar();
 document.body.classList.add('porton','portada');
 entrada.hidden=false;delete entrada.dataset.entrando;
 window.scrollTo(0,0);
 window.motion?.intro();
}
window.addEventListener('pageshow',ev=>{if(ev.persisted)volverAlInicio()});
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone||/; wv\)|iP(?:hone|ad|od)(?!.*Safari)/i.test(navigator.userAgent)){
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)volverAlInicio()});
}
try{if(window.launchQueue&&window.launchQueue.setConsumer)window.launchQueue.setConsumer(volverAlInicio)}catch{}
entrada?.querySelector('button.dn').addEventListener('click',()=>{
 if(saliendo||document.body.classList.contains('introducing'))return;
 saliendo=true;entrada.dataset.entrando='1';
 try{window.RadioDN?.entrar()}catch{}
 if(!network)refresh(true);
 const abrir=()=>{
  entrada.hidden=true;
  document.body.classList.remove('porton','portada');
  window.dispatchEvent(new Event('resize'));
  document.querySelector('header button')?.focus({preventScroll:true});
  saliendo=false;
 };
 if(!entrada.animate||matchMedia('(prefers-reduced-motion: reduce), (orientation: portrait)').matches||document.documentElement.classList.contains('ahorro'))return abrir();
 let fin=setTimeout(()=>{if(saliendo)abrir()},420);
 function listo(){clearTimeout(fin);if(saliendo)abrir()}
 try{entrada.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.09)'}],{duration:300,easing:'ease-in'}).finished.then(listo,listo)}catch{listo()}
});
const demoCatalog=null; // El empaquetador sustituye esta línea solo en la prueba local.
const demo=Array.isArray(demoCatalog), day=()=>new Date(Date.now()-18000000).toISOString().slice(0,10);
const $=s=>document.querySelector(s), sheet=$('#sheet');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>'$'+Number(x).toLocaleString('es-CO'),normalize=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),n=>n.toString(16).padStart(2,'0')).join('');
const categories=['Cervezas','Licores','Granizados','Peceras','Bebidas','Adicionales'], prizes=[5,10,15,5,10,15];
const key=(demo?'muestra-dulcinea':'carrito-dulcinea')+'-4';
const read=(s,k)=>{try{return JSON.parse(window[s].getItem(k))}catch{return null}};
const put=(s,k,v)=>{try{window[s].setItem(k,JSON.stringify(v))}catch{}};
const local=read('sessionStorage',key);
let state,category='Peceras',bag=local?.day===day()?local.bag:{},req=local?.req||token();
let cupon=local?.day===day()&&local?.cupon?.pase&&local.cupon.dia===day()?local.cupon:null,errores=0,proxima=0;
let busy=false,spinning=false,scene='',toast,network=true,pending=false,revision=0;
const save=()=>put('sessionStorage',key,{day:day(),bag,req,cupon});
const label=p=>p.name;
const button=(a,t,cl='btn',id='')=>`<button type="button" class="${cl}" data-a="${a}" data-id="${id}">${t}</button>`;
function notify(t){const n=$('#notice');n.textContent=t;n.hidden=false;clearTimeout(toast);toast=setTimeout(()=>n.hidden=true,3000)}
const live=()=>state.orders.find(o=>['Recibido','Preparando'].includes(o.status));
const pct=()=>!cupon&&state.shop.wheel&&!state.used?state.percent:0;
const find=id=>state.products.find(p=>p.id===Number(id));
const image=p=>/^\/carta\/foto\/\d+\/[a-f0-9]{64}$/.test(p.photo)?`<img alt="" src="${p.photo}">`:'';

const piece=p=>p.name.split(' · ')[0];
const suffix=p=>p.name.split(' · ').slice(1).join(' · ');
const parent=p=>({Granizado:'Granizados',Pecera:'Peceras'})[suffix(p)];
const beer=p=>p.category==='Cervezas'&&(demo||state.shop.michelada!==undefined);
const estilos={clasica:'Clásica',vaso:'En vaso',michelada:'Michelada'};
const extraCerveza=k=>k==='clasica'?0:k==='vaso'?500:k==='michelada'?state.shop.michelada:null;
const custom=p=>beer(p)||['Peceras','Granizados'].includes(p.category);
const net=p=>p.price-(p.category==='Granizados'?Math.round(p.price*pct()/100):0);
const variants=p=>p.category==='Granizados'?state.products.filter(x=>x.category===p.category&&piece(x)===piece(p)).sort((a,b)=>a.price-b.price):[p];
const extras=p=>state.products.filter(t=>t.category==='Adicionales'&&parent(t)===p.category);
const describe=id=>{const [linea,estilo]=String(id).split('#'),[base,...extra]=linea.split('-').map(Number);return {id:base,extra,estilo,qty:bag[id]}};
function totals(){
 let amount=0,rebate=0,n=0,unavailable=false;
 const merge=new Map(),groups=[];
 for(const [code,q] of Object.entries(bag)){
  const g=describe(code),b=find(g.id),opt=g.extra.map(find);
  if(!b||!b.available||opt.some(e=>!e||parent(e)!==b.category||!e.available)){unavailable=true;continue}
  const all=[b,...opt];
  const estilo=beer(b)?g.estilo||'clasica':undefined;
  const cargo=estilo?extraCerveza(estilo):0;
  if(cargo==null||(!estilo&&g.estilo)){unavailable=true;continue}
  const cost=all.reduce((t,p)=>t+net(p),cargo);
  groups.push({...g,code,estilo,name:b.name+(estilo?' · '+estilos[estilo]:''),extras:opt.map(piece),cost});
  n+=q;amount+=cost*q;
  for(const p of all){
   rebate+=(p.price-net(p))*q;
   if(!merge.has(p.id))merge.set(p.id,{id:p.id,qty:0,name:p.name,category:p.category,price:p.price,net:net(p)});
   const row=merge.get(p.id);row.qty+=q;if(row.qty>50)unavailable=true;
  }
 }
 const beneficio=cupon&&window.CuponesDN?.calcular(cupon,[...merge.values()]);
 if(beneficio){amount-=beneficio.ahorro;rebate+=beneficio.ahorro}
 return {amount,rebate,beneficio,n,rows:[...merge.values()],groups,unavailable};
}
function counter(id){return `<div class="quantity"><button data-a="minus" data-id="${esc(id)}" aria-label="Restar una unidad">${Dulce.svg('minus',16)}</button><b>${bag[id]||0}</b><button data-a="plus" data-id="${esc(id)}" aria-label="Sumar una unidad">${Dulce.svg('plus',16)}</button></div>`}
function wheel(){
 const palette=['#fa468a','#8c113c','#f8cf83','#d31458','#59152f','#f1ac5c'];
 return `<svg viewBox="0 0 312 312" aria-hidden="true"><circle cx="156" cy="156" r="153" fill="#60152c" stroke="#ffdca1" stroke-width="3"/><g transform="translate(156,156)">${prizes.map((pct,i)=>`<g transform="rotate(${i*60})"><path d="M0 0 -71.5 -123.842 A143 143 0 0 1 71.5 -123.842Z" fill="${palette[i]}" stroke="#ffe0a0" stroke-width="1.5"/><text x="0" y="-85" text-anchor="middle" fill="${i%3===2?'#601736':'#fff0da'}" font-size="25" font-weight="700">${pct}%</text><text x="0" y="-52" text-anchor="middle" font-size="16" fill="${i%3===2?'#841d3f':'#ffe4c0'}">✦</text></g>`).join('')}
 ${Array.from({length:36},(_,i)=>`<circle transform="rotate(${i*10})" cx="0" cy="-148" r="1.9" fill="#ffe6ad"/>`).join('')}
 <circle r="32" stroke="#f5c378" stroke-width="4" fill="#50132c"/><path d="M0-21 Q3-3 20 0 Q3 4 0 20 Q-4 4-20 0 Q-3-3 0-21" fill="#fff2dc"/></g></svg>`;
}

function updateCatalog(){
 const q=normalize($('#search input').value.trim());
 const all=state.products.filter(p=>q?normalize(p.name+' '+p.category).includes(q):p.category===category);
 $('#group').textContent=q?'Resultados':({Peceras:'Para compartir',Granizados:'Elige tu sabor',Adicionales:'Personaliza tu bebida',Bebidas:'Sin alcohol',Cervezas:'Cervezas',Licores:'Medias y botellas'})[category];
 $('#tabs').innerHTML=categories.map((t,i)=>`<button data-a="tab" data-id="${t}" aria-pressed="${!q&&t===category}">${Dulce.tile(Dulce.ico[i])}<span>${t}</span></button>`).join('');
 const seen=new Set(),summed=totals().rows;
 $('#catalog').innerHTML=all.map(p=>{
  let prefix='',note='',name=label(p);
  const isIce=p.category==='Granizados',opts=variants(p);
  if(isIce){
   if(seen.has(piece(p)))return '';seen.add(piece(p));
   if(!p.available)p=opts.find(v=>v.available)||p;
   name=piece(p);note=opts.map(v=>suffix(v)).filter(Boolean).join('  /  ');
   if(pct())note+=' · −'+pct()+' %';
  }else if(p.category==='Peceras'){name=piece(p);note=suffix(p)}
  else if(beer(p))note=state.shop.michelada==null?'Clásica o en vaso':'Clásica, en vaso o michelada';
  else if(p.category==='Adicionales'){
   const g=parent(p)||'Otros';
   if(!seen.has(g)&&!q)prefix=`<h3 class="extrasTitle">Para ${esc(g.toLowerCase())}</h3>`;
   seen.add(g);name=piece(p);note=q?'Para '+suffix(p).toLowerCase():'';
  }
  const count=summed.filter(l=>opts.some(o=>o.id===l.id)).reduce((t,x)=>t+x.qty,0);
  const operation=custom(p)||p.category==='Adicionales'?'details':'plus';
  const price=isIce&&opts.length>1?'<small>Desde</small>'+money(net(opts.find(v=>v.available)||opts[0])):money(net(p));
  return prefix+`<div class="line"><button class="info" data-a="details" data-id="${p.id}">${image(p)}<span>${esc(name)}${!p.available?'<small>Agotado</small>':note?'<small>'+esc(note)+'</small>':''}</span></button><strong>${price}</strong><button aria-label="Añadir ${esc(label(p))}" data-a="${operation}" data-id="${p.id}" class="add${count?' chosen':''}" ${p.available?'':'disabled'}>${count||Dulce.svg('plus',18)}</button></div>`;
 }).join('')||'<div class="item">No hay productos que coincidan.</div>';
}
function avisoRadio(t){
 const ficha=cupon;
 if(!ficha)return '';
 return `<div class="premioPedido"><b>Dulcinea Radio</b><div>${esc(ficha.titulo)}</div>${t.beneficio?'':'<small>Agrega el producto y la cantidad indicados. No se acumula con la ruleta.</small>'}${button('quitarCupon','Quitar promoción','btn ghost')}</div>`;
}
function cartBody(){
 const t=totals();
 if(!t.rows.length)return avisoRadio(t)+`<p class="sub">${t.unavailable?'Cambió la disponibilidad. Vacía el pedido y vuelve a elegir.':'Elige una bebida para empezar.'}</p>${t.unavailable?button('clear','Vaciar pedido','btn ghost'):''}`;
 return avisoRadio(t)+t.groups.map(l=>`<div class="item"><div class="between"><b>${esc(l.name)}</b>${counter(l.code)}</div>${l.extras.length?'<small class="extraNote">+ '+l.extras.map(esc).join(' · ')+'</small>':''}<div class="between"><small>${money(l.cost)} c/u</small><b>${money(l.cost*l.qty)}</b></div></div>`).join('')+
 (t.rebate?`<div class="between gold item"><span>Descuento incluido · ${t.beneficio?t.beneficio.premio.pct:pct()} %</span>−${money(t.rebate)}</div>`:'')+
 `<div class="between total"><span>Total</span><span>${money(t.amount)}</span></div>`+
 (t.unavailable?'<p class="warning">Revisa las cantidades o presentaciones disponibles.</p>':!network?'<p class="warning">Reconecta para confirmar precios.</p>':!state.shop.active?'<p class="sub">Por ahora puedes consultar la carta.</p>':live()?button('status','Ver pedido en curso'):button('checkout','Continuar'))+button('clear','Vaciar pedido','btn ghost');
}
function qr(o){
 const k=({'Nequi':'nequi','Llave Bre-B':'breb'})[o.payment];
 if(!k||o.status!=='Preparando')return '';
 return state.qr[k]?`<img class="scan" alt="QR de ${o.payment}" src="${esc(state.qr[k])}"><p>Verifica destinatario y monto en ${o.payment}. La barra confirma el ingreso.</p>`:'<p>Pide el QR oficial en la barra.</p>';
}
function orderCard(o){
 return `<div class="panel"><div class="between"><h2>Pedido #${o.id}</h2><span class="badge">${esc(o.status)}</span></div><p class="sub">${esc(o.pickup)} · ${esc(o.clock)} · ${esc(o.payment)}</p>${o.lines.map(l=>`<div class="item between"><span>${l.qty} × ${esc(label(l))}</span><b>${money(l.qty*l.price)}</b></div>`).join('')}${o.discount?`<div class="between item gold">Ahorraste ${money(o.discount)}</div>`:''}<div class="between total">Total <b>${money(o.total)}</b></div>${qr(o)}${o.status==='Recibido'?'<p class="sub">Espera la aceptación de la barra antes de pagar.</p>':''}</div>`;
}
function promo(mobile){
 if(!state.shop.wheel||!state.shop.active)return '';
 return `<button data-a="wheel" aria-label="Ver la ruleta · ${state.used?'Descuento usado':pct()?'Ganaste un '+pct()+' %':'Gira y gana'}" class="${mobile?'shortcut':'promo'}"><div><b>${state.used?'Descuento usado':pct()?'Ganaste un '+pct()+' %':'Gira y gana'}</b><span>${state.used?'Vuelve mañana':pct()?'Solo en granizados':'Hasta 15 % en granizados'}</span></div><em class="eye5" aria-hidden="true">${Dulce.svg('eye',22)}</em><div class="badgewheel">${wheel()}</div></button>`;
}
function dockClient(){
 const wheels=state.shop.active&&state.shop.wheel;
 const actions=[['menu','grid','Carta'],...(wheels?[['wheel','wheel','Ruleta']]:[]),['cart','bag','Mi pedido'],['status','history','Mis pedidos']];
 const root=$('#dockClient');
 if(root.dataset.mode===String(wheels))return;
 root.dataset.mode=String(wheels);
 root.innerHTML=`<div class="dock5" role="navigation" aria-label="Dulciclientes">${actions.map(([a,ico,n])=>`<button type="button" data-a="${a}" title="${n}" aria-label="${n}" ${a==='menu'?'aria-current="page"':''}>${Dulce.tile(ico)}</button>`).join('')}</div>`;
 const bar=root.firstElementChild,buttons=Array.from(bar.children);
 const focusOn=b=>bar.style.setProperty('--lens-x',b.offsetLeft+'px');
 function align(){bar.style.setProperty('--lens-w',buttons[0].offsetWidth+'px');focusOn(buttons[0])}
 align();window.addEventListener('resize',align,{signal:(root.dockAbort?.abort(),root.dockAbort=new AbortController()).signal});
 bar.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b)focusOn(b)});
 bar.addEventListener('pointerleave',align);
 bar.addEventListener('click',()=>setTimeout(align,320));
 let start=null,suppress=0;
 bar.addEventListener('click',e=>{if(e.isTrusted&&e.detail&&performance.now()<suppress){e.preventDefault();e.stopImmediatePropagation()}},{capture:true});
 bar.addEventListener('pointerdown',e=>{start=e.clientX});
 bar.addEventListener('pointermove',e=>{if(start===null)return;const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');if(buttons.includes(b))focusOn(b)});
 bar.addEventListener('pointercancel',()=>{start=null;align()});
 bar.addEventListener('pointerup',e=>{if(start!==null&&Math.abs(start-e.clientX)>10){const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');if(buttons.includes(b)){e.preventDefault();suppress=performance.now()+350;setTimeout(()=>b.click(),5)}}start=null});
}
function render(){
 dockClient();
 const t=totals(),order=live()||state.orders[0];
 $('#page').hidden=false;
 document.body.classList.toggle('practice',!!(demo||state.practice));
 $('#connection').textContent=network?(demo||state.practice?'Demo · Los pedidos son de prueba.':state.shop.active?'':'Pedidos en pausa · Puedes explorar la carta.'):'Sin conexión. Los pedidos están pausados.';
 $('#section').textContent=category;$('#hero').dataset.k=category;
 $('#heroNote').textContent=({Peceras:'3,5  /  5  /  8 vasos',Granizados:'10 oz  /  16 oz',Adicionales:'Para granizados y peceras',Cervezas:'Una bien fría',Licores:'Medias y botellas',Bebidas:'Para refrescarte'})[category];
  updateCatalog();
 $('#count').hidden=!t.n;$('#count').textContent=t.n;
 $('#promo').innerHTML=promo(false);
 $('#quick').innerHTML=promo(true)+(order?button('status','Pedido #'+order.id+' · '+esc(order.status),'btn ghost'):'');
 $('#basket').innerHTML=`<section class="panel"><h2>Mi pedido</h2>${cartBody()}</section>`;
 $('#status').innerHTML=(state.orders.slice(0,2).map(orderCard).join(''))+(order?button('status','Mis pedidos','btn ghost'):'');
 $('#floating').innerHTML=t.n?button('cart',`<span>Mi pedido · ${t.n}</span><b>${money(t.amount)}</b>`,'pay'):live()?button('status','Ver pedido #'+live().id+' · '+live().status,'pay'):'';
}
function show(s,title,body){
 scene=s;
 sheet.innerHTML=`<div class="headline"><h2 id="title">${esc(title)}</h2><button class="round" data-a="close" aria-label="Cerrar">×</button></div>${body}<p role="alert" class="warning"></p>`;
 if(!sheet.open){if(sheet.showModal)sheet.showModal();else sheet.setAttribute('open','')}
 sheet.scrollTop=0;
}
function close(){
 if(spinning||busy)return;
 if(sheet.close)sheet.close();else sheet.removeAttribute('open');scene='';
}
sheet.oncancel=e=>{if(spinning||busy)e.preventDefault()};
sheet.onclose=()=>{if(!sheet.open)scene=''};
function warn(t){if(sheet.open){$('.warning:last-child').textContent=t;sheet.scrollTop=sheet.scrollHeight}else notify(t)}
function status(){show('status','Mis pedidos',(state.orders.length?state.orders.map(orderCard).join(''):'<p>Aquí podrás seguir tus pedidos cuando los envíes a la barra.</p>')+button('reload','Actualizar estado','btn ghost'))}
function cart(){show('cart','Mi pedido',cartBody())}

let draft=null;
function details(id,initial){
 const p=find(id);if(!p)return;
 if(p.category==='Adicionales'){
   const choices=state.products.filter(v=>v.category===parent(p)&&v.available);
   return show('choose',piece(p),`<p>${money(p.price)} por ${esc(suffix(p).toLowerCase())}. Elige una bebida para agregarle este adicional.</p>${choices.map(v=>button('pair',esc(v.name)+' · '+money(net(v)),'btn ghost',v.id+'-'+p.id)).join('')||'<p>No hay bebidas disponibles.</p>'}`);
 }
 if(!custom(p))return show('details',label(p),`<div class="item between">${image(p)}<span>${esc(p.category)}</span><b>${money(p.price)}</b></div>${p.available?button('addOne','Añadir al pedido','btn',id):'<p>Agotado por ahora.</p>'}${bag[id]?button('cart','Ver mi pedido','btn ghost'):''}`);
 draft={id:p.id,estilo:beer(p)?'clasica':null,extra:initial?[+initial]:[],qty:1};compose();
}
function compose(){
 const p=find(draft.id),ice=p.category==='Granizados',opt=extras(p);
 if(beer(p)){
  if(extraCerveza(draft.estilo)==null)draft.estilo='clasica';
  const choices=Object.entries(estilos).map(([k,label])=>{
   const amount=extraCerveza(k),active=k===draft.estilo;
   return `<button type="button" class="option beerStyle" data-a="estilo" data-id="${k}" aria-pressed="${active}" ${amount==null?'disabled':''}>
    <i>${active?'✓':''}</i><b>${label}${amount?'<small>+'+money(amount)+' por unidad</small>':''}</b>
    <span>${amount==null?'Próximamente':money(p.price+amount)}</span></button>`;
  }).join('');
  show('custom',p.name,'<p class="sub">¿Cómo la prefieres?</p><div class="beerChoices">'+choices+'</div>'+
   `<div class="between qtyRow"><span>Cantidad</span><div class="quantity"><button data-a="less" aria-label="Restar una cerveza">${Dulce.svg('minus',16)}</button><b>${draft.qty}</b><button data-a="more" aria-label="Otra cerveza">${Dulce.svg('plus',16)}</button></div></div>`+
   (p.available?button('include','Añadir al pedido · '+money((p.price+extraCerveza(draft.estilo))*draft.qty)):'<p>Agotado por ahora.</p>'));
  return;
 }
 const cost=net(p)+draft.extra.reduce((a,i)=>a+find(i).price,0);
 const top=ice?`<div class="sizes">${variants(p).map(v=>`<button class="option" data-id="${v.id}" data-a="size" aria-pressed="${v.id===p.id}" ${v.available?'':'disabled'}><b>${esc(suffix(v)||piece(v))}</b><span>${v.available?money(net(v)):'Agotado'}</span></button>`).join('')}</div>`:`<div class="between"><span>Pecera · ${esc(suffix(p))}</span><b class="gold">${money(p.price)}</b></div>`;
 const addon=opt.map(v=>`<button type="button" class="between addon" data-a="toggle" data-id="${v.id}" aria-pressed="${draft.extra.includes(v.id)}" ${v.available?'':'disabled'}><i>${draft.extra.includes(v.id)?'✓':''}</i><span>${esc(piece(v))}</span><b>${v.available?'+'+money(v.price):'Agotado'}</b></button>`).join('');
 const topOffset=scene==='custom'?sheet.scrollTop:0;
 show('custom',piece(p),top+(ice&&pct()?`<p class="gold">Incluye ${pct()} % de descuento en el granizado.</p>`:'')+(addon?'<h3 class="extrasTitle">Adicionales por bebida</h3>'+addon:'')+
 `<div class="between qtyRow"><span>Cantidad</span><div class="quantity"><button data-a="less" aria-label="Quitar una bebida">${Dulce.svg('minus',16)}</button><b>${draft.qty}</b><button data-a="more" aria-label="Otra bebida">${Dulce.svg('plus',16)}</button></div></div>`+
 (p.available?button('include','Añadir al pedido · '+money(cost*draft.qty)):'<p>Agotado por ahora.</p>'));
 sheet.scrollTop=topOffset;
}
function checkout(){
 const t=totals();if(!t.n||!state.shop.active||!network||live()||t.unavailable)return cart();
 show('checkout','Confirmar pedido',`<div class="between total">${numLabel(t.n)} <b>${money(t.amount)}</b></div>
 <form id="order" data-total="${t.amount}">
 <label>Tu nombre o apodo<input name="alias" maxlength="40" placeholder="Ej. Dani" autocomplete="off" required></label>
 <label>Mesa o recogida en barra<input name="pickup" placeholder="Ej. Mesa 4" maxlength="40" required></label>
 <label>Cómo vas a pagar<select name="payment">${['Efectivo','Tarjeta','Nequi','Llave Bre-B','PayPal'].map(v=>'<option>'+v+'</option>').join('')}</select></label>
 <label class="check"><input name="age" value="1" type="checkbox" required>Confirmo que tengo 18 años o más.</label>
 <p class="sub">${demo?'Prueba local con datos ficticios. La barra no recibe este pedido.':state.practice?'Solo para práctica en este equipo. Usa un alias ficticio.':'El pedido está sujeto a disponibilidad. Elige Nequi o Bre-B para ver el QR cuando la barra lo acepte, si está configurado.'}</p>
 <button class="btn" type="submit">${demo?'Simular pedido':state.practice?'Enviar a caja de prueba':'Enviar pedido'}</button></form>${button('cart','Volver al pedido','btn ghost')}`);
}
const numLabel=n=>n+' producto'+(n===1?'':'s');
function vip(){
 const listo=/^[1-9]\d{7,14}$/.test(state.shop.vip);
 show('vip','Reserva VIP',`<p>Elige cuándo quieres venir y cuántas personas te acompañan.</p>
 <form id="reserva"><label>Fecha<input type="date" name="fecha" required min="${day()}"></label>
 <div class="duoVip"><label>Hora en Colombia<input name="hora" type="time" required></label>
 <label>Personas<input type="number" name="personas" value="2" required min="1" max="999" inputmode="numeric"></label></div>
 <small>${listo||demo?'Dulcinea debe confirmar la disponibilidad por WhatsApp.':'Pronto podrás reservar por WhatsApp. Mientras tanto, consulta en la barra.'}</small>
 <button class="btn" type="submit" ${listo||demo?'':'disabled'}>${demo?'Vista previa del mensaje':'Abrir WhatsApp'}</button></form>`);
}
function roulette(){
 if(cupon)return show('cart','Dulcinea Radio','<p>Quita el beneficio de Radio para usar la ruleta.</p>'+avisoRadio(totals()));
 const already=state.percent;
 show('wheel','Ruleta Dulcinea',`<div id="wheelWrap">${wheel()}</div><div class="center" id="win">${already?reward():'<b>5 %, 10 % o 15 %</b><p>Un giro gratis al día en este navegador. Solo en granizados. Se usa en un pedido y vence hoy a medianoche en Colombia.</p>'+button('spin','Girar gratis')}</div>`);
 if(already)$('#wheelWrap svg').style.transform='rotate('+(-60*prizes.indexOf(already))+'deg)';
}
function reward(){return state.used?'<p>Ya usaste tu descuento de hoy. ¡Vuelve mañana!</p>':`<b>¡Ganaste un ${pct()} %!</b><p>Aplica al precio base de los granizados. Los adicionales se cobran completos.</p>${button('tab','Elegir granizados','btn','Granizados')}`}
function about(){
 let saved='';
 try{saved=localStorage.getItem('dulCartaHost')||'https://dulciclientes.amplify.app/'}catch{}
 show('about','Dulciclientes',`<img class="bigCat" src="/assets/perfil.png" alt=""><p>${demo?'Estás en la demo. Los pedidos y los premios se simulan en este dispositivo. Para usar la carta real, pide el enlace del negocio.':'Elige tus productos y envía tu pedido a la barra. Abre Mis pedidos para seguir su estado.'}</p>
 ${demo?'<form id="connect"><label>Enlace HTTPS del negocio<input name="url" type="url" value="'+esc(saved)+'" placeholder="https://dulciclientes.amplify.app/" required></label><button class="btn" type="submit">Abrir carta conectada</button></form>':'<p>Para instalar la carta, usa la opción de añadir a la pantalla de inicio de tu navegador.</p>'}
 <p class="sub">La ruleta está sujeta a disponibilidad. El premio queda reservado al enviar el pedido y se libera si la barra cancela ese mismo día. El comercio valida el pago y la edad en la entrega.</p><p class="gold">@dulcinea.dnd</p><firma-dn></firma-dn>`);
}
function mock(op,fields){
 let d=read('localStorage',key+'-spin');
 if(!d||d.today!==day())d={today:day(),percent:0,used:false,orders:[]};
 if(op==='giro'&&!d.percent)d.percent=[5,10,15][Math.floor(Math.random()*3)];
 if(op==='pedido'){
  const t=totals();
  if(t.beneficio)d.radio={usado:true,agotados:[cupon.id]};else if(t.rebate)d.used=true;
  d.orders=[{id:1+(d.orders[0]?.id||0),day:d.today,status:'Simulado',payment:fields.payment,pickup:'Prueba local',clock:new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}),total:t.amount,discount:t.rebate,lines:t.groups.map(l=>({name:l.name,price:l.cost,qty:l.qty}))},...d.orders].slice(0,6);
 }
 put('localStorage',key+'-spin',d);
 return {...d,shop:{active:true,wheel:true,radio:true},products:demoCatalog,qr:{}};
}
async function call(op='datos',fields){
 try{return await unaVez(op,fields)}
 catch(e){
  if(fields||navigator.onLine===false||!['TypeError','AbortError','SyntaxError','Temporal'].includes(e.name))throw e;
  await new Promise(r=>setTimeout(r,350+Math.random()*450));
  return unaVez(op,fields);
 }
}
async function unaVez(op,fields){
 if(demo)return mock(op,fields);
 const con=new AbortController(),timer=setTimeout(()=>con.abort(),fields?16000:9000);
 try{
  const res=await fetch('/carta/'+op,{method:fields?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:{'X-Carta':'1'},signal:con.signal,body:fields?new URLSearchParams(fields):undefined});
  if(!fields&&[502,503,504].includes(res.status))throw Object.assign(Error('Reintentando'),{name:'Temporal'});
  const d=await res.json();
  if(!res.ok)throw Error(d.error||'Revisa tu pedido.');
  return d;
 }finally{clearTimeout(timer)}
}
async function refresh(force=false){
 if(pending||busy||spinning||(!force&&Date.now()<proxima)||sheet.open&&scene!=='status'&&!force)return;
 pending=true;const seq=revision;
 try{
  const d=await call();
  if(seq!==revision||busy||sheet.open&&scene!=='status')return;
  const changed=!state||!network||JSON.stringify(state)!==JSON.stringify(d);
  if(cupon&&(!d.shop.radio||d.radio?.usado||d.radio?.agotados?.includes(cupon.id)||cupon.dia!==d.today)){
   cupon=null;req=token();save();notify('La promoción ya no está disponible. Revisa el total.');
  }
  if(state?.today&&state.today!==d.today)window.RadioDN?.nuevoDia();
  state=d;network=true;errores=0;proxima=0;
  if(changed||force){render();if(scene==='status'&&sheet.open)status()}
 }catch(e){
  network=false;proxima=Date.now()+Math.min(60000,4000*2**(++errores));
  if(state)render();else $('#connection').innerHTML='No pudimos conectar con la barra. <button data-a="reload">Reintentar</button>';
 }finally{pending=false}
}
async function spin(){
 if(state.percent||busy||spinning||!network)return;
 spinning=true;revision++;$('#win button').disabled=true;
 try{
   state=await call('giro',{attempt:token()});
   const angle=1800-60*(prizes.indexOf(state.percent)+(Math.random()<.5?0:3));
   $('#wheelWrap svg').style.transform='rotate('+angle+'deg)';
   await new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion:reduce)').matches?50:3150));
   $('#win').innerHTML=reward();render();
 }catch(e){warn(e.message);if($('#win button'))$('#win button').disabled=false}
 finally{spinning=false}
}
function adjust(id,delta){
 if(delta>0&&!find(describe(id).id)?.available)return;
 const next=(bag[id]||0)+delta;
 if(next>50)return warn('Hasta 50 unidades por referencia.');
 const before=bag[id];
 if(next<=0)delete bag[id];else bag[id]=next;
 if(delta>0&&totals().unavailable){if(before)bag[id]=before;else delete bag[id];warn('Revisa la disponibilidad o el límite de 50 por producto.');return false}
 req=token();save();render();if(scene==='cart')cart();return true;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||busy||spinning)return;
 const {a,id}=b.dataset;
 if(a==='about')return about();
 if(a==='close')return close();
 if(a==='reload')return refresh(true);
 if(!state)return;
 switch(a){
 case 'vip':vip();break;
 case 'menu':browse5(category);break;
 case 'search':$('#search').hidden=false;$('#search input').focus();break;
 case 'closeSearch':$('#search input').value='';$('#search').hidden=true;updateCatalog();break;
 case 'tab':close();category=id;$('#search input').value='';$('#search').hidden=true;render();window.scrollTo(0,0);break;
 case 'plus':case 'minus':adjust(id,a==='plus'?1:-1);break;

 case 'addOne':if(adjust(id,1)){close();notify('Añadido a tu pedido')}break;
 case 'pair':details(...id.split('-'));break;
 case 'estilo':if(extraCerveza(id)!=null){draft.estilo=id;compose()}break;
 case 'size':draft.id=+id;compose();break;
 case 'toggle':draft.extra=draft.extra.includes(+id)?draft.extra.filter(i=>i!==+id):[...draft.extra,+id].sort((a,b)=>a-b);compose();break;
 case 'less':case 'more':draft.qty=Math.min(50,Math.max(1,draft.qty+(a==='more'?1:-1)));compose();break;
 case 'include':if(adjust(draft.estilo?draft.id+'#'+draft.estilo:[draft.id,...draft.extra].join('-'),draft.qty)){close();notify('Añadido a tu pedido')}break;
 case 'details':details(id);break;
 case 'quitarCupon':cupon=null;req=token();save();render();if(scene==='cart')cart();break;
 case 'cart':cart();break;
 case 'clear':bag={};req=token();save();close();render();break;
 case 'checkout':checkout();break;
 case 'wheel':roulette();break;
 case 'spin':spin();break;
 case 'status':status();break;
 }
});
$('#search input').oninput=updateCatalog;
sheet.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;
 const f=e.target,fields=Object.fromEntries(new FormData(f));
 if(f.id==='reserva'){
  const {fecha,hora,personas}=fields;
  if(!(Date.parse(fecha+'T'+hora+':00-05:00')>Date.now()))return warn('Elige una fecha y una hora futuras.');
  const texto=`¡Hola, Dulcinea! Quisiera reservar el VIP el ${fecha.split('-').reverse().join('/')} a las ${hora} para ${personas} ${personas==='1'?'persona':'personas'}. ¿Hay disponibilidad?`;
  if(demo)return show('vip','Mensaje de prueba',`<p>${esc(texto)}</p><small>Simulación sin envío.</small>`);
  if(!/^[1-9]\d{7,14}$/.test(state.shop.vip))return warn('Las reservas por WhatsApp todavía no están disponibles.');
  location.assign('https://wa.me/'+state.shop.vip+'?text='+encodeURIComponent(texto));
  return;
 }
 if(f.id==='connect'){
  try{const dest=new URL(fields.url);if(dest.protocol!=='https:'||dest.username||dest.password||!['/','/carta','/carta/'].includes(dest.pathname)||dest.search||dest.hash)throw Error();try{localStorage.setItem('dulCartaHost',dest.origin+'/carta/')}catch{}location.assign(dest.origin+'/carta/')}catch{warn('Escribe el enlace HTTPS de la carta de Dulcinea.')}
  return;
 }
 const t=totals();if(t.unavailable||!t.rows.length||+f.dataset.total!==t.amount)return cart();
 busy=true;revision++;const btn=f.querySelector('button[type=submit]');btn.disabled=true;
 try{
  state=await call('pedido',{...fields,radio:t.beneficio?cupon.id:'',pase:t.beneficio?cupon.pase:'',request:req,groups:JSON.stringify(t.groups.map(({id,qty,extra,estilo})=>({id,qty,extra,estilo}))),cart:JSON.stringify(t.rows.map(({id,qty,price})=>({id,qty,price}))),total:t.amount});
  cupon=null;req=token();bag={};save();network=true;render();status();
 }catch(e){
   warn(e.name==='AbortError'||e.name==='TypeError'?'No hubo respuesta. Cierra y revisa Mis pedidos antes de volver a enviar.':e.message);
 }finally{busy=false;btn.disabled=false}
});
function browse5(id){
 close();category=categories.includes(id)?id:category;$('#search input').value='';$('#search').hidden=true;render();window.scrollTo(0,0)
}
Dulce.init(()=>({role:'cliente',d:state||{products:[],shop:{},orders:[]},totals:state?totals():{amount:0},query:question=>call('asistente',{question})}),(a,id)=>{
 if(a==='tab'||a==='menu')browse5(id);
 if(a==='details')details(id);
 if(a==='status')status();
 if(a==='cart')cart();
 if(a==='wheel'&&state.shop.active&&state.shop.wheel)roulette();
});
try{window.RadioDN?.init(()=>network?state:null,ficha=>{
 if(!ficha||!network||!state?.shop.active||ficha.dia!==state.today||!state.shop.radio||state.radio?.usado||state.radio?.agotados?.includes(ficha.id))return false;
 const producto=state.products.find(p=>p.available&&window.CuponesDN.calcular(ficha,[{...p,qty:ficha.uds}]));
 if(!producto)return false;
 cupon=ficha;req=token();save();browse5(producto.category);notify('Promoción elegida · '+ficha.titulo);return true;
},async (tema,signal)=>{
 if(demo)return {tema,ficha:null};
 const r=await fetch('/carta/reverso',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'X-Carta':'1'},body:new URLSearchParams({tema}),signal});
 if(!r.ok)throw Error('Sin respuesta');
 return r.json();
})}catch{console.warn('Radio no disponible')}
if(!demo&&'serviceWorker'  in navigator)navigator.serviceWorker.register('/carta/sw.js',{scope:'/carta/'}).catch(()=>{});
if(!demo){setInterval(()=>{if(!document.hidden&&entrada.hidden)refresh()},10000);window.addEventListener('online',()=>refresh(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden&&entrada.hidden)refresh(true)})}
const inicio=refresh(true);
window.MusicaDN?.init(async (op,fields)=>{
 await inicio;
 if(demo)throw Error('Abre Dulciclientes en línea para enviar tu lista.');
 return call(op,fields);
});
})();
