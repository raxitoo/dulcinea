'use strict';
document.querySelectorAll('.pwd button').forEach(reveal=>reveal.addEventListener('click', () => {
  const field = reveal.parentElement.querySelector('input');
  const visible = field.type === 'password';
  field.type = visible ? 'text' : 'password';
  reveal.setAttribute('aria-pressed', String(visible));
  reveal.textContent = visible ? 'Ocultar' : 'Mostrar';
}));

// Un enlace guardado puede abrir directamente el formulario de acceso.
if(location.pathname!=='/confirmar'&&location.pathname!=='/login'&&!document.querySelector('[role=alert],.otpImage')&&
   !document.referrer.startsWith(location.origin+'/')&&window.ondasDulcinea?.mostrar)window.motion?.intro();

// Solo el salto siguiente. Evita una segunda entrada al volver de los formularios.
function irAlPanel(){
  try{sessionStorage.setItem('entrada-caja',String(Date.now()))}catch{}
}
document.querySelector('form')?.addEventListener('submit',irAlPanel);
document.querySelectorAll('a[href="/"]').forEach(link=>link.addEventListener('click',irAlPanel));
