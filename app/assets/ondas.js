'use strict'
// Superficies paramétricas. Cada hebra comparte los mismos puntos de giro.
function tejer(id,g,curva){
 const zona=document.getElementById(id)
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
