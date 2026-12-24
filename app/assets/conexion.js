'use strict';
const caja = (() => {
  const csrf = document.querySelector('input[name="csrf"]').value;
  async function call(path, fields) {
    let response;
    for(let intento=0;intento<2;intento++){
     const con=new AbortController(),timer=setTimeout(()=>con.abort(),fields?18000:10000);
     try{
      response = await fetch('/' + path, {
      signal:con.signal,cache:'no-store',
      method: fields ? 'POST' : 'GET',
      credentials: 'same-origin',
      headers: { 'X-Dulcinea': '1' },
      body: fields ? new URLSearchParams({...fields, csrf}) : undefined
      });
      if(fields||intento||![502,503,504].includes(response.status))break;
     }catch(e){
      if(fields)throw Error('Verifica el registro en caja antes de repetir la operación.');
      if(intento||navigator.onLine===false)throw e;
     }finally{clearTimeout(timer)}
     await new Promise(r=>setTimeout(r,400+Math.random()*400));
    }
    if (response.status === 401) { location.replace('/'); throw Error('Vuelve a ingresar.'); }
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'No se pudo completar la operación.');
    return data;
  }
  return {
    demo:false,
    read: day => call('datos' + (day ? '?day=' + encodeURIComponent(day) : '')),
    music: fields => call('musica',fields),
    save: call,
    logout: async () => {
      await fetch('/logout',{method:'POST',body:new URLSearchParams({csrf})});
      location.replace('/');
    }
  };
})();
