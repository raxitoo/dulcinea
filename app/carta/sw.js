// La disponibilidad, los precios, los descuentos y el pedido requieren una conexión actual.
const nameCache='dulcinea-carta-inicio-10.16.2026-r3';
const files=['./','carta.css','carta.js','musica.css','musica.js','radio.css','radio.js','beneficios.js','seleccion.json','app.webmanifest','192.png','Dulcinea.png','bebidas.jpg','licores.jpg','cervezas.jpg','portada.jpg','granizados.jpg','peceras.jpg','simbolo.jpg','/assets/ceege.svg','/assets/firma.js','/assets/firma.css','/assets/intro.css','/assets/ondas.js','/assets/movimiento.js','/assets/Dulcinea.png','/assets/logo.png','/assets/monograma.png','/assets/dulce.js','/assets/cristal.css','/assets/dulciclientes.png','/assets/perfil.png','/assets/Nunito-400.ttf','/assets/Nunito-700.ttf'].map(f=>new URL(f,self.location).href);
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dulcinea-carta-inicio-')&&k!==nameCache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.includes(e.request.url))return;
 e.respondWith(fetch(e.request).then(async response=>{
   if(response.ok){const clone=response.clone();e.waitUntil(caches.open(nameCache).then(c=>c.put(e.request,clone)).catch(()=>{}))}
   return response;
 }).catch(()=>caches.match(e.request)));
});
