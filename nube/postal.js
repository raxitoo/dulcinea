// Postal de Nochebuena. Se importa solamente antes de la entrada del 24/12 en Colombia.
const ornament = side => `<i class="ball ${side}"><i></i></i>`
const flakes = Array.from({length:46},(_,i)=>
  `<b style="left:${i*37%100}%;font-size:${i%4*4+7}px;animation-duration:${9+i%11}s;animation-delay:-${(i*7.09)%17}s">${i%3?'•':'❄'}</b>`).join('')
// La zona central queda libre para que se pueda leer la carta.
const gifts=Array.from({length:40},(_,i)=>{
 const n=Math.floor(i/2), speed=6+n%6+i%2*.65
 const color=['#bd2748','#137165','#bc5266','#873764','#047360'][i%5]
 const ribbon=['#ffe3a2','#ffc379','#fff0d0'][i%3]
 return `<i class="gift" style="--color:${color};--ribbon:${ribbon};--size:${15+(n*17+i)%24}px;${i%2?'right':'left'}:${(n*37+i*3)%97}%;animation-duration:${speed}s;animation-delay:-${speed*((n*11+i*3)%43)/43}s"><i></i></i>`
})
const santa = `<svg viewBox="0 0 122 84" aria-hidden="true">
 <ellipse cx="55" cy="79" rx="37" ry="3" fill="#f8bb9977"/>
 <g class="bounce">
 <g fill="#c02639" stroke-linecap="round" stroke-linejoin="round">
  <path fill="#ad1733" d="M47 34Q24 11 10 42Q0 69 44 64L53 38 41 16 30 14Z"/>
  <path stroke="#ffcf80" stroke-width="3" d="m38 28 10-4"/>
  <g class="leg"><g id="boot"><path stroke="#b61c34" stroke-width="11" d="M55 58v14"/><path fill="#35162b" d="M48 65h14v7q10-3 11 6H48Z"/></g></g>
  <use href="#boot" class="second"/>
  <path d="M35 58Q39 24 66 32L80 60Q62 68 35 58"/>
  <path stroke="#30132b" stroke-width="6" d="M39 51q20 5 35-1"/>
  <path stroke="#fff8e0" stroke-width="6" d="M35 59q24 7 45 1"/>
  <path fill="#fbc76f" d="M66 48h9v8h-9z"/>
  <g class="arm"><path d="M52 40l-6 7-12-2" stroke="#f43b46" stroke-width="12"/><path stroke="#fff4dc" stroke-width="11" d="M35 45h1"/><circle fill="#326558" cx="27" cy="44" r="6"/></g>
  <circle cx="67" cy="26" r="17" fill="#ffeacb"/><circle cx="72" cy="25" r="13" fill="#ffb184"/>
  <path fill="#ff3445" d="M46 21Q51-5 72 5L84 20Q64 26 46 21"/><circle fill="#fff" cx="44" cy="21" r="6"/>
  <path stroke="ivory" stroke-width="7" d="M55 19q16-5 29 0"/><circle cx="76" cy="24" r="2" fill="#2d1824"/>
  <path fill="#fff8e9" d="M55 26Q68 37 80 29L91 35Q75 61 55 39Q51 35 55 26"/><circle cx="84" cy="28" r="5" fill="#ef755f"/>
  <path fill="#fff" d="M80 31q-11-3-13 4 9 1 13-4"/>
 </g></g>
 <g transform="translate(92 48)">
 <path stroke="#ffd586" fill="none" stroke-width="2" d="M11 8Q-1 3 5 1Q10 0 11 8Q17-2 20 2T11 8"/>
 <path fill="#247466" d="M0 8h23v22H0z"/><path fill="#ffd786" d="M9 8h5v22H9zM0 12h23v3H0z"/>
 <path fill="#ff5361" d="M-7 18H6v12H-7Z"/><path stroke="ivory" stroke-width="3" d="M-1 18v12"/>
 </g></svg>`

