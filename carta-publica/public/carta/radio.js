'use strict';
(() => {
 const localTracks=null;
 const listaSpotify='https://open.spotify.com/playlist/7d2XiRgOIzexHx4MQRaKCS';
 let enSpotify=false;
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
 let orb,d,leer,aplicar,consultar,cargando,arranco=false,solicitud=0,wait;
 const $=q=>d.querySelector(q), boton=k=>$('[data-r="'+k+'"]');
 const actual=(delta=0)=>tracks[orden[(p+delta+orden.length)%orden.length]];
 const cartas=new Map();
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
  volver();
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
 let avance,base=0,largo=0;
 function progreso(t,l,pausa=false){
  const barra=$('.drRange span'),ahora=performance.now(),seg=tiempo(t),fin=l?tiempo(l):'–:––';
  if($('.drTime').textContent!==seg)$('.drTime').textContent=seg;
  if($('.drEnd').textContent!==fin)$('.drEnd').textContent=fin;
  const correr=tocando&&!pausa&&d.open&&!document.hidden&&!reducir.matches&&barra.animate&&l>t;
  // El compositor interpola los intervalos entre mensajes de Spotify sin forzar cálculos de diseño.
  if(correr&&avance&&largo===l&&Math.abs(ahora-base-t)<350)return;
  avance?.cancel();avance=null;
  const transform='scaleX('+(l?Math.min(1,t/l):0)+')';
  barra.style.transform=transform;
  if(correr){
   base=ahora-t;largo=l;
   avance=barra.animate([{transform},{transform:'scaleX(1)'}],{duration:l-t,easing:'linear',fill:'forwards'});
  }
 }
 function actualizar(e){
  const a=e.data||{};
  if(modoSimple||!actual()||a.playingURI&&a.playingURI!==pista(actual()))return;
  const tm=Number(a.position)||0,du=Number(a.duration)||0;
  if(!a.isBuffering&&a.isPaused!==undefined&&tocando===a.isPaused)sonido(!a.isPaused);
  progreso(tm,du,a.isBuffering||a.isPaused);
  if(du>0&&du<=31000&&tocando&&!a.isBuffering&&$('.drMsg').textContent==='')mensaje('¿Solo oyes una muestra? Abre el tema en Spotify.');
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
   const arr=localTracks||await fetch('/carta/seleccion.json',{cache:'no-cache'}).then(r=>r.json());
   if(!arr.length||!arr.every(t=>/^[0-9A-Za-z]{22}$/.test(t.id)&&typeof t.title==='string'&&typeof t.artist==='string'))throw Error();
   tracks=arr;barajar();pintar();
   if(!localTracks&&!d.open&&!ligero())cargar(actual());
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
 // Cada canción conserva su elemento al pasar del lateral al centro, sin volver a pedir la imagen.
 const fundas=new Map(),reducir=matchMedia('(prefers-reduced-motion: reduce)');
 let reverso=null,consulta=null,deslizando=false;
 function ligero(){return document.documentElement.classList.contains('ahorro')}
 function cargar(t){
  if(!cartas.has(t.id)){
   const v=portada(t.id).then(async url=>{
    if(!url)throw Error();
    const guardada=new Image();
    guardada.decoding='async';guardada.src=url;
    if(guardada.decode)await guardada.decode();
    return url;
   }).catch(()=>{cartas.delete(t.id);return ''});
   cartas.set(t.id,v);
  }
  return cartas.get(t.id);
 }
 function crearFunda(t){
  const panel=document.createElement('div');
  panel.className='drSleeve';
  panel.innerHTML=`<div class="drTurn"><button type="button" class="drFace"><img class="drMark" alt="" src="${idDN}"><img class="drPhoto" alt="" decoding="async" draggable="false"></button></div>`;
  const face=panel.querySelector('button'),img=panel.querySelector('.drPhoto');
  img.alt='Portada de '+t.title;
  img.onload=()=>panel.classList.add('loaded');
  img.onerror=()=>{panel.classList.remove('loaded');cartas.delete(t.id)};
  const ficha={panel,face,img};
  fundas.set(t.id,ficha);
  $('.drFlow').append(panel);
  return ficha;
 }
 function carrusel(){
  if(!d.open||!actual())return;
  const salto=fundas.size>0&&!fundas.has(actual().id);
  const radio=ligero()?2:3,vivos=new Set();
  for(const n of [0,1,-1,2,-2,3,-3]){
   if(Math.abs(n)>radio)continue;
   const t=actual(n),id=t.id;
   vivos.add(id);
   const {panel,face,img}=fundas.get(id)||crearFunda(t);
   panel.dataset.delta=n;
   const visible=Math.abs(n)<3&&!(Math.abs(n)>1&&(ligero()||matchMedia('(max-width:720px)').matches));
   face.setAttribute('aria-label',(n?'Elegir ':'Voltear la portada de ')+t.title);
   face.tabIndex=visible?0:-1;
   panel.setAttribute('aria-hidden',String(!visible));
   if(!img.getAttribute('src')&&!localTracks&&(visible||!ligero()&&Math.abs(n)===2)){
    cargar(t).then(url=>{if(url&&panel.isConnected&&!img.getAttribute('src'))img.src=url});
   }
  }
  for(const [id,{panel}] of fundas)if(!vivos.has(id)){
   panel.remove();fundas.delete(id);
  }
  if(salto&&!reducir.matches){
   const flujo=$('.drFlow');
   flujo.animate?.([{opacity:.28},{opacity:1}],{duration:220,easing:'ease-out'});
  }
 }
 function pintar(){
  if(!actual())return;
  const t=actual(),titulo=$('.drTitle');
  if(titulo.textContent!==t.title||$('.drArtist').textContent!==t.artist){
   titulo.textContent=t.title;$('.drArtist').textContent=t.artist;
   const bloque=$('.drInfo');
   if(d.open&&!reducir.matches&&bloque.animate){
    bloque.getAnimations?.().forEach(a=>a.cancel());
    bloque.animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
   }
  }
  $('.drLink').href='https://open.spotify.com/track/'+t.id;
  $('.drCount').textContent=String(p+1).padStart(2,'0')+' / '+tracks.length;
  $('.drLink').setAttribute('aria-label','Abrir '+t.title+' en Spotify');
  boton('mix').setAttribute('aria-pressed',String(mix));
  boton('repeat').setAttribute('aria-pressed',String(repite));
  carrusel();
  if(!$('.drList').hidden)filtrar();
 }
 function cerrarPaneles(){
  volver();
  $('.drList').hidden=true;$('.drCenter').hidden=false;
  boton('queue').setAttribute('aria-expanded','false');
 }
 function lista(){
  cerrarPaneles();
  $('.drCenter').hidden=true;$('.drList').hidden=false;
  boton('queue').setAttribute('aria-expanded','true');
  $('.drFind').value='';filtrar();$('.drItems').scrollTop=0;
 }
 function filtrar(){
  const s=clean($('.drFind').value),box=$('.drItems'),frag=document.createDocumentFragment();
  tracks.forEach((t,i)=>{
   if(!clean(t.title+' '+t.artist).includes(s))return;
   const b=document.createElement('button');b.type='button';b.dataset.index=i;
   b.innerHTML='<small></small><span><b></b><em></em></span>';
   b.classList.toggle('active',actual()===t);
   b.querySelector('small').textContent=String(i+1).padStart(2,'0');
   b.querySelector('b').textContent=t.title;
   b.querySelector('em').textContent=t.artist;
   frag.append(b);
  });
  box.replaceChildren(frag);
  if(!box.children.length)box.textContent='No hay coincidencias.';
 }
 function volver(enfocar=false){
  consulta?.abort();consulta=null;
  if(!reverso)return;
  const {panel,face,back}=reverso;
  reverso=null;
  // Al cambiar de pista, la que sale ya muestra su portada sin un fotograma vacío.
  if(!enfocar){
   panel.classList.add('enderezar');
   requestAnimationFrame(()=>requestAnimationFrame(()=>panel.classList.remove('enderezar')));
  }
  panel.classList.remove('girada');
  face.removeAttribute('aria-hidden');face.tabIndex=0;
  if(enfocar)face.focus({preventScroll:true});
  back.setAttribute('aria-hidden','true');back.inert=true;
  back.querySelectorAll('button').forEach(b=>b.tabIndex=-1);
  $('.drHint').textContent='Toca la portada para girarla';
  // Borra el contenido en cuanto deja de pertenecer a la canción del centro.
  if(!enfocar||reducir.matches)back.remove();
  else setTimeout(()=>back.remove(),420);
 }
 async function girar(){
  if(reverso)return volver(true);
  const tema=actual().id,{panel,face}=fundas.get(tema);
  const turn=panel.querySelector('.drTurn');
  turn.querySelector('.drReverse')?.remove();
  const back=document.createElement('div');
  back.className='drReverse';
  back.innerHTML=`<button type="button" data-r="front" aria-label="Volver a la portada"><span class="drSeal"></span><span class="drResult" role="status" aria-live="polite"><b>Un momento…</b><small></small></span></button><button type="button" data-r="apply" hidden>Usar en mi pedido</button>`;
  turn.append(back);
  const titulo=back.querySelector('b'),nota=back.querySelector('small');
  const ctl=new AbortController(),lado={tema,panel,face,back};
  reverso=lado;consulta=ctl;
  panel.classList.add('girada');
  back.querySelector('button').focus({preventScroll:true});
  face.tabIndex=-1;face.setAttribute('aria-hidden','true');
  $('.drHint').textContent='Toca de nuevo para volver';
  const timer=setTimeout(()=>ctl.abort(),7800);
  try{
   const datos=await consultar(tema,ctl.signal);
   if(reverso!==lado||actual().id!==tema||!d.open)return;
   if(datos.tema!==tema)throw Error();
   const f=datos.ficha,s=leer();
   if(!f){
    titulo.textContent='Sigue buscando';
    nota.textContent='Esta portada no tiene premio.';
    return;
   }
   lado.ficha=f;
   back.querySelector('.drSeal').innerHTML=icon('gift');
   titulo.textContent=f.titulo;
   const aviso=!s?'Vuelve a conectar la carta.':!s.shop.radio||!s.shop.active?'Promoción en pausa.':
    s.radio?.usado?'Ya usaste un premio hoy.':s.radio?.agotados?.includes(f.id)?'Se agotó por hoy.':
    s.today!==f.dia?'Actualiza la carta.':'';
   nota.textContent=aviso||'Uno al día, sin adicionales ni ruleta.';
   back.querySelector('[data-r=apply]').hidden=!!aviso;
  }catch{
   if(reverso===lado){
    titulo.textContent='No se pudo consultar';
    nota.textContent='Gira la portada de nuevo.';
   }
  }finally{clearTimeout(timer);if(consulta===ctl)consulta=null}
 }
 function deslizar(){
  const flow=$('.drFlow');
  let inicio=null,limpio;
  flow.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||e.target.closest('[data-r=apply]'))return;
   clearTimeout(limpio);deslizando=false;
   inicio={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  flow.addEventListener('pointermove',e=>{
   if(!inicio||e.pointerId!==inicio.id)return;
   const x=e.clientX-inicio.x,y=e.clientY-inicio.y;
   if(!deslizando&&Math.abs(y)>Math.abs(x)&&Math.abs(y)>9){inicio=null;return}
   if(!deslizando&&Math.abs(x)<10)return;
   if(!deslizando){
    deslizando=true;
    flow.setPointerCapture?.(e.pointerId);
    flow.classList.add('drag');
   }
   if(!reducir.matches)flow.style.transform='translate3d('+Math.max(-68,Math.min(68,x*.42))+'px,0,0)';
  });
  const soltar=e=>{
   if(!inicio||inicio.id!==e.pointerId)return;
   const delta=e.clientX-inicio.x;
   inicio=null;flow.classList.remove('drag');flow.style.transform='';
   if(!deslizando)return;
   limpio=setTimeout(()=>deslizando=false,300);
   if(e.type==='pointerup'&&Math.abs(delta)>39)cambiar(p+(delta<0?1:-1));
  };
  ['pointerup','pointercancel','lostpointercapture'].forEach(k=>flow.addEventListener(k,soltar));
  flow.addEventListener('click',e=>{if(deslizando){e.preventDefault();e.stopPropagation();deslizando=false}},true);
 }
 function init(estado,selec,consultaTema){
  leer=estado;aplicar=selec;consultar=consultaTema;
  orb=document.createElement('button');orb.type='button';orb.className='radioOrb';
  orb.setAttribute('aria-label','Dulcinea Radio');orb.title='Dulcinea Radio';
  orb.innerHTML=`<img alt="" src="${idDN}"><i></i>`;
  d=document.createElement('dialog');d.id='dnRadio';d.setAttribute('aria-label','Dulcinea Radio');
  d.innerHTML=`<div class="drBox">
   <div class="drBar">${ctrl('queue','Lista de canciones','aria-expanded="false"')}<div><b>Dulcinea Radio</b><a class="drFollow" href="${listaSpotify}" target="_blank" rel="noopener noreferrer" aria-label="Abrir Dulcinea Radio para guardarla en Spotify"><span aria-hidden="true">＋</span>Guardar lista en Spotify</a></div>${ctrl('x','Cerrar radio')}</div>
   <div class="drCenter">
    <div class="drFlow" role="group" aria-label="Portadas"></div>
    <div class="drInfo" aria-live="polite"><h2 class="drTitle"></h2><div class="drArtist"></div></div>
    <div class="drActions"><span class="drCount"></span><span class="drHint">Toca la portada para girarla</span><a class="drLink" target="_blank" rel="noopener noreferrer" aria-label="Abrir la canción en Spotify">Abrir tema</a></div>
   </div>
   <section class="drList" hidden><h3>Lista de canciones</h3><button type="button" data-r="mixList" class="drSaveHelp">＋ Pedir música para el local</button><input class="drFind" type="search" aria-label="Buscar en la radio" placeholder="Canción o artista" maxlength="70"><div class="drItems"></div><button type="button" data-r="back">Volver al reproductor</button></section>
   <div class="drDeck">
    <div class="drTimeline"><small class="drTime">0:00</small><div class="drRange"><span></span></div><small class="drEnd">–:––</small></div>
    <div class="drKeys">${ctrl('mix','Aleatorio')+ctrl('prev','Anterior')+ctrl('play','Reproducir')+ctrl('next','Siguiente')+ctrl('repeat','Repetir canción')}</div>
   </div>
   <div class="drMsg" role="status"></div>
   <div class="drSpotify"><div id="dnSpotify"></div></div>
  </div>`;
  document.body.append(orb,d);
  deslizar();
  window.addEventListener('resize',()=>{if(d.open)carrusel()});
  d.addEventListener('keydown',e=>{
   if(!tracks.length||!$('.drList').hidden||!['ArrowRight','ArrowLeft'].includes(e.key))return;
   e.preventDefault();cambiar(p+(e.key==='ArrowRight'?1:-1));
  });
  const abrirRadio=()=>{
   if(!tracks.length)preparar();
   cerrarPaneles();if(d.showModal)d.showModal();else d.setAttribute('open','');
   document.body.classList.add('drOpen');d.scrollTop=0;pintar();esperarSpotify();
  };
  orb.title='Dulcinea Radio · Arrastra para mover';
  if(typeof Dulce!=='undefined'&&Dulce.flotante)Dulce.flotante(orb,'radio-position',abrirRadio,true);
  else orb.onclick=abrirRadio;
  for(const enlace of d.querySelectorAll('a'))enlace.addEventListener('click',()=>{
   enSpotify=true;parar();
  });
  const cerrar=()=>{volver();if(d.close)d.close();else d.removeAttribute('open');document.body.classList.remove('drOpen');orb.focus({preventScroll:true})};
  d.addEventListener('close',()=>{volver();clearTimeout(solicitud);document.body.classList.remove('drOpen')});
  document.addEventListener('visibilitychange',esperarSpotify);
  $('.drFind').oninput=filtrar;
  d.onclick=e=>{
   if(e.target.closest('[data-r=mixList]')){cerrar();window.MusicaDN?.abrir();return}
   const b=e.target.closest('button');
   if(!b){if(e.target===d)cerrar();return}
   const r=b.dataset.r;
   if(r==='x')return cerrar();
   if(r==='back')return cerrarPaneles();
   if(!tracks.length)return preparar();
   if(b.dataset.index!=null){
    const i=+b.dataset.index;
    cerrarPaneles();return cambiar(orden.indexOf(i));
   }
   if(b.classList.contains('drFace')){
    const n=+b.closest('[data-delta]').dataset.delta;
    return n?cambiar(p+n):girar();
   }
   if(r==='front')return volver(true);
   if(r==='queue')return $('.drList').hidden?lista():cerrarPaneles();
   if(r==='apply'){
    if(!reverso||!reverso.ficha||actual().id!==reverso.tema||!reverso.back.contains(b))return;
    if(aplicar(reverso.ficha))cerrar();
    else {b.hidden=true;reverso.back.querySelector('small').textContent='Ya no está disponible para tu pedido.'}
    return;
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
  if(enSpotify){enSpotify=false;return}
  if(arranco&&tracks.length){barajar();cambiar(0);return}
  arranco=true;play();
 },parar,nuevoDia(){volver(false)}};
})();
