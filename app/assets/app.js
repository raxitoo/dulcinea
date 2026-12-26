
'use strict';
(() => {
const $ = (selector,el=document) => el.querySelector(selector);
const app=$('#app'), modal=$('#modal'), loader=$('#loading'), toast=$('#toast');
// Mantiene operativos los formularios en motores que aún no tienen dialog.
if(typeof modal.showModal!=='function'){
  modal.showModal=()=>{modal.setAttribute('open','');modal.open=true;modal.classList.add('dialog-fallback')};
  modal.close=()=>{modal.removeAttribute('open');modal.open=false;modal.classList.remove('dialog-fallback');modal.dispatchEvent(new Event('close'))};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.open&&!submitting)modal.close()});
}

const paths={
  cart:'M2 3h3l3 13h11l3-10H6m4 14a1 1 0 1 1-2 0 1 1 0 0 1 2 0m10 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  down:'m6 9 6 6 6-6',
  trash:'M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  grid:'M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm11 0h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Zm11 0h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z',
  sales:'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21ZM9 7h6m-6 4h6m-6 4h3',
  box:'m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5m-9 5L3 7m9 5v10M7.5 4.5l9 5v4.2',
  wallet:'M20 9V7.5A1.5 1.5 0 0 0 18.5 6H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h13.5a1.5 1.5 0 0 0 1.5-1.5V16M3 9V6.5a2 2 0 0 1 1.5-2L16 2v4m5 4h-5a3 3 0 0 0 0 6h5Zm-4.5 3h.1',
  card:'M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM2 9h20M6 15h4',
  bell:'M18.5 10a6.5 6.5 0 1 0-13 0c0 5-2.5 5-2.5 7h18c0-2-2.5-2-2.5-7ZM10 20a2.5 2.5 0 0 0 4 0M12 2v1.5',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4m8-4v4M8 14h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2',
  plus:'M12 4v16M4 12h16',minus:'M5 12h14',close:'M6 6l12 12M6 18 18 6',
  coin:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM15 8.5c-.6-1-5.6-1.6-5.6 1.3 0 3.1 5.5 1.1 5.5 4.5 0 2.7-4.5 2.4-5.9 1.3M12 6v1.7m0 8.7V18',
  bag:'M5 7h14l1.6 12a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2ZM8 10V7a4 4 0 0 1 8 0v3',
  bars:'M5 20v-6m7 6V4m7 16V9',line:'M3 3v18h18M6 14l5-6 4 4 6-8',
  wave:'M4 9q2 3 0 6m4-9q4 6 0 12m4-15q6 9 0 18m4-20q7.5 11 0 22',
  hide:'M3 3l18 18M9.5 5.5a10 10 0 0 1 2.5-.3c5 0 9 5 10 6.8-.4.9-1.6 2.4-3.2 3.8M6 6.8A18 18 0 0 0 2 12c1 2 5 6.8 10 6.8 2.2 0 3.6-.6 5-1.6M10 10a3 3 0 0 0 4 4',
  eye:'M2 12S5.7 5 12 5s10 7 10 7-3.7 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
  edit:'m15 5 4 4m-16 12 5-1 13-13a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16Z',
  check:'m4 12 5 5L20 6',more:'M5 11.5v1m7-1v1m7-1v1',
  user:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM3 21a9 6 0 0 1 18 0',
  exit:'M12 2v10M6 5a9 9 0 1 0 12 0',
  refresh:'M4.2 9.6a8.2 8.2 0 1 1 0 4.8M8 12l2.5 2.5L16 9',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.4',
  cake:'M4 20h16V10L4 15Zm0-5v-3l12-8c2 0 4 2 4 6M4 17.5l16-3M10 8c-4-2 0-6 2-3l.5 1',
  cookie:'M20.8 10.3A9 9 0 1 1 13.7 3a4 4 0 0 0 4.5 4.6 3 3 0 0 0 2.6 2.7ZM8 10h.5m3 3h.5m3 3h.5M8 15h.5',
  berry:'M12 6c9 0 10 4 6 10-5 8-7 8-12 0C2 10 3 6 12 6Zm0 0Q9 6 7 2m5 4q3-1 5-4m-5 4V2M8 11h.2m7.6 0h.2m-4 1h.2m-.2 4h.2',
  pie:'M12 3a9 9 0 1 0 9 9h-9Zm4-1v6h6a7 7 0 0 0-6-6Z',
  lock:'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm2 0V7a4 4 0 1 1 8 0v3'
};
function icon(name,size=20) {
  const fresh=Dulce.glyph(name,size);if(fresh)return fresh;
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='more'?3.3:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
const num=n=>fmt.format(n);
const money=n=>'$'+num(n);
const pc=n=>n.toLocaleString('es-CO',{maximumFractionDigits:1})+'%';
const months=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const week=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const short=day=>Number(day.slice(8))+' '+months[Number(day.slice(5,7))-1];
const dateText=day=>short(day)+' '+day.slice(0,4);
const dateLabel=day=>week[D.parse(day).getUTCDay()]+' '+Number(day.slice(8));
const sizeClass=v=>String(v).length>14?'shrink2':String(v).length>10?'shrink':'';
const avg=row=>row.entries?Math.round(row.amount/row.entries):0;
const choices=[['resumen','grid','Resumen'],['ventas','sales','Ventas'],['inventario','box','Inventario'],['cartera','wallet','Wallet'],['card','card','DULCICARD']];
const periodNames={day:'Día',week:'Semana',month:'Mes'};
const palette=['#ff438c','#f7c469','#ffa091','#b46995','#f7eada'];
const view={rank:'top',page:'resumen',period:'month',range:7,style:'line',visible:true,query:'',filter:'all',limit:20};
let data, chartState, toastTimer, inFlight=0, submitting=false;

function tramoCaja(day,datos=data){
  const limite=(marca,dia)=>marca?short(marca.fecha)+' · '+esc(marca.clock):short(dia)+' · '+datos.corte;
  const apertura=datos.cierres?.[D.shift(day,-1)]||(day===datos.day&&datos.aperturaManual);
  const cierre=datos.cierres?.[day]||(day===datos.day&&datos.cierre);
  return limite(apertura,day)+' → '+limite(cierre,D.shift(day,1));
}
const fechaMovimiento=r=>dateText(r.fechaReal||r.day)+(r.clock?' · '+esc(r.clock):'')+(r.fechaReal?' · Caja del '+short(r.day):'');
function indicadorCaja(){
  if(!data.corte||['inventario','cartera','fieles'].includes(view.page))return '';
  const dia=data.day;
  return `<div class="jornada"><b>${data.cierre?'Caja cerrada':dia===data.today?'Caja actual':'Caja consultada'}</b><span>${tramoCaja(dia)}</span></div>`;
}
const dayTotal=()=>D.trend(data,1)[0];
const balance=()=>data.debts.reduce((n,d)=>n+d.amount-d.paid,0);
const stockAlerts=()=>data.products.filter(p=>!p.free&&p.stock<p.pack);
function titleIcon(iconName,theme='pink'){if(Dulce.glyph(iconName))return Dulce.tile(iconName);return `<span class="symbol ${theme}">${icon(iconName,19)}</span>`}
function productIcon(name) {
  const file=data.products.find(r=>r.name===name)?.photo;
  if(file&&/^foto\/\d+\/[0-9a-f]{64}$/.test(file))return '<img class="drink" alt="" src="/'+file+'">';
  if(caja.demo&&file&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(file))return '<img class="drink" alt="" src="'+file+'">';
  if(file&&/^\d+\.(jpg|png)$/.test(file))return '<img class="drink" alt="" src="assets/'+file+'">';
  const cat=data.products.find(p=>p.name===name)?.category;
  if(cat&&Dulce.cats.includes(cat))return Dulce.tile(Dulce.ico[Dulce.cats.indexOf(cat)]);
  if(/fresa|mora|fruta/i.test(name))return titleIcon('berry');
  if(/galleta|cookie|alfajor/i.test(name))return titleIcon('cookie','gold');
  if(/torta|cheese|brownie|pastel/i.test(name))return titleIcon('cake',/brownie/i.test(name)?'peach':'gold');
  return titleIcon('box','cream');
}
function action(id,text,ico='',cls='subtle',attrs='') {
  return `<button type="button" class="${cls}" data-act="${id}" ${attrs}>${ico?icon(ico,19):''}${text}</button>`;
}
function tool(id,ico,label,attrs='',cls='tool'){
  return action(id,'',ico,cls,`title="${label}" aria-label="${label}" ${attrs}`);
}
function select(label,field,items,current) {
  return `<span class="select"><select aria-label="${label}" data-choice="${field}">${items.map(([value,text])=>`<option value="${value}" ${String(value)===String(current)?'selected':''}>${esc(text)}</option>`).join('')}</select></span>`;
}
function nav(){
  return `<header><div class="wrap top">
   <button class="brand" data-page="${data.admin?'resumen':'caja'}">${data.admin?`<img src="assets/adminea.png" alt="Adminea">`:`<img src="assets/dulcipersonal.png" alt="Dulcipersonal">`}</button>

   <nav class="dock5" aria-label="Secciones">${(data.admin?choices:[['caja','sales','Caja'],['pedidos','bag','Pedidos']]).map(([key,ico,text])=>`<button type="button" data-page="${key}" title="${esc(text)}" aria-label="${esc(text)}" ${((data.admin&&['gastos','informes','fieles'].includes(view.page)?'cartera':data.admin&&view.page==='pedidos'?'resumen':view.page)===key)?'aria-current="page"':''}>${Dulce.tile(ico)}</button>`).join('')}</nav>
   <div class="end group">
    ${caja.demo?'<button data-act="demo" class="demo">Demo</button>':data.practice?'<span class="demo">Prueba</span>':''}
    ${data.admin?tool('alerts','bell','Alertas de inventario','','tool circle bell '+(stockAlerts().length?'notify':'')):''}
    <button data-act="profile" aria-label="Mi cuenta" title="Mi cuenta" class="avatar"><img src="assets/perfil.png" alt=""></button>
   </div>
  </div></header>`;
}
function pageHead() {
  const name={resumen:'Inicio',inventario:'Inventario',ventas:'Ventas',cartera:'Wallet',fieles:'Wallet',gastos:'Wallet',informes:'Wallet',pedidos:'Pedidos',card:'DULCICARD',caja:'Registro de caja'}[view.page];
  const dateButton=`<button type="button" class="subtle choose-day" data-act="date">${icon('calendar',18)}${!data.corte&&data.day===data.today?'Hoy, ':''}${dateText(data.day)}</button>`;
  const main=view.page==='fieles'?action('fiel','Registrar','plus','primary'):view.page==='pedidos'?(data.admin?action('shop','Dulciclientes','bag','primary'):''):view.page==='gastos'?action('newExpense','Registrar gasto','plus','primary'):view.page==='inventario'?action('product','Agregar producto','plus','primary'):view.page==='cartera'?action('debt','Agregar fiado','plus','primary'):action('sale','Nueva venta','plus','primary');
  document.title=data.admin?'Adminea':'Dulcipersonal';
  return `<div class="page-head"><h1>${Dulce.tile(({resumen:'grid',inventario:'box',ventas:'sales',cartera:'wallet',fieles:'user',gastos:'coin',informes:'bars',pedidos:'bag',card:'card',caja:'sales'})[view.page])}<span>${name}</span></h1><div class="group">${(['inventario','cartera','fieles','caja'].includes(view.page)||!data.admin)?'':dateButton}${['caja','informes'].includes(view.page)?'':main}</div></div>`;
}
function smooth(pts) {
  if(!pts.length)return '';
  let path=`M${pts[0][0]},${pts[0][1]}`;
  for(let i=1;i<pts.length;i++) {
    const a=pts[i-1],b=pts[i],prev=pts[i-2]||a,next=pts[i+1]||b;
    const d=(b[0]-a[0])/3;
    const slope=(x,y)=>x*y<=0?0:2*x*y/(x+y);
    const da=i===1?(b[1]-a[1]):slope(a[1]-prev[1],b[1]-a[1]);
    const db=i===pts.length-1?(b[1]-a[1]):slope(b[1]-a[1],next[1]-b[1]);
    path+=` C${a[0]+d},${a[1]+da/3} ${b[0]-d},${b[1]-db/3} ${b[0]},${b[1]}`;
  }
  return path;
}
function spark(values,id) {
  const lo=Math.min(...values),hi=Math.max(...values);
  const line=smooth(values.map((n,i)=>[100*i/(values.length-1),30-26*(n-lo)/(hi-lo||1)]));
  return `<svg class="spark" aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none">
    <defs><linearGradient id="s${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".35"/><stop stop-color="currentColor" offset="1" stop-opacity="0"/></linearGradient></defs>
    <path d="${line} L100 40H0Z" fill="url(#s${id})"/><path d="${line}" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" fill="none" stroke-linecap="round"/></svg>`;
}
function stats(){
  const rows=D.trend(data,10);
  const series=[
    [data.day===data.today?'Ventas de hoy':'Ventas del día','coin','pink',r=>r.amount,money],
    ['Unidades vendidas','bag','gold',r=>r.units,num],
    ['Venta promedio','sales','peach',avg,money]
  ];
  return `<div class="stats">${series.map(([label,ico,tone,project,format],i)=>{
    const values=rows.map(project), value=values[values.length-1],prev=values[values.length-2];
    const diff=prev?(value/prev-1)*100:0;
    const cmp=data.day===data.today?'vs. ayer':'vs. '+short(rows[rows.length-2].day);
    return `<section class="panel stat ${tone}">
      <div class="stat-top">${titleIcon(ico,tone)}<span>${label}</span></div>
      <strong class="figure ${sizeClass(format(value))}">${format(value)}</strong>
      <div class="change">${prev?`<span class="delta ${diff<0?'negative':''}">${diff<0?'−':diff>0?'+':''}${pc(Math.abs(diff))}</span><span>${cmp}</span>`:`<span>${value?'Sin base anterior':'Sin ventas'}</span>`}</div>
      ${spark(values,i)}
    </section>`;
  }).join('')}</div>`;
}


function smallNumber(v){
  if(!v)return '$0';
  const [factor,suffix]=v>=1e9?[1e9,' mil M']:v>=1e6?[1e6,' M']:v>=1e3?[1e3,' mil']:[1,''];
  return '$'+(v/factor).toLocaleString('es-CO',{maximumFractionDigits:2})+suffix;
}
function chartBox(rows,{compare=false,title='Evolución de ventas',hint=''}={}){
  chartState={rows,compare,title,focus:null};
  return `<section class="panel chart-box">
   <div class="chart-head"><h2>${title}</h2><div class="group controls">
   ${compare?select('Rango de la gráfica','range',[[7,'Últimos 7 días'],[14,'Últimos 14 días'],[30,'Últimos 30 días']],view.range):''}
   <div class="switch">${['line','bars'].map(k=>tool(k,k,k==='line'?'Gráfica de líneas':'Gráfica de barras',`aria-pressed="${k===view.style}"`)).join('')}</div></div></div>
   <div class="chart-key">${compare?'<span><i class="swatch pink"></i>Periodo actual</span><span><i class="swatch gold"></i>Periodo anterior</span>':`<span><i class="swatch pink"></i>${hint}</span>`}</div>
   <div class="plot" aria-label="${title}. Usa las teclas de dirección para consultar cada valor." tabindex="0" role="group"></div>
   <div id="detail" class="sr" aria-live="polite"></div>
   </section>`;
}
function graph() {
  const plot=$('.plot');
  if(!plot||!chartState||!plot.clientWidth)return;
  const {rows,compare}=chartState;
  const w=plot.clientWidth,h=plot.clientHeight;
  const maxValue=Math.max(0,...rows.map(r=>Math.max(r.amount,r.previous||0)));
  const raw=(maxValue||400000)/4;
  const order=10**Math.floor(Math.log10(raw));
  const step=order*([1,1.25,1.5,2,2.5,3,3.5,4,5,6,7,8,9,10].find(n=>n>=raw/order)||10);
  const left=smallNumber(4*step).length*(w<460?6.5:7.2)+13,right=w-22;
  const base=h-33,high=18,space=right-left;
  const bars=view.style==='bars'||rows.length===1;
  const dx=space/Math.max(1,rows.length-(bars?0:1));
  const x=i=>left+dx*(i+(bars?.5:0));
  const y=v=>base-v/(step*4)*(base-high);
  Object.assign(chartState,{x,y,left,right,dx,base,high,w,h,bars});
  const grad=(id,start,color)=>`<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${color}" stop-opacity="${start}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
  let svg=`<defs>${grad('pinkfill',.36,'#ff2f81')}${grad('honeyfill',.18,'#ffb844')}
   <linearGradient id="berry"><stop stop-color="#fb317a"/><stop offset=".48" stop-color="#ff6fa4"/><stop offset="1" stop-color="#ff2782"/></linearGradient>
   <linearGradient id="pinkbar" x2="0" y2="1"><stop stop-color="#ff70a8"/><stop offset="1" stop-color="#ac124d"/></linearGradient>
   <linearGradient id="goldbar" x2="0" y2="1"><stop stop-color="#ffcc71"/><stop offset="1" stop-color="#885135"/></linearGradient></defs>`;
  for(let n=0;n<=4;n++)svg+=`<line x1="${left}" x2="${right}" y1="${y(n*step)}" y2="${y(n*step)}" stroke="#ffffff" stroke-opacity=".11" stroke-dasharray="${n?'4 5':'0'}"/><text x="0" y="${y(n*step)+4}" class="tick">${smallNumber(n*step)}</text>`;
  const every=Math.ceil(rows.length/Math.max(2,Math.floor(space/57)+1));
  rows.forEach((r,i)=>{
    if((rows.length-1-i)%every)return;
    const label=r.label || (rows.length>8?short(r.day):dateLabel(r.day));
    svg+=`<text text-anchor="middle" class="tick" x="${x(i)}" y="${h-5}">${esc(label)}</text>`;
  });
  const series=compare?['previous','amount']:['amount'];
  for(const key of series){
    const current=key==='amount';
    const color=current?'#ff4790':'#f3bd62';
    const pts=rows.map((r,i)=>[x(i),y(r[key])]);
    if(bars){
      const bw=Math.min(42,dx*(compare?.32:.62));
      pts.forEach(([px,py])=>{
        const bx=px+(compare?(current?1.5:-bw-1.5):-bw/2);
        svg+=`<rect x="${bx}" width="${bw}" y="${py}" height="${Math.max(0,base-py)}" rx="${Math.min(bw/2,6)}" fill="url(#${current?'pink':'gold'}bar)"/>`;
      });
    }else{
      const path=smooth(pts);
      if(!current&&!pts.some(pt=>pt[1]<base))continue;
      svg+=`<path d="${path} L${right},${base} H${left}Z" fill="url(#${current?'pink':'honey'}fill)"/>
       <path d="${path}" stroke="${current?'url(#berry)':color}" stroke-width="${current?3:2.2}" fill="none" stroke-linecap="round"/>`;
      if(rows.length<=14)pts.forEach(([px,py])=>{
        svg+=`<circle cx="${px}" cy="${py}" r="${current?4:3.3}" fill="#1a1319" stroke="${color}" stroke-width="2"/>`;
      });
    }
  }
  if(!maxValue)svg+=`<text x="${(right+left)/2}" y="${base/2}" text-anchor="middle" class="empty-label">Sin ventas en este periodo</text>`;
  plot.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}">${svg}<g class="marker"></g></svg>`;
  chartState.defaultIndex=compare&&maxValue?rows.findIndex(r=>r.amount===Math.max(...rows.map(d=>d.amount))):null;
  marker(chartState.defaultIndex,false);
  plot.onpointermove=e=>moveMarker(e);
  plot.onpointerdown=e=>moveMarker(e);
  plot.onpointerleave=()=>marker(chartState.defaultIndex,false);
  plot.onblur=plot.onpointerleave;
  plot.onkeydown=e=>{
    if(e.key==='Escape')marker(null);
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();
    const i=e.key==='Home'?0:e.key==='End'?rows.length-1:(chartState.focus??0)+(e.key==='ArrowRight'?1:-1);
    marker(Math.max(0,Math.min(rows.length-1,i)));
  };
}
function moveMarker(e) {
  if(!chartState)return;
  const {rows,x,dx}=chartState;
  const px=e.clientX-e.currentTarget.getBoundingClientRect().left;
  marker(Math.max(0,Math.min(rows.length-1,Math.round((px-x(0))/dx))));
}
function marker(i,full=true){
  const mark=$('.marker');
  if(!mark)return;
  const {rows,compare,x,y,base,w,bars}=chartState;
  if(chartState.focus===i && chartState.full===full && mark.childNodes.length)return;
  Object.assign(chartState,{focus:i,full});
  if(i===null){mark.replaceChildren();return}
  const r=rows[i], px=x(i),py=y(r.amount);
  const info=r.label||dateText(r.day);
  const cash=money(r.amount);
  const first=full?info+' · '+cash:cash;
  const second=full&&compare?dateText(r.prev)+' · '+money(r.previous):'';
  const tw=Math.min(w-4,Math.max(88,Math.max(first.length,second.length)*7.5+23)),th=second?56:32;
  const tx=Math.max(2,Math.min(w-tw-2,px-tw/2)),ty=py>th+18?py-th-14:py+16;
  mark.innerHTML=`<line x1="${px}" x2="${px}" y1="${py}" y2="${base}" stroke="#ff739f" stroke-opacity=".7" stroke-dasharray="3 4"/>
    ${bars?'':`<circle cx="${px}" cy="${py}" r="11" fill="#ff387e" opacity=".25"/><circle cx="${px}" cy="${py}" r="5.8" stroke="white" stroke-width="2.3" fill="#ff3b85"/>`}
    <g transform="translate(${tx},${Math.min(ty,base-th)})"><rect width="${tw}" height="${th}" rx="9" fill="#2a2028" stroke="#60404f"/>
    <text x="${tw/2}" y="21" class="tip" text-anchor="middle">${esc(first)}</text>
    ${second?`<text x="${tw/2}" y="43" class="tip before" text-anchor="middle">${esc(second)}</text>`:''}</g>`;
  $('#detail').textContent=info+' '+cash+' '+second;
}
function repartoPeriodo(m){
  const rows=m.details.filter(p=>p.units>0).map(p=>({product:p.id,name:p.name,qty:p.units,price:p.amount/p.units}));
  return D.breakdown(rows);
}
function distribution(m){
  const parts=repartoPeriodo(m),total=m.total.units;
  let offset=0;
  const arcs=parts.map((p,i)=>{
    const pct=100*p.units/total,gap=parts.length>1?Math.min(1.4,pct*.15):0;
    const arc=`<circle r="46" cx="55" cy="55" fill="none" pathLength="100" stroke="${palette[i]}" stroke-width="13" stroke-dasharray="${pct-gap} ${100-pct+gap}" stroke-dashoffset="${-offset}" transform="rotate(-90 55 55)"><title>${esc(p.name)} · ${p.units} unidades</title></circle>`;
    offset+=pct;
    return arc;
  }).join('');
  return `<section class="panel breakdown"><div class="section-top"><h2>Ventas por producto</h2>${tool('breakInfo','info','Cómo se calcula la distribución','','info')}</div>
     <div class="donut-body"><div class="donut"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="46" fill="none" stroke="#272429" stroke-width="13"/>${arcs}</svg>
     <div><b class="${sizeClass(num(total))}">${num(total)}</b>Unidades</div></div>
     <div class="key-list">${parts.map((p,i)=>`<div><i class="swatch c${i}"></i><span title="${esc(p.name)} · ${num(p.units)} uds.">${esc(p.name)}</span><b>${pc(100*p.units/total)}</b></div>`).join('')||'<p class="muted">Sin ventas para esta fecha.</p>'}</div></div>
   </section>`;
}
function plastic(total,period,interactive=true) {
  const label={month:'Ventas del mes',week:'Ventas de la semana',day:'Ventas del día'}[period];
  return `<div class="plastic">
    <div aria-hidden="true" class="metal">
     <svg class="hilos" preserveAspectRatio="none" viewBox="0 0 640 400">
      ${Array.from({length:36},(_,i)=>`<path d="M ${54+i*3} 425 C ${380+i} ${398-i*3} ${110+i*5} ${56+i*6} 710 ${18+i*4}"/>`).join('')}
     </svg><div class="reflejo"></div>
    </div>
    <button class="cover" data-act="focusCard" aria-label="Enfocar DULCICARD" aria-haspopup="dialog"></button>
    <div class="card-top"><div class="card-brand"><img src="assets/dulcicard.png" alt="DULCICARD"></div><span class="chip">${chip()}${icon('wave',25)}</span></div>
    <div class="card-bottom"><div><div class="card-label">${label}${tool('mask',view.visible?'eye':'hide',view.visible?'Ocultar total de la tarjeta':'Ver total de la tarjeta','','mask')}</div>
    <strong class="${sizeClass(money(total))}">${view.visible?money(total):'••••••'}</strong></div><span class="visa">VISA</span></div>
  </div>`;
}
function chip(){
  return `<svg viewBox="0 0 50 38" width="50" height="38" aria-hidden="true"><defs><linearGradient id="chip" x2="1" y2=".75"><stop stop-color="#b98438"/><stop offset=".4" stop-color="#ffe39d"/><stop offset=".6" stop-color="#fff0bf"/><stop offset="1" stop-color="#d7a050"/></linearGradient></defs>
    <rect x=".6" y=".6" width="48.8" height="36.8" rx="7" fill="url(#chip)" stroke="#f8daa7"/>
    <path d="M9 0l8 9h16l8-9M9 38l8-9h16l8 9M17 9v20M33 9v20M0 12h17M0 25h17m16-13h17M33 25h17" stroke="#80512d" stroke-width="1" fill="none"/></svg>`;
}


const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// Las vistas de ventas muestran un comprobante. El desglose y los importes usan las líneas.
function receipts(){
  const groups=new Map(),pedidos=new Map();
  for(const line of data.sales){
    const id=line.weborder?(pedidos.get(line.weborder)??line.ticket??line.id):(line.ticket??line.id);
    if(line.weborder)pedidos.set(line.weborder,id);
    if(!groups.has(id))groups.set(id,{id,clock:line.clock,payment:line.payment,cliente:line.cliente,cuenta:line.cuenta,lines:[],qty:0,total:0});
    const r=groups.get(id);
    r.lines.push(line);r.qty+=line.qty;r.total+=line.qty*line.price;
  }
  return [...groups.values()].map(r=>{
    r.lines.reverse();
    r.name=r.lines.map(l=>l.name).join(' · ');
    return r;
  });
}
function openReceipt(id){
  const s=receipts().find(r=>r.id===id);
  if(s.lines.length===1)return correction(s.lines[0]);
  dialog('Venta #'+s.id,`${cuentaCerrada(s)}<p class="muted">${fechaMovimiento(s.lines[0])} · ${esc(s.payment)} · ${esc(s.lines[0].actor||'Demo')}</p>
   <div class="receiptLines">${s.lines.map(l=>`<button type="button" data-act="editLine" data-id="${l.id}"><span>${esc(l.name)}<small>${l.qty?num(l.qty)+' × '+money(l.price):'Anulada'}</small></span><b>${money(l.qty*l.price)}</b>${icon('edit',16)}</button>`).join('')}</div>
   <div class="section-top"><b>Total</b><strong>${money(s.total)}</strong></div>${paymentButton(s.lines[0])}`);
}
function cuentaCerrada(s){
  return s.cliente?`<p><b>${esc(s.cliente)}</b>${s.cuenta?' · Cuenta #'+s.cuenta:''}</p>`:'';
}
function saleLine(s) {
  const many=s.lines.length>1;
  const pending=s.payment==='Fiado'?s.total-s.lines.reduce((sum,l)=>sum+pagado(l.abonos)+(data.walletVentas?.[l.id]?.paid||0),0):0;
  const label=s.lines[0].weborder?'Pedido #'+s.lines[0].weborder+(s.cliente?' · '+s.cliente:''):s.cuenta?s.cliente+' · #'+s.cuenta:many?'Venta #'+s.id:s.name;
  const detail=many||s.cuenta||s.lines[0].weborder?`<small class="saleSummary">${esc(s.name)}</small>`:'';
  return `<button type="button" class="line sales-line" data-act="editSale" data-id="${s.id}">
    <span class="product-name">${many?titleIcon('cart'):productIcon(s.name)}<span>${esc(label)}${detail}<small class="method">${esc(s.payment||'Sin medio')}${pending>0?' · Debe '+money(pending):''}</small>${s.lines[0].fechaReal?`<small class="horaMovil">${short(s.lines[0].fechaReal)} · ${esc(s.clock)}</small>`:''}${s.qty?'':' <span class="inactive">Anulada</span>'}</span></span>
    <span class="dim">${s.clock?esc(s.clock):'Sin hora'}${s.lines[0].fechaReal?`<small class="diaReal">${short(s.lines[0].fechaReal)}</small>`:''}</span><span>${num(s.qty)} ud${s.qty===1?'':'s'}.</span>
    <b>${money(s.total)}</b><span class="more">${icon('more',19)}</span>
  </button>`;
}
function salesList(rows) {
  return `<div class="line headings sales-line"><span>Producto</span><span>Hora</span><span>Cantidad</span><span>Total</span><span></span></div>`+rows.map(saleLine).join('');
}
function empty(text,button='') {
  return `<div class="empty">${icon('sales',28)}<p>${text}</p>${button}</div>`;
}
function recent() {
  const rows=receipts().slice(0,5);
  return `<section class="panel records"><div class="section-top"><h2>Últimas ventas</h2><button class="text-link" data-page="ventas">Ver todas</button></div>
    ${rows.length?salesList(rows):empty('Todavía no hay ventas en esta fecha.',action('sale','Nueva venta','plus'))}
   </section>`;
}
function walletSummary(){
  const count=data.debts.filter(d=>d.amount>d.paid).length;
  return `<section class="panel wallet-summary"><div class="section-top"><h2>Saldo de fiados</h2>${titleIcon('wallet','gold')}</div>
    <strong class="figure ${sizeClass(money(balance()))}">${money(balance())}</strong>
    <div class="section-top"><span class="muted">${count} ${count===1?'deuda activa':'deudas activas'}</span>
    <button class="text-link" data-page="cartera">Wallet</button></div>
   </section>`;
}
const permiteCierre=()=>data.admin&&data.day===data.today&&!data.adelantada&&data.corte&&data.walletVentas&&!caja.demo;
function cuentasAbiertas(){
  const boton=permiteCierre()?action('closeRegister','Cerrar caja','wallet','subtle registerClose'):'';
  const lista=data.openSales;
  if(!lista?.length)return boton?'<div>'+boton+'</div>':'';
  return `<section class="panel openTabs">
    <div class="section-top"><h2>Cuentas abiertas <span>${lista.length}</span></h2><b>${money(lista.reduce((n,c)=>n+c.total-pagado(c.abonos),0))}</b></div>
    <p class="muted">Saldo pendiente · Toca una cuenta para agregar productos, abonar o cobrar.</p>
    ${lista.length>4?`<label class="search">${icon('search',18)}<input id="tabSearch" placeholder="Buscar cuenta" aria-label="Buscar cuenta" type="search" autocomplete="off"></label>`:''}
    <div class="openRows">${lista.map(c=>`<button type="button" data-act="resumeSale" data-id="${c.id}">
      ${icon('user',19)}<span><b>${esc(c.cliente)}</b><small>#${c.id} · ${short(c.fechaReal||c.day)} · ${esc(c.clock)}</small>${c.abonos?.length?`<small>Abonado ${money(pagado(c.abonos))} de ${money(c.total)}</small>`:''}</span>
      <strong>${money(c.total-pagado(c.abonos))}</strong>${icon('plus',18)}</button>`).join('')}</div>
    <p class="muted" id="tabEmpty" hidden>No encontré esa cuenta.</p>
    ${boton}
   </section>`;
}
function summary(){
  return `<div class="dashboard">
    <div class="stack left"><section class="panel frontDesk"><div class="section-top"><h2>Barra</h2>${pageButton('pedidos',orderText(),'bag')}</div><p class="muted">${activeOrders().length?activeOrders().length+(activeOrders().length===1?' pedido por atender':' pedidos por atender'):'Estás al día con los pedidos.'}</p>${caja.music?action('music','Cola musical','wave','subtle musicAccess'):''}</section>${cuentasAbiertas()}${recent()}</div>
    <div class="stack right">${plastic(D.periodInfo(data,'month').total.amount,'month')}${walletSummary()}</div>
  </div>`;
}
function periods() {
  return `<div class="periods">${Object.entries(periodNames).map(([key,label])=>action('period',label,'','period',`aria-pressed="${view.period===key}" data-period="${key}"`)).join('')}
    <button type="button" disabled title="Disponible próximamente">Año <small>Próx.</small></button></div>`;
}
function smallStats(items) {
  return `<div class="small-stats">${items.map(([label,value])=>`<div><span>${label}</span><strong class="${sizeClass(value)}">${value}</strong></div>`).join('')}</div>`;
}
function cardPage() {
  const period=view.period,day=period==='day';
  const {start,through,total,rows}=D.periodInfo(data,period);
  const title=day?dateText(data.day):dateText(start)+' – '+dateText(through);
  const daily=rows.filter(r=>r.entries).reverse();
  return `<div class="card-page">
   <div class="stack card-aside">
    ${plastic(total.amount,period,false)}
    <section class="panel card-info"><h2>Balance de ventas</h2>${periods()}
      <p class="range">${title}</p>
      <dl>${[['Ventas registradas',num(total.entries)],['Unidades vendidas',num(total.units)],['Venta promedio',money(avg(total))]].map(([term,value])=>`<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <p class="muted">Incluye ventas fiadas. Los abonos no se suman otra vez al cerrar una cuenta.</p>
    </section>
    <div class="notice">${icon('info',20)}<span>La tarjeta Visa es un concepto visual. El total muestra ventas, sin fondos disponibles para pagos o retiros.</span></div>
   </div>
   <div class="stack card-main">
   <section class="panel records"><div class="section-top"><h2>${day?'Ventas del día':'Detalle por día'}</h2><span class="muted">COP</span></div>
   ${day?(data.sales.length?salesList(receipts()):empty('Sin ventas registradas.')):daily.length?
    `<div class="line period-line headings"><span>Fecha</span><span>Ventas</span><span>Unidades</span><span>Total</span></div>`+daily.map(r=>`<button class="line period-line" data-act="lookup" data-date="${r.day}"><span>${dateLabel(r.day)} ${months[Number(r.day.slice(5,7))-1]}</span><span>${num(r.entries)}</span><span>${num(r.units)}</span><b>${money(r.amount)}</b></button>`).join('')
   :empty('Sin ventas registradas en este periodo.')}
   </section></div></div>`;
}
function filterRow() {
  const [placeholder,options]={
    ventas:[data.openSales?'Producto o cliente':'Buscar producto',[['all','Todas las ventas'],['active','Vigentes'],['void','Anuladas']]],
    inventario:['Buscar producto',[['all','Todo el inventario'],['low','Por reponer'],['sold','Agotados']]],
    cartera:['Buscar dulcideudor',[['all','Pendientes'],['paid','Historial de pagos']]]
  }[view.page];
  return `<div class="filters"><label class="search">${icon('search',18)}<input type="search" value="${esc(view.query)}" aria-label="${placeholder}" placeholder="${placeholder}" id="query"></label>${select('Filtrar','filter',options,view.filter)}</div>`;
}
function filteredList(){
  const tab=view.page,filter=view.filter;
  const rows=(tab==="ventas"?receipts():tab==="inventario"?data.products:data.debts).filter(r=>{
    if(!normalize(r.name+' '+(r.cliente||'')).includes(normalize(view.query.trim())))return false;
    if(tab==='cartera')return filter==='paid'?r.paid>=r.amount:r.paid<r.amount;
    if(filter==='all')return true;
    if(tab==='ventas')return filter==='active'?r.qty>0:r.qty===0;
    if(tab==='inventario')return !r.free&&(filter==='low'?r.stock<r.pack:r.stock===0);
    return filter==='paid'?r.paid===r.amount:r.paid<r.amount;
  });
  if(!rows.length)return empty(view.query||filter!=='all'?'Sin coincidencias. Prueba otro filtro.':{inventario:'Agrega el primer producto para empezar a vender.',ventas:'No hay ventas en esta fecha.',cartera:'No quedan fiados pendientes.'}[tab]);
  const list=rows.slice(0,view.limit);
  const more=rows.length>list.length?`<div class="load-more">${action('next','Ver más ('+(rows.length-list.length)+')')}</div>`:'';
  if(tab==='ventas')return salesList(list)+more;
  if(tab==='inventario')return `<div class="line inventory-line headings"><span>Producto</span><span>Precio unitario</span><span>Uds. por caja</span><span>Existencias</span><span></span></div>`+list.map(p=>`
    <button class="line inventory-line" data-act="editProduct" data-id="${p.id}">
     <span class="product-name">${productIcon(p.name)}<span>${esc(p.name)}${p.ref?'<small class="costoNota">Costo de referencia</small>':!p.cost&&!p.free?'<small class="costoNota">Costo pendiente</small>':''}</span></span>
     <b>${p.price?money(p.price):'Sin precio'}</b><span>${p.free?'—':num(p.pack)}</span><span class="${p.free?'ilimitado':!p.stock?'out':p.stock<p.pack?'low':''}">${p.free?'Siempre disponible':p.stock?num(p.stock)+' uds.':'Agotado'}</span><span class="more">${icon('edit',17)}</span>
    </button>`).join('')+more;
  return `<div class="line debt-line headings"><span>Nombre</span><span>Fecha</span><span>Deuda inicial</span><span>Abonado</span><span>Saldo</span><span></span></div>`+list.map(d=>`
   <button class="line debt-line" data-act="account" data-id="${d.id}">
     <span class="product-name">${titleIcon('user','cream')}<span>${esc(d.name)}</span></span><span>${dateText(d.day)}</span><span>${money(d.amount)}</span>
     <span>${money(d.paid)}</span><b>${d.paid===d.amount?'Pagada':money(d.amount-d.paid)}</b><span class="more">${icon('edit',17)}</span>
   </button>`).join('')+more;
}
const pagado=(a=[])=>a.reduce((n,l)=>n+l.importe,0);
function medios(){
 const report=new Map();
 const incluir=(k,v)=>{if(v)report.set(k,(report.get(k)||0)+v)};
 for(const r of data.sales)incluir(r.payment||'Sin clasificar',r.price*r.qty-pagado(r.abonos));
 for(const a of data.abonosDia||[])incluir(a.medio,a.importe);
 for(const [k,v] of report)if(!v)report.delete(k);
 dialog('Medios de pago',`<p>${data.corte?tramoCaja(data.day):dateText(data.day)} · Ventas y abonos</p><dl>${Array.from(report,([key,value])=>'<div><dt>'+esc(key)+'</dt><dd>'+money(value)+'</dd></div>').join('')}<div><dt>Total sin fiados ni pendientes</dt><dd>${money([...report].reduce((sum,[k,v])=>sum+(['Fiado','Sin clasificar'].includes(k)?0:v),0))}</dd></div></dl><p class="muted">Los abonos se cuentan en la caja que los recibe. Al cerrar solo se suma el saldo. Los abonos de Wallet se revisan por separado.</p>
 ${data.abonosDia?.length?`<h3>Abonos de esta caja</h3><dl class="billDetail">${data.abonosDia.map(a=>`<div><dt>Cuenta #${a.cuenta} · ${esc(a.medio)}<small>${fechaMovimiento(a)}</small></dt><dd>${money(a.importe)}</dd></div>`).join('')}</dl>`:''}`);
}
function listings(){
  const more=view.page==='inventario'?smallStats([['Productos',num(data.products.length)],['Unidades en stock',num(data.products.reduce((sum,p)=>sum+p.stock,0))],['Por reponer',num(stockAlerts().length)]]):
    view.page==='cartera'?smallStats([['Saldo pendiente',money(balance())],['Abonos acumulados',money(data.debts.reduce((sum,d)=>sum+d.paid,data.abonosTrasladados||0))],['Deudas activas',num(data.debts.filter(d=>d.paid<d.amount).length)]]):'';
  return `<div class="stack">${more}${view.page==="cartera"&&view.filter!=="paid"?clientsList():""}${view.page==='ventas'?cuentasAbiertas()+'<div>'+action('medios','Medios de pago','wallet')+'</div>':''}<section class="panel records list-page">${filterRow()}<div id="rows">${filteredList()}</div></section></div>`;
}
// V3. La barra inferior conserva sus cinco iconos. Herramientas de operación.
const expenseTypes=['Personal','Arriendo','Servicios','Insumos','Transporte','Otros'];
const paymentMethods=['Efectivo','Tarjeta','Nequi','Llave Bre-B','PayPal'];
const scanMethods={nequi:'Nequi',breb:'Llave Bre-B'};
const activeOrders=()=>data.orders.filter(o=>['Recibido','Preparando'].includes(o.status));
const orderText=()=> 'Pedidos'+(activeOrders().length?' · '+activeOrders().length:'');
const pageButton=(key,label,ico)=>`<button class="subtle" data-page="${key}" aria-pressed="${view.page===key}">${Dulce.tile(ico)}${label}</button>`;
function operationsBar(){
 if(!data.admin)return view.page==='pedidos'?'<div class="ops">'+pageButton('caja','Volver a caja','sales')+action('refresh','Actualizar','refresh')+'</div>':'';
 if(['cartera','informes','gastos','fieles'].includes(view.page))return `<div class="ops walletTabs">${pageButton('cartera','Fiados','wallet')}${pageButton('fieles','Clientes fieles','user')}${pageButton('informes','Informes','bars')}${pageButton('gastos','Gastos','coin')}</div>`;
 if(view.page==='pedidos')return '<div class="ops">'+pageButton('resumen','Inicio','grid')+action('refresh','Actualizar','refresh')+'</div>';
 return '';
}
function scope(){
 const d=D.periodInfo(data,view.period);
 const eligible=r=>r.day>=d.start&&r.day<=d.through;
 const spend=data.expenses.filter(eligible);
 const amount=spend.reduce((a,x)=>a+x.amount,0);
 const details=new Map(data.products.map(p=>[p.id,{...p,units:0,amount:0}]));
 for(const r of data.movement.filter(eligible)){
   const p=details.get(r.product); if(!p)continue;
   p.units+=r.units;p.amount+=r.amount;
 }
 const label=dateText(d.start)+(d.start===d.through?'':' – '+dateText(d.through));
 return {...d,label,spend,amount,details:[...details.values()]};
}
function rangeBar(m){
 return `<div class="scope panel">${periods()}<span>${m.label}</span></div>`;
}
function rankings(m){
 const row=p=>`<div class="vrow"><div class="product-name">${productIcon(p.name)}<div><b>${esc(p.name)}</b><small>${view.rank==='quiet'?(data.lastOut[p.id]?'Última venta · '+dateText(data.lastOut[p.id]):'Sin ventas registradas'):money(p.amount)}</small></div></div><strong>${view.rank==='quiet'?num(p.stock)+' en stock':num(p.units)+' uds.'}</strong></div>`;
 const order=(a,b)=>b.units-a.units||b.amount-a.amount||a.name.localeCompare(b.name,'es');
 let rows=m.details.filter(p=>p.units>0).sort(order);
 if(view.rank==='low')rows.reverse();
 if(view.rank==='quiet')rows=m.details.filter(p=>p.stock>0&&!p.free&&p.units===0).sort((a,b)=>b.stock-a.stock);
 const hint=view.rank==='quiet'?'Existencias actuales con cero ventas en el período. No incluye productos agotados ni bajo pedido.':'Orden por unidades vendidas. Solo se cuentan ventas vigentes del período.';
 return `<section class="panel ranking"><div class="section-top"><h2>Rotación de productos</h2><span class="dim">${rows.length}</span></div>
 <div class="rankTabs">${[['top','Más vendidos'],['low','Menos vendidos'],['quiet','Estancados']].map(([v,t])=>action('rank',t,'','',`data-rank="${v}" aria-pressed="${view.rank===v}"`)).join('')}</div>
 <p class="muted">${hint}</p>${rows.length?rows.map(row).join(''):empty(view.rank==='quiet'?'Sin productos estancados.':'Sin ventas en este período.')}</section>`;
}
function reports(){
 const m=scope();
 return `<div class="stack">${rangeBar(m)}
 <div class="miniReports">${['day','week','month'].map(k=>{const r=D.periodInfo(data,k).total;return `<button class="panel" data-act="period" data-period="${k}" aria-pressed="${view.period===k}"><span>${periodNames[k]}</span><b>${money(r.amount)}</b><small>${num(r.units)} unidades</small></button>`}).join('')}</div>
 <div class="vgrid"><div class="stack">${rankings(m)}${distribution(m)}</div>
 <div class="stack"><section class="panel"><h2>Ventas y gastos</h2><dl>${[['Ventas',m.total.amount],['Pagos al personal',m.spend.filter(x=>x.category==='Personal').reduce((s,x)=>s+x.amount,0)],['Todos los gastos',m.amount],['Ventas menos gastos',m.total.amount-m.amount]].map(([key,v])=>`<div><dt>${key}</dt><dd>${money(v)}</dd></div>`).join('')}</dl><p class="muted">Incluye fiados y descuentos. Falta descontar el costo de la mercancía. Los pagos al personal ya están en los gastos.</p></section>
 ${chartBox(view.period==='day'?D.hourly(data.sales,data.corte):m.rows,{title:view.period==='day'?'Ventas por hora':'Ventas por día',hint:m.label})}</div>
 </div></div>`;
}
function expensesPage(){
 const m=scope(), payroll=m.spend.filter(x=>x.category==='Personal');
 const employees=new Map();
 for(const x of payroll)employees.set(x.label,(employees.get(x.label)||0)+x.amount);
 return `<div class="stack">${rangeBar(m)}${smallStats([['Gastos',money(m.amount)],['Personal',money(payroll.reduce((s,x)=>s+x.amount,0))],['Otros gastos',money(m.spend.filter(x=>x.category!=='Personal').reduce((s,x)=>s+x.amount,0))]])}
 <div class="vgrid"><section class="panel"><h2>Gastos registrados</h2>${m.spend.length?m.spend.map(x=>`<div class="vrow"><div><b>${esc(x.label)}</b><small>${esc(x.category)} · ${dateText(x.day)}</small></div><strong>${money(x.amount)}</strong>${tool('voidExpense','close','Anular gasto','data-id="'+x.id+'"')}</div>`).join(''):empty('Todavía no hay gastos en este período.',action('newExpense','Registrar gasto','plus','primary'))}</section>
 <section class="panel"><h2>Pagos por persona</h2>${employees.size?'<dl>'+Array.from(employees,([k,v])=>`<div><dt>${esc(k)}</dt><dd>${money(v)}</dd></div>`).join('')+'</dl>':empty('Registra un gasto de tipo Personal para sumar los pagos por persona.')}<p class="muted">Registro interno de pagos realizados. No calcula deducciones ni envía transferencias.</p></section></div></div>`;
}
function expenseDialog(){
 dialog('Registrar gasto',form('expense',nonce()+dateField()+`<label>Tipo<select name="category">${expenseTypes.map(t=>'<option>'+t+'</option>').join('')}</select></label>`+
 nameField('Persona o concepto')+numberField('Valor pagado (COP)','amount')+'<p class="muted">Elige Personal y usa el mismo nombre para agrupar los pagos del mes.</p>','Guardar gasto'));
}
function fielesPage(){
 const list=data.fieles||[];
 return `<section class="panel"><div class="section-top"><h2>Clientes fieles</h2><span class="badge">${list.length}</span></div>
  <p class="muted">Solo guardamos el celular y la fecha de registro. Pide permiso antes de agregar un número.</p>
  ${list.map(p=>`<div class="section-top filaFiel"><div class="product-name">${titleIcon('user','gold')}<div><b>+${esc(p.telefono)}</b><small>Desde el ${dateText(p.desde)}</small></div></div>${action('quitarFiel','Quitar','','subtle','data-id="'+p.id+'"')}</div>`).join('')||empty('Todavía no has registrado clientes.',action('fiel','Registrar celular','user'))}
 </section>`;
}
function clientsList(){
 const people=new Map();
 for(const d of data.debts){
  if(d.paid>=d.amount)continue;
  const key=d.name.trim().toLocaleLowerCase('es').replace(/\s+/g,' ');
  let p=people.get(key)||{name:d.name,n:0,total:0};
  p.n++;p.total+=d.amount-d.paid; people.set(key,p);
 }
 if(!people.size)return '';
 return `<section class="panel"><div class="section-top"><h2>Dulcideudores</h2><span class="dim">${people.size}</span></div><p class="muted">Fiados agrupados por nombre. Toca un nombre para ver sus movimientos.</p>
 ${[...people.values()].sort((a,b)=>b.total-a.total).map(p=>`<button class="vrow" data-act="person" data-person="${esc(p.name)}"><div class="product-name">${titleIcon('user',p.total?'pink':'gold')}<div><b>${esc(p.name)}</b><small>${p.total?'Dulcideudor':'Al día'} · ${p.n} registro${p.n===1?'':'s'}</small></div></div><strong>${money(p.total)}</strong></button>`).join('')||empty('Los nombres aparecerán con el primer fiado.')}</section>`;
}
function qrMarkup(method){
 const key=Object.keys(scanMethods).find(k=>scanMethods[k]===method);
 if(!key)return '';
 const src=data.qr[key];
 return src?`<div class="qrShow"><img src="${esc(src)}" alt="QR de ${method}"><small>${method} · Confirma el destinatario y el valor.</small></div>`:`<p class="muted">QR de ${method} pendiente. ${data.admin?'Cárgalo en QR de cobro, dentro de Mi cuenta.':'Pide el código a administración.'}</p>`;
}
function qrMenu(){
 dialog('QR de cobro',`<p>Carga el QR fijo generado por cada entidad. Comprueba el nombre del comercio desde otro teléfono antes de usarlo.</p><div class="menu">${Object.entries(scanMethods).map(([k,v])=>action('editCode',v+' · '+(data.qr[k]?'Cambiar QR':'Subir QR'),'wallet','subtle','data-id="'+k+'"')).join('')}</div>`);
}
function qrEditor(k){
 const v=scanMethods[k];dialog(v,form('paycode',hidden('kind',k)+`<div id="scanPreview">${qrMarkup(v)}</div><label>QR oficial de ${v}<input type="file" id="qrfile" accept="image/png,image/jpeg,image/webp" required></label><p class="muted">Selecciona una imagen con un solo código. El lector valida que sea legible. Verifica que corresponda a tu cuenta.</p>`+
 (data.qr[k]?action('removeCode','Quitar QR','','text-link','data-id="'+k+'"'):''),'Guardar QR'));
 $('#qrfile').onchange=async e=>{
  const field=e.target, f=field.form, preview=$('#scanPreview');
  delete f.dataset.qr;field.setCustomValidity('Espera la lectura del QR.');
  try{
    const file=field.files[0]; if(!file||file.size>12000000)throw Error('Usa un archivo de hasta 12 MB.');
    const src=URL.createObjectURL(file), im=new Image();
    try{im.src=src;await im.decode()}finally{URL.revokeObjectURL(src)}
    const scale=Math.min(1,1100/Math.max(im.width,im.height)),canvas=document.createElement('canvas');
    canvas.width=Math.round(im.width*scale);canvas.height=Math.round(im.height*scale);
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
    let u=canvas.toDataURL('image/png');
    if(u.length>600000)u=canvas.toDataURL('image/jpeg',.94);
    if(u.length>600000)throw Error('Recorta la imagen dejando el QR y un margen claro.');
    if(field.files[0]!==file)return;
    preview.innerHTML=`<div class="qrShow"><img alt="Vista previa del QR" src="${u}"></div>`;
    f.dataset.qr=u;field.setCustomValidity('');
  }catch(e){field.setCustomValidity('Selecciona otra imagen.');preview.textContent=e.message}
 };
}
function shopDialog(){
 const state=data.shop;
 const address=caja.demo?'':location.hostname==='dulcinea.amplify.app'?'https://dulciclientes.amplify.app/':location.origin+'/carta/';
 dialog('Dulciclientes',form('shopSettings',
 (caja.demo?'<p class="muted">En la demo puedes simular estas opciones. Para recibir pedidos abre la carta del servidor.</p>':`<a href="${esc(address)}" target="_blank" rel="noopener" class="text-link">Abrir la carta</a><label>Enlace para clientes<input readonly value="${esc(address)}"></label>`)+
 `<label>WhatsApp para reservas VIP<input type="tel" name="vip" value="${esc(state.vip||'')}" maxlength="30" autocomplete="off" placeholder="Celular de la empresa"></label>
 <small class="muted">Este número será público. Para Colombia escribe 10 cifras. Déjalo vacío para desactivar el contacto.</small>
 ${state.michelada===undefined?'':`<label>Recargo de michelada por cerveza (COP)<input type="number" name="michelada" min="0" step="1" max="100000000" inputmode="numeric" placeholder="Próximamente" value="${state.michelada??''}"></label>
 <small class="muted">Vacío muestra «Próximamente». Escribe el valor adicional para activarla. En vaso suma $500 y la clásica conserva su precio.</small>`}
 <label>Pedidos de la carta<select name="active"><option value="0">En pausa</option><option value="1" ${state.active?'selected':''}>Recibir pedidos</option></select></label><label>Ruleta de descuentos<select name="wheel"><option value="0">Desactivada</option><option value="1" ${state.wheel?'selected':''}>Activada · 5, 10 o 15 %</option></select></label>
 ${caja.demo||state.radio===undefined?'':`<label>Promociones de Dulcinea Radio<select name="radio"><option value="0">En pausa</option><option value="1" ${state.radio?'selected':''}>Habilitar 15 promociones</option></select></label><small class="muted">Un canje por navegador y un cupo por promoción al día. Incluye un granizado de 10 oz gratis. No se acumula con la ruleta.</small>`}
 <small class="muted">Un giro por navegador y día de Colombia. Solo descuenta granizados. Revisa precios, disponibilidad, fotos y las condiciones de tu promoción antes de activar.</small>`,'Guardar'));
}
function orderLines(o){
 const recipe=(o.preparations||[]).map(r=>`<p class="recipe"><b>${r.qty} × ${esc(r.name)}</b><br>+ ${r.extras.map(esc).join(' y ')}</p>`).join('');
 return (recipe?'<small class="muted">Preparación</small>'+recipe:'')+`<dl>${o.lines.map(l=>`<div><dt>${l.qty} × ${esc(l.name)}</dt><dd>${money(l.qty*l.price)}</dd></div>`).join('')}${o.discount?`<div><dt>${o.beneficio?esc(o.beneficio):'Descuento incluido · '+o.prize+' %'}</dt><dd>−${money(o.discount)}</dd></div>`:''}<div><dt>Total</dt><dd>${money(o.total)}</dd></div></dl>`;
}
function ordersPage(){
 const live=activeOrders(),past=data.orders.filter(o=>!live.includes(o));
 const card=o=>`<section class="panel orderCard"><div class="section-top"><h2>#${o.id} · ${esc(o.alias)}</h2><span class="badge">${esc(o.status)}</span></div><small>${fechaMovimiento(o)} · ${esc(o.pickup)}</small>${orderLines(o)}<div class="section-top"><b>${esc(o.payment)}</b>${live.includes(o)?action('orderView','Atender','bag','primary','data-id="'+o.id+'"'):''}</div></section>`;
 return `<div class="stack"><div class="section-top"><div><h2>En curso · ${live.length}</h2><small class="muted">${data.shop.active?'Carta abierta':'Pedidos en pausa'} · ${caja.demo?'Simulación local':'Actualización automática'}</small></div>${action('refresh','Actualizar','refresh')}</div>
 ${live.length?'<div class="tiles">'+live.map(card).join('')+'</div>':empty('Sin pedidos pendientes.',data.admin?action('shop','Configurar Dulciclientes','bag'):'')}
 ${data.admin?`<h2>Cerrados · ${dateText(data.day)}</h2><div class="tiles">${past.map(card).join('')||'<p class="muted">Sin pedidos cerrados.</p>'}</div>`:''}</div>`;
}
function orderDialog(id){
 const o=data.orders.find(o=>o.id===+id);if(!o)return;
 dialog('Pedido #'+o.id,`<b>${esc(o.alias)} · ${esc(o.pickup)}</b>${orderLines(o)}<div class="menu">${o.status==='Recibido'?action('orderAction','Aceptar y preparar','bag','primary','data-status="Preparando" data-id="'+o.id+'"'):''}${action('orderAction','Confirmar cobro y entrega','coin','subtle','data-status="Entregado" data-id="'+o.id+'"')}${action('orderAction','Cancelar pedido','close','subtle','data-status="Cancelado" data-id="'+o.id+'"')}</div>`);
}
function orderAction(id,status){
 const o=data.orders.find(o=>o.id===+id);if(!o)return;
 const take=status==='Entregado';
 const labels={Preparando:'Aceptar pedido',Cancelado:'Cancelar pedido',Entregado:'Cobrar y entregar'};
 const credit=Array.isArray(data.openSales)&&o.total>0;
 const options=credit?[...paymentMethods,'Cuenta abierta','Fiado']:paymentMethods;
 dialog(labels[status],form('manageOrder',hidden('id',id)+hidden('status',status)+orderLines(o)+(take?`<label>Forma de entrega y pago<select id="received" name="payment">${options.map(t=>`<option ${t===o.payment?'selected':''}>${t}</option>`).join('')}</select></label>
  ${credit?`<div id="orderDebt" hidden>${nameField('Nombre del cliente',o.alias)}
    <label>Abono recibido (COP) · Opcional<input name="anticipo" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>
    <label hidden>Medio del abono<select name="via" required><option value="">Elige el medio</option>${metodoOptions()}</select></label>
    <div class="section-top" aria-live="polite"><b>Pendiente</b><strong id="orderDue"></strong></div>
   </div>`:''}
  <div id="receivedQR"></div><label class="tick"><input type="checkbox" name="confirmed" value="1" required><span id="receivedHint"></span></label>`:`<p>${status==='Cancelado'?'El pedido se cerrará sin venta.':'El cliente verá que estás preparando el pedido. Confirma existencias antes de aceptar.'}</p>`),take?'Registrar venta':labels[status]));
 if(take){
  const field=$('#received');
  const {anticipo,via}=field.form.elements;
  function update(){
   const fiado=field.value==='Fiado',hold=field.value==='Cuenta abierta',split=fiado||hold;
   const advance=split?Number(anticipo.value):0;
   const due=o.total-advance;
   if(credit){
    $('#orderDebt').hidden=!split;
    $('#orderDebt input').disabled=anticipo.disabled=!split;
    anticipo.max=fiado?o.total-1:o.total;
    via.disabled=via.closest('label').hidden=!advance;
    $('#orderDue').textContent=money(due);
   }
   $('#receivedQR').innerHTML=qrMarkup(split?(advance?via.value:''):field.value);
   $('#receivedHint').textContent=split?
    'Confirmo la entrega y la edad cuando corresponde. '+(advance?'Recibí '+money(advance)+(via.value?' por '+via.value:'')+'. ':'Sin abono. ')+(fiado?'Fiado por ':'Saldo de la cuenta de ')+money(due)+'.':
    'Verifiqué el pago, la entrega y la edad cuando corresponde.';
   field.form.elements.confirmed.checked=false;
   $('[type=submit]',field.form).textContent=fiado?'Pasar a fiado':hold?'Dejar abierta':'Registrar venta';
  }
  field.onchange=update;
  if(credit){anticipo.oninput=update;via.onchange=update}
  field.onchange();
 }
}

function staff(){
  return `<section class="panel staff"><h2>¿Qué quieres registrar?</h2>
      ${action('sale','Nueva venta','bag','primary')}${action('debt','Agregar fiado','wallet')}${pageButton('pedidos',orderText(),'bag')}
    </section>
    ${cuentasAbiertas()}
    ${data.sales?`<section class="panel records"><div class="section-top"><h2>Mis ventas de esta caja</h2>${action('refresh','Actualizar','refresh','text-link')}</div>
      ${data.sales.length?salesList(receipts()):'<p class="muted">Todavía no has cerrado ventas en esta caja.</p>'}</section>`:''}`;
}
function draw(animate=false) {
  if(!data.admin&&view.page!=='pedidos')view.page='caja';
  chartState=null;watch.disconnect();
  const content=view.page==='fieles'?fielesPage():view.page==='pedidos'?ordersPage():view.page==='gastos'?expensesPage():view.page==='informes'?reports():view.page==='resumen'?summary():view.page==='card'?cardPage():view.page==='caja'?staff():listings();
  const prior=$('nav [aria-current]')?.offsetLeft;
  app.innerHTML=nav()+(data.admin?`<button class="calendarOrb" type="button" data-act="date" aria-label="Calendario de ventas" title="Calendario de ventas" aria-haspopup="dialog">${icon('calendar',24)}</button>`:'')+`<main class="wrap ${animate?'appearing':''}">${pageHead()}${indicadorCaja()}${operationsBar()}${content}
   <footer class="credito">${caja.demo?'Demostración con datos ficticios · Solo en esta pestaña':''}<firma-dn moneda></firma-dn></footer></main>`;
  app.setAttribute('aria-busy','false');
  glassNav(prior);
  if($('.plot'))watch.observe($('.plot'));
}
const watch=window.ResizeObserver?new ResizeObserver(()=>graph()):{observe(){requestAnimationFrame(graph)},disconnect(){}};
function message(text) {
  clearTimeout(toastTimer);toast.textContent=text;
  toast.classList.add('show');
  toastTimer=setTimeout(()=>toast.classList.remove('show'),3400);
}
function resetFilters(){view.query='';view.filter='all';view.limit=20}
function refreshList(){const rows=$('#rows');if(rows)rows.innerHTML=filteredList()}
let loaderTimer;
function showLoader(){
  clearTimeout(loaderTimer);
  loader.hidden=false;
  motion.start();
  loader.classList.remove('fade');
  return performance.now();
}
function hideLoader(started,duration=500){
  const min=matchMedia('(prefers-reduced-motion: reduce)').matches?0:duration;
  clearTimeout(loaderTimer);
  loaderTimer=setTimeout(()=>{
    loader.classList.add('fade');
    loaderTimer=setTimeout(()=>{loader.hidden=true;motion.stop()},155);
  },Math.max(0,min-(performance.now()-started)));
}
function safePage(page){
  return (choices.some(item=>item[0]===page)||['informes','gastos','pedidos','fieles'].includes(page))?page:'resumen';
}
async function load(day, page, mode='stay', messageOnSuccess='') {
  const id=++inFlight;
  const change=mode==='page'||mode==='init'||mode==='history';
  const t=change?showLoader():0;
  if(!change){loader.hidden=true;motion.stop();clearTimeout(loaderTimer)}
  app.setAttribute('aria-busy','true');
  try {
    const result=await caja.read(day);
    if(id!==inFlight)return;
    data=result;
    if(change){resetFilters();window.scrollTo(0,0)}
    view.page=data.admin?safePage(page):page==='pedidos'?'pedidos':'caja';
    const url=new URL(location.href);
    if (data.day===data.today) url.searchParams.delete('day');
    else url.searchParams.set('day',data.day);
    url.hash=view.page;
    if(location.protocol!=="file:")history[mode==='page'?'pushState':'replaceState'](null,'',url);
    draw(change);
    if(messageOnSuccess)message(messageOnSuccess);
  } catch(err) {
    if(id!==inFlight)return;
    app.setAttribute('aria-busy','false');
    if(!data)app.innerHTML=`<main class="wrap"><section class="panel login"><h1>No se pudo abrir la caja</h1><p>${esc(err.message)}</p>${action('retry','Volver a intentar','refresh','primary')}</section></main>`;
    else message(messageOnSuccess?messageOnSuccess+' Actualiza la vista.':err.message);
  } finally {
    if(change && id===inFlight)hideLoader(t,mode==='init'?870:480);
  }
}


function dialog(title,body){
  modal.setAttribute('aria-labelledby','dialog-title');
  modal.removeAttribute('aria-label');
  if(modal.open)modal.close();
  modal.innerHTML=`<div class="section-top"><h2 id="dialog-title">${title}</h2>${tool('cancel','close','Cerrar')}</div>${body}`;
  modal.showModal();
}
const hidden=(key,v)=>`<input type="hidden" name="${key}" value="${esc(v)}">`;
const dateField=()=>`<label>${data.corte?'Fecha de caja':'Fecha'}<input type="date" name="day" value="${data.day}" min="${data.firstDay}" max="${data.today}" required></label>`;
const numberField=(label,key,val='',min=1,max=1000000000)=>`<label>${label}<input type="number" inputmode="numeric" name="${key}" min="${min}" max="${max}" value="${val}" step="1" required></label>`;
const nameField=(label,name='')=>`<label>${label}<input type="text" name="name" autocomplete="off" value="${esc(name)}" maxlength="100" required></label>`;
function form(type,fields,submit){
  return `<form data-type="${type}">${fields}<p class="warning" role="alert" hidden></p><div class="actions">${action('cancel','Cancelar')}<button type="submit" class="primary">${submit}</button></div></form>`;
}
function nonce(){
  const bytes=crypto.getRandomValues(new Uint8Array(24));
  return hidden('request',Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join(''));
}
function saleDialog(bill=null){
  const canHold=Array.isArray(data.openSales);
  const saved=bill?.cart||[],deposits=bill?.abonos||[],paid=pagado(deposits);
  const allowDeposit=canHold&&!!data.walletVentas;
  const depositPanel=allowDeposit?`<section id="depositPanel" hidden>
   <div class="sumTab"><div>Consumo<b id="consumo"></b></div><div>Abonado<b id="abonado"></b></div><div>Pendiente<b id="pendiente"></b></div></div>
   ${deposits.length?`<details class="pastPayments"><summary>Abonos registrados · ${deposits.length}</summary>
    ${deposits.map(a=>`<div class="payRecord"><div><b>${money(a.importe)}</b><small>${a.medio==='Wallet'?'Traslado de Wallet':fechaMovimiento(a)}</small></div>
     ${!data.admin||a.medio==='Wallet'?`<span>${esc(a.medio)}</span>`:`<select aria-label="Medio del abono de ${money(a.importe)}" data-deposit="${a.id}">${metodoOptions(a.medio)}</select>`}</div>`).join('')}
   </details>`:''}
   ${hidden('ajustes','[]')}
   <button id="newDeposit" type="button" aria-expanded="false" aria-controls="depositFields">${icon('plus',17)} Agregar abono</button>
   <div id="depositFields" hidden>
    <label>Valor del abono (COP)<input type="number" name="anticipo" min="1" step="1" inputmode="numeric" placeholder="Ej. 100000" disabled required></label>
    <label>Medio del abono<select name="via" disabled required><option value="">Elige el medio</option>${metodoOptions()}</select></label>
    <small class="muted">El abono se registra al guardar la cuenta.</small>
   </div>
   <p id="depositError" role="alert" hidden></p>
  </section>`:'';
  const products=new Map(data.products.map(p=>[p.id,{...p}]));
  // Las existencias del servidor ya excluyen lo reservado por esta cuenta.
  for(const l of saved)products.get(l.id).stock+=l.qty;
  const items=[...products.values()].filter(p=>p.price>0&&(p.free||p.stock>0));
  if(!items.length&&!bill)return dialog('Nueva venta',empty(data.admin?'Primero añade un producto con existencias.':'Pide a administración que cargue productos con existencias.',data.admin?action('product','Agregar producto','plus','primary'):''));
  const bowls=items.filter(p=>p.category==='Peceras').sort((a,b)=>a.price-b.price);
  const quick=bowls.length?'<div class="bowlPick"><small>Peceras</small><div>'+bowls.map(p=>`<button type="button" data-pick="${p.id}"><span>${esc(p.name.split(' · ')[0])}</span><b>${money(p.price)}</b></button>`).join('')+'</div></div>':'';
  const modes=canHold?`<div class="saleModes${bill?' withCredit':''}" role="group" aria-label="Estado de la venta">
     <button type="button" data-hold="no">${icon('check',17)}${bill?'Cerrar y cobrar':'Cobrar ahora'}</button>
     <button type="button" data-hold="yes">${icon('user',17)}${bill?'Seguir abierta':'Dejar abierta'}</button>
     ${bill?'<button type="button" data-hold="fiado">Pasar a fiado</button>':''}
   </div>`:'';
  dialog(bill?(bill.origen?'Venta #'+bill.origen+' · Abierta':'Cuenta #'+bill.id):'Nueva venta',`<form data-type="sale">
    ${nonce()}${hidden('cart','[]')}${hidden('total',0)}
    ${bill?hidden('id',bill.id)+hidden('version',bill.version):''}
    ${modes}
    <label id="customer" hidden><span>Nombre del cliente</span><input maxlength="100" name="name" value="${esc(bill?.cliente||'')}" placeholder="Ej. Laura · Mesa 3" autocomplete="off" disabled></label>
    ${depositPanel}
    <div class="salePicker">
     <div class="search saleSearch">
      ${icon('search',20)}<input type="search" id="saleQuery" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="Buscar producto" aria-label="Buscar producto para agregar" aria-controls="saleResults">
      <button type="button" id="browse" aria-label="Ver productos" aria-controls="saleResults" aria-expanded="false">${icon('down')}</button>
     </div>
     <div id="saleResults" hidden></div>
     ${quick}
     <div id="saleExtras" hidden></div>
    </div>
    <div class="basket">
     <div class="section-top"><h3>${icon('cart',21)} Carrito</h3><span id="saleCount" aria-live="polite"></span></div>
     <div id="saleLines"></div>
    </div>
    <div class="saleFields">
      ${bill?'':data.admin?dateField():hidden('day',data.today)}
      <label>Medio de pago<select name="payment" required>${bill?'<option value="">Elige el medio</option>':''}${[...paymentMethods,'Fiado'].map(t=>'<option>'+t+'</option>').join('')}</select></label>
    </div>
    <div id="payQR" hidden></div>
    ${data.admin&&bill&&!bill.pedido&&!paid?action('cancelTab','Cancelar cuenta','trash','text-link cancelTab',`data-id="${bill.id}"`):''}
    <small class="muted" id="saleHint"></small>
    <p class="warning" role="alert" hidden></p>
    <div class="checkout"><div><span>Total</span><strong aria-live="polite"></strong></div><button type="submit" class="primary" disabled>${icon('check',18)} Guardar venta</button></div>
   </form>`);
  const f=$('form[data-type=sale]',modal),query=$('#saleQuery',f),results=$('#saleResults',f);
  const area=$('#saleExtras',f),shortcuts=$('.bowlPick',f),browse=$('#browse',f),lines=$('#saleLines',f);
  const warning=$('.warning',f),submit=$('[type=submit]',f);
  const cart=saved.map(({id,qty,quoted,extras},idx)=>({id,qty,quoted,extras,idx}));
  let pending=null,hold=!!bill,adding=false;
  const customerPanel=$('#customer',f),depositsPanel=$('#depositPanel',f);
  const entering=()=>adding&&(hold||bill);
  const due=()=>Number(f.elements.total.value)-paid-(entering()?Number(f.elements.anticipo.value):0);
  if(depositsPanel){
    $('#newDeposit',f).onclick=()=>{
      adding=!adding;
      payment();
      if(adding)f.elements.anticipo.focus();
    };
    f.elements.anticipo.oninput=()=>{warning.hidden=true;payment()};
    depositsPanel.addEventListener('change',()=>{
      const cambios=[...f.querySelectorAll('[data-deposit]')].map(x=>({id:+x.dataset.deposit,medio:x.value})).filter(x=>deposits.some(a=>a.id===x.id&&a.medio!==x.medio));
      f.elements.ajustes.value=JSON.stringify(cambios);
    });
  }
  const priceNow=l=>l.extras.reduce((v,id)=>v+products.get(id).price,products.get(l.id).price);
  function available(p){
    return p.free?Infinity:p.stock-cart.reduce((n,l)=>n+(l.id===p.id?l.qty:0),0);
  }
  function notice(msg){
    warning.textContent=msg;warning.hidden=false;
    warning.scrollIntoView({block:'nearest'});
  }
  function ready(){
    submit.disabled=submitting||!cart.length||!!pending||!results.hidden||!!(bill&&!hold&&due()>0&&!f.elements.payment.value)||due()<0;
  }
  function showResults(open){
    results.hidden=!open;
    if(shortcuts)shortcuts.hidden=open||!!pending;
    browse.setAttribute('aria-expanded',open);
    browse.setAttribute('aria-label',open?'Cerrar búsqueda':'Ver productos');
    ready();
    if(!open){query.value='';query.blur();results.replaceChildren();return}
    const words=normalize(query.value.trim()).split(/\s+/);
    const matches=items.filter(p=>words.every(word=>normalize(p.name+' '+p.category).includes(word)));
    results.innerHTML=matches.map(p=>{
      const left=available(p);
      return `<button type="button" data-pick="${p.id}" ${left?'':'disabled'}>
       ${productIcon(p.name)}<span>${esc(p.name)}<small>${p.free?'Siempre disponible':left?num(left)+' disponibles':'Todo en el carrito'}</small></span>
       <b>${money(p.price)}</b>${icon(left?'plus':'check',17)}</button>`;
    }).join('')||'<p role="status">Sin coincidencias. Prueba con otro nombre.</p>';
    results.scrollTop=0;
  }
  function payment(){
    const saldo=due(),covered=bill&&saldo<=0,total=+f.elements.total.value;
    const select=f.elements.payment,qr=$('#payQR',f);
    if(covered&&select.value==='Fiado')select.value='';
    const method=select.value,credit=!hold&&method==='Fiado',named=hold||!!bill||credit;
    const split=paid>0||entering();
    f.dataset.operation=hold?'openSale':bill?'closeSale':'sale';
    const mode=hold?'yes':bill&&credit?'fiado':'no';
    for(const btn of f.querySelectorAll('[data-hold]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.hold===mode));
      if(btn.dataset.hold==='fiado')btn.disabled=!!covered;
    }
    const fields=$('.saleFields',f);
    fields.hidden=!!(hold||covered);
    for(const el of fields.querySelectorAll('input,select'))el.disabled=fields.hidden;
    if(bill){
      if(fields.parentNode!==f||fields.nextElementSibling!==qr||qr.nextElementSibling!==$('.salePicker',f)){
        (depositsPanel||customerPanel).after(fields,qr);
      }
    }else if(hold){
      if(customerPanel.nextElementSibling!==(depositsPanel||$('.salePicker',f))) (depositsPanel||$('.salePicker',f)).before(customerPanel);
    }else if(qr.nextElementSibling!==customerPanel)qr.after(customerPanel);
    if(depositsPanel){
      depositsPanel.hidden=!hold&&!bill;
      const open=!!entering();
      const deposit=$('#newDeposit',f);
      $('#depositFields',f).hidden=!open;
      f.elements.anticipo.disabled=f.elements.via.disabled=!open;
      f.elements.anticipo.max=Math.max(0,total-paid);
      deposit.hidden=(!hold&&!open)||(!open&&total===paid&&total>0);
      deposit.setAttribute('aria-expanded',String(open));
      deposit.innerHTML=open?icon('minus',17)+' Quitar nuevo abono':icon('plus',17)+' Agregar abono';
      $('#consumo',f).textContent=money(total);
      $('#abonado',f).textContent=money(total-saldo);
      $('#pendiente',f).textContent=money(Math.max(0,saldo));
      $('#depositError',f).hidden=saldo>=0;
      $('#depositError',f).textContent=saldo<0?'Los abonos superan el consumo en '+money(-saldo)+'. Revisa los valores.':'';
    }
    $('.checkout span',f).textContent=hold?'Pendiente':covered?'Saldo cubierto':split?(credit?'A fiado':'Por cobrar'):method?'Total · '+method:'Total';
    $('.checkout strong',f).textContent=money(Math.max(0,saldo));
    submit.innerHTML=icon('check',18)+(hold?(bill?(entering()?' Guardar abono':' Guardar cambios'):' Abrir cuenta'):bill&&credit?' Confirmar fiado':bill?' Cerrar cuenta':' Guardar venta');
    qr.innerHTML=hold||covered?'':qrMarkup(method);qr.hidden=!qr.innerHTML;
    customerPanel.hidden=!named;
    $('#customer span',f).textContent=credit&&!bill?'¿A quién se le fía?':'Nombre del cliente';
    const name=f.elements.namedItem('name');
    name.disabled=!named;name.required=named;ready();
    $('#saleHint',f).textContent=hold?'Se reserva el inventario. El total entra en ventas al cerrar la cuenta.':
      covered?'Los abonos cubren la cuenta. Puedes cerrarla sin cobrar otra vez.':
      credit?'Se creará un solo fiado por '+money(Math.max(0,saldo))+' en Wallet.':
      bill?'Verifica el pago de '+money(Math.max(0,saldo))+'. El total se registrará en la caja actual.':'Verifica el pago antes de guardar la venta.';
  }
  function totals(){
    const count=cart.reduce((n,l)=>n+l.qty,0);
    $('#saleCount',f).textContent=num(count)+(count===1?' unidad':' unidades');
    const total=cart.reduce((n,l)=>n+l.qty*l.quoted,0);
    f.elements.total.value=total;
    f.elements.cart.value=JSON.stringify(cart);
    payment();
  }
  function lineName(l){
    if(l.idx!==undefined)return saved[l.idx].name;
    return products.get(l.id).name+l.extras.map(id=>' + '+products.get(id).name.split(' · ')[0]).join('');
  }
  function render(){
    warning.hidden=true;
    lines.innerHTML=cart.map((l,i)=>{
      const p=products.get(l.id),label=esc(lineName(l));
      const limit=l.idx!==undefined&&(saved[l.idx].especial||priceNow(l)!==l.quoted)?saved[l.idx].qty:Infinity;
      const max=Math.min(l.qty+available(p),limit,Math.floor(1e9/l.quoted));
      return `<div class="saleItem" data-index="${i}">
       <div class="saleCaption"><b>${label}</b>${tool('removeLine','trash','Quitar '+label)}</div>
       <div class="saleAmounts"><div class="stepper">
        ${tool('lessLine','minus','Restar una unidad de '+label,l.qty<=1?'disabled':'')}
        <input type="number" inputmode="numeric" required min="1" max="${max}" value="${l.qty}" aria-label="Unidades de ${label}">
        ${tool('moreLine','plus','Sumar una unidad de '+label,l.qty>=max?'disabled':'')}
       </div><span><strong>${money(l.qty*l.quoted)}</strong><small>${money(l.quoted)} c/u</small></span></div>
      </div>`;
    }).join('')||'<p class="muted">Busca un producto para agregarlo al carrito.</p>';
    totals();
  }
  function closeExtras(){
    pending=null;area.hidden=true;area.innerHTML='';
    query.disabled=false;browse.disabled=false;
    if(shortcuts)shortcuts.hidden=false;
    ready();
  }
  function add(p,extras=[]){
    const quoted=extras.reduce((sum,id)=>sum+products.get(id).price,p.price);
    if(available(p)<1)return notice('No quedan más unidades de este producto.');
    const invalid=lines.querySelector('input:invalid');
    if(invalid){showResults(false);invalid.reportValidity();return}
    if(+f.elements.total.value+quoted>1e9)return notice('Divide la venta en dos operaciones.');
    const same=cart.find(l=>!saved[l.idx]?.especial&&l.id===p.id&&l.quoted===quoted&&l.extras.join()===extras.join());
    if(same)same.qty++;
    else if(cart.length>=50)return notice('El carrito admite hasta 50 líneas.');
    else cart.unshift({id:p.id,qty:1,extras,quoted});
    closeExtras();render();
  }
  function pick(p){
    showResults(false);
    const tag=({Peceras:'Pecera',Granizados:'Granizado'})[p.category];
    const choices=tag?items.filter(q=>q.category==='Adicionales'&&q.free&&q.name.endsWith(' · '+tag)):[];
    if(!choices.length)return add(p);
    pending=p;area.hidden=false;
    if(shortcuts)shortcuts.hidden=true;
    warning.hidden=true;
    query.disabled=true;browse.disabled=true;
    area.innerHTML=`<div class="section-top"><b>${esc(p.name)}</b>${tool('cancelExtra','close','Cancelar producto')}</div>
      <small class="muted">Adicionales por bebida · Opcional</small>`+
      choices.map(q=>`<label class="tick"><input type="checkbox" value="${q.id}"><span>${esc(q.name.split(' · ')[0])}</span><b>+${money(q.price)}</b></label>`).join('')+
      action('addExtra','Agregar al carrito · '+money(p.price),'cart','subtle');
    ready();
  }
  const extras=()=>[...area.querySelectorAll('input:checked')].map(x=>+x.value);
  query.onfocus=query.oninput=()=>showResults(true);
  query.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('button:enabled',results)?.click()}
    if(e.key==='Escape'&&!results.hidden){e.preventDefault();showResults(false)}
  };
  browse.onclick=()=>showResults(results.hidden);
  f.elements.payment.onchange=payment;
  area.onchange=()=>{
    const unit=extras().reduce((sum,id)=>sum+products.get(id).price,pending.price);
    $('[data-act=addExtra]',area).innerHTML=icon('cart',19)+'Agregar al carrito · '+money(unit);
  };
  f.addEventListener('click',e=>{
    if(submitting)return;
    const b=e.target.closest('button');
    if(b?.dataset.pick)return pick(products.get(+b.dataset.pick));
    if(!e.target.closest('.salePicker')&&!results.hidden)showResults(false);
    if(!b||b.disabled)return;
    if(b.dataset.hold){
      hold=b.dataset.hold==='yes';
      if(b.dataset.hold==='fiado')f.elements.payment.value='Fiado';
      else if(bill&&f.elements.payment.value==='Fiado')f.elements.payment.value='';
      payment();
      if(hold&&!bill&&!f.elements.namedItem('name').value)f.elements.namedItem('name').focus();
      return;
    }
    if(b.dataset.act==='addExtra')return add(pending,extras());
    if(b.dataset.act==='cancelExtra')return closeExtras();
    const row=b.closest('.saleItem');
    if(!row)return;
    const i=+row.dataset.index;
    if(b.dataset.act==='removeLine'){cart.splice(i,1);render();return}
    const input=$('input',row);
    if(b.dataset.act==='moreLine')input.stepUp();else input.stepDown();
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  lines.oninput=e=>{
    const field=e.target,row=field.closest('.saleItem'),l=cart[+row.dataset.index];
    const qty=field.valueAsNumber;
    field.setCustomValidity('');
    if(!field.validity.valid){field.setCustomValidity('Indica de 1 a '+num(+field.max)+' unidades.');return}
    if(+f.elements.total.value+(qty-l.qty)*l.quoted>1e9){field.setCustomValidity('Divide la venta en dos operaciones.');return}
    warning.hidden=true;l.qty=qty;
    $('strong',row).textContent=money(qty*l.quoted);
    $('[data-act=moreLine]',row).disabled=qty>=+field.max;
    $('[data-act=lessLine]',row).disabled=qty<=1;
    totals();
  };
  f.addEventListener('submit',e=>{
    if(submit.disabled||!cart.length||pending||!results.hidden){e.preventDefault();e.stopPropagation()}
  });
  render();
}
function photoEditor(p){
 const has=!!p?.photo;
 return `<div class="photo-picker"><div class="preview">${has?productIcon(p.name):titleIcon('box','cream')}</div><div>
 <label class="subtle"><span>${has?'Cambiar foto':'Agregar foto'}</span><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Foto del producto" id="picture"></label>
 <button type="button" class="text-link" id="removePhoto" ${has?'':'hidden'}>Quitar foto</button>
 <small class="method">JPG, PNG o WebP · hasta 12 MB</small></div></div>`;
}
modal.addEventListener('change',async e=>{
 if(e.target.id!=='picture')return;
 const field=e.target, file=field.files[0], f=field.form;
 if(!file)return;
 const warning=$('.warning',f),submit=$('[type=submit]',f), remove=$('#removePhoto',f);
 field.disabled=submit.disabled=remove.disabled=true;warning.hidden=true;
 let url;
 try{
   if(file.size>12*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();
   const im=new Image();url=URL.createObjectURL(file);im.src=url;await im.decode();
   const board=document.createElement('canvas'), scale=Math.min(1,420/Math.max(im.width,im.height));
   board.width=Math.max(1,Math.round(im.width*scale));board.height=Math.max(1,Math.round(im.height*scale));
   const ctx=board.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,board.width,board.height);ctx.drawImage(im,0,0,board.width,board.height);
   const preview=board.toDataURL('image/jpeg',.84);
   f.dataset.photo=preview.split(',')[1];
   const pic=new Image();pic.className='drink';pic.src=preview;
   $('.preview',f).replaceChildren(pic);remove.hidden=false;
   $('.photo-picker label span',f).textContent='Cambiar foto';
 }catch{warning.textContent='Selecciona una foto JPG, PNG o WebP de hasta 12 MB.';warning.hidden=false}
 finally{if(url)URL.revokeObjectURL(url);field.value='';field.disabled=submit.disabled=remove.disabled=false}
});
modal.addEventListener('click',e=>{
 if(e.target.id!=='removePhoto')return;
 const f=e.target.form;f.dataset.photo='remove';e.target.hidden=true;
 $('.preview',f).innerHTML=titleIcon('box','cream');$('.photo-picker label span',f).textContent='Agregar foto';
});
function productDialog(p){
  const fields=p?hidden('id',p.id)+hidden('version',p.version):'';
  dialog(p?'Editar producto':'Agregar producto',form('product',fields+photoEditor(p)+nameField('Producto',p?.name)+numberField('Precio unitario (COP)','price',p?.price,0)+
    numberField('Costo unitario en COP · 0 si falta','cost',p?.cost||0,0)+
    `<label>Origen del costo<select name="ref"><option value="0">Factura o pendiente</option><option value="1" ${p?.ref?'selected':''}>Referencia web · verificar</option></select></label>
    <label>Sección en la carta<select name="category">${['Oculto','Cervezas','Licores','Granizados','Peceras','Bebidas','Adicionales'].map(x=>`<option ${p?.category===x?'selected':''}>${x}</option>`).join('')}</select></label>
    <label>Control de inventario<select name="free"><option value="0">Por unidades</option><option value="1" ${p?.free?'selected':''}>Siempre disponible</option></select></label>`+
    numberField('Existencias totales (unidades)','stock',p?.stock??0,0)+numberField('Unidades por caja o paquete','pack',p?.pack??1)+
    '<span class="muted">Para un adicional, termina el nombre en « · Pecera» o « · Granizado» según corresponda.</span>',p?'Guardar cambios':'Crear producto'));
  const f=$('form',modal), {category,free,pack,stock}=f.elements;
  const ajustar=()=>{
    const fijo=['Granizados','Peceras'].includes(category.value);
    if(fijo)free.value='1';
    free.closest('label').hidden=fijo;
    for(const campo of [stock,pack]){
      campo.closest('label').hidden=free.value==='1';
      campo.required=free.value==='0';
    }
    $('#always',f).hidden=!fijo;
  };
  free.closest('label').insertAdjacentHTML('afterend','<span id="always" class="ilimitado">Siempre disponible</span>');
  category.addEventListener('change',ajustar);free.addEventListener('change',ajustar);ajustar();
}
function paymentGroup(s){
  return data.sales.filter(l=>s.weborder?l.weborder===s.weborder:(l.ticket??l.id)===(s.ticket??s.id));
}
function pagoVenta(s,withFields=true){
  const lines=paymentGroup(s).slice().sort((a,b)=>a.id-b.id),head=lines[0];
  const value=lines.reduce((n,l)=>n+l.qty*l.price,0);
  const parts=lines.flatMap(l=>l.abonos||[]),balance=value-pagado(parts);
  const order=s.weborder&&data.orders.find(o=>o.id===s.weborder);
  const wallet=data.walletVentas?.[head.id],name=wallet?.name||s.cliente||order?.alias||'';
  const title=s.weborder?'Pedido #'+s.weborder:'Venta #'+(s.ticket??s.id);
  const fields=withFields&&nonce()+hidden('id',head.id)+hidden('version',head.revision_pago)+hidden('total',value)+hidden('old',head.payment);
  return {value,parts,balance,head,title,fields,name,wallet};
}
function paymentButton(s){
  if(s.revision_pago==null||!paymentGroup(s).some(l=>l.qty*l.price>0))return '';
  const {parts,balance}=pagoVenta(s,false),attr=`data-id="${s.id}"`;
  const edit=balance||data.admin&&parts.some(a=>a.medio!=='Wallet')?action('changePayment','Cambiar medio de pago','wallet','subtle editPayment',attr):'';
  const resumen=parts.length?`<dl>${parts.map(a=>`<div><dt>Abono · ${esc(a.medio)}</dt><dd>${money(a.importe)}</dd></div>`).join('')}${balance?`<div><dt>${esc(s.payment)}</dt><dd>${money(balance)}</dd></div>`:''}</dl>`:'';
  return resumen+(data.walletVentas?action('reopenSale','Reabrir como cuenta','cart','subtle editPayment reopen',attr):'')+edit;
}
function metodoOptions(selected,options=paymentMethods){
  return options.map(m=>`<option ${m===selected?'selected':''}>${esc(m)}</option>`).join('');
}
function reopenSale(s){
  const {value,parts,balance,head,title,fields,name,wallet}=pagoVenta(s);
  const anterior=pagado(parts)+(wallet?.paid||0);
  const preguntar=!wallet&&balance>0;
  dialog('Reabrir como cuenta',form('reopenSale',fields+hidden('origen',head.ticket)+hidden('wallet',wallet?.paid||0)+
    `<div class="section-top"><b>${title}</b><strong>${money(value)}</strong></div>`+
    nameField('Nombre del cliente',name)+
    (anterior?`<small class="muted">Se conservan ${money(anterior)} de abonos anteriores.</small>`:'')+
    (preguntar?`<label>¿Cuánto recibiste de los ${money(balance)} registrados en ${esc(head.payment)}?
      <select name="modo" required><option value="">Elige una opción</option>
      <option value="all">Todo · Conservar como abono</option>${balance>1?'<option value="part">Solo una parte</option>':''}
      <option value="none">Nada · Dejar pendiente</option></select></label>
      <label hidden>Valor recibido (COP)<input type="number" name="parcial" min="1" max="${balance-1}" step="1" inputmode="numeric" required disabled></label>
      <label hidden>Medio del abono<select name="via" disabled required>${metodoOptions(head.payment)}</select></label>`:'')+
     hidden('recibido',0)+`<div class="section-top" id="reopenDue"><b>Saldo pendiente</b><strong></strong></div>
     <small class="muted">${wallet?'El saldo saldrá de Wallet y quedará en la cuenta abierta. ':''}Se retirará de las ventas de ${dateText(s.day)} y contará el día que vuelvas a cerrarla. Los productos conservarán su precio.</small>`,'Reabrir cuenta'));
  const f=$('form[data-type=reopenSale]',modal),e=f.elements;
  function preview(){
    const mode=e.modo?.value,amount=mode==='all'?balance:mode==='part'?Number(e.parcial.value):0;
    if(preguntar){
      e.parcial.disabled=e.parcial.closest('label').hidden=mode!=='part';
      e.via.disabled=e.via.closest('label').hidden=mode!=='all'&&mode!=='part';
    }
    e.recibido.value=amount;
    $('#reopenDue strong').textContent=preguntar&&(!mode||mode==='part'&&!e.parcial.validity.valid)?'—':money(value-anterior-amount);
  }
  f.oninput=f.onchange=preview;preview();
}
function changePayment(s){
  if(!s||s.revision_pago==null)return;
  const {value,parts,balance,title,fields,name}=pagoVenta(s);
  const targets=[...(balance?[{medio:s.payment,importe:balance}]:[]),...parts.filter(a=>data.admin&&a.medio!=='Wallet')];
  const selector=parts.length?`<label>Pago a corregir<select id="payTarget">${targets.map((a,i)=>`<option value="${i}">${a.id?'Abono':'Saldo'} · ${money(a.importe)} · ${esc(a.medio)}</option>`).join('')}</select></label>`:'';
  dialog('Cambiar medio de pago',form('changePayment',fields+
    `<div class="section-top"><b>${title}</b><strong>${money(value)}</strong></div>
     ${selector}<div id="paymentPart"></div>
     <label>Nuevo medio de pago<select name="payment" required></select></label>
     <div id="newDebtor" hidden>${nameField('Nombre del cliente',name)}</div>
     <p class="muted" id="paymentHint" aria-live="polite"></p>`,'Guardar cambio'));
  const f=$('form[data-type=changePayment]',modal),customer=f.elements.namedItem('name');
  const choice=$('#payTarget',f),current=()=>targets[choice?.value||0];
  function update(){
    const credit=f.elements.payment.value==='Fiado',a=current();
    $('#newDebtor',f).hidden=!credit;customer.disabled=!credit;
    $('.warning',f).hidden=true;
    $('[type=submit]',f).textContent=credit?'Pasar a fiado':'Guardar cambio';
    $('#paymentHint',f).textContent=a.id?'Solo cambiará el medio de este abono.':credit?
      'Se creará un solo fiado por '+money(balance)+' en Wallet. Los abonos se conservan.':
      s.payment==='Fiado'?'Si aún no hay abonos en Wallet, se retirará la deuda. Verifica que recibiste el saldo.':
      'Se corregirá el registro de '+money(balance)+'. Verifica el pago recibido.';
  }
  function options(){
    const a=current();
    $('#paymentPart',f).innerHTML=(a.id?hidden('abono',a.id)+hidden('anterior',a.medio):'')+
      `<span>Medio actual · <b>${esc(a.medio||'Sin medio')}</b></span>`;
    f.elements.payment.innerHTML='<option value="">Elige el medio</option>'+metodoOptions('',(a.id?paymentMethods:[...paymentMethods,'Fiado']).filter(x=>x!==a.medio));
    update();
  }
  if(choice)choice.onchange=options;
  f.elements.payment.onchange=update;options();
}
function correction(s){
  if(s.weborder)return dialog('Pedido #'+s.weborder,`<p>${esc(s.name)} · ${num(s.qty)} × ${money(s.price)}</p><p>Venta confirmada desde Dulciclientes. Las líneas de un pedido cerrado se conservan juntas.</p>`+paymentButton(s)+pageButton('pedidos','Ver pedidos','bag'));
  dialog('Venta #'+(s.ticket??s.id),form('correct',cuentaCerrada(s)+hidden('id',s.id)+hidden('old',s.qty)+
    `<p><b>${esc(s.name)}</b><br>${s.qty?'Precio por unidad · '+money(s.price):'Venta anulada'} · ${fechaMovimiento(s)}<br>${esc(s.payment||'Sin medio')} · ${esc(s.actor||'Demo')}</p>`+
    paymentButton(s)+numberField('Cantidad correcta','qty',s.qty,0)+'<p class="muted">Usa 0 para anular este producto. Al guardar, las existencias y el balance se ajustan automáticamente.</p>','Guardar cambios'));
}
function cierreCaja(){
  const lista=data.openSales;
  if(!permiteCierre()||!lista)return;
  const ventas=data.sales.map(l=>[l.id,l.qty,l.price,l.revision_pago]);
  const total=dayTotal();
  const resumen=lista.map(c=>[c.id,c.version,c.total,pagado(c.abonos)]);
  const pendiente=lista.reduce((n,c)=>n+c.total-pagado(c.abonos),0);
  const filas=lista.map(c=>{
    const anticipo=pagado(c.abonos),saldo=c.total-anticipo;
    return `<div><dt>${esc(c.cliente)} · #${c.id}<small>Consumo ${money(c.total)} · Abonado ${money(anticipo)}</small></dt>
      <dd>${saldo?money(saldo):'Pagada'}</dd></div>`;
  }).join('');
  dialog('Cerrar caja',form('closeRegister',nonce()+hidden('day',data.today)+hidden('resumen',JSON.stringify(resumen))+hidden('ventas',JSON.stringify(ventas))+
    `<p>Caja del ${dateText(data.today)} · ${num(total.entries)} ${total.entries===1?'venta registrada':'ventas registradas'} por ${money(total.amount)}.</p>`+
    (lista.length?`<p>Se cerrarán las cuentas de todos los turnos. Solo lo pendiente irá a Fiados.</p>
    <dl class="billDetail" tabindex="0" aria-label="Cuentas del cierre">${filas}</dl>
    <div class="section-top"><b>Total a fiados</b><strong>${money(pendiente)}</strong></div>
    <small class="muted">Si falta un abono, regístralo antes de cerrar.</small>`:'<p>No hay cuentas abiertas. No se generarán fiados.</p>')+
    `<p>La caja del <b>${short(D.shift(data.today,1))}</b> empezará ahora. Las siguientes ventas quedarán allí con su hora real. A las 06:00 seguirá abierta esa misma caja.</p>`,'Confirmar cierre'));
}
function detalleFiado(d){
  if(!d.lineas?.length)return d.ticket?'<p class="muted">Comprobante sin productos vigentes.</p>':'<p class="muted">Fiado independiente sin productos asociados.</p>';
  const total=d.lineas.reduce((s,l)=>s+l.qty*l.price,0);
  const filas=d.lineas.map(l=>`<div><dt class="product-name">${productIcon(data.products.find(p=>p.id===l.product)?.name||l.name)}<span>${esc(l.name)}<small>${num(l.qty)} × ${money(l.price)}</small></span></dt><dd>${money(l.qty*l.price)}</dd></div>`).join('');
  return `<section><b>${esc(d.name)} · Venta #${d.ticket}${d.weborder?' · Pedido #'+d.weborder:''}</b>
   <dl class="billDetail">${filas}<div><dt>Consumo</dt><dd>${money(total)}</dd></div>
   ${total>d.amount?`<div><dt>Abonado antes de fiar</dt><dd>${money(total-d.amount)}</dd></div>`:''}
   ${d.paid?`<div><dt>Abonos en Wallet</dt><dd>${money(d.paid)}</dd></div>`:''}
   <div><dt>Saldo pendiente</dt><dd id="debtBalance">${money(d.amount-d.paid)}</dd></div></dl></section>`;
}
function accountDialog(d){
  dialog('Dulcideudor · Abonos',form('account',detalleFiado(d)+hidden('id',d.id)+hidden('oldpaid',d.paid)+hidden('oldamount',d.amount)+hidden('oldname',d.name)+
  nameField('Nombre del dulcideudor',d.name)+numberField('Deuda inicial (COP)','amount',d.amount)+numberField('Abonos acumulados (COP)','paid',d.paid,0)+
  '<span class="muted">Escribe el total abonado hasta la fecha, incluyendo el último pago.</span>'+ (d.paid<d.amount?action('pagarTodo','Saldar fiado','wallet'):'')+'<div class="section-top"><span>Saldo pendiente</span><b id="outstanding"></b></div>','Actualizar saldo'));
  if(d.ticket)$('input[name=amount]',modal).readOnly=true;
  updateAccount();
}
function updateAccount() {
  const f=$('form[data-type=account]',modal);
  if(!f)return;
  f.elements.paid.max=f.elements.amount.value;
  $('#outstanding').textContent=money(Number(f.elements.amount.value)-Number(f.elements.paid.value));
  if($('#debtBalance',f))$('#debtBalance',f).textContent=$('#outstanding').textContent;
}
function alertDialog(){
  const items=stockAlerts();
  dialog('Alertas de inventario',items.length?
    '<p class="muted">Queda menos de una caja de estos productos.</p><div class="alerts">'+items.map(p=>`<button class="section-top" data-act="editProduct" data-id="${p.id}"><span>${esc(p.name)}</span><b>${p.stock?p.stock+' uds.':'Agotado'}</b></button>`).join('')+'</div>':
    '<p class="muted">No hay productos por reponer.</p>');
}
function team(){
 const cards=(data.team||[]).map(r=>`<div class="section-top"><span>${esc(r.email)} · ${r.active?(r.cambio?'Clave temporal':'Activo'):'Inactivo'}</span>${r.active?action('disable','Desactivar','','subtle','data-nick="'+esc(data.directo?r.email.split('@')[0]:r.email.split('@')[0].slice(0,-3))+'"'):''}</div>`).join('');
 dialog('Personal',cards+form('team',`<label>Usuario · se añade ${data.directo?'':'nea'}@${esc(data.domain)}<input name="nick" required pattern="[a-zA-Z0-9._\\-]{1,35}" maxlength="35"></label><label>Contraseña ${data.directo?'temporal':'individual'}<input type="password" required name="password" minlength="12" autocomplete="new-password"></label><p class="muted">Si ya existe, se reactiva y cambia su clave. ${data.directo?'Deberá elegir una nueva al entrar.':'Puede registrar ventas, fiados y atender pedidos.'}</p>`,'Guardar acceso'));
}
function connectBusiness(){
  const el=document.querySelector('meta[name="cliente-dulcinea"]');
  if(!caja.demo||!el)return;
  let host='https://dulcinea.amplify.app';
  try{host=localStorage.getItem('dulHost')||host}catch{}
  dialog('Conectar al servidor',form('connect',
    '<p>Usa la dirección HTTPS de la caja de tu negocio. Las ventas de la demo quedan separadas.</p>'+
    '<label>Dirección del servidor<input type="url" name="address" required autocomplete="off" placeholder="https://dulcinea.amplify.app" value="'+esc(host)+'"></label>'+
    '<p class="muted">Comprueba el dominio con administración antes de ingresar tus datos. Para volver a la demo, abre la app de nuevo.</p>','Abrir la caja'));
}
async function revisarApertura(){
  if(!data.admin||!data.apertura||caja.demo)return;
  dialog('Reiniciar ventas','<p class="muted" role="status">Consultando movimientos…</p>');
  const loading=$('p',modal);
  try{
    const {resumen:r,revision}=await caja.save('revisarApertura',{});
    if(!modal.open||!loading.isConnected)return;
    dialog('Reiniciar ventas',form('reiniciarVentas',hidden('revision',revision)+`
      <p>Se borrarán los movimientos anteriores a la actualización del carrito. Esta acción es irreversible y no crea una copia.</p>
      <dl>${[['Ventas',num(r.ventas)],['Importe',money(r.importe)],['Pedidos',num(r.pedidos)],['Fiados de ventas',num(r.fiados)],['Abonos de esos fiados',money(r.abonos)],['Canjes',num(r.canjes)],['Unidades a devolver',num(r.unidades)]].map(([key,n])=>`<div><dt>${key}</dt><dd>${n}</dd></div>`).join('')}</dl>
      <small class="muted">Se conservan los gastos, los fiados independientes, el catálogo, los clientes, el equipo y la configuración. Las ventas nuevas (${num(r.posteriores)}) y los pedidos nuevos se mantienen.</small>
      <label>Escribe REINICIAR<input required name="confirmar" pattern="REINICIAR" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <label>Código nuevo de Google Authenticator<input required type="text" name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="6 dígitos"></label>`,'Reiniciar sin copia'));
  }catch(err){
    if(loading.isConnected)loading.textContent=err.message;
  }
}
function musicDialog(){
  dialog('Cola musical',`<div class="musicDesk">
    <div class="musicSync" aria-live="polite">Consultando la barra…</div>
    <details class="musicProfile">
     <summary>Mi cuenta de Spotify</summary>
     <div class="musicConnect"></div>
     <p>Accesos personales · Guardar el perfil no conecta la cola.</p>
     <a href="https://accounts.spotify.com/login" target="_blank" rel="noopener noreferrer">Abrir Spotify e iniciar sesión ↗</a>
     <a href="https://open.spotify.com/playlist/7d2XiRgOIzexHx4MQRaKCS" target="_blank" rel="noopener noreferrer">Dulcinea Radio · Ver playlist ↗</a>
     <a class="musicUser" hidden target="_blank" rel="noopener noreferrer">Abrir mi perfil ↗</a>
     <label>Enlace del perfil<input type="url" maxlength="400" autocomplete="off" placeholder="https://open.spotify.com/user/…" id="musicProfile"></label>
     <div class="actions"><button class="subtle" type="button" data-music="borrar">Quitar</button><button class="primary" type="button" data-music="perfil">Guardar perfil</button></div>
     <small role="status" class="musicSaved"></small>
    </details>
    <div class="musicBody"></div></div>`);
  const root=$('.musicDesk',modal),body=$('.musicBody',root),status=$('.musicSync',root),profile=$('#musicProfile',root),user=$('.musicUser',root),feedback=$('.musicSaved',root);
  let current,busy=false,sequence=0,reading=false;
  function paint(state){
    const before=current;
    current=state;
    if(!before||before.perfil!==state.perfil){
      if(!before&&!profile.value||before&&profile.value===before.perfil)profile.value=state.perfil;
      user.hidden=!state.perfil;
      if(state.perfil)user.href=state.perfil;else user.removeAttribute('href');
      $('[data-music=borrar]',root).disabled=!state.perfil;
    }
    if(JSON.stringify(before)===JSON.stringify(state))return;
    const actual=state.items.find(t=>t.estado==='sonando'),waiting=state.items.filter(t=>t.estado==='espera');
    const btn=(op,text,id=0,attr='')=>`<button class="subtle" type="button" data-music="${op}" data-id="${id}" ${attr}>${text}</button>`;
    const sp=state.spotify;
    const warning=sp.conectado&&sp.aviso?`<p role="alert">${esc(sp.aviso)} El envío automático está en pausa.</p>`:'';
    $('.musicConnect',root).innerHTML=!sp.disponible?
      '<p>Cola en Adminea. Para enviar directamente a Spotify falta registrar y autorizar la integración de Dulcinea.</p><a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer">Spotify for Developers ↗</a>':
      sp.conectado?'<p>Spotify conectado por 12 horas. Quitar temas de Adminea o desconectar no los retira de Spotify.</p>'+btn('desconectar','Desconectar Spotify'):
      '<p>Conecta tu cuenta para enviar las nuevas solicitudes durante 12 horas. Solo para usos autorizados. Los clientes no tendrán acceso a tu sesión.</p>'+btn('conectar','Conectar Spotify');
    const estado={enviado:'En Spotify',enviando:'Enviando…',revisar:'Revisar en Spotify',pendiente:'Pendiente de envío'};
    const line=t=>`<div class="musicTitle"><b>${esc(t.titulo)}</b><small>${esc(t.artista)}</small>${estado[t.envio]?'<small>'+estado[t.envio]+'</small>':''}</div>`;
    body.innerHTML=`<div class="musicHead"><b>${state.abierta?'Recibiendo canciones':'Solicitudes en pausa'}</b>${state.abierta?btn('pausar','Pausar'):btn('abrir','Reanudar')}</div>
    ${actual?`<div class="musicLive"><small>SONANDO EN EL LOCAL</small><div>${line(actual)}${btn('terminar','Finalizar',actual.id)}</div></div>`:''}
    ${warning}<p class="muted">Marca «Suena» cuando empiece la canción en el local. Los clientes verán el cambio en la carta.</p>
    <b>En espera · ${waiting.length}</b>
    <div class="musicLines">${waiting.map((t,i)=>`<div><small>${i+1}</small>${line(t)}
     ${btn('actual','Suena',t.id,'aria-label="Marcar sonando '+esc(t.titulo)+'"')}
     ${btn('quitar',icon('close',16),t.id,'aria-label="Quitar '+esc(t.titulo)+'"')}</div>`).join('')||'<p class="muted">Las solicitudes de Dulciclientes aparecerán aquí.</p>'}</div>`;
  }
  async function sync(fields){
    if(busy||!fields&&reading)return;
    const id=++sequence,editing=fields?.op==='perfil';
    if(fields){busy=true;root.setAttribute('aria-busy','true')}
    else reading=true;
    try{
      const state=await caja.music(fields);
      if(!root.isConnected||!modal.open||id!==sequence)return;
      if(fields?.op==='conectar'){
        if(new URL(state.url).origin==='https://accounts.spotify.com')location.assign(state.url);
        return;
      }
      paint(state);
      if(editing){profile.value=state.perfil;feedback.textContent=state.perfil?'Perfil guardado.':'Perfil retirado.'}
      status.textContent='';
    }catch(e){
      if(id!==sequence)return;
      (editing?feedback:status).textContent=e.message;
    }finally{
      if(fields){busy=false;root.removeAttribute('aria-busy')}
      else reading=false;
    }
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-music]');
    if(!b||busy)return;
    const op=b.dataset.music;
    if(op==='perfil'||op==='borrar'){
      if(op==='perfil'&&!profile.value.trim()){feedback.textContent='Pega el enlace de tu perfil.';return}
      return sync({op:'perfil',perfil:op==='borrar'?'':profile.value.trim()});
    }
    sync({op,id:b.dataset.id,anterior:current?.items.find(t=>t.estado==='sonando')?.id||0});
  });
  const timer=setInterval(()=>{
    if(document.hidden||reading||busy)return;
    const push=current?.spotify?.conectado&&!current.spotify.aviso&&current.items.some(t=>['pendiente','enviando'].includes(t.envio));
    sync(push?{op:'sincronizar'}:undefined);
  },8000);
  modal.addEventListener('close',()=>clearInterval(timer),{once:true});
  sync();
}
function profile(){
  dialog(data.admin?'Adminea':'Dulcipersonal',`<img class="bigCat" src="assets/perfil.png" alt=""><div class="menu">${data.admin?action('inventory','Administración · Inventario','box')+action('product','Agregar producto','plus')+action('team','Personal','user')+action('qrMenu','QR de cobro','wallet')+action('shop','Dulciclientes · VIP y carta','bag')+(caja.music?action('music','Música y Spotify','wave'):''):''}${action('refresh','Actualizar datos','refresh')+action('intro','Reproducir entrada','grid')}`+
  (caja.demo?action('role',data.admin?'Ver como personal':'Ver como administración','user')+(document.querySelector('meta[name="cliente-dulcinea"]')?action('connect','Conectar al servidor','lock'):'')+action('demo','Acerca de la demo','info'):
    (data.admin&&data.apertura?action('revisarApertura','Reiniciar ventas','lock'):'')+action('logout','Cerrar sesión','exit'))+'</div><firma-dn></firma-dn>');
}
function demo(){
  dialog('Datos de demostración',`<p>Esta vista usa el catálogo inicial y ventas ficticias. Puedes probar los cambios en esta pestaña sin afectar la caja del negocio.</p><p class="muted">Al cerrar la pestaña o cambiar de día, la demostración vuelve al estado inicial.</p>${action('reset','Restablecer la demo','refresh')}`);
}
function aboutBreakdown(){
  const m=scope(),parts=repartoPeriodo(m);
  dialog('Ventas por producto',`<p class="muted">Participación de cada producto en las unidades vendidas durante el período ${m.label}. Se excluyen las ventas anuladas.</p>
   <dl>${parts.map(p=>`<div><dt>${esc(p.name)}</dt><dd>${p.units} uds. · ${money(p.amount)}</dd></div>`).join('')}</dl>`);
}
function go(page,day=data.day===data.today?null:data.day){
  if(modal.open)modal.close();
  return load(day,page,'page');
}
const messages={closeRegister:'Caja cerrada',reopenSale:'Venta reabierta',changePayment:'Medio de pago actualizado',openSale:'Cuenta abierta guardada',closeSale:'Cuenta cerrada · Venta registrada',cancelOpenSale:'Cuenta cancelada · Inventario liberado',reiniciarVentas:'Ventas reiniciadas e inventario actualizado',fiel:'Cliente registrado',quitarFiel:'Cliente retirado',expense:'Gasto registrado',voidExpense:'Gasto anulado',paycode:'QR actualizado',shopSettings:'Carta actualizada',manageOrder:'Pedido actualizado',team:'Personal actualizado',sale:'Venta registrada',debt:'Deuda registrada',product:'Inventario actualizado',account:'Saldo actualizado',correct:'Venta actualizada'};
modal.addEventListener('submit',async e=>{
  e.preventDefault();
  if(submitting)return;
  const f=e.target,type=f.dataset.type,fields=Object.fromEntries(new FormData(f));
  const warning=$('.warning',f),submit=$('[type="submit"]',f);
  if(type==='connect'&&caja.demo){
    let dest;
    try{dest=new URL(fields.address)}catch{}
    if(!dest||dest.protocol!=='https:'||dest.username||dest.password||dest.pathname!=='/'||dest.search||dest.hash){
      warning.hidden=false;warning.textContent='Escribe únicamente el dominio con https:// y sin rutas.';return;
    }
    try{localStorage.setItem('dulHost',dest.origin)}catch{}
    location.assign(dest.origin+'/');
    return;
  }
  if(type==='date'){modal.close();await load(fields.day,view.page);return}
  if(type==='correct' && +fields.qty===0 && +fields.old>0 && !f.dataset.confirmed){
    warning.textContent='Vas a anular este producto y devolver las unidades al inventario. Pulsa «Confirmar anulación» para continuar.';
    warning.hidden=false;f.dataset.confirmed='yes';submit.textContent='Confirmar anulación';return;
  }
  warning.hidden=true;submitting=true;submit.disabled=true;
  if(['reopenSale','sale','changePayment'].includes(type))f.inert=true;
  try {
    if(type==='product'&&f.dataset.photo)fields.image=f.dataset.photo;
    if(type==='paycode'&&fields.remove!=='1'){
      if(!f.dataset.qr)throw Error('Selecciona un QR legible.');
      fields.image=caja.demo?f.dataset.qr:f.dataset.qr.split(',')[1];
    }
    const op=type==='sale'?f.dataset.operation:type;
    // La jornada vigente se resuelve al guardar. Respetamos las fechas históricas explícitas.
    if(data.corte&&fields.day===data.today&&['sale','debt','expense'].includes(op))fields.jornada='actual';
    await caja.save(op,fields);
    modal.close();
    resetFilters();
    const showTabs=(op==='manageOrder'&&fields.payment==='Cuenta abierta')||op==='reopenSale'||op==='openSale'||op==='closeSale'||op==='cancelOpenSale';
    const page=op==='closeRegister'&&data.openSales.some(c=>c.total>pagado(c.abonos))?'cartera':showTabs&&!['resumen','ventas'].includes(view.page)?(data.admin?'ventas':'caja'):view.page;
    const fiado=fields.payment==='Fiado'&&['changePayment','closeSale','manageOrder','sale'].includes(op);
    const destino=op==='closeRegister'||showTabs||fields.jornada==='actual'?null:fields.day||(data.day===data.today?null:data.day);
    await load(destino,page,page===view.page?'stay':'page',fiado?'Venta registrada como fiado':op==='closeRegister'?'Caja cerrada · Se abrió la del '+short(D.shift(fields.day,1)):messages[op]);
    if(op==='reopenSale'){
      const bill=data.openSales?.find(c=>c.origen===+fields.origen);
      if(bill&&!modal.open)saleDialog(bill);
    }
  } catch(err){
    warning.hidden=false;
    warning.textContent=err.message==='Failed to fetch'?'Se perdió la conexión. Verifica el registro antes de intentar de nuevo.':err.message;
    warning.scrollIntoView({block:'nearest'});
  } finally {submitting=false;submit.disabled=false;if(['reopenSale','sale','changePayment'].includes(type))f.inert=false}
});
modal.addEventListener('input',e=>{
  if(e.target.form?.dataset.type==='correct'){
    const f=e.target.form;
    delete f.dataset.confirmed;$('.warning',f).hidden=true;$('[type="submit"]',f).textContent='Guardar cambios';
  }
  updateAccount();
});
modal.addEventListener('cancel',e=>{if(submitting)e.preventDefault()});
modal.addEventListener('click',e=>{
  if(e.target!==modal||submitting)return;
  const b=modal.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();
});
document.addEventListener('click',async e=>{
  const el=e.target.closest('button');
  if(!el||el.disabled||submitting)return;
  const {act,page,id}=el.dataset;
  if(page){await go(page);return}
  switch(act){
    case 'pagarTodo':{
      const f=el.form;f.elements.paid.value=f.elements.amount.value;updateAccount();
      break;}
    case 'fiel':dialog('Registrar cliente fiel',form('fiel','<label>Celular<input type="tel" name="telefono" required minlength="8" maxlength="30" autocomplete="off" placeholder="Celular o indicativo y número"></label><small class="muted">Para Colombia basta con 10 dígitos.</small>','Registrar'));break;
    case 'quitarFiel':{
      const p=data.fieles.find(x=>x.id===+id);
      if(p)dialog('Quitar cliente fiel',form('quitarFiel',hidden('id',p.id)+hidden('telefono',p.telefono)+`<p>¿Quitar +${esc(p.telefono)} de la lista de clientes fieles?</p>`,'Quitar'));
      break;}
    case 'rank':view.rank=el.dataset.rank;draw();break;
    case 'person':view.query=el.dataset.person;view.filter='all';draw();$('#rows').scrollIntoView({block:'center',behavior:'smooth'});break;
    case 'newExpense':expenseDialog();break;
    case 'voidExpense':{
      const x=data.expenses.find(x=>x.id===+id);
      if(x)dialog('Anular gasto',form('voidExpense',hidden('id',x.id)+`<p>Se retirará el pago a ${esc(x.label)} por ${money(x.amount)} de los informes.</p>`,'Confirmar anulación'));
      break;}
    case 'qrMenu':qrMenu();break;
    case 'editCode':qrEditor(id);break;
    case 'removeCode':dialog('Quitar QR',form('paycode',hidden('kind',id)+hidden('remove',1)+'<p>Se retirará el QR de '+scanMethods[id]+' de la caja y la carta.</p>','Quitar'));break;
    case 'music':if(data.admin&&caja.music)musicDialog();break;
    case 'shop':shopDialog();break;
    case 'orderView':orderDialog(id);break;
    case 'orderAction':orderAction(id,el.dataset.status);break;
    case 'retry': await load(null,'resumen','init');break;
    case 'cancel': modal.close();break;
    case 'date': openDate5();break;
    case 'today': modal.close();await load(null,view.page);break;
    case 'inventory':await go('inventario');break;
    case 'team':if(caja.demo)dialog('Personal','<p>Prueba el perfil de ventas y fiados sin crear una cuenta. La administración de claves está disponible en el servidor.</p>'+action('role','Ver como personal','user','primary'));else team();break;
    case 'disable':dialog('Desactivar acceso',form('team',hidden('nick',el.dataset.nick)+hidden('disable',1)+'<p>Se cerrarán las sesiones de '+esc(el.dataset.nick)+'.</p>','Desactivar'));break;
    case 'medios':medios();break;
    case 'connect':connectBusiness();break;
    case 'profile':profile();break;
    case 'revisarApertura':await revisarApertura();break;
    case 'demo':demo();break;
    case 'intro': modal.close();motion.intro(true);break;
    case 'alerts':alertDialog();break;
    case 'breakInfo':aboutBreakdown();break;
    case 'resumeSale':{
      const bill=data.openSales?.find(c=>c.id===+id);
      if(bill)saleDialog(bill);
      break;
    }
    case 'cancelTab':{
      const bill=data.openSales?.find(c=>c.id===+id);
      if(bill)dialog('Cancelar cuenta #'+bill.id,form('cancelOpenSale',nonce()+hidden('id',bill.id)+hidden('version',bill.version)+
        `<p>¿Cancelar la cuenta de <b>${esc(bill.cliente)}</b> por ${money(bill.total)}? Se devolverán al inventario los productos guardados. No se registrará una venta.</p>`,'Confirmar cancelación'));
      break;
    }
    case 'closeRegister': cierreCaja();break;
    case 'sale': saleDialog();break;
    case 'debt': dialog('Agregar fiado',form('debt',nonce()+(data.admin?dateField():hidden('day',data.today))+nameField('Nombre del dulcideudor')+numberField('Valor adeudado (COP)','amount')+'<span class="muted">Solo para deudas independientes. Si vendes un producto a crédito usa Nueva venta y elige Fiado.</span>','Guardar deuda'));break;
    case 'product': productDialog();break;
    case 'editProduct':productDialog(data.products.find(p=>p.id===+id));break;
    case 'editSale': openReceipt(+id);break;
    case 'reopenSale':
    case 'changePayment':{
      const f=el.form;
      if(f?.dataset.type==='correct'&&f.elements.qty.value!==f.elements.old.value){
        const w=$('.warning',f);w.hidden=false;w.textContent='Guarda primero la cantidad o vuelve al valor anterior.';return;
      }
      const row=data.sales.find(l=>l.id===+id);
      if(row)(act==='reopenSale'?reopenSale:changePayment)(row);
      break;
    }
    case 'editLine': correction(data.sales.find(s=>s.id===+id));break;
    case 'account': accountDialog(data.debts.find(d=>d.id===+id));break;
    case 'lookup':await go('ventas',el.dataset.date);break;
    case 'period': view.period=el.dataset.period;draw();break;
    case 'mask': view.visible=!view.visible;draw();break;
    case 'line':case 'bars':view.style=act;draw();break;
    case 'refresh':modal.close();await load(data.day===data.today?null:data.day,view.page,'stay','Datos actualizados');break;
    case 'next':view.limit+=20;refreshList();break;
    case 'role': if(caja.demo){caja.switchRole();await go('resumen')}break;
    case 'reset':if(caja.demo){caja.reset();view.period='month';view.visible=true;await go('resumen',data.today)}break;
    case 'logout':
      try{await caja.logout()}catch{message('Sin conexión. No se pudo cerrar la sesión.')}break;
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='tabSearch'){
    const term=normalize(e.target.value.trim());
    for(const row of app.querySelectorAll('.openRows button'))row.hidden=!normalize(row.textContent).includes(term);
    $('#tabEmpty').hidden=!!$('.openRows button:not([hidden])');
  }
  if(e.target.id==='query'){view.query=e.target.value;view.limit=20;refreshList()}
});
document.addEventListener('change',e=>{
  if(e.target.dataset.choice==='range'){view.range=Number(e.target.value);draw()}
  if(e.target.dataset.choice==='filter'){view.filter=e.target.value;view.limit=20;view.page==='cartera'?draw():refreshList()}
});
function fromUrl(mode){
  if(modal.open)modal.close();
  return load(new URL(location.href).searchParams.get('day'),safePage(location.hash.slice(1)),mode);
}
window.addEventListener('popstate',()=>fromUrl('history'));
window.addEventListener('pageshow',e=>{if(e.persisted)fromUrl('history')});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible' && data && !modal.open && !submitting)load(data.day===data.today?null:data.day,view.page);
});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let drag,hold,ignore=0;
function glassNav(from){
 const bar=$('nav'), active=$('nav [aria-current]');
 if(!active)return;
 const lens=document.createElement('i');
 lens.className='lens';bar.prepend(lens);
 const place=()=>{lens.style.width=active.offsetWidth+'px';lens.style.transform='translateX('+active.offsetLeft+'px)'};
 place();
 if(!reduced.matches&&from!==undefined&&from!==active.offsetLeft)lens.animate([{transform:'translateX('+from+'px) scale(.96)'},{transform:'translateX('+((from+active.offsetLeft)/2)+'px) scale(1.24,.92)',offset:.4},{transform:lens.style.transform+' scale(1)'}],{duration:460,easing:'cubic-bezier(.25,.72,.25,1)'});
 bar.onpointerdown=e=>{
  if(e.button)return;
  drag={x:e.clientX,bar,lens,place};
 };
}
window.addEventListener('resize',()=>{const b=$('nav [aria-current]'),l=$('.lens');if(b&&l){l.style.width=b.offsetWidth+'px';l.style.transform='translateX('+b.offsetLeft+'px)'}});
document.addEventListener('click',e=>{if(performance.now()<ignore&&e.detail){e.stopImmediatePropagation();e.preventDefault()}},true);
function spotlight(card){
 if(modal.open)return;
 const item=card.cloneNode(true);
 item.inert=true;
 item.style.transform='';
 item.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
 modal.innerHTML='<div class="zoom"></div>';
 const zoom=$('.zoom',modal);
 zoom.append(item);
 modal.removeAttribute('aria-labelledby');
 modal.setAttribute('aria-label',card.matches('.plastic')?'DULCICARD':'Detalle');
 modal.showModal();
}
document.addEventListener('click',e=>{
 if(modal.open&&$('.zoom',modal)){
   e.stopImmediatePropagation();modal.close();return;
 }
 if(modal.open)return;
 const item=e.target.closest('.plastic,.stat,.small-stats>div');
 if(item&&!e.target.closest('button:not(.cover),select,input,a')){
   e.stopImmediatePropagation();spotlight(item);
 }
},true);
const focusTarget='.plastic,.stat,button.line,.panel:not(.records),.small-stats>div';
document.addEventListener('contextmenu',e=>{if(e.target.closest('nav,'+focusTarget)&&!e.target.closest('input,select'))e.preventDefault()});
document.addEventListener('pointerdown',e=>{
 if(e.button||modal.open||e.target.closest('input,select,nav,.plot,button:not(.cover):not(.line)'))return;
 const card=e.target.closest(focusTarget);
 if(!card)return;
 hold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   if(!hold||!card.isConnected||modal.open)return;
   hold.open=true;
   spotlight(card);
 },490)};
});
let frame;
document.addEventListener('pointermove',e=>{
 if(drag){
  const {bar,lens,x}=drag;
  if(Math.abs(e.clientX-x)<5&&!drag.moved)return;
  drag.moved=true;bar.classList.add('sliding');
  const offset=e.clientX-bar.getBoundingClientRect().left;
  const bs=[...bar.querySelectorAll('button')];
  drag.to=bs.reduce((a,b)=>Math.abs(b.offsetLeft+b.offsetWidth/2-offset)<Math.abs(a.offsetLeft+a.offsetWidth/2-offset)?b:a);
  bs.forEach(b=>b.classList.toggle('near',b===drag.to));
  lens.style.width=drag.to.offsetWidth+'px';
  lens.style.transform='translateX('+Math.max(0,Math.min(bar.clientWidth-drag.to.offsetWidth,offset-drag.to.offsetWidth/2))+'px) scale(1.14,1.07)';
  return;
 }
 if(hold&&!hold.open&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>9){clearTimeout(hold.timer);hold=null}
 if(reduced.matches||frame||e.pointerType==='touch'||document.documentElement.classList.contains('ahorro'))return;
 frame=requestAnimationFrame(()=>{
   frame=0;
   const item=modal.open?$('.zoom'):e.target.closest('.plastic,.stat');
   if(!item)return;
   const r=item.getBoundingClientRect(),x=Math.min(1,Math.max(-1,(e.clientX-r.left)/r.width*2-1)),y=Math.min(1,Math.max(-1,(e.clientY-r.top)/r.height*2-1));
   item.style.transform='perspective(850px) rotateY('+x*6+'deg) rotateX('+(-y*6)+'deg)';
   const reflejo=item.querySelector('.reflejo');
   if(reflejo)reflejo.style.transform='translate3d('+x*28+'%,'+y*14+'%,0) rotate('+(x*6)+'deg)';
   item.onpointerleave=()=>{item.style.transform='';if(reflejo)reflejo.style.transform=''};
 });
},{passive:true});
function stop(e){
 if(hold){clearTimeout(hold.timer);if(hold.open)ignore=performance.now()+350;hold=null}
 if(drag){
  const {bar,moved,to,place}=drag;
  drag=null;bar.classList.remove('sliding');bar.querySelectorAll('.near').forEach(b=>b.classList.remove('near'));place();
  if(moved&&e.type==='pointerup'){ignore=performance.now()+350;go(to.dataset.page)}
 }
}
document.addEventListener('pointerup',stop);document.addEventListener('pointercancel',stop);window.addEventListener('blur',stop);
let consultando=false,proximaLectura=0,fallosRed=0;
if(!caja.demo)setInterval(async()=>{
 const ready=()=>data&&!modal.open&&!$("#dulceDialog")?.open&&!submitting&&!drag&&!hold&&!document.hidden&&!view.query&&!$('#tabSearch')?.value&&app.getAttribute('aria-busy')==='false'&&!document.activeElement.matches('input,select');
 if(!ready()||consultando||Date.now()<proximaLectura)return;
 consultando=true;const token=inFlight;
 try{const next=await caja.read(data.day===data.today?null:data.day);fallosRed=0;if(token===inFlight&&ready()&&JSON.stringify(next)!==JSON.stringify(data)){data=next;draw()}}catch{proximaLectura=Date.now()+Math.min(60000,4000*2**(++fallosRed));message('Sin conexión. Verifica los datos antes de vender.')}finally{consultando=false}
},8000);

