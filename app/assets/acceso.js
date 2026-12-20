'use strict';
const reveal = document.getElementById('show');
if (reveal) reveal.addEventListener('click', () => {
  const field = document.getElementById('password');
  const visible = field.type === 'password';
  field.type = visible ? 'text' : 'password';
  reveal.setAttribute('aria-pressed', String(visible));
  reveal.textContent = visible ? 'Ocultar' : 'Mostrar';
});

// Solo el salto siguiente. Evita una segunda entrada al volver de los formularios.
function irAlPanel(){
  try{sessionStorage.setItem('entrada-caja',String(Date.now()))}catch{}
}
document.querySelector('form')?.addEventListener('submit',irAlPanel);
document.querySelectorAll('a[href="/"]').forEach(link=>link.addEventListener('click',irAlPanel));
