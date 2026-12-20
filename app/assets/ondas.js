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
  const mostrar=!volver&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(portada&&mostrar){
    root.classList.add('preparando');
    // La portada sigue operativa aunque no se pueda cargar el animador.
    setTimeout(()=>root.classList.remove('preparando'),4500);
  }
  function dibujar(agua){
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
     for(let k=0;k<=88;k++){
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
  window.ondasDulcinea={dibujar,mostrar};
  if(portada)document.addEventListener('DOMContentLoaded',()=>{
    const agua=document.querySelector('.escena .agua');
    if(agua)dibujar(agua);
    if((mostrar||document.getElementById('bienvenida'))&&window.motion)window.motion.intro();
    root.classList.remove('preparando');
  },{once:true});
})();
