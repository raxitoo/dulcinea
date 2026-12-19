import plantillas from '../.nube/plantillas.mjs'
import {verificador} from './acceso.mjs'
export const html=(s,status=200)=>new Response(s,{status,headers:{'Content-Type':'text/html; charset=utf-8'}})
export function panel(user){
 return html(plantillas.equipo.replace('<!--session-->',`<input type="hidden" name="csrf" value="${user.csrf}">`))
}
export const menu=()=>html(plantillas.carta)
function marco(interior,status=200){
 return html(`<!doctype html><html lang="es-CO"><head><meta charset="UTF-8">
 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
 <meta name="theme-color" content="#180710"><title>Dulcinea</title>
 <link rel="stylesheet" href="/assets/app.css"><link rel="stylesheet" href="/assets/cristal.css">
 <link rel="manifest" href="/assets/app.webmanifest"><link rel="apple-touch-icon" href="/assets/192.png">
 <link rel="icon" href="/assets/192.png">
 <script src="/assets/movimiento.js" defer></script><script src="/assets/acceso.js" defer></script>
 </head><body class="auth"><main><section class="login"><img class="authbrand" src="/assets/logo.png" alt="Dulcinea">
 ${interior}
 <a class="irCarta" href="/carta/">Abrir la carta</a></section></main></body></html>`,status)
}
export const noDisponible=()=>marco('<h1>Caja en pausa</h1><p>La caja no logró conectarse a la base de datos. Revisa el estado de producción en Amplify y vuelve a intentarlo.</p><a href="/">Reintentar</a>',503)
export async function login(alta=false,alerta=''){
 const extra=alta?await verificador():null
 return marco(`<h1>${alta?'Activa tu caja':'Entra a tu caja'}</h1>
 <p class="muted">${alta?'Necesitas el código de activación de la base de datos del negocio. Solo se usa una vez.':'Usa tu cuenta del equipo.'}</p>
 ${alerta?`<p role="alert" class="warning">${alerta}</p>`:''}
 <form method="post" action="${alta?'/activar':'/login'}">
 ${alta?'<label>Código de activación<input name="codigo" type="password" required autocomplete="off"></label>':''}
 <label>Correo electrónico<input type="email" name="email" required autocomplete="username" autocapitalize="none"></label>
 <label>${alta?'Nueva contraseña':'Contraseña'}<span class="pwd"><input type="password" id="password" name="password" minlength="12" maxlength="256" required autocomplete="${alta?'new':'current'}-password"><button type="button" id="show" aria-pressed="false">Mostrar</button></span></label>
 ${alta?`<p>Escanea este QR con tu autenticador. Si recargas esta página, escanea el nuevo QR.</p><img class="otpImage" width="188" height="188" alt="QR del autenticador" src="${extra.qr}"><details><summary>Clave para copiar</summary><code>${extra.semilla}</code></details><input type="hidden" name="factor" value="${extra.semilla}">`:''}
 <label>Código del autenticador<input inputmode="numeric" autocomplete="one-time-code" name="otp" maxlength="6" pattern="[0-9]{6}" ${alta?'required':'placeholder="Solo para Adminea"'}></label>
 <button type="submit" class="primary">${alta?'Activar Adminea':'Ingresar'}</button></form>
 ${alta?'':'<a href="/activar" class="activar">Primera activación</a>'}`)
}
