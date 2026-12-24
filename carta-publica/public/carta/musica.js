'use strict';
window.MusicaDN=(()=>{
 const localTracks=null;
 const key='dulcinea-mi-lista';
 const dialog=document.createElement('dialog');
 dialog.id='dnMusica';dialog.setAttribute('aria-label','Música del local');
 const $=q=>dialog.querySelector(q);
 const paths={close:'M6 6l12 12M6 18 18 6',plus:'M5 12h14M12 5v14',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-2 5 5 5',check:'m4 13 5 5 11-12',send:'M4 12h15m-6-6 6 6-6 6'};
 const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),n=>n.toString(16).padStart(2,'0')).join('');
 let api,tracks=[],draft=[],request=nonce(),queue,tab='find',sending=false,reading=false,timer;
 const track=id=>tracks.find(t=>t.id===id);
 const taken=id=>queue?.items.some(t=>t.tema===id);
 function save(){
  request=nonce();
  try{localStorage.setItem(key,JSON.stringify({draft,request}))}catch{}
 }
 function restore(){
  try{
   const s=JSON.parse(localStorage.getItem(key));
   if(Array.isArray(s?.draft)&&/^[0-9a-f]{40}$/.test(s.request)){
    draft=[...new Set(s.draft.filter(id=>track(id)))].slice(0,5);
    request=s.request;
   }
  }catch{}
 }
 const say=text=>{$('.mqStatus').textContent=text};
 const empty=(title,hint)=>`<div class="mqEmpty"><b>${title}</b><span>${hint}</span></div>`;
 const label=(title,artist)=>`<span class="mqLabel"><b>${esc(title)}</b><small>${esc(artist)}</small></span>`;
 const button=(op,id,name,glyph,disabled=false)=>`<button type="button" aria-label="${esc(name)}" data-mq="${op}" data-id="${id}" ${disabled?'disabled':''}>${icon(glyph)}</button>`;
 function draw(){
  const now=queue?.items.find(t=>t.estado==='sonando'),next=queue?.items.filter(t=>t.estado==='espera')||[];
  const mine=next.filter(t=>t.mia).length;
  const rows=$('.mqRows');
  $('.mqNow').innerHTML=now?'<small>SONANDO EN EL LOCAL</small>'+label(now.titulo,now.artista):
    '<small>DULCINEA RADIO</small><b>Tu música</b><span>Elige canciones para la barra.</span>';
  $('.mqVinyl').classList.toggle('spinning',!!now);
  $('.mqCount').textContent=draft.length;
  $('.mqWaiting').textContent=next.length;
  dialog.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.tab)));
  $('.mqSearch').hidden=tab!=='find';
  const available=queue?.abierta,clash=draft.some(taken);
  $('.mqInfo').textContent=!queue?'Conectando con la barra…':!available?'Solicitudes en pausa':tab==='live'?'Orden de solicitudes · La barra elige qué suena':clash?'Quita los temas que ya están en cola.':mine?'Tienes '+mine+' de 5 canciones en espera.':'Hasta 5 canciones en espera por persona.';
  const send=$('.mqSend');
  send.hidden=tab==='live';
  send.disabled=sending||!available||!draft.length||clash||mine+draft.length>5;
  send.innerHTML=sending?'Enviando…':'Agregar a la cola'+(draft.length?' · '+draft.length:'')+icon('send');
  if(tab==='find'){
   const search=clean($('.mqSearch input').value);
   rows.innerHTML=tracks.filter(t=>clean(t.title+' '+t.artist).includes(search)).map(t=>{
    const added=draft.includes(t.id),queued=taken(t.id);
    return `<button type="button" class="mqTrack" data-mq="toggle" data-id="${t.id}" aria-pressed="${added}" ${queued&&!added?'disabled':''}>
     <i aria-hidden="true" style="--h:${t.id.charCodeAt(0)*19%360}"></i>${label(t.title,t.artist)}
     <span class="mqChoice">${added?icon('check'):queued?'En cola':icon('plus')}</span></button>`;
   }).join('')||empty(tracks.length?'Sin coincidencias':'Buscando canciones…',tracks.length?'Prueba con otro título o artista.':'');
  }else if(tab==='list'){
   rows.innerHTML=draft.map((id,i)=>{
    const t=track(id);
    return `<div class="mqTrack"><em>${i+1}</em>${label(t.title,taken(id)?'Ya está en la cola':t.artist)}
    ${button('up',id,'Subir '+t.title,'up',!i)}${button('down',id,'Bajar '+t.title,'down',i===draft.length-1)}${button('toggle',id,'Quitar '+t.title,'close')}</div>`;
   }).join('')||empty('Tu lista está vacía','En Buscar, toca + junto a tus favoritas.');
  }else{
   rows.innerHTML=next.map((t,i)=>`<div class="mqTrack"><em>${i+1}</em>${label(t.titulo,t.artista)}${t.mia?'<small>'+(t.envio==='enviado'?'En Spotify':'Tuya')+'</small>':''}</div>`).join('')||empty('Sin canciones en espera','Elige la siguiente desde Buscar.');
  }
 }
 function switchTo(value){tab=value;draw();$('.mqRows').scrollTop=0}
 async function refresh(){
  if(reading||sending||!dialog.open||document.hidden)return;
  reading=true;
  try{
   if(!tracks.length){
    tracks=localTracks||await fetch('/carta/seleccion.json',{cache:'no-cache',signal:AbortSignal.timeout(7500)}).then(r=>r.json());
    restore();draw();
   }
   const snapshot=request;
   const data=await api('musica');
   if(!sending&&request===snapshot&&JSON.stringify(data)!==JSON.stringify(queue)){
    queue=data;draw();
   }
  }catch{if(!sending){queue=null;draw();$('.mqInfo').textContent='Sin conexión con la barra. Reintentando…'}}
  finally{reading=false}
 }
 async function submit(){
  if(sending||$('.mqSend').disabled)return;
  sending=true;say('');draw();
  try{
   queue=await api('solicitar',{temas:JSON.stringify(draft),request});
   draft=[];save();switchTo('live');say('¡Lista enviada a la barra!');
  }catch(e){say(e.name==='AbortError'||e.name==='TypeError'?'Revisa la cola antes de volver a enviar.':e.message)}
  finally{sending=false;draw();refresh()}
 }
 function abrir(){
  if(dialog.open||document.body.classList.contains('introducing'))return;
  dialog.showModal();document.body.classList.add('mqOpen');say('');draw();refresh();
  clearInterval(timer);timer=setInterval(refresh,9000);
 }
 function init(call){
  api=call;
  dialog.innerHTML=`<div class="mqGlass">
   <div class="mqHero"><div class="mqVinyl" aria-hidden="true"></div><div class="mqNow"></div>
    <button class="mqClose" aria-label="Cerrar música" type="button" autofocus>${icon('close')}</button></div>
   <div class="mqTabs"><button data-tab="find">Buscar</button><button data-tab="list">Mi lista <span class="mqCount"></span></button><button data-tab="live">Cola <span class="mqWaiting"></span></button></div>
   <label class="mqSearch">${icon('search')}<input type="search" placeholder="Canción o artista" aria-label="Buscar canción o artista" maxlength="80"></label>
   <div class="mqRows"></div><div class="mqStatus" role="status"></div><div class="mqInfo"></div>
   <button type="button" class="mqSend"></button></div>`;
  document.body.append(dialog);
  document.getElementById('musicDN').onclick=abrir;
  dialog.onclose=()=>{clearInterval(timer);document.body.classList.remove('mqOpen')};
  $('.mqClose').onclick=()=>dialog.close();
  $('.mqSearch input').oninput=()=>{draw();$('.mqRows').scrollTop=0};
  $('.mqSend').onclick=submit;
  dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b||b.disabled||sending)return;
   if(b.dataset.tab){say('');switchTo(b.dataset.tab);refresh();return}
   const {mq,id}=b.dataset;
   if(!id)return;
   say('');
   const i=draft.indexOf(id);
   if(mq==='toggle'){
    if(i>=0)draft.splice(i,1);
    else if(draft.length+(queue?.items.filter(t=>t.mia&&t.estado==='espera').length||0)>=5)return say('Ya tienes cinco canciones. Quita una o espera tu turno.');
    else draft.push(id);
   }else{
    const j=i+(mq==='up'?-1:1);
    if(i<0||j<0||j>=draft.length)return;
    [draft[i],draft[j]]=[draft[j],draft[i]];
   }
   save();draw();
   $('.mqRows [data-id="'+id+'"]:not(:disabled)')?.focus({preventScroll:true});
  });
 }
 return {init,abrir};
})();
