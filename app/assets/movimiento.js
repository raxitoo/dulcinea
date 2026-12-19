'use strict';
// Una sola secuencia temporal para el teléfono, el escritorio y la pieza de presentación.
function secuencia(c,mono,logo,W,H,t){
  const pi=Math.PI, pink='#ff287d', cream='#f7e7ca', wine='#10030a';
  const clip=x=>Math.max(0,Math.min(1,x));
  const ease=(a,b)=>{const f=clip((t-a)/(b-a));return f*f*(3-2*f)};
  const swell=(a,b)=>{let v=clip((t-a)/(b-a))-1;return 1+2.5*v*v*v+1.5*v*v};
  const u=Math.min(W*.198,H*.25,154), cx=W/2, cy=H/2;
  c.save();
  c.fillStyle=wine;
  if(t<.46)c.fillRect(0,0,W,H);
  else c.fillRect(cx-u*2.5,cy-u*1.65,5*u,3.3*u);
  c.translate(cx,cy);
  c.scale(u,u);
  c.lineCap='round';
  if(t<.46) {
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
    c.globalAlpha=1-ease(.68,.865);c.fillStyle=pink;
    c.beginPath();if(c.roundRect)c.roundRect(-w/2,-h/2,w,h,Math.min(w,h)*.36);else c.ellipse(0,0,w/2,h/2,0,0,2*pi);c.fill();c.restore();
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
    c.globalAlpha=ease(1.36,1.585);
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
  ctx.fillStyle='#ff287d';ctx.fillRect(0,0,canvas.width,canvas.height);
  return canvas;
}
if(typeof module!=='undefined') module.exports={secuencia,tintaDulcinea};
else window.motion=(()=>{
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let animation=0;
  function intro(replay=false){
    if((reduced.matches && !replay)||document.querySelector('.intro'))return;
    const node=document.createElement('div');
    node.className='intro';node.setAttribute('aria-label','Dulcinea');
    const screen=document.createElement('canvas');
    screen.setAttribute('aria-hidden','true');
    node.append(screen);
    const c=screen.getContext('2d',{alpha:false});
    if(!c)return;
    const app=document.querySelector('#app, .auth main');
    let raf,delay,finished=false;
    const finish=()=>{
      if(finished)return;
      finished=true;
      cancelAnimationFrame(raf);clearTimeout(delay);
      document.removeEventListener('keydown',stop);
      node.remove();
      document.body.classList.remove('introducing');
      app?.removeAttribute('inert');
    };
    const stop=e=>{if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();finish()}};
    document.addEventListener('keydown',stop);
    node.addEventListener('click',finish);
    document.body.classList.add('introducing');
    app?.setAttribute('inert','');
    document.body.append(node);
    delay=setTimeout(finish,4500);
    const read=name=>{
      const img=new Image();img.src='assets/'+name+'.png';return img.decode().then(()=>img);
    };
    Promise.all([read('monograma'),read('logo')]).then(([mark,logo])=>{
      if(finished)return;
      const colored=document.createElement('canvas');
      colored.width=640;colored.height=517;
      const mono=tintaDulcinea(colored,mark);
      const W=node.clientWidth,H=node.clientHeight;
      const scale=Math.min(window.devicePixelRatio||1,3,Math.sqrt(3200000/(W*H)));
      screen.width=Math.round(scale*W);screen.height=Math.round(scale*H);
      c.setTransform(screen.width/W,0,0,screen.height/H,0,0);
      c.fillStyle='#10030a';c.fillRect(0,0,W,H);
      let begin,cleared=false;
      function frame(now) {
        if(finished)return;
        if(begin==null)begin=now;
        const t=reduced.matches?2:(now-begin)/1000;
        if(t>=.46&&!cleared){c.fillStyle='#10030a';c.fillRect(0,0,W,H);cleared=true}
        secuencia(c,mono,logo,W,H,t);
        if(t<1.96)raf=requestAnimationFrame(frame);
        else {
          clearTimeout(delay);
          delay=setTimeout(()=>{
            node.classList.add('leaving');
            delay=setTimeout(finish,180);
          },reduced.matches?1050:570);
        }
      }
      raf=requestAnimationFrame(frame);
    }).catch(finish);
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
    const img=document.querySelector('.runner img');
    if(!img||reduced.matches||!img.complete||!img.naturalHeight)return;
    cancelAnimationFrame(animation);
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

      animation=requestAnimationFrame(frame);
    }
    paint(0);canvas.hidden=false;img.classList.add('native-fallback');
    animation=requestAnimationFrame(frame);
  }
  function stop(){
    cancelAnimationFrame(animation);
    if(canvas)canvas.hidden=true;
    document.querySelector('.runner img')?.classList.remove('native-fallback');
  }
  return {intro,start,stop};
})();
