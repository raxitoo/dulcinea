'use strict';
const reveal = document.getElementById('show');
if (reveal) reveal.addEventListener('click', () => {
  const field = document.getElementById('password');
  const visible = field.type === 'password';
  field.type = visible ? 'text' : 'password';
  reveal.setAttribute('aria-pressed', String(visible));
  reveal.textContent = visible ? 'Ocultar' : 'Mostrar';
});

if(reveal && !document.querySelector('[role=alert]')){
  motion.intro();
  document.querySelector('form').addEventListener('submit',()=>{
    try{sessionStorage.setItem('entrada-caja','login')}catch{}
  });
}
