// El SDK externo tiene su propio documento. La carta y la caja no ejecutan sus scripts.
import {createHash} from 'node:crypto'
import {pistas} from './inicio.mjs'
const codigo=`
'use strict';
const ids=new Set(${JSON.stringify([...pistas])});
let oficial,primera=location.hash.slice(1);
const enviar=(evento,datos={})=>parent.postMessage({de:'radio-spotify',evento,datos},location.origin);
window.onSpotifyIframeApiReady=api=>{
 if(!ids.has(primera))return enviar('error');
 api.createController(document.getElementById('musica'),{width:'100%',height:80,uri:'spotify:track:'+primera},c=>{
  oficial=c;
  c.addListener('ready',()=>enviar('ready'));
  c.addListener('playback_started',e=>enviar('playback_started',{playingURI:e.data?.playingURI}));
  c.addListener('playback_update',e=>{
   const {duration,position,playingURI,isBuffering,isPaused}=e.data||{};
   enviar('playback_update',{duration,position,playingURI,isBuffering,isPaused});
  });
 });
};
window.addEventListener('message',e=>{
 if(!oficial||e.source!==parent||e.origin!==location.origin||e.data?.de!=='dulcinea-radio')return;
 const {op,id}=e.data;
 try{
  if(op==='cargar'&&ids.has(id)){
   const uri='spotify:track:'+id;
   if(oficial.loadEntity)oficial.loadEntity(uri,false);else oficial.loadUri(uri);
  }else if(['play','pause','restart'].includes(op)){
   const r=oficial[op]();r?.catch(()=>enviar('gesto'));
  }
 }catch{enviar('gesto')}
});
`
const hash=createHash('sha256').update(codigo).digest('base64')
const seguridad="default-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; script-src 'sha256-"+hash+"' 'unsafe-eval' https://open.spotify.com/embed/iframe-api/ https://embed-cdn.spotifycdn.com; frame-src https://open.spotify.com; style-src 'unsafe-inline'; img-src https://*.scdn.co https://*.spotifycdn.com"
const pagina=`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Spotify</title><style>html,body,iframe{border:0;margin:0;width:100%;height:80px;overflow:hidden;background:transparent}</style></head><body><div id="musica"></div><script>${codigo}</script><script src="https://open.spotify.com/embed/iframe-api/v1"></script></body></html>`
export function reproductor(){
 return new Response(pagina,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':seguridad,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':'public, max-age=0, s-maxage=60'}})
}
