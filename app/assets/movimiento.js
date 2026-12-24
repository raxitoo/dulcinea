'use strict';
// Una sola secuencia temporal para el teléfono, el escritorio y la pieza de presentación.
function secuencia(c,mono,logo,W,H,t,cristal=false,aterrizar=false){
  const pi=Math.PI, pink='#ff287d', cream='#f7e7ca', wine='#10030a';
  const clip=x=>Math.max(0,Math.min(1,x));
  const ease=(a,b)=>{const f=clip((t-a)/(b-a));return f*f*(3-2*f)};
  const swell=(a,b)=>{let v=clip((t-a)/(b-a))-1;return 1+2.5*v*v*v+1.5*v*v};
  const u=Math.min(W*.198,H*.25,154), cx=W/2, cy=H/2;
  c.save();
  c.fillStyle=wine;
  if(cristal)c.clearRect(0,0,W,H);
  else if(t<.46)c.fillRect(0,0,W,H);
  else c.fillRect(cx-u*2.5,cy-u*1.65,5*u,3.3*u);
  c.translate(cx,cy);
  c.scale(u,u);
  c.lineCap='round';
  if(!cristal&&t<.46) {
    const a=2*pi*ease(0,.46)-pi/2,r=Math.hypot(W,H)/u;
    c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a,pi*1.5);c.closePath();c.fillStyle='#42001d';c.fill();
    c.beginPath();c.moveTo(0,0);c.lineTo(r*Math.cos(a),r*Math.sin(a));
    c.lineWidth=.025*Math.sin(pi*t/.46);c.strokeStyle='#b10d53';c.stroke();
  }
  // La gota sigue el barrido, aterriza en el centro y se abre en el monograma.
  const jump=ease(.405,.64), a=-pi/2+2*pi*ease(0,.46);
  const r=.38+.52*ease(.18,.46);
  const x=t<.46?Math.cos(a)*r:0, y=t<.46?Math.sin(a)*r:-.9+.9*jump;
  if(t<.53){
    c.lineWidth=.042*(1-ease(.38,.53));
    c.strokeStyle=pink;c.beginPath();c.arc(0,0,r,a-1.14*ease(.005,.14),a);c.stroke();
  }
  if(t<.87){
    c.save();c.translate(x,y);
    c.rotate(t<.46?a+pi/2:0);
    const w=.055+.135*ease(.05,.32)+.39*ease(.32,.58)+.25*ease(.58,.65)-.31*ease(.64,.79);
    const h=.055+.23*ease(.07,.41)+.5*ease(.41,.55)-.53*ease(.55,.64)+.24*ease(.64,.76);
    c.globalAlpha=1-ease(.68,.865);
    const gota=c.createRadialGradient(-.16*w,-.31*h,0,0,0,.63*Math.max(w,h));
    gota.addColorStop(0,'#fff8ee');gota.addColorStop(.14,'#ff9ecc');
    gota.addColorStop(.34,pink);gota.addColorStop(.63,'#900337');gota.addColorStop(.86,'#ff6fbb');gota.addColorStop(1,'#ffe1b8');
    c.fillStyle=gota;
    c.beginPath();if(c.roundRect)c.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*.36);else c.ellipse(0,0,w/2,h/2,0,0,2*pi);c.fill();c.strokeStyle='#ffddedb8';c.lineWidth=.012;c.stroke();
    c.beginPath();c.ellipse(-w*.19,-h*.32,w*.16,h*.05,-.51,0,2*pi);c.fillStyle='#fff9';c.fill();c.restore();
  }
  const move=swell(1.265,1.84);
  const size=1.23*swell(.624,.982)-.23*ease(1.255,1.69);
  const mx=-1.568*move, my=-.07*Math.sin(ease(.64,.98)*pi);
  if(t>.64){
    c.save();
    c.globalAlpha=ease(.645,.8);
    c.translate(mx,my);
    c.rotate(-.059*Math.sin(pi*ease(1.265,1.795)));
    c.drawImage(mono,-size/2,-size*.404,size,size*.808);c.restore();
  }
  // El destello de la marca cae en el hueco de la D.
  if(t>.525&&t<1.29){
    const f=ease(.528,1.106);
    c.save();c.translate(-.158*f,-.88-.42*Math.sin(pi*f)+f*1.01);
    c.rotate(pi*(1-f));c.globalAlpha=ease(.525,.6)*(1-ease(1.12,1.282));
    const k=.189*swell(.525,.77)-.105*ease(.947,1.135);
    c.scale(k,k*1.23);c.fillStyle=cream;
    c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(.08,-.1,1,0);c.quadraticCurveTo(.08,.1,0,1);
    c.quadraticCurveTo(-.08,.1,-1,0);c.quadraticCurveTo(-.08,-.1,0,-1);c.fill();c.restore();
  }
  if(t>1.355){
    const f=swell(1.355,1.938);
    c.save();
    c.beginPath();c.rect(mx+.495,-.8,4.4,.8*2);c.clip();
    c.globalAlpha=ease(1.36,1.585)*(aterrizar?1-ease(2.04,2.30):1);
    const iw=3.08,ih=iw*736/2137;
    c.translate(.58-(1-f)*1.78,.13*(1-f));c.scale(1,.65+.35*f);
    c.drawImage(logo,-iw/2,-ih/2,iw,ih);c.restore();
  }
  c.restore();
}

