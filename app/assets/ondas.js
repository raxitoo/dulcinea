'use strict';
(()=>{
  // Evita repetir la entrada al cambiar de perfil o completar el inicio de sesión.
  let volver=false;
  try{
    const antes=Number(sessionStorage.getItem('entrada-caja'));
    sessionStorage.removeItem('entrada-caja');
    volver=antes>0&&Date.now()-antes<60000;
  }catch{}
  const portada=document.currentScript?.hasAttribute('data-portada');
  const root=document.documentElement;
  const movil=matchMedia('(orientation: portrait)');
  const ligero=!!(navigator.connection&&navigator.connection.saveData)||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=3;
  root.classList.toggle('ahorro',ligero);
  // El reloj de la pantalla manda. Saltamos muestras de paneles de más de 60 Hz sin simular tiempo perdido.
  function reloj(fn){
    let ultimo=-Infinity,malos=0;
    function cuadro(t){
      if(t-ultimo<1000/60-.85){id=requestAnimationFrame(cuadro);return}
      if(ultimo>0&&t-ultimo>35&&++malos===4)root.classList.add('ahorro');
      ultimo=t;fn(t);
    }
    let id=0;
    return {pedir(){id=requestAnimationFrame(cuadro)},cancelar(){cancelAnimationFrame(id)}};
  }
  const mostrar=!volver;
  if(portada&&mostrar){
    root.classList.add('preparando');
    // La portada sigue operativa aunque no se pueda cargar el animador.
    setTimeout(()=>root.classList.remove('preparando'),4500);
  }
  function dibujar(agua){
    if(!agua)return;
    if(movil.matches||ligero){
      // Un único trazado por cinta, sin desenfoques en superficies grandes.
      agua.innerHTML=`<svg viewBox="0 0 400 760" preserveAspectRatio="none" aria-hidden="true">
       <defs><linearGradient id="vinoDN" x1="0" y1="0" x2="1" y2=".2"><stop stop-color="#6a0639"/><stop offset=".36" stop-color="#fc0875"/><stop offset=".68" stop-color="#f55496"/><stop offset=".86" stop-color="#ffe1b0"/><stop offset="1" stop-color="#9f0046"/></linearGradient></defs>
       <g fill="url(#vinoDN)" stroke="url(#vinoDN)" stroke-width="1.3">
        <path opacity=".25" d="M-40 570C137 662 207 490 453 418C275 453 182 716 -40 635Z"/>
        <path opacity=".47" d="M-42 575C123 647 224 470 452 424C228 495 133 702 -42 580Z"/>
        <path fill="none" stroke="#ffd6ab" d="M-42 576C122 646 224 470 452 424"/>
        <path fill="none" d="M-52 588C135 703 238 508 440 426 M-40 725Q0 553 236 519T357 48"/>
        <path opacity=".32" d="M26 -8Q476 87 360 443Q438 81 26 -8Z"/>
       </g></svg>`;
      return;
    }
    agua.innerHTML=`<svg viewBox="0 0 520 560" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
   <defs>
    <linearGradient id="f" x1="0" y1=".3" x2="1" y2=".7"><stop stop-color="#690c63"/><stop offset=".27" stop-color="#eb0259"/><stop offset=".49" stop-color="#ffad6f"/><stop offset=".62" stop-color="#fff3db"/><stop offset=".69" stop-color="#ff146a"/><stop offset=".9" stop-color="#8b002c"/><stop offset="1" stop-color="#ffcc84"/></linearGradient>
    <linearGradient id="o" x1="0" y1=".9" x2="1" y2=".1"><stop stop-color="#50082f"/><stop offset=".33" stop-color="#ff1157"/><stop offset=".48" stop-color="#ffecbc"/><stop offset=".63" stop-color="#ec187b"/><stop offset=".81" stop-color="#e91389"/><stop offset="1" stop-color="#8f112a"/></linearGradient>
   </defs>
   <g id="sur"></g><g id="norte"></g>
  </svg>`;
    // Superficies paramétricas. Cada hebra comparte los mismos puntos de giro.
    function tejer(id,g,curva){
     const zona=agua.querySelector('#'+id)
     for(let k=0;k<=88;k+=2){
      const t=k/88, p=document.createElementNS('http://www.w3.org/2000/svg','path')
      p.setAttribute('d',curva(t));p.setAttribute('fill','none')
      p.setAttribute('stroke',k===0||k===71?'#fff2cf':'url(#'+g+')')
      p.setAttribute('stroke-width',k%19===0?1.48:.94)
      p.setAttribute('opacity',k===0?.96:k===71?.6:k%19===0?.61:.09+.67*Math.pow(1-t,6)+.16*Math.pow(Math.sin(8*t),4))
      zona.appendChild(p)
     }
    }
    tejer('norte','o',t=>`M ${265-125*t} -60 C ${263+210*t} 125 ${530-120*t} 166 ${366+50*t} 316 S ${113+10*t} ${317+154*t} -60 ${415+8*t}`)
    tejer('sur','f',t=>`M ${200-100*t} 639 C ${165-42*t} 453 ${205+t*114} ${354+45*t} ${325+70*t} 320 S ${457-49*t} ${215+84*t} 582 ${290+62*t}`)
  }
  window.ondasDulcinea={dibujar,mostrar,movil,ligero,reloj};
  // Si el sistema restaura una app en lugar de recargarla, se conserva la sesión.
  // Las transiciones entre formularios y el regreso desde otra pestaña no son un arranque.
  if(!document.currentScript?.hasAttribute('data-acceso')){
    window.addEventListener('pageshow',e=>{
      if(e.persisted&&!document.getElementById('bienvenida')&&!document.querySelector('dialog[open]'))window.motion?.intro();
    });
    let fuera=0;
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){fuera=Date.now();return}
      if(fuera&&Date.now()-fuera>30000&&!document.getElementById('bienvenida')&&!document.querySelector('dialog[open]')&&
         (matchMedia('(display-mode: standalone)').matches||navigator.standalone||/; wv\)|iP(?:hone|ad|od)(?!.*Safari)/i.test(navigator.userAgent)))window.motion?.intro();
      fuera=0;
    });
  }
  if(portada)document.addEventListener('DOMContentLoaded',()=>{
    const agua=document.querySelector('.escena .agua');
    if(agua){
      dibujar(agua);
      if(movil.addEventListener)movil.addEventListener('change',()=>dibujar(agua));
    }
    if((mostrar||document.getElementById('bienvenida'))&&window.motion)window.motion.intro();
    root.classList.remove('preparando');
  },{once:true});
})();