Dulce.init(()=>({role:data.admin?'admin':'personal',d:data,query:question=>caja.save('asistente',{question})}),(a,id,rank)=>{
 if(a==='sale')return saleDialog();
 if(!data.admin&&a!=='pedidos')return;
 if(a==='date')return openDate5();
 if(a==='today')return load(null,'resumen','page');
 if(a==='informes'||a==='gastos'){view.period=id||'month';view.rank=({top:'top',bajo:'low',quietos:'quiet'})[rank]||'top'}
 if(['informes','cartera','inventario','pedidos','gastos'].includes(a))go(a)
});
// La consulta del calendario conserva el día de trabajo hasta que se abre el detalle.
function openDate5(){
 if(!data?.admin)return;
 const inicio=data.firstDay, hoy=data.today;
 let fecha=data.day>hoy?hoy:data.day,lectura=0,cache=data;
 const nombres=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
 const rango=(n,fin)=>Array.from({length:fin-n+1},(_,i)=>i+n);
 const yyyy=f=>+f.slice(0,4), mm=f=>+f.slice(5,7);
 const pad=n=>String(n).padStart(2,'0');
 dialog('Calendario de ventas','<section class="agenda"></section>');
 const raiz=$('.agenda',modal);
 const resumen=()=>{
   const t=cache.totals.find(v=>v.day===fecha)||{entries:0,units:0,amount:0};
   const gastos=cache.expenses.filter(v=>v.day===fecha).reduce((a,g)=>a+g.amount,0);
   const detalle=$('.diaDetalle',raiz);
   detalle.innerHTML=`<div><span>${week[D.parse(fecha).getUTCDay()]} · ${dateText(fecha)}</span><strong>${money(t.amount)}</strong></div>
     <div><b>${num(t.entries)} ${t.entries===1?'venta':'ventas'} · ${num(t.units)} uds.</b><span>Gastos ${money(gastos)}</span></div>${data.corte?`<small>${cache.cierres?.[fecha]?'Caja cerrada · ':''}${tramoCaja(fecha,cache)}</small>`:''}`;
   const abrir=$('[data-act="lookup"]',raiz);
   abrir.dataset.date=fecha;
   abrir.textContent='Ver ventas del '+short(fecha);
   for(const d of raiz.querySelectorAll('[data-dia]'))d.setAttribute('aria-pressed',String(d.dataset.dia===fecha));
 };
 async function mes(f){
  fecha=f;
  const {start,end}=D.bounds(f,'month'), turno=++lectura;
  const minMes=yyyy(f)===yyyy(inicio)?mm(inicio):1;
  const maxMes=yyyy(f)===yyyy(hoy)?mm(hoy):12;
  const opcion=(n,label,valor)=>`<option value="${n}" ${n===valor?'selected':''}>${label}</option>`;
  raiz.innerHTML=`<div class="mesElegir">
    <select aria-label="Mes" id="mesDN">${rango(minMes,maxMes).map(n=>opcion(n,nombres[n-1],mm(f))).join('')}</select>
    <select aria-label="Año" id="anioDN">${rango(yyyy(inicio),yyyy(hoy)).map(n=>opcion(n,n,yyyy(f))).join('')}</select>
    <button type="button" class="subtle" data-hoy>${data.corte?'Actual':'Hoy'}</button></div>
    <div class="diasWrap" role="status">Consultando ventas…</div>`;
  const panel=$('.diasWrap',raiz);
  try{
   const d=cache.day.slice(0,7)===f.slice(0,7)?cache:await caja.read(f);
   if(turno!==lectura||!raiz.isConnected||!modal.open)return;
   cache=d;
   const registros=new Map(d.totals.map(r=>[r.day,r.amount]));
   const dias=D.days(start,end),pico=Math.max(1,...dias.map(v=>registros.get(v)||0));
   panel.innerHTML=`<div class="mesCuadricula">${['L','M','X','J','V','S','D'].map(n=>'<small>'+n+'</small>').join('')}
     ${'<i></i>'.repeat((D.parse(start).getUTCDay()+6)%7)}
     ${dias.map(dia=>{
       const imposible=dia<inicio||dia>hoy,importe=registros.get(dia)||0;
       return `<button type="button" aria-label="${dateText(dia)}${imposible?'':' · '+money(importe)}" data-dia="${dia}" ${imposible?'disabled':''} ${dia===hoy?'aria-current="date"':''}>${+dia.slice(8)}${importe?'<i style="width:'+Math.round(15+50*importe/pico)+'%"></i>':''}</button>`;
     }).join('')}</div>
    <div class="diaDetalle" aria-live="polite"></div><button type="button" data-act="lookup" class="primary"></button>`;
   resumen();
  }catch(err){
   if(turno===lectura)panel.innerHTML='<p class="warning">No se pudo cargar el mes. Revisa la conexión.</p><button type="button" data-reintentar class="subtle">Reintentar</button>';
  }
 }
 raiz.addEventListener('change',()=>{
  const f=$('#anioDN',raiz).value+'-'+pad($('#mesDN',raiz).value)+'-01';
  mes(f<inicio?inicio:f>hoy?hoy:f);
 });
 raiz.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if(!b||b.disabled)return;
  if(b.hasAttribute('data-reintentar'))return mes(fecha);
  if(b.hasAttribute('data-hoy'))return mes(hoy);
  if(b.dataset.dia){fecha=b.dataset.dia;resumen()}
 });
 mes(fecha);
}

if(window.ondasDulcinea?.mostrar)motion.intro();
fromUrl('init').then(()=>{
 const url=new URL(location.href),resultado=url.searchParams.get('spotify');
 if(!data?.admin||!resultado||!caja.music)return;
 url.searchParams.delete('spotify');history.replaceState(null,'',url);
 musicDialog();$('.musicProfile',modal).open=true;
 if(resultado!=='ok')message('No se completó la conexión con Spotify.');
});
})();