function tintaDulcinea(canvas,original){
  const ctx=canvas.getContext('2d');
  ctx.drawImage(original,0,0,canvas.width,canvas.height);
  ctx.globalCompositeOperation='source-in';
  const {width:w,height:h}=canvas;
  const esmalte=ctx.createLinearGradient(0,0,w*.33,h);
  for(const [p,color] of [[0,'#fff7db'],[.075,'#ff9ce2'],[.22,'#ff117d'],[.45,'#f60061'],[.56,'#ff5bb2'],[.72,'#ff087d'],[.91,'#b60045'],[1,'#ffa6df']])esmalte.addColorStop(p,color);
  ctx.fillStyle=esmalte;ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='source-atop';
  const reflejo=ctx.createLinearGradient(0,0,w,h*.28);
  for(const p of [0,.51]){
    reflejo.addColorStop(p,'#fff0');reflejo.addColorStop(p+.17,'#fff0');
    reflejo.addColorStop(p+.22,'#fff8');reflejo.addColorStop(p+.32,'#fff0');
  }
  ctx.fillStyle=reflejo;ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='source-over';
  return canvas;
}
if(typeof module!=='undefined') module.exports={secuencia,tintaDulcinea};
else window.motion=(()=>{
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let animation=0,relojCarga;
  // La entrada vertical solo anima capas pequeñas. No depende de la pantalla de perfil.
  let postalActiva=false;
  function intro(replay=false,continuar=false){
    if(postalActiva)return;
    if(document.querySelector('.intro'))return;
    const info=window.ondasDulcinea;
    if(!info?.reloj)return;
    if(document.hidden){
      const visible=()=>{if(!document.hidden){document.removeEventListener('visibilitychange',visible);intro(replay)}};
      document.addEventListener('visibilitychange',visible);
      return;
    }
    // Colombia es UTC−5. La postal no se descarga en ninguna otra fecha.
    const fin=Date.parse('2026-12-25T00:00:00-05:00'), ahora=Date.now();
    if(!continuar&&document.body.hasAttribute('data-postal')&&ahora>=fin-86400000&&ahora<fin&&location.protocol!=='file:'){
      document.body.removeAttribute('data-postal');
      postalActiva=true;
      const fondo=document.createElement("div");
      fondo.style.cssText="position:fixed;inset:0;z-index:2147483646;background:#320718;visibility:visible!important";
      document.body.append(fondo);
      const seguir=()=>{if(postalActiva){fondo.remove();postalActiva=false;intro(replay,true)}};
      const limite=setTimeout(seguir,6500);
      import('/postal-navidad').then(({postal})=>{
        clearTimeout(limite);
        if(postal&&postalActiva&&Date.now()<fin){postal(fin,seguir);fondo.remove()}
        else seguir();
      }).catch(()=>{clearTimeout(limite);seguir()});
      return;
    }
    const portada=document.body.classList.contains('portada');
    const node=document.createElement('div'), screen=document.createElement('canvas');
    node.className='intro';
    node.setAttribute('aria-hidden','true');
    const app=document.getElementById('bienvenida')||document.querySelector('#app')||document.querySelector('main');
    if(app?.id==='bienvenida'&&(app.hidden||app.dataset.entrando))return;
    if(!app)return;
    const compacto=info.movil.matches||info.ligero||reduced.matches;
    const c=compacto?null:screen.getContext('2d');
    let agua=portada?document.querySelector('.escena .agua'):null;
    if(!portada&&window.ondasDulcinea){
      agua=document.createElement('div');agua.className='agua';
      node.append(agua);window.ondasDulcinea.dibujar(agua);
    }
    if(c)node.append(screen);
    document.body.classList.add('introducing');
    app.setAttribute('inert','');
    document.body.append(node);
    let finished=false,ola,delay,reloj,llegada,espera;
    function finish(){
      if(finished)return;
      finished=true;
      reloj?.cancelar();
      window.removeEventListener('orientationchange',finish);
      document.removeEventListener('visibilitychange',oculta);
      clearTimeout(delay);clearTimeout(llegada);clearTimeout(espera);
      ola?.cancel();
      document.removeEventListener('keydown',stop);
      window.removeEventListener('pagehide',finish);
      reduced.removeEventListener?.('change',finish);
      node.remove();
      document.body.classList.remove('introducing','aterrizando');
      app.removeAttribute('inert');
    }
    function stop(e){if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();finish()}}
    document.addEventListener('keydown',stop);
    window.addEventListener('pagehide',finish,{once:true});
    reduced.addEventListener?.('change',finish);
    function oculta(){if(document.hidden)finish()}
    document.addEventListener('visibilitychange',oculta);
    window.addEventListener('orientationchange',finish,{once:true});
    node.addEventListener('click',e=>{
      const boton=[...app.querySelectorAll('#bienvenida button.dn,.copy nav a')].find(b=>{
        const z=b.getBoundingClientRect();
        return e.clientX>=z.left&&e.clientX<=z.right&&e.clientY>=z.top&&e.clientY<=z.bottom;
      });
      finish();
      boton?.click();
    });
    const imagen=name=>{
      const img=new Image();
      const file='assets/'+name+'.png';
      img.alt='';img.src=location.protocol==='file:'||!portada?file:'/'+file;
      return img;
    };
    let alternativa=false;
    function gota(){
      if(finished||alternativa)return;
      alternativa=true;
      clearTimeout(espera);clearTimeout(delay);
      screen.remove();
      const grupo=document.createElement('div');
      grupo.className='firmaDN';
      grupo.innerHTML='<i class="anilloDN"></i><i class="anilloDN segundo"></i><i class="perlaDN"></i><div class="gemaDN"></div>';
      const marca=imagen('Dulcinea'),tipo=imagen('logo');
      const gema=grupo.querySelector('.gemaDN');
      marca.onerror=()=>{marca.onerror=null;marca.src=imagen('monograma').src};
      tipo.onerror=()=>{tipo.hidden=true};
      gema.append(marca);grupo.append(tipo);
      const meta=portada&&document.querySelector('.escena .dn');
      if(meta){
        const a=meta.getBoundingClientRect(),l=node.getBoundingClientRect();
        const dx=a.left+a.width/2-l.width/2,dy=a.top+a.height/2-l.height/2;
        grupo.style.setProperty('--fin-x',dx+'px');
        grupo.style.setProperty('--fin-y',dy+'px');
      }
      node.classList.add('compactaDN');
      node.append(grupo);
      if(!reduced.matches)llegada=setTimeout(()=>document.body.classList.add('aterrizando'),1830);
      delay=setTimeout(finish,reduced.matches?580:2470);
    }
    if(!c)return gota();
    // No bloquear el acceso por una descarga, un decodificador o un lienzo no disponible.
    delay=setTimeout(finish,4300);
    espera=setTimeout(gota,950);
    const read=async name=>{
      const img=imagen(name);
      if(img.decode)await img.decode();
      else if(!img.complete)await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});
      if(!img.naturalWidth)throw Error();
      return img;
    };
    Promise.all([read('monograma'),read('logo')]).then(([mark,logo])=>{
      if(finished||alternativa)return;
      clearTimeout(espera);
      const colored=document.createElement('canvas');
      colored.width=640;colored.height=517;
      const mono=tintaDulcinea(colored,mark);
      // Las ondas y el fondo se componen por separado. Solo se redibuja la marca.
      const w=node.clientWidth,h=node.clientHeight;
      const W=Math.min(w,790),H=Math.min(h,Math.max(W*.8,180),620);
      const u=Math.min(W*.198,H*.25,154);
      const scale=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(900000/(W*H)));
      screen.style.width=W+'px';screen.style.height=H+'px';
      screen.width=Math.round(scale*W);screen.height=Math.round(scale*H);
      c.setTransform(screen.width/W,0,0,screen.height/H,0,0);
      const icon=portada?document.querySelector('.escena .dn').getBoundingClientRect():null;
      const dx=icon?icon.left+icon.width/2-w/2:0,dy=icon?icon.top+icon.height/2-h/2:0;
      if(agua?.animate&&!reduced.matches){
        const box=agua.getBoundingClientRect();
        const x=w/2-box.left-box.width/2,y=h/2-box.top-box.height/2;
        ola=agua.animate([
          {transform:`translate(${x}px,${y}px) rotate(-26deg) scale(1.24)`,opacity:.23},
          {transform:`translate(${x}px,${y}px) rotate(-8deg) scale(1.04)`,opacity:.84,offset:.34},
          {transform:`translate(${x}px,${y}px) rotate(2deg) scale(1.08)`,opacity:.62,offset:.71},
          {transform:'none',opacity:1}
        ],{duration:2840,easing:'ease-in-out',fill:'both'});
      }
      let begin,landing=false;
      const ramp=v=>{const n=Math.max(0,Math.min(1,v));return n*n*(3-2*n)};
      function frame(now){
        if(finished)return;
        if(begin===undefined)begin=now;
        const t=reduced.matches?2:(now-begin)/1000;
        secuencia(c,mono,logo,W,H,t,true,portada);
        if(reduced.matches){clearTimeout(delay);delay=setTimeout(finish,1000);return}
        if(portada&&t>=2.04){
          // La firma se disuelve y el monograma se posa sobre el icono real.
          const f=ramp((t-2.04)/.61);
          if(!landing&&t>=2.18){landing=true;document.body.classList.add('aterrizando')}
          const size=1+(icon.width*.59/u-1)*f;
          screen.style.transform=`translate3d(${(dx+1.568*u*size)*f}px,${dy*f}px,0) scale(${size})`;
          screen.style.opacity=String(1-ramp((t-2.42)/.29));
          node.style.opacity=String(1-ramp((t-2.51)/.34));
        }else if(!portada&&t>2.12){
          const f=ramp((t-2.12)/.42);
          screen.style.opacity=String(1-ramp((t-2.12)/.23));
          node.style.opacity=String(1-ramp((t-2.23)/.31));
          screen.style.transform=`scale(${1+.07*f})`;
        }
        if(t<(portada?2.89:2.55))reloj.pedir();
        else finish();
      }
      reloj=info.reloj(frame);reloj.pedir();
    }).catch(gota);
  }
  // Los ocho dibujos del GIF se alternan cada 120 ms. Se conserva el archivo de
  // origen y se interpola la postura entre ellos con el reloj de la pantalla.
  const poses=[
    [307,244,358,300,386,274, 335,224,378,200],
    [270,295,233,335,268,346, 295,233,337,237],
    [265,291,220,319,232,345, 238,186,260,216],
    [220,289,172,324,166,352, 243,167,212,201],
    [213,284,158,290,140,316, 237,164,206,199],
    [283,273,220,285,201,297, 240,171,212,206],
    [290,276,234,268,228,265, 270,218,322,239],
    [317,242,322,291,353,300, 340,224,381,202]
  ];
  function joint(phase,col){
    const i=Math.floor(phase);
    const f=phase-i;
    const a=poses[(i+7)%8][col],b=poses[i%8][col],c=poses[(i+1)%8][col],d=poses[(i+2)%8][col];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*b-3*c+d-a)));
  }
  let source,ctx,canvas;
  function paint(phase){
    const c=ctx;
    c.clearRect(0,0,443,443);
    c.strokeStyle=c.fillStyle='#f83279';
    c.lineCap='round';c.lineJoin='round';
    const line=(width,x,y,u,v)=>{c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
    const dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
    for(let i=0;i<3;i++){
      const t=(phase%4)-i;
      c.globalAlpha=.32+.68*Math.max(0,Math.min(1,t*2,(4-phase%4)*3));
      dot(32+39*i,254,13);
    }
    c.globalAlpha=1;
    c.save();
    // La cabeza y su silueta proceden directamente del GIF del negocio.
    c.beginPath();c.moveTo(258,78);c.lineTo(415,78);c.lineTo(413,182);c.lineTo(349,183);
    c.lineTo(331,174);c.lineTo(304,184);c.lineTo(292,170);c.lineTo(262,147);
    c.closePath();c.clip();
    c.drawImage(source,0,0);c.restore();
    c.beginPath();c.moveTo(110,208);c.bezierCurveTo(164,184,187,248,244,246);c.lineWidth=12;c.stroke();
    line(34,244,246,293,184);line(18,297,185,317,163);
    for(const n of [phase,phase+4]){
      const at=k=>joint(n,k);
      line(22,242,248,at(0),at(1));line(19,at(0),at(1),at(2),at(3));
      line(22,at(2),at(3),at(4),at(5));
      line(16,293,184,at(6),at(7));line(14,at(6),at(7),at(8),at(9));
      dot(at(8),at(9),15);
    }
  }
  function start(){
    if(!window.ondasDulcinea?.reloj||window.ondasDulcinea.movil.matches||window.ondasDulcinea.ligero)return;
    const img=document.querySelector('.runner img');
    if(!img||reduced.matches||!img.complete||!img.naturalHeight)return;
    if(relojCarga)relojCarga.cancelar();
    if(!canvas){
      canvas=document.createElement('canvas');
      canvas.width=canvas.height=320;
      canvas.setAttribute('aria-hidden','true');
      ctx=canvas.getContext('2d');
      if(!ctx){canvas=null;return}
      ctx.scale(320/443,320/443);
      source=document.createElement('canvas');source.width=source.height=443;
      source.getContext('2d').drawImage(img,0,0);
      img.parentNode.append(canvas);
    }
    const t0=performance.now();

    function frame(now){
      if(document.hidden||reduced.matches||document.querySelector('#loading').hidden){stop();return}


        paint(((Math.max(now,t0)-t0)%960)/120);

      relojCarga.pedir();
    }
    relojCarga=window.ondasDulcinea.reloj(frame);
    paint(0);canvas.hidden=false;img.classList.add('native-fallback');
    relojCarga.pedir();
  }
  function stop(){
    if(relojCarga)relojCarga.cancelar();
    if(canvas)canvas.hidden=true;
    document.querySelector('.runner img')?.classList.remove('native-fallback');
  }
  return {intro,start,stop};
})();
