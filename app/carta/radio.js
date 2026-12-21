'use strict';
(() => {
 const localTracks=null;
 const icons={
  x:'M6 6l12 12M18 6 6 18',queue:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
  play:'M7 4.5L20 12 7 19.5Z',pause:'M7 5h3v14H7zM14 5h3v14h-3z',
  next:'M4 5l12 7-12 7zM19 5v14',prev:'M20 5 8 12l12 7zM5 5v14',
  mix:'M3 5h2c6 0 8 14 13 14h3m-3-3 3 3-3 3M3 19h2q2 0 5-4m4-6q2-4 4-4h3m-3-3 3 3-3 3',
  repeat:'M3 11V9a4 4 0 0 1 4-4h13l-3-3m0 6 3-3M21 13v2a4 4 0 0 1-4 4H4l3 3m0-6-3 3',
  gift:'M3 9h18v4H3zM5 13v8h14v-8m-7-4v12m0-12c-10 0-6-10-2-5q2 2 2 5 0-3 2-5c4-5 8 5-2 5Z'
 };
 const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['prev','next','pause','play'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
 const ctrl=(k,label,extra='')=>`<button type="button" data-r="${k}" aria-label="${label}" title="${label}" ${extra}>${icon(k)}</button>`;
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const tiempo=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
 const idDN='/assets/Dulcinea.png';
 const pista=t=>'spotify:track:'+t.id;
 let tracks=[],orden=[],p=0,mix=true,repite=false,tocando=false,arrancar=false,sonado=false,prevTime=0,ctrlSpotify,ok=false,modoSimple=false;
 let orb,d,leer,aplicar,selected=0,prizeMode=false,cargando,arranco=false,solicitud=0,wait;
 const $=q=>d.querySelector(q), boton=k=>$('[data-r="'+k+'"]');
 const actual=(delta=0)=>tracks[orden[(p+delta+orden.length)%orden.length]];
 const cartas=new Map();
 const promo=t=>window.CuponesDN?.fichas.find(f=>f.id===t?.promo);
 function barajar(inicio){
  orden=tracks.map((_,i)=>i);
  if(mix){
   for(let i=orden.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[orden[i],orden[j]]=[orden[j],orden[i]]}
   if(inicio!=null){const j=orden.indexOf(inicio);[orden[0],orden[j]]=[orden[j],orden[0]]}
   p=0
  }else p=inicio??0;
 }
 function mensaje(txt){$('.drMsg').textContent=txt}
 function sonido(on){
  tocando=on;orb.classList.toggle('on',on);
  const b=boton('play'),s=on?'Pausar':'Reproducir';
  b.innerHTML=icon(on?'pause':'play');b.title=s;b.setAttribute('aria-label',s);
  if(on){clearTimeout(wait);arrancar=false;sonado=true;mensaje('')}
 }
 function play(){
  if(!tracks.length){arrancar=true;preparar();return}
  arrancar=true;
  if(modoSimple){mensaje('Pulsa reproducir en Spotify.');return}
  if(!ok)return;
  clearTimeout(wait);
  wait=setTimeout(()=>{if(!tocando)mensaje('Pulsa reproducir en Spotify para escuchar este tema.')},3500);
  try{const v=ctrlSpotify.play();v?.catch(()=>mensaje('Pulsa reproducir en Spotify.'))}
  catch{mensaje('Usa el reproductor de Spotify.')}
 }
 function parar(){
  arrancar=false;clearTimeout(wait);
  try{ctrlSpotify?.pause()}catch{}
  if(modoSimple&&tracks.length){modoSimple=false;simple()}
  sonido(false);
 }
 function cambiar(indice,oir=true){
  if(!tracks.length)return;
  p=(indice+orden.length)%orden.length;arrancar=oir;sonado=false;prevTime=0;
  sonido(false);progreso(0,0);pintar();mensaje('');
  if(modoSimple){simple();return}
  if(ok){
   try{
    const uri=pista(actual());
    if(ctrlSpotify.loadEntity)ctrlSpotify.loadEntity(uri,false);else ctrlSpotify.loadUri(uri);
    if(oir)play();
   }catch{simple()}
  }
 }
 function progreso(t,l){
  $('.drRange span').style.transform='scaleX('+(l?Math.min(1,t/l):0)+')';
  $('.drTime').textContent=tiempo(t);$('.drEnd').textContent=l?tiempo(l):'–:––';
 }
 function actualizar(e){
  const a=e.data||{};
  if(modoSimple||!actual()||a.playingURI&&a.playingURI!==pista(actual()))return;
  const tm=Number(a.position)||0,du=Number(a.duration)||0;
  if(!a.isBuffering&&a.isPaused!==undefined&&tocando===a.isPaused)sonido(!a.isPaused);
  progreso(tm,du);
  const fin=sonado&&du>1000&&a.isPaused&&!a.isBuffering&&(tm>=du-300||tm===0&&prevTime>=du-1300);
  prevTime=tm;
  if(fin){
   sonado=false;prevTime=0;
   if(repite){try{ctrlSpotify.restart();play()}catch{cambiar(p)}}else cambiar(p+1)
  }
 }
 function simple(){
  if(localTracks||!tracks.length||modoSimple&&$('.drSpotify iframe')?.dataset.song===actual().id)return;
  ok=false;modoSimple=true;clearTimeout(wait);
  try{ctrlSpotify?.destroy()}catch{}ctrlSpotify=null;
  const frame=document.createElement('iframe');
  frame.dataset.song=actual().id;frame.title='Spotify · '+actual().title;
  frame.src='https://open.spotify.com/embed/track/'+actual().id+'?theme=0';
  frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  $('.drSpotify').replaceChildren(frame);
  boton('play').hidden=boton('repeat').hidden=true;
  mensaje('Usa los controles de Spotify para reproducir.');
 }
 // Un navegador puede aplazar los marcos ocultos. El plazo cuenta con la radio visible.
 function esperarSpotify(){
  clearTimeout(solicitud);
  if(ok||modoSimple||localTracks||!d.open||document.hidden||!ctrlSpotify)return;
  mensaje('Conectando con Spotify…');
  solicitud=setTimeout(()=>{if(d.open&&!document.hidden&&!ok&&!modoSimple)simple()},18000);
 }
 function iniciarSDK(){
  const marco=document.createElement('iframe'),ini=actual().id;
  marco.title='Spotify · Dulcinea Radio';
  marco.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
  const indicar=(op,id)=>marco.contentWindow?.postMessage({de:'dulcinea-radio',op,id},location.origin);
  function recibir(e){
   if(modoSimple||e.origin!==location.origin||e.source!==marco.contentWindow||e.data?.de!=='radio-spotify')return;
   const {evento,datos}=e.data;
   if(evento==='ready'&&!ok){
    ok=true;clearTimeout(solicitud);mensaje('');
    if(ini!==actual().id)cambiar(p,arrancar);else if(arrancar)play();
   }
   if(evento==='error')simple();
   if(evento==='gesto')mensaje('Pulsa reproducir en Spotify.');
   if(evento==='playback_update')actualizar({data:datos});
   if(evento==='playback_started'&&(!datos.playingURI||datos.playingURI===pista(actual())))sonido(true);
  }
  ctrlSpotify={
   play:()=>indicar('play'),pause:()=>indicar('pause'),restart:()=>indicar('restart'),
   loadEntity:uri=>indicar('cargar',uri.split(':')[2]),
   destroy:()=>{window.removeEventListener('message',recibir);marco.remove()}
  };
  window.addEventListener('message',recibir);
  marco.src='/carta/reproductor#'+ini;
  $('.drSpotify').replaceChildren(marco);
 }
 async function preparar(){
  if(cargando||tracks.length)return;
  cargando=true;
  try{
   const arr=localTracks||await fetch('/carta/seleccion.json').then(r=>r.json());
   if(!arr.length||!arr.every(t=>/^[0-9A-Za-z]{22}$/.test(t.id)&&typeof t.title==='string'&&typeof t.artist==='string'))throw Error();
   tracks=arr;barajar();pintar();
   if(localTracks){mensaje('Demo sin audio · Abre la radio en la web para escuchar.');boton('play').disabled=true;return}
   if(location.hostname==='dulcinea.amplify.app'){mensaje('Escucha en dulciclientes.amplify.app');return}
   iniciarSDK();
   esperarSpotify();
  }catch{mensaje('No se pudo cargar la lista. Pulsa reproducir para reintentar.')}
  finally{cargando=false}
 }
 const esImagen=url=>/^https:\/\/[a-z0-9.-]+\.(scdn\.co|spotifycdn\.com)\//i.test(url);
 async function portada(id){
  try{
   const res=await fetch('/carta/portada/'+id);
   const src=(await res.json()).image;
   if(esImagen(src))return src;
  }catch{}
  try{
   const r=await fetch('https://open.spotify.com/oembed?url='+encodeURIComponent('https://open.spotify.com/track/'+id),{credentials:'omit',referrerPolicy:'no-referrer'});
   const src=(await r.json()).thumbnail_url;
   if(esImagen(src))return src;
  }catch{}
  return '';
 }
 function caratula(img,t){
  img.dataset.song=t.id;img.alt='Portada de '+t.title;img.src=idDN;
  img.onerror=()=>{img.onerror=null;img.src=idDN};
  if(!d.open||localTracks||!img.parentElement.offsetWidth)return;
  if(!cartas.has(t.id)){
   const v=portada(t.id);
   cartas.set(t.id,v);
  }
  cartas.get(t.id).then(url=>{
   if(img.dataset.song===t.id&&esImagen(url))img.src=url;
   if(!url)cartas.delete(t.id);
  })
 }
 function pintar(){
  if(!actual())return;
  const t=actual();
  $('.drTitle').textContent=t.title;$('.drArtist').textContent=t.artist;
  $('.drLink').href='https://open.spotify.com/track/'+t.id;
  $('.drCount').textContent=String(p+1).padStart(2,'0')+' / '+tracks.length;
  $('.drSongNo').textContent=tracks.length+' canciones';
  boton('mix').setAttribute('aria-pressed',String(mix));
  boton('repeat').setAttribute('aria-pressed',String(repite));
  for(const b of d.querySelectorAll('[data-delta]')){
   const n=+b.dataset.delta,t=actual(n);
   b.setAttribute('aria-label',(n?'Elegir ':'Descubrir promoción · ')+t.title);
   caratula(b.querySelector('img'),t);
  }
  if(!$('.drList').hidden)filtrar();
 }
 function cerrarPaneles(){
  $('.drReward').hidden=true;$('.drList').hidden=true;$('.drCenter').hidden=false;
  boton('queue').setAttribute('aria-expanded','false');boton('gift').setAttribute('aria-expanded','false');
 }
 function lista(ofertas=false){
  cerrarPaneles();prizeMode=ofertas;
  $('.drCenter').hidden=true;$('.drList').hidden=false;
  boton(ofertas?'gift':'queue').setAttribute('aria-expanded','true');
  $('.drList h3').textContent=ofertas?'Premios de Dulcinea':'Dulcinea Radio';
  $('.drFind').value='';$('.drFind').hidden=ofertas;
  $('.drPolicy').hidden=!ofertas;filtrar();$('.drItems').scrollTop=0;
 }
 function filtrar(){
  const s=clean($('.drFind').value),box=$('.drItems'),frag=document.createDocumentFragment();
  tracks.forEach((t,i)=>{
   const f=promo(t);
   if(prizeMode?!f:!clean(t.title+' '+t.artist).includes(s))return;
   const b=document.createElement('button');b.type='button';b.dataset.index=i;
   b.innerHTML='<small></small><span><b></b><em></em></span>';
   b.classList.toggle('active',actual()===t);
   b.querySelector('small').textContent=String(i+1).padStart(2,'0');
   b.querySelector('b').textContent=prizeMode?f.titulo:t.title;
   b.querySelector('em').textContent=prizeMode?t.title:t.artist;
   if(f)b.insertAdjacentHTML('beforeend',icon('gift'));
   frag.append(b);
  });
  box.replaceChildren(frag);
  if(!box.children.length)box.textContent='No hay coincidencias.';
 }
 function premio(t){
  cerrarPaneles();const f=promo(t),s=leer();selected=f;
  $('.drCenter').hidden=true;$('.drReward').hidden=false;
  $('.drReward h3').textContent=f?f.titulo:'Esta portada no tiene premio';
  const aviso=!f?'Encuentra los 15 premios en el botón de regalo.':!s?'Vuelve a conectar la carta.':
    !s.shop.radio||!s.shop.active?'Promoción en pausa.':s.radio?.usado?'Ya usaste un premio hoy.':
    s.radio?.agotados?.includes(f.id)?'Este premio ya se usó hoy.':'';
  $('.drReward p').textContent=aviso||'Aplica al producto indicado, sin adicionales. Un premio al día por visitante, hasta agotar el cupo. No se acumula con la ruleta.';
  boton('apply').hidden=!!aviso;
 }
 function init(estado,selec){
  leer=estado;aplicar=selec;
  orb=document.createElement('button');orb.type='button';orb.className='radioOrb';
  orb.setAttribute('aria-label','Dulcinea Radio');orb.title='Dulcinea Radio';
  orb.innerHTML=`<img alt="" src="${idDN}"><i></i>`;
  d=document.createElement('dialog');d.id='dnRadio';d.setAttribute('aria-label','Dulcinea Radio');
  d.innerHTML=`<div class="drBox">
   <div class="drBar">${ctrl('queue','Lista de canciones','aria-expanded="false"')}<div><b>Dulcinea Radio</b><small class="drSongNo">Cargando…</small></div>${ctrl('x','Cerrar radio')}</div>
   <div class="drCenter">
    <div class="drFlow">${[-2,2,-1,1,0].map(n=>'<button type="button" data-delta="'+n+'"><img alt="" src="'+idDN+'"></button>').join('')}</div>
    <div class="drInfo" aria-live="polite"><h2 class="drTitle"></h2><div class="drArtist"></div></div>
    <div class="drActions">${ctrl('gift','Premios de Dulcinea','aria-expanded="false"')}<span class="drCount"></span><a class="drLink" target="_blank" rel="noopener noreferrer" aria-label="Abrir en Spotify">Spotify</a></div>
   </div>
   <section class="drList" hidden><h3>Lista</h3><input class="drFind" type="search" aria-label="Buscar en la radio" placeholder="Canción o artista" maxlength="70"><p class="drPolicy" hidden>Un cupo diario por premio. Puedes elegir sin escuchar música.</p><div class="drItems"></div><button type="button" data-r="back">Volver al reproductor</button></section>
   <section class="drReward" hidden>${icon('gift')}<h3></h3><p></p><button type="button" data-r="apply" class="btn">Usar en mi pedido</button><button type="button" data-r="gifts">Todos los premios</button><button type="button" data-r="back">Volver al reproductor</button></section>
   <div class="drDeck">
    <div class="drTimeline"><small class="drTime">0:00</small><div class="drRange"><span></span></div><small class="drEnd">–:––</small></div>
    <div class="drKeys">${ctrl('mix','Aleatorio')+ctrl('prev','Anterior')+ctrl('play','Reproducir')+ctrl('next','Siguiente')+ctrl('repeat','Repetir canción')}</div>
   </div>
   <div class="drMsg" role="status"></div>
   <div class="drSpotify"><div id="dnSpotify"></div></div>
  </div>`;
  document.body.append(orb,d);
  let ai=document.querySelector('.aiOrb');
  if(ai){
   const espejo=()=>{orb.classList.toggle('rightOrb',ai.classList.contains('leftOrb'));orb.style.setProperty('--alto',ai.style.getPropertyValue('--alto'))};
   espejo();new MutationObserver(espejo).observe(ai,{attributes:true,attributeFilter:['class','style']});
  }
  orb.onclick=()=>{
   if(!tracks.length)preparar();
   cerrarPaneles();if(d.showModal)d.showModal();else d.setAttribute('open','');
   document.body.classList.add('drOpen');d.scrollTop=0;pintar();esperarSpotify();
  };
  const cerrar=()=>{if(d.close)d.close();else d.removeAttribute('open');document.body.classList.remove('drOpen');orb.focus({preventScroll:true})};
  d.addEventListener('close',()=>{clearTimeout(solicitud);document.body.classList.remove('drOpen')});
  document.addEventListener('visibilitychange',esperarSpotify);
  $('.drFind').oninput=filtrar;
  d.onclick=e=>{
   const b=e.target.closest('button');
   if(!b){if(e.target===d)cerrar();return}
   const r=b.dataset.r;
   if(r==='x')return cerrar();
   if(r==='back')return cerrarPaneles();
   if(!tracks.length)return preparar();
   if(b.dataset.index!=null){
    const i=+b.dataset.index;
    if(prizeMode)return premio(tracks[i]);
    cerrarPaneles();return cambiar(orden.indexOf(i));
   }
   if(b.dataset.delta!=null){const n=+b.dataset.delta;return n?cambiar(p+n):premio(actual())}
   if(r==='gift'||r==='gifts')return lista(true);
   if(r==='queue')return $('.drList').hidden||prizeMode?lista():cerrarPaneles();
   if(r==='apply'){
    if(aplicar(selected))cerrar();else $('.drReward p').textContent='Este beneficio no está disponible para tu pedido.';
   }
   if(r==='play')tocando?parar():play();
   if(r==='mix'){mix=!mix;barajar(orden[p]);pintar()}
   if(r==='repeat'){repite=!repite;pintar()}
   if(r==='prev'||r==='next')cambiar(p+(r==='next'?1:-1));
  };
  if(localTracks||!document.documentElement.classList.contains('ahorro'))setTimeout(preparar,550);
 }
 window.RadioDN={init,entrar(){
  if(!orb)return;
  if(arranco&&tracks.length){barajar();cambiar(0);return}
  arranco=true;play();
 },parar};
})();