// Campanas de «Noche de paz», con un bajo suave y armónicos de caja de música.
function villancico(){
 const melody='G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:2 G4:2 E4:2 G4:3 F4:1 D4:2 C4:12'
 let ctx, timer, next, origin, index=0
 const notes=[]
 const chords=['CEG','CEG','CEG','CEG','GBD','GBD','CEG','CEG','FAC','FAC','CEG','CEG','FAC','FAC','CEG','CEG','GBD','GBD','CEG','CEG','CEG','GBD','CEG','CEG']
 let tick=0
 for(const item of melody.split(' ')){
   const [note,duration]=item.split(':')
   notes.push([tick,note,.055]);tick+=Number(duration)
 }
 chords.forEach((chord,i)=>[...chord].forEach((n,j)=>notes.push([6*i+j*2,n+(j&&n<chord[0]?4:3),.019])))
 notes.sort((a,b)=>a[0]-b[0])
 function play(){
   if(ctx?.state!=='running'||document.hidden)return
   if(origin===undefined)origin=ctx.currentTime+.03
   while((next=origin+notes[index][0]*.35)<ctx.currentTime+.45){
     const [,note,volume]=notes[index]
     const pitch=261.626*2**(({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[note[0]]/12)+Number(note[1])-4)
     for(const [h,v] of [[1,1],[2.003,.21],[3.98,.08]]){
       const osc=ctx.createOscillator(),gain=ctx.createGain()
       osc.frequency.value=pitch*h
       gain.gain.setValueAtTime(0,next)
       gain.gain.linearRampToValueAtTime(volume*v,next+.025)
       gain.gain.exponentialRampToValueAtTime(.00001,next+2.65/h)
       osc.connect(gain).connect(ctx.destination);osc.start(next);osc.stop(next+2.7/h)
     }
     if(++index===notes.length){index=0;origin+=tick*.35}
   }
 }
 function start(){
   if(document.hidden)return
   try{
     if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)()
       ctx.onstatechange=play
       timer=setInterval(play,220)
     }
     if(ctx.state!=='running')ctx.resume().catch(()=>{})
     play()
   }catch{}
 }
 function visibility(){if(document.hidden)ctx?.suspend().catch(()=>{});else start()}
 document.addEventListener('visibilitychange',visibility)
 start()
 function close(){
   clearInterval(timer)
   document.removeEventListener('visibilitychange',visibility)
   if(ctx){ctx.onstatechange=null;ctx.close().catch(()=>{})}
 }
 return (tap,remaining)=>{
   if(tap&&remaining>0&&ctx?.state!=='running'){
     start()
     // Si el navegador exigía un toque, las campanas acompañan la entrada habitual.
     clearInterval(timer)
     setTimeout(close,Math.min(remaining,2500))
   }else close()
 }
}

