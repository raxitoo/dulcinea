import plantillas from '../.nube/plantillas.mjs'
import {verificador} from './acceso.mjs'
export const html=(s,status=200)=>new Response(s,{status,headers:{'Content-Type':'text/html; charset=utf-8'}})
export const postal=(mostrar=true)=>new Response(mostrar?plantillas.postal:"export const postal=null",{headers:{'Content-Type':'text/javascript; charset=utf-8'}})
export function panel(user,navidad=false){
 const equipo=navidad&&user.admin?plantillas.equipo.replace('<body>','<body data-postal>'):plantillas.equipo
 return html(equipo.replace('<!--session-->',`<input type="hidden" name="csrf" value="${user.csrf}">`))
}
export const portada=navidad=>html(navidad?plantillas.entrada.replace('<body ','<body data-postal '):plantillas.entrada)
export const menu=()=>html(plantillas.carta)
export function marco(interior,status=200,navidad=false){
 return html(`<!doctype html><html lang="es-CO"><head><meta charset="UTF-8">
 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
 <meta name="theme-color" content="#180710"><title>Dulcinea</title>
 <link rel="stylesheet" href="/assets/app.css"><link rel="stylesheet" href="/assets/cristal.css">
 <link rel="manifest" href="/assets/app.webmanifest"><link rel="apple-touch-icon" href="/assets/192.png">
 <link rel="icon" href="/assets/192.png">
 <link rel="stylesheet" href="/assets/intro.css"><script src="/assets/ondas.js" data-acceso defer></script>
 <script src="/assets/movimiento.js" defer></script><script src="/assets/acceso.js" defer></script>
 <meta name="author" content="Developed by dulcinea.dnd S.A.S &amp; Ceege">
  <meta name="application-version" content="10.16.2026">
</head><body class="auth"${navidad?" data-postal":""}><main><section class="login"><img class="authbrand" src="/assets/logo.png" alt="Dulcinea">
 ${interior}
</section></main></body></html>`,status)
}
export const noDisponible=()=>marco('<h1>Caja en pausa</h1><p>La caja no logró conectarse a la base de datos. Revisa el estado de producción en Amplify y vuelve a intentarlo.</p><a href="/">Reintentar</a>',503)
const correo='<label>Correo electrónico<input type="email" name="email" required autocomplete="username" autocapitalize="none"></label>'
const clave=(leyenda='Contraseña',nuevo=false)=>`<label>${leyenda}<span class="pwd"><input type="password" id="password" name="password" minlength="12" maxlength="256" required autocomplete="${nuevo?'new':'current'}-password"><button type="button" id="show" aria-controls="password" aria-pressed="false">Mostrar</button></span></label>`
const aviso=mensaje=>mensaje?`<p role="alert" class="warning">${mensaje}</p>`:''
const codigo='<label>Código de Google Authenticator<input inputmode="numeric" autocomplete="one-time-code" name="otp" maxlength="6" pattern="[0-9]{6}" placeholder="6 dígitos" required></label>'
const qr=extra=>`<img class="otpImage" width="210" height="210" alt="QR de Google Authenticator" src="${extra.qr}">
 <details><summary>Clave para copiar</summary><code style="display:block;font-size:13px;overflow-wrap:anywhere;user-select:all;padding:10px">${extra.semilla}</code></details>`
export function vincular(mensaje=''){
 return marco(`<h1>Vincula tu autenticador</h1>
 <p class="muted">Ingresa el último código de administración que recibiste para esta activación. Al escanear el QR podrás ingresar los seis dígitos de Google Authenticator.</p>
 ${aviso(mensaje)}<form method="post" action="/activar">
 ${correo}${clave()}
 <label>Código de administración<span class="pwd"><input name="codigo" type="password" id="codigo" maxlength="256" required autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="none"><button type="button" aria-pressed="false" aria-controls="codigo">Mostrar</button></span></label>
 <button type="submit" class="primary">Mostrar mi QR</button></form>
 <a href="/">Volver a la caja</a>`)
}
export function confirmar({admin,extra,error}){
 if(admin)return marco(`<h1>Google Authenticator</h1><p>En el teléfono, toca + en Google Authenticator y escanea el QR. En el mismo teléfono, abre «Clave para copiar» y elige la opción basada en tiempo.</p>
 ${qr(extra)}<p class="muted">Guarda la clave en privado. Tienes cinco minutos para confirmar.</p>
 ${aviso(error)}<form method="post" action="/confirmar">${codigo}<button type="submit" class="primary">Activar Adminea</button></form>
 <a href="/activar">Volver a empezar</a>`)
 return marco(`<h1>Elige tu contraseña</h1><p class="muted">La contraseña inicial es temporal. Crea una propia de al menos 12 caracteres para entrar a Dulcipersonal.</p>
 ${aviso(error)}<form method="post" action="/confirmar">
 <label>Nueva contraseña<input type="password" autocomplete="new-password" name="nueva" minlength="12" maxlength="256" required></label>
 <label>Repite la contraseña<input type="password" autocomplete="new-password" name="repetir" minlength="12" maxlength="256" required></label>
 <button type="submit" class="primary">Guardar y entrar</button></form>
 <a href="/">Volver a la caja</a>`)
}
export async function login(alta=false,alerta='',estado='nueva',tipo='admin',navidad=false){
 if(alta&&estado==='pendiente')return vincular(alerta)
 if(alta&&estado==='lista')return marco('<h1>Caja activada</h1><p>Utiliza tu cuenta y el código de tu autenticador para entrar.</p><a href="/">Iniciar sesión</a>')
 const personal=tipo==='personal'&&!alta
 const extra=alta?await verificador():null
 return marco(`<h1>${alta?'Activa tu caja':personal?'Dulcipersonal':'Adminea'}</h1>
 <p class="muted">${alta?'Necesitas el código de activación de la base de datos del negocio. Solo se usa una vez.':personal?'Usa el usuario completo de tu turno.':'Entra con tu correo y tu autenticador.'}</p>
 ${alerta?`<p role="alert" class="warning">${alerta}</p>`:''}
 <form method="post" action="${alta?'/activar':'/login'}">
 ${alta?'<label>Código de activación<input name="codigo" type="password" required autocomplete="off"></label>':''}
 <input type="hidden" name="perfil" value="${personal?'personal':'admin'}">
 ${correo}${clave(alta?'Nueva contraseña':'Contraseña',alta)}
 ${alta?'<p>Escanea el QR antes de continuar. Si recargas la página, escanea el nuevo QR.</p>'+qr(extra)+'<input type="hidden" name="factor" value="'+extra.semilla+'">':''}
 ${personal?'':codigo}
 <button type="submit" class="primary">${alta?'Activar Adminea':'Ingresar'}</button></form>
 ${alta||personal?'':'<a href="/activar" class="activar">Vincular Google Authenticator</a>'}
 <a href="/" class="irCarta">Cambiar perfil</a>`,200,navidad&&!personal&&!alta)
}
