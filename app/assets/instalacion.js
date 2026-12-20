'use strict'
const archivo=document.getElementById('lote'), boton=document.getElementById('instalar')
archivo.addEventListener('change',async()=>{
 const file=archivo.files[0]
 boton.disabled=true
 const data=file&&file.size<=10000?(await file.text()).trim():''
 const ok=/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+){4}$/.test(data)
 archivo.form.elements.paquete.value=ok?data:''
 document.getElementById('estado').textContent=ok?'Entrega cifrada lista para registrar.':'Revisa el archivo cifrado.'
 boton.disabled=!ok
})