export function postal(end,done){
 const host=document.createElement('div')
 host.style.cssText='visibility:visible!important;pointer-events:auto;position:fixed;inset:0;z-index:2147483647;background:#230518'
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 @font-face{font-family:Postal;src:url(/assets/GreatVibes.ttf)}
 *{box-sizing:border-box}
 dialog{color:#fff2df;margin:0;padding:0;border:0;background:radial-gradient(ellipse at 50% 15%,#8b1838 0%,#570927 38%,#270419 78%,#180615);width:100%;max-width:none;height:100%;max-height:none;overflow:hidden;font:400 16px/1.46 N,system-ui,sans-serif}
 dialog::backdrop{background:#230518}
 .decor,.scroll{position:absolute;inset:0;overflow:hidden}
 .decor{pointer-events:none;background:radial-gradient(ellipse at bottom,#d887501e,transparent 55%)}
 .scroll{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
 article{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:max(52px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom));text-align:center;position:relative}
 .letter{display:grid;justify-items:center;width:min(100%,480px);animation:rise .85s ease-out both}
 h1{outline:0}h1,.love{font:400 clamp(46px,min(14.6vw,9vh),84px)/1.22 Postal,'Snell Roundhand',cursive;margin:0;color:#ffe2a1;text-shadow:0 3px 20px #f8885066}
 h2{font:italic 400 clamp(21px,5.7vw,28px)/1.2 Georgia,serif;color:#fff4d8;margin:8px 0 0}
 p{font-size:clamp(15px,min(4.17vw,2.05vh),18px);margin:clamp(10px,1.7vh,19px) auto 0;text-wrap:pretty;max-width:28em}
 .love{font-size:clamp(26px,3.8vh,36px);margin-top:clamp(12px,2vh,22px)}
 .sign{display:flex;align-items:center;justify-content:center;gap:13px;color:#fadaab;font:italic 19px Georgia,serif;animation:rise .75s .6s both}
 .sign strong{display:block;width:clamp(81px,22vw,105px);height:38px;font:700 16px N,sans-serif}
 @supports ((mask-image:url(x)) or (-webkit-mask-image:url(x))){
 .sign strong{background:linear-gradient(#ffedc1,#edbd85);color:transparent;-webkit-mask:var(--brand) center/contain no-repeat;mask:var(--brand) center/contain no-repeat}
 }
 .date{font:bold 10px/1.5 N,system-ui,sans-serif;letter-spacing:.32em;color:#ffdfb7;margin:0 0 12px}
 dialog{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;user-select:none;-webkit-user-select:none}
 .gifts{position:absolute;inset:0;pointer-events:none}
 .gift{position:absolute;top:-70px;display:block;width:var(--size);height:calc(var(--size)*.82);border-radius:2px;background:linear-gradient(90deg,transparent 40%,var(--ribbon) 40% 59%,transparent 59%),linear-gradient(#2c002760,transparent 45%),var(--color);box-shadow:inset 0 -2px 4px #1e001955,0 4px 9px #1200104a;animation:fall linear infinite}
 .gift:before{content:'';position:absolute;top:-15%;left:-6%;width:112%;height:26%;border-radius:2px;background:linear-gradient(90deg,transparent 40%,var(--ribbon) 40% 59%,transparent 59%),linear-gradient(#ffffff44,transparent),var(--color);box-shadow:0 2px 2px #18001855}
 .gift i:before,.gift i:after{content:'';position:absolute;bottom:113%;width:34%;height:25%;border:2px solid var(--ribbon);border-radius:85% 85% 0 85%;right:46%;transform-origin:bottom right;transform:rotate(12deg)}
 .gift i:after{right:auto;left:46%;transform-origin:bottom left;transform:scaleX(-1) rotate(12deg) translateX(-100%)}
 .gifts{width:max(10%,calc(50% - 290px))}
 .gifts.end{left:auto;right:0}.gifts.end .gift{margin-right:calc(-.85 * var(--size))}
 @keyframes fall{0%{transform:translate(-50%,0) rotate(-28deg)}40%{transform:translate(-20%,calc(40vh + 50px)) rotate(26deg)}100%{transform:translate(-56%,calc(100vh + 140px)) rotate(-35deg)}}
 @media(max-width:760px){
 .gifts{width:8%}
 .gift{width:16px;height:14px;opacity:.8}
 .gift:nth-child(n+13){display:none}
 .letter{width:min(92%,460px)}
 .gift i:before,.gift i:after{border-width:1px}
 }
 .track{width:min(104%,520px);height:clamp(54px,9vh,92px);position:relative;overflow:hidden;flex-shrink:0;mask-image:linear-gradient(90deg,transparent,#000 6% 94%,transparent)}
 .track:after{content:'';position:absolute;inset:auto 0 6% 0;height:1px;background:linear-gradient(90deg,transparent,#ffc484,transparent)}
 svg{height:95%;position:absolute;left:0;bottom:4%;animation:run 9s linear -3.4s infinite}
 .leg,.second,.arm{transform-origin:55px 58px;animation:step .34s ease-in-out infinite alternate}
 .second,.arm{animation-direction:alternate-reverse}.arm{transform-origin:52px 40px}
 .bounce{animation:bob .34s ease-in-out infinite alternate}
 .ball{--size:clamp(44px,9vw,114px);width:var(--size);height:var(--size);position:absolute;left:8%;top:12%;border-radius:50%;background:radial-gradient(circle at 32% 19%,#ffedc888,#db385b44 18%,#a5053955 65%,#ffb38266);box-shadow:inset 0 0 2px 1px #ebae75,0 6px 20px #1a031635;transform-origin:50% -140px;animation:swing 6s infinite ease-in-out alternate}
 .right{left:auto;right:8%;top:22%;animation-delay:-4s}
 .ball:before,.ball:after{content:'';position:absolute;bottom:100%;left:50%;background:#edc996;width:1px;height:80vh}
 .ball:after{width:20%;left:40%;height:8%;border-radius:4px 4px 0 0}
 .ball i{position:absolute;inset:18%;background:linear-gradient(#fff3c6,#edaf6d);-webkit-mask:url(/assets/monograma.png) center/contain no-repeat;mask:url(/assets/monograma.png) center/contain no-repeat}
 b{position:absolute;top:-4vh;opacity:.32;animation:snow 10s infinite linear;color:#ffeac6}
 @keyframes snow{to{transform:translate(28px,109vh) rotate(165deg)}}
 @keyframes swing{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
 @keyframes rise{from{opacity:0;transform:translateY(10px)}}
 @keyframes run{from{left:0;transform:translateX(-100%)}to{left:100%}}
 @keyframes step{from{transform:rotate(-32deg)}to{transform:rotate(36deg)}}
 @keyframes bob{to{transform:translateY(-3px)}}
 @media(max-width:760px){.ball{top:35px;left:4%;--size:clamp(36px,10vw,54px)}.right{top:35px;left:auto;right:4%}article{padding-top:66px}.date{margin-bottom:17px}}
 @media(max-width:360px),(max-height:690px){article{padding-left:15px;padding-right:15px;padding-bottom:12px}p{font-size:14px;line-height:1.34;margin-top:9px}.love{margin-top:10px;font-size:24px}.sign strong{height:31px}.track{height:49px}h2{margin:0}h1{font-size:44px}}
 @media(max-height:630px){.date{display:none}article{padding-top:50px;padding-bottom:8px}.ball{top:12px}p{margin-top:7px;line-height:1.3}.track{height:45px}.love{margin-top:6px}}
 @media(prefers-reduced-motion:reduce){*,.second,.arm,.leg{animation:none!important}svg{left:50%;transform:translateX(-50%)}b,.gifts{display:none}}
 </style>
 <dialog aria-labelledby="greet">
 <div aria-hidden="true" class="decor">${flakes}<div class="gifts">${gifts.filter((_,i)=>i%2===0).join('')}</div><div class="gifts end">${gifts.filter((_,i)=>i%2).join('')}</div>${ornament('left')}${ornament('right')}</div>
 <section class="scroll"><article>
 <div class="letter">
 <div class="date">24 · DICIEMBRE · 2026</div>
 <h1 tabindex="-1" autofocus id="greet">¡Feliz Navidad!</h1>
 <h2>Queridos Dayani y David,</h2>
 <p>Hoy es Navidad y quiero darles las gracias por confiar en mí para desarrollar la app de Dulcinea. Pero, sobre todo, gracias por confiar en Luis y por hacerlo sentir en casa. No se imaginan lo feliz que me hace saber que allá, en el pueblo, los tiene a ustedes y no está solo.</p>
 <p>Les deseo una Navidad llena de abrazos, risas y tiempo en familia. ¡Y guárdenme un abrazo bien grande para la profe y otro para Juan Diego!</p>
 <p>¡Feliz Navidad para ustedes y toda su familia!</p>
 <div class="love">Con amor,</div>
 <div class="sign"><strong style="--brand:url(/assets/ceege.svg)">Ceege</strong>&amp;<strong style="--brand:url(/assets/raxt.png)">RAXT</strong></div>
 </div>
 <div aria-hidden="true" class="track">${santa}</div>
 </article></section>
 </dialog>`
 const dialog=root.querySelector('dialog')
 const font=document.createElement('style')
 font.textContent='@font-face{font-family:Postal;src:url(/assets/GreatVibes.ttf);font-display:swap}@font-face{font-family:N;src:url(/assets/Nunito-400.ttf)}'
 document.head.append(font)
 document.body.append(host)
 try{dialog.showModal()}catch{dialog.setAttribute('open','')}
 root.querySelector('.scroll').scrollTop=0
 const stop=villancico()
 const expiry=setTimeout(finish,Math.max(0,end-Date.now()))
 function check(){if(Date.now()>=end)finish()}
 function finish(tap=false){
   if(!host.isConnected)return
   clearTimeout(expiry);stop(tap,end-Date.now())
   document.removeEventListener('visibilitychange',check)
   window.removeEventListener('pageshow',check)
   dialog.close?.();host.remove();font.remove();done()
 }
 document.addEventListener('visibilitychange',check)
 window.addEventListener('pageshow',check)
 dialog.onclick=e=>{e.stopPropagation();finish(true)}
 dialog.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();finish(true)}
 }
 dialog.oncancel=e=>{e.preventDefault();finish()}
}
