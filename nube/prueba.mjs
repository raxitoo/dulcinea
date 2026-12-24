import test from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFile,readdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {TOTP,Secret} from 'otpauth'
import QRCode from 'qrcode'
import {atenderHTTP} from './http.mjs'
import {reverso,verificarPremio} from './radio.mjs'
import {hora} from './base.mjs'

test('Activación privada, tres perfiles, pedido, QR, factura, inventario y Wallet',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 for(const f of (await readdir('migrations')).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile('migrations/'+f,'utf8'))
 const tx=fn=>db.transaction(fn)
 const url='https://dulcinea.amplify.app'
 const usuario=()=>{
  const cookies={}
  let csrf
  async function http(route,campos,estado=200,origin=url){
   const req=new Request(url+route,{method:campos?'POST':'GET',headers:{origin,'X-Carta':'1','X-Dulcinea':'1',cookie:Object.values(cookies).join('; ')},body:campos?new URLSearchParams({...campos,csrf}):undefined})
   const res=await atenderHTTP(req,tx)
   const c=res.headers.get('set-cookie')?.split(';')[0]
   if(c)cookies[c.split('=')[0]]=c
   assert.equal(res.status,estado,route+' · '+res.status+' / '+estado)
   const ty=res.headers.get('content-type')||''
   if(ty.includes('image'))return res.arrayBuffer()
   if(ty.includes('json'))return res.json()
   const h=await res.text()
   if(route==='/')csrf=h.match(/name="csrf" value="([^"]+)/)?.[1]
   return h
  }
  return http
 }
 const jefe=usuario(),cajero=usuario(),cliente=usuario(),otro=usuario()
 for(const ruta of ['/carta','/carta/']){
  const contenido=await cliente(ruta)
  const portada=contenido.split('<header>')[0].split('<body')[1]
  assert.match(portada,/id="bienvenida"/)
  assert.equal(portada.match(/<button/g)?.length,2)
  assert.match(portada,/aria-label="Agregar música a la cola"/)
  assert.match(contenido,/src="\/carta\/musica.js"/)
  assert.match(portada,/aria-label="Entrar a la carta"/)
  assert.doesNotMatch(portada,/Toca |get started|perfil=|<nav/i)
  assert.doesNotMatch(portada,/<firma-dn|Developed by/i)
  assert.match(contenido,/<footer>.*<firma-dn><\/firma-dn><\/footer>/)
  assert(contenido.includes('/assets/firma.js'))
  assert.match(contenido,/src="\/assets\/movimiento\.js"/)
  assert(contenido.includes('href="/carta/carta.css"'))
  assert(contenido.includes('src="/carta/carta.js"'))
 }
 await otro('/datos',null,401)
 assert.deepEqual(await cliente('/salud'),{ok:true,version:'10.16.2026'})
 const lobby=await jefe('/')
 assert(lobby.includes('perfil=admin')&&lobby.includes('perfil=personal')&&!lobby.includes('/carta'))
 const intro=(html,sesion=true)=>{
  for(const asset of ['ondas.js','intro.css','movimiento.js'])assert(html.includes('/assets/'+asset))
  for(const asset of ['firma.css','firma.js'])assert.equal(html.includes('/assets/'+asset),sesion)
  assert(!html.includes('Omitir'))
 }
 intro(lobby,false)
 assert(!lobby.includes('<h1>DULCINEA</h1>'))
 assert(lobby.replace(/<br>/g,'').includes('El lugar favorito y el lado dulce de las noches.'))
 assert(lobby.includes('data-portada'))
 assert(lobby.includes('class="capitan"')&&lobby.includes('class="garfio"'))
 assert(lobby.includes('aria-label="Administración"')&&lobby.includes('aria-label="Personal"')&&!/>(Administración|Personal)<\/a>/.test(lobby))
 const login=await jefe('/?perfil=personal')
 assert(login.includes('name="email"')&&!login.includes('name="otp"')&&!login.includes('/carta'))
 const inicioAdmin=await jefe('/?perfil=admin')
 assert(inicioAdmin.includes('name="otp"'))
 assert((await cliente('/carta/')).includes('data-a="vip"'))
 const alta=await jefe('/activar')
 for(const inicio of [lobby,login,inicioAdmin,alta]){
  assert.doesNotMatch(inicio,/<firma-dn|\/assets\/firma\.(js|css)/)
  assert.doesNotMatch(inicio.split('<body')[1],/Developed by|10\.16\.2026/)
 }
 const factor=alta.match(/name="factor" value="([^"]+)/)[1]
 const otp=new TOTP({secret:Secret.fromBase32(factor)}).generate()
 const codigo=(await db.query('SELECT codigo FROM dulcinea.alta')).rows[0].codigo
 const password=randomUUID(),email='propietario@example.org'
 await jefe('/activar',{codigo,factor,otp,password,email},303)
 assert.equal((await db.query('SELECT codigo FROM dulcinea.alta')).rows.length,0)
 intro(await jefe('/'))
 await jefe('/team',{nick:'luz',password},200)
 const d=await jefe('/datos'),day=d.today
 assert.equal(d.admin,true)
 assert.equal(d.products.length,40)
 assert(d.products.some(p=>/red rosada/i.test(p.name)))
 assert.equal(d.products.find(p=>/Budweiser/.test(p.name)).price,6000)
 assert.equal(d.products.find(p=>/Olmeca · Botella/.test(p.name)).price,110000)
 assert(d.products.filter(p=>['Granizados','Peceras'].includes(p.category)).every(p=>p.free===1))
 assert(!(await cliente('/carta/datos')).products.some(p=>/Buchanan/.test(p.name)))
 assert.deepEqual(d.products.filter(p=>p.category==='Peceras').map(p=>p.price).sort(),[25000,45000,60000])
 await cajero('/login',{email:d.team[0].email,password},303)
 intro(await cajero('/'))
 await t.test('Postal antes del acceso y en Adminea, nunca en la carta ni el acceso directo del personal',async()=>{
  const hoy=hora().slice(0,10)==='2026-12-24'
  assert.equal((await jefe('/')).includes('data-postal'),hoy)
  assert(!(await cajero('/')).includes('data-postal'))
  assert.equal(lobby.includes('data-postal'),hoy)
  assert.equal(inicioAdmin.includes('data-postal'),hoy)
  assert(!login.includes('data-postal')&&!(await cliente('/carta/')).includes('data-postal'))
  await cajero('/postal-navidad',null,404)
  await cliente('/postal-navidad',null,hoy?200:404)
  const js=await jefe('/postal-navidad',null,hoy?200:404)
  if(hoy){
   assert.match(js,/Dayani y David/)
   assert.doesNotMatch(js,/<button/)
  }
 })
 await t.test('Una sola postal por IP pública entre dispositivos sin compartir sesiones',async t=>{
  t.mock.method(Date,'now',()=>Date.parse('2026-12-24T18:00:00Z'))
  const visitar=async (ip,extra={})=>atenderHTTP(new Request(url+'/postal-navidad',{headers:{'cloudfront-viewer-address':ip,...extra}}),tx)
  const par=await Promise.all(['192.0.2.7:1234','192.0.2.7:5678'].map(async ip=>(await visitar(ip)).text()))
  assert.equal(par.filter(s=>s.includes('Dayani y David')).length,1)
  assert.match(await (await visitar('192.0.2.8:8888')).text(),/Dayani y David/)
  assert.match(await (await visitar('[2001:db8::1]:3569')).text(),/Dayani y David/)
  assert.doesNotMatch(await (await visitar('',{'x-forwarded-for':'192.0.2.8, 2001:0db8:0:0:0:0:0:1'})).text(),/Dayani y David/)
  assert.doesNotMatch(await (await visitar('',{'x-forwarded-for':'203.0.113.16, 192.0.2.7'})).text(),/Dayani y David/)
  assert.equal((await atenderHTTP(new Request(url+'/datos',{headers:{'cloudfront-viewer-address':'192.0.2.7:5678'}}),tx)).status,401)
  Date.now.mock.mockImplementation(()=>Date.parse('2026-12-25T05:00:00Z'))
  assert.equal((await visitar('192.0.2.9:8888')).status,404)
  assert(!(await cliente('/')).includes('data-postal'))
 })
 const parcial=await cajero('/datos')
 assert(!parcial.admin&&!parcial.sales.length&&!parcial.totals&&!parcial.team&&!parcial.debts&&!parcial.expenses)
 await cajero('/expense',{amount:5},403)
 await jefe('/expense',{amount:20},403,'https://otro.invalid')
 const p=d.products.find(p=>p.name==='Cerveza Mítica Original')
 await jefe('/product',{...p,stock:3})
 await jefe('/product',{...p,stock:10},400)
 const image=(await QRCode.toDataURL('Dulcinea - prueba de lectura')).split(',')[1]
 await jefe('/paycode',{kind:'nequi',image})
 await jefe('/shopSettings',{active:1,wheel:1})
 const original=await cliente('/carta/datos')
 assert(original.products.every(p=>!('cost' in p)&&!('stock' in p)))
 assert.deepEqual(original.qr,{})
 const {percent}=await cliente('/carta/giro',{})
 assert([5,10,15].includes(percent))
 assert.equal((await cliente('/carta/giro',{})).percent,percent)
 const base=original.products.find(p=>p.category==='Granizados'&&p.price===16000)
 const adicional=original.products.find(p=>p.name==='Tajín · Granizado')
 const total=16000-160*percent+adicional.price+p.price
 const cart=JSON.stringify([base,adicional,p].map(({id,price})=>({id,qty:1,price})))
 const groups=JSON.stringify([{id:base.id,qty:1,extra:[adicional.id]},{id:p.id,qty:1,extra:[]}])
 const payload={groups,cart,alias:'Luna',pickup:'Mesa 1',payment:'Nequi',age:1,total,request:randomUUID()}
 await cliente('/carta/pedido',{...payload,total:1000},400)
 const orden=await cliente('/carta/pedido',payload)
 assert(orden.used);assert.equal(orden.orders[0].total,total)
 assert.equal((await cliente('/carta/pedido',payload)).orders.length,1)
 const id=orden.orders[0].id
 assert.equal((await otro('/carta/datos')).orders.length,0)
 await cajero('/manageOrder',{id,status:'Preparando'})
 const qr=(await cliente('/carta/datos')).qr.nequi
 assert(qr)
 assert((await cliente(qr)).byteLength>50)
 await otro(qr,null,403)
 const entrega={id,status:'Entregado',confirmed:1,payment:'Nequi'}
 await cajero('/manageOrder',{...entrega,confirmed:0},400)
 await cajero('/manageOrder',entrega)
 await cajero('/manageOrder',entrega,400)
 await cliente(qr,null,403)
 assert.equal((await jefe('/datos')).totals[0].amount,total)
 await t.test('El cambio de pago cubre todas las líneas del pedido entregado',async()=>{
  const antes=await jefe('/datos')
  const venta=antes.sales.find(l=>l.weborder===id)
  const cambiar={id:venta.id,total,version:0,old:'Nequi',payment:'Fiado',name:'Luna',request:randomUUID()}
  await jefe('/changePayment',cambiar)
  const despues=await jefe('/datos')
  assert.equal(despues.debts.length,antes.debts.length+1)
  assert.equal(despues.debts[0].amount,total)
  assert(despues.sales.every(l=>l.payment==='Fiado'))
  assert.equal((await cliente('/carta/datos')).orders[0].payment,'Fiado')
  await jefe('/changePayment',{...cambiar,version:1,old:'Fiado',payment:'Nequi',request:randomUUID()})
  const pagado=await jefe('/datos')
  assert.deepEqual(pagado.debts,antes.debts)
  assert.deepEqual(pagado.products,antes.products)
  assert.equal(pagado.orders[0].payment,'Nequi')
 })
 const fiado={day,id:p.id,qty:2,payment:'Fiado',quoted:p.price,request:randomUUID(),name:'Sol'}
 await cajero('/sale',fiado);await cajero('/sale',fiado)
 await cajero('/sale',{...fiado,request:randomUUID()},400)
 await jefe('/expense',{amount:18000,day,category:'Personal',name:'Turno',request:randomUUID()})
 const final=await jefe('/datos')
 assert.equal(final.products.find(v=>v.id===p.id).stock,0)
 assert.equal(final.expenses[0].amount,18000)
 assert(final.products.find(p=>p.id===base.id).free)
 const preparado=final.products.find(p=>p.id===base.id)
 await jefe('/product',{...preparado,stock:11,pack:12,free:0})
 const revisado=(await jefe('/datos')).products.find(p=>p.id===base.id)
 assert.equal(revisado.free,1)
 assert.equal(revisado.stock,0)
 assert.equal(revisado.pack,1)
 assert((await cliente('/carta/datos')).products.find(p=>p.id===base.id).available)
 assert.equal(final.debts[0].amount,10000)
 assert.equal(final.totals[0].amount,total+10000)
 assert.equal(day,hora().slice(0,10))
 const deuda=final.debts[0]
 const abono={id:deuda.id,name:deuda.name,oldname:deuda.name,amount:deuda.amount,oldamount:deuda.amount,oldpaid:0,paid:3500}
 await jefe('/account',abono)
 assert.equal((await jefe('/datos')).debts[0].paid,3500)
 await jefe('/account',{...abono,oldpaid:3500,paid:deuda.amount})
 assert.equal((await jefe('/datos')).debts.filter(x=>x.paid<x.amount).length,0)
 assert.equal((await jefe('/datos')).totals[0].amount,total+10000)
 const prod={name:'Prueba de producto',price:1200,cost:0,ref:0,pack:1,stock:5,free:0,category:'Bebidas'}
 await cajero('/product',prod,403)
 await jefe('/product',prod)
 assert((await cliente('/carta/datos')).products.some(x=>x.name===prod.name&&x.available))
 const telefono='3000000000'
 await cajero('/fiel',{telefono},403)
 await jefe('/fiel',{telefono:'faltan cifras'},400)
 await jefe('/fiel',{telefono})
 await jefe('/fiel',{telefono:'+57 300 000 0000'},400)
 const [fiel]=(await jefe('/datos')).fieles
 assert.equal(fiel.telefono,'57'+telefono)
 assert(!('fieles' in await cajero('/datos')))
 assert(!('fieles' in await cliente('/carta/datos')))
 await jefe('/quitarFiel',fiel)
 assert.equal((await jefe('/datos')).fieles.length,0)
 await jefe('/shopSettings',{vip:'inválido'},400)
 await jefe('/shopSettings',{vip:telefono})
 assert.equal((await cliente('/carta/datos')).shop.vip,'57'+telefono)
 await jefe('/shopSettings',{vip:''})
 assert.equal((await cliente('/carta/datos')).shop.vip,'')
 const regalo=original.products.find(p=>p.category==='Granizados'&&p.price===13000)
 const compra=(id,qty,price,total,radio)=>({...payload,radio,total,request:randomUUID(),cart:JSON.stringify([{id,qty,price}]),groups:JSON.stringify([{id,qty,extra:[]}])})
 const tracks=JSON.parse(await readFile('app/carta/seleccion.json','utf8'))
 assert.equal(tracks.length,80)
 const {validar}=await import('../carta-publica/validar.mjs')
 assert.throws(()=>validar(tracks.slice(1)))
 assert.throws(()=>validar([...tracks,tracks[0]]))
 assert.throws(()=>validar([...tracks.slice(1),tracks[1]]))
 assert.throws(()=>validar(tracks.map(t=>t.title==='La Jumpa'?{...t,id:'A'.repeat(22)}:t)))
 assert.throws(()=>validar(tracks.map(t=>t.artist==='RAXT'?{...t,artist:'Cambio'}:t)))
 assert.equal(new Set(tracks.map(t=>t.id)).size,tracks.length)
 assert.deepEqual(tracks,JSON.parse(await readFile('carta-publica/public/carta/seleccion.json','utf8')))
 assert.deepEqual(tracks.filter(t=>/RAXT/i.test(t.artist)||t.title==='La Jumpa').map(t=>t.id).sort(),['3MlzV3nJOBXalFNT0FJsav','7lSptbFwYCGDzshmGHlMti','2mnXxnrX5vCGolNkaFvVeM','6UjhdrnB0A3oHiYvR4goLS'].sort())
 assert(tracks.every(t=>Object.keys(t).sort().join()==='artist,id,title'))
 // Instalación ficticia de prueba. Las asociaciones de la tienda solo existen en su servidor.
 const saved=process.env.DUL_PORTADAS
 t.after(()=>{if(saved===undefined)delete process.env.DUL_PORTADAS;else process.env.DUL_PORTADAS=saved})
 const ids=[1,3,4,5,7,8,9,11,12,14,15,17,19,21,24]
 const temas={} // El mapa estático anterior ya no decide los premios.
 process.env.DUL_PORTADAS=JSON.stringify({sal:(await import('node:crypto')).randomBytes(32).toString('hex'),temas})
 const tirada=(fecha,guest='visitante')=>tracks.map(t=>reverso(t.id,guest,fecha))
 const ganadoras=filas=>filas.filter(t=>t.ficha)
 const sorteo=tirada(day)
 const premiadas=ganadoras(sorteo)
 assert.deepEqual(premiadas.map(f=>f.ficha.id).sort((a,b)=>a-b),ids)
 assert.deepEqual(tirada(day,'otra persona').map(x=>x.ficha?.id),sorteo.map(x=>x.ficha?.id))
 assert.deepEqual(sorteo,tirada(day))
 const manana=new Date(Date.parse(day)+86400000).toISOString().slice(0,10)
 assert(ganadoras(tirada(manana)).every(f=>!premiadas.some(p=>p.tema===f.tema)))
 const primera=premiadas[0].ficha
 assert.throws(()=>verificarPremio(primera.id,primera.pase,'visitante',manana))
 assert.throws(()=>verificarPremio(primera.id,primera.pase,'otro',day))
 assert.throws(()=>verificarPremio(primera.id,'A'.repeat(22)+primera.pase.slice(22),'visitante',day))
 assert.equal(verificarPremio(primera.id,primera.pase,'visitante',day).titulo,primera.titulo)
 const girar=(u,id)=>u('/carta/reverso',{tema:sorteo.find(x=>(x.ficha?.id||0)===id).tema})
 await usuario()('/carta/reverso',{tema:tracks[29].id},403)
 await cliente('/carta/reverso',{tema:'desconocido'},400)
 assert.equal((await girar(cliente,0)).ficha,null)
 await otro('/carta/datos')
 const [uno,dos,tres]=[await girar(cliente,1),await girar(otro,1),await girar(cliente,3)]
 assert.equal(uno.ficha.id,1)
 assert.equal(tres.ficha.id,3)
 assert.notEqual(uno.ficha.pase,dos.ficha.pase)
 const gr={...compra(regalo.id,1,regalo.price,0,1),pase:uno.ficha.pase}
 const gr2={...gr,pase:dos.ficha.pase}
 await jefe('/shopSettings',{active:1,wheel:1,radio:0})
 await cliente('/carta/pedido',gr,400)
 await jefe('/shopSettings',{active:1,wheel:1,radio:1})
 await cliente('/carta/pedido',{...gr,radio:2},400)
 await cliente('/carta/pedido',gr2,400)
 await cliente('/carta/pedido',{...gr,pase:''},400)
 await cliente('/carta/pedido',{...gr,pase:tres.ficha.pase},400)
 const cupon=await cliente('/carta/pedido',gr)
 assert.equal(cupon.orders[0].total,0)
 assert.equal(cupon.radio.usado,true)
 await otro('/carta/pedido',{...gr2,request:randomUUID()},409)
 await jefe('/manageOrder',{id:cupon.orders[0].id,status:'Cancelado'})
 const valido=await otro('/carta/pedido',{...gr2,request:randomUUID()})
 await jefe('/manageOrder',{...entrega,id:valido.orders[0].id})
 await otro('/carta/pedido',{...gr2,request:randomUUID()},409)
 await db.query('UPDATE dulcinea.productos SET stock=9 WHERE id=$1',[p.id])
 await cliente('/carta/pedido',{...compra(p.id,5,p.price,p.price*4,3),pase:tres.ficha.pase},400)
 const seis=await cliente('/carta/pedido',{...compra(p.id,7,p.price,p.price*7-Math.round(p.price*.2)*6,3),pase:tres.ficha.pase})
 assert.equal(seis.orders[0].lines.length,2)
 await jefe('/manageOrder',{...entrega,id:seis.orders[0].id})
 assert.equal((await jefe('/datos')).products.find(r=>r.id===p.id).stock,2)
 await t.test('Carrito de caja, una venta y un saldo incluso al corregir líneas',async()=>{
  const antes=await jefe('/datos')
  const resumen=r=>r.totals.find(t=>t.day===day)
  const stock=r=>r.products.find(x=>x.id===p.id).stock
  const bebida={id:base.id,qty:2,extras:[adicional.id],quoted:base.price+adicional.price}
  const botella={id:p.id,qty:2,quoted:p.price,extras:[]}
  const importe=2*(bebida.quoted+p.price)
  const registro={day,name:'Mesa de prueba',payment:'Fiado',request:randomUUID(),cart:JSON.stringify([botella,bebida]),total:importe}
  for(const invalid of [
   {cart:'[]'},{cart:'null'},{total:importe-1},{name:' '},
   {cart:JSON.stringify([botella,botella]),total:p.price*4},
   {cart:JSON.stringify([botella,{...bebida,quoted:1}])},
   {cart:JSON.stringify([botella,{...bebida,qty:0}])},
   {cart:JSON.stringify([botella,{...bebida,extras:[p.id]}])}
  ])await cajero('/sale',{...registro,...invalid},400)
  const fallo=await jefe('/datos')
  assert.equal(stock(fallo),2)
  assert.deepEqual(fallo.sales,antes.sales)
  assert.deepEqual(fallo.debts,antes.debts)
  assert.deepEqual(fallo.totals,antes.totals)
  await cajero('/sale',registro)
  await cajero('/sale',registro)
  const despues=await jefe('/datos')
  assert.equal(stock(despues),0)
  assert.equal(despues.debts.length,antes.debts.length+1)
  assert.equal(despues.debts[0].amount,importe)
  assert.equal(resumen(despues).entries,resumen(antes).entries+1)
  assert.equal(resumen(despues).amount,resumen(antes).amount+importe)
  assert.equal(resumen(despues).units,resumen(antes).units+4)
  assert.equal(despues.sales.length,antes.sales.length+2)
  const [segunda,primera]=despues.sales
  assert.equal(segunda.ticket,primera.id)
  assert.equal(primera.ticket,primera.id)
  assert.match(segunda.name,/Tajín/)
  const corrige=(r,old,qty,estado=200)=>jefe('/correct',{id:r.id,old,qty},estado)
  await corrige(primera,2,0)
  const parcial=await jefe('/datos')
  assert.equal(parcial.debts[0].amount,bebida.quoted*2)
  assert.equal(stock(parcial),2)
  assert.equal(resumen(parcial).entries,resumen(despues).entries)
  await corrige(segunda,2,1)
  assert.equal((await jefe('/datos')).debts[0].amount,bebida.quoted)
  const deuda=parcial.debts[0]
  await jefe('/account',{id:deuda.id,name:deuda.name,oldname:deuda.name,amount:bebida.quoted,oldamount:bebida.quoted,oldpaid:0,paid:500})
  await corrige(segunda,1,0,400)
  await jefe('/account',{id:deuda.id,name:deuda.name,oldname:deuda.name,amount:bebida.quoted,oldamount:bebida.quoted,oldpaid:500,paid:0})
  await corrige(segunda,1,0)
  const anulada=await jefe('/datos')
  assert.deepEqual(anulada.totals,antes.totals)
  assert.equal(anulada.debts[0].amount,0)
  await jefe('/sale',{day,payment:'Efectivo',request:randomUUID(),cart:JSON.stringify([botella]),total:2*p.price})
  const unica=await jefe('/datos')
  assert.equal(stock(unica),0)
  assert.equal(resumen(unica).entries,resumen(antes).entries+1)
  assert.equal(unica.debts.length,anulada.debts.length)
 })
 await t.test('Apertura única de caja sin borrar gastos, fiados independientes ni ventas posteriores',async()=>{
  const migration=await readFile('migrations/20261222000002_apertura.sql','utf8')
  const ejecutarAlta=()=>db.exec(migration.slice(migration.indexOf('INSERT INTO')))
  assert.equal((await jefe('/datos')).apertura,false)
  await jefe('/revisarApertura',{},409)
  await jefe('/debt',{day,amount:1400,request:randomUUID(),name:'Independiente'})
  const independiente=(await jefe('/datos')).debts[0]
  await jefe('/account',{id:independiente.id,oldpaid:0,oldamount:1400,amount:1400,paid:200,name:independiente.name,oldname:independiente.name})
  await jefe('/fiel',{telefono})
  const antes=await jefe('/datos')
  const inventario=antes.products.map(p=>[p.id,p.stock+(p.free?0:antes.sales.filter(l=>l.product===p.id).reduce((n,l)=>n+l.qty,0))])
  await ejecutarAlta()
  assert.equal((await jefe('/datos')).apertura,true)
  assert(!('apertura' in await cajero('/datos')))
  assert(!('apertura' in await cliente('/carta/datos')))
  await cajero('/revisarApertura',{},403)
  await cajero('/reiniciarVentas',{confirmar:'REINICIAR'},403)
  await otro('/reiniciarVentas',{},401)
  const inicial=await jefe('/revisarApertura',{})
  assert.equal(+inicial.resumen.fiados,antes.debts.length-1)
  assert.equal(+inicial.resumen.abonos,10000)
  assert.equal(+inicial.resumen.importe,antes.totals[0].amount)
  assert(+inicial.resumen.canjes>0)
  // La siguiente venta es posterior al corte y debe mantenerse hasta tras el reinicio.
  const posterior={day,payment:'Fiado',request:randomUUID(),name:'Posterior',qty:1,id:base.id,quoted:base.price}
  await jefe('/sale',posterior)
  await jefe('/reiniciarVentas',{revision:inicial.revision,confirmar:'REINICIAR'},409)
  const {revision,resumen}=await jefe('/revisarApertura',{})
  assert.equal(+resumen.posteriores,1)
  await jefe('/reiniciarVentas',{revision,confirmar:'REINICIAR',otp:'inválido'},403)
  await jefe('/reiniciarVentas',{revision,confirmar:''},409)
  const intacta=await jefe('/datos')
  assert.equal(intacta.sales.length,antes.sales.length+1)
  assert.deepEqual(intacta.orders,antes.orders)
  // En la base efímera simulamos el siguiente intervalo del autenticador.
  await db.query('UPDATE dulcinea.usuarios SET ultimo=-1 WHERE admin')
  const token=new TOTP({secret:Secret.fromBase32(factor)}).generate()
  const confirmar={confirmar:'REINICIAR',revision,otp:token}
  await jefe('/reiniciarVentas',confirmar)
  await jefe('/reiniciarVentas',confirmar,409)
  const final=await jefe('/datos')
  assert.equal(final.apertura,false)
  assert.equal(final.sales.length,1)
  assert.equal(final.totals[0].amount,base.price)
  assert.equal(final.debts.length,2)
  assert.equal(final.debts[0].name,'Posterior')
  assert.deepEqual(final.debts[1],{...independiente,paid:200})
  assert.deepEqual(final.products.map(p=>[p.id,p.stock]),inventario)
  assert.deepEqual(final.orders,[])
  for(const clave of ['expenses','fieles','qr','team','shop'])assert.deepEqual(antes[clave],final[clave])
  const publico=await cliente('/carta/datos')
  assert(!publico.used&&!publico.radio.usado&&!publico.radio.agotados.length)
  assert.deepEqual(publico.orders,[])
 })
 await t.test('Cuentas abiertas en Adminea · apartar, agregar, cobrar una vez o cancelar',async()=>{
  const stock=r=>r.products.find(x=>x.id===p.id).stock
  const resumen=r=>r.totals.find(t=>t.day===day)
  const payload=(name,lines,bill)=>({
   name,request:randomUUID(),cart:JSON.stringify(lines),total:lines.reduce((n,l)=>n+l.qty*l.quoted,0),
   ...(bill?{id:bill.id,version:bill.version}:{})
  })
  const actual=(await jefe('/datos')).products.find(x=>x.id===p.id)
  await jefe('/product',{...actual,stock:4})
  const antes=await jefe('/datos')
  const botella={id:p.id,qty:1,quoted:p.price,extras:[]}
  const bebida={id:base.id,qty:1,extras:[adicional.id],quoted:base.price+adicional.price}
  const crear=payload(' Ana ',[botella])
  await cajero('/cancelOpenSale',crear,403)
  await jefe('/openSale',{...crear,name:'   '},400)
  await jefe('/openSale',{...crear,cart:'[]'},400)
  await jefe('/openSale',crear)
  await jefe('/openSale',crear)
  await jefe('/openSale',{...crear,name:'Lina'},409)
  await jefe('/sale',{...crear,payment:'Efectivo',day},409)
  const ronda1=await jefe('/datos')
  assert.equal(ronda1.openSales.length,1)
  const [a]=ronda1.openSales
  assert.equal(a.cliente,'Ana')
  assert.equal(a.total,p.price)
  assert.equal(stock(ronda1),3)
  assert.deepEqual((await cajero('/datos')).openSales,ronda1.openSales)
  assert(!('openSales' in await cliente('/carta/datos')))
  const mas=payload('Ana',[{...botella,idx:0,qty:2},bebida],a)
  await jefe('/openSale',payload('Ana',[{...botella,idx:0,quoted:1}],a),400)
  await jefe('/openSale',payload('Ana',[{...botella,idx:0},{...botella,idx:0}],a),400)
  await jefe('/openSale',payload('Ana',[{...botella,idx:0,qty:5}],a),400)
  await jefe('/openSale',mas)
  await jefe('/openSale',mas)
  await jefe('/closeSale',{...mas,request:randomUUID(),payment:'Efectivo'},409)
  await jefe('/cancelOpenSale',{id:a.id,version:a.version,request:randomUUID()},409)
  await jefe('/openSale',payload('Ana',[{...botella,qty:2}]))
  const ronda2=await jefe('/datos')
  assert.equal(stock(ronda2),0)
  assert.deepEqual(ronda2.sales,antes.sales)
  assert.deepEqual(ronda2.debts,antes.debts)
  assert.deepEqual(ronda2.totals,antes.totals)
  assert.equal(ronda2.openSales.length,2)
  const [otra,b]=ronda2.openSales
  assert.equal(b.id,a.id)
  assert.equal(b.total,mas.total)
  assert.equal(b.cart.length,2)
  assert.match(b.cart[1].name,/Tajín/)
  const cancelar={id:otra.id,version:otra.version,request:randomUUID()}
  await jefe('/cancelOpenSale',cancelar)
  await jefe('/cancelOpenSale',cancelar)
  const libre=await jefe('/datos')
  assert.equal(stock(libre),2)
  assert.deepEqual(libre.openSales,[b])
  const producto=libre.products.find(x=>x.id===p.id)
  await jefe('/product',{...producto,free:1},400)
  // Al subir el precio, lo que ya se sirvió conserva su valor.
  await jefe('/product',{...producto,price:p.price+1000})
  const delCarrito=b.cart.map((l,idx)=>({...l,idx}))
  await jefe('/openSale',payload('Ana',[{...delCarrito[0],qty:3}],b),400)
  const pago={...payload('Ana',[...delCarrito,{...botella,quoted:p.price+1000}],b),payment:'Fiado'}
  await jefe('/closeSale',{...pago,payment:'inválido'},400)
  assert.equal(stock(await jefe('/datos')),2)
  await jefe('/closeSale',pago)
  await jefe('/closeSale',pago)
  await jefe('/closeSale',{...pago,request:randomUUID()},409)
  await jefe('/openSale',crear)
  const final=await jefe('/datos')
  assert.deepEqual(final.openSales,[])
  assert.equal(stock(final),1)
  const lineas=final.sales.filter(l=>l.cuenta===a.id)
  assert.equal(lineas.length,3)
  assert.equal(new Set(lineas.map(l=>l.ticket)).size,1)
  assert(lineas.every(l=>l.cliente==='Ana'&&l.payment==='Fiado'))
  assert.equal(resumen(final).entries,resumen(antes).entries+1)
  assert.equal(resumen(final).amount,resumen(antes).amount+pago.total)
  assert.equal(final.debts.length,antes.debts.length+1)
  assert.equal(final.debts[0].amount,pago.total)
  assert.equal(final.debts[0].name,'Ana')
  await jefe('/correct',{id:lineas[0].id,old:1,qty:0})
  const revisada=await jefe('/datos')
  assert.equal(revisada.debts[0].amount,mas.total)
  assert.equal(stock(revisada),2)
 })
 await t.test('Medio de pago de la venta completa, sin duplicados ni pérdida de abonos',async()=>{
  const antes=await jefe('/datos'),s=antes.sales.find(l=>l.cuenta)
  const deuda=antes.debts[0]
  const pago={id:s.id,request:randomUUID(),old:'Fiado',payment:'Nequi',version:s.revision_pago,total:deuda.amount}
  const cambiar=(p,estado=200)=>jefe('/changePayment',p,estado)
  await cajero('/changePayment',pago,403)
  await cambiar({...pago,payment:'Otro'},400)
  await cambiar({...pago,total:1},409)
  await cambiar({...pago,old:'Efectivo'},409)
  await cambiar(pago);await cambiar(pago)
  const cobrada=await jefe('/datos')
  assert.deepEqual(cobrada.debts,antes.debts.slice(1))
  assert(cobrada.sales.filter(l=>l.ticket===s.ticket).every(l=>l.payment==='Nequi'&&l.revision_pago===1))
  const abono={id:deuda.id,oldname:deuda.name,name:deuda.name,oldamount:deuda.amount,amount:deuda.amount,oldpaid:0,paid:1000}
  await jefe('/account',abono,400)
  await cambiar({...pago,payment:'Efectivo'},409)
  await cambiar({...pago,request:randomUUID()},409)
  const tarifa={...pago,version:1,old:'Nequi',payment:'Tarjeta',request:randomUUID()}
  await cambiar(tarifa)
  const fiar={...pago,version:2,old:'Tarjeta',payment:'Fiado',name:'Ana',request:randomUUID()}
  await cambiar({...fiar,name:'  '},400)
  await cambiar(fiar);await cambiar(fiar)
  await cambiar({...pago,request:randomUUID()},409)
  const credito=await jefe('/datos')
  assert.deepEqual(credito.debts,antes.debts)
  assert.deepEqual(credito.products,antes.products)
  assert.deepEqual(credito.totals,antes.totals)
  assert.deepEqual(credito.movement,antes.movement)
  await jefe('/account',abono)
  await cambiar({...pago,version:3,request:randomUUID()},409)
  const conAbono=await jefe('/datos')
  assert.equal(conAbono.debts[0].paid,1000)
  assert.deepEqual(conAbono.sales,credito.sales)
  const r={id:base.id,day,request:randomUUID(),payment:'Efectivo',qty:1,quoted:base.price}
  await jefe('/sale',r)
  const simple=(await jefe('/datos')).sales[0]
  const inicial={id:simple.id,total:base.price,version:0,payment:'Fiado',old:'Efectivo',name:'Juan',request:randomUUID()}
  await cambiar(inicial)
  assert.equal((await jefe('/datos')).debts[0].name,'Juan')
  await jefe('/correct',{id:simple.id,old:1,qty:0})
  await cambiar({...inicial,version:1,old:'Fiado',payment:'Tarjeta',request:randomUUID()},400)
 })
 await t.test('Entrega de un pedido a crédito desde Adminea',async()=>{
  const clienteNuevo=usuario()
  await clienteNuevo('/carta/datos')
  const orden=await clienteNuevo('/carta/pedido',{...payload,request:randomUUID(),total:base.price+adicional.price,cart:JSON.stringify([base,adicional].map(({id,price})=>({id,qty:1,price}))),groups:JSON.stringify([{id:base.id,qty:1,extra:[adicional.id]}])})
  const cobro={...entrega,id:orden.orders[0].id,payment:'Fiado',name:'Luna'}
  await cajero('/manageOrder',{...cobro,name:''},400)
  await jefe('/manageOrder',{...cobro,name:''},400)
  const antes=await jefe('/datos')
  await jefe('/manageOrder',cobro)
  const final=await jefe('/datos')
  assert.equal(final.debts.length,antes.debts.length+1)
  assert.equal(final.debts[0].amount,base.price+adicional.price)
  assert.equal(final.debts[0].name,'Luna')
  await jefe('/changePayment',{id:final.sales[0].id,total:final.debts[0].amount,version:0,old:'Fiado',payment:'Efectivo',request:randomUUID()})
  assert.deepEqual((await jefe('/datos')).debts,antes.debts)
 })
 await t.test('Reabrir una venta de 130.000 y cobrar 100.000 en varios abonos',async()=>{
  const get=()=>jefe('/datos'),nuevo=()=>randomUUID()
  const antes=await get()
  const [prod]=antes.products.filter(p=>p.name==='Prueba de producto')
  await jefe('/product',{...prod,price:10000,stock:20})
  const stock=d=>d.products.find(x=>x.id===prod.id).stock
  const suma=d=>d.totals.find(x=>x.day===day).amount
  const venta={day,id:prod.id,qty:13,quoted:10000,payment:'Nequi',request:nuevo()}
  await jefe('/sale',venta)
  const original=await get(),s=original.sales[0]
  const reabrir={id:s.id,name:'Luna',version:0,total:130000,old:'Nequi',request:nuevo(),recibido:60000,via:'Efectivo'}
  await cajero('/reopenSale',reabrir,403)
  await jefe('/reopenSale',{...reabrir,recibido:130001},400)
  await jefe('/reopenSale',{...reabrir,via:'Fiado'},400)
  await jefe('/reopenSale',reabrir)
  await jefe('/reopenSale',reabrir)
  await jefe('/reopenSale',{...reabrir,request:nuevo()},409)
  await jefe('/correct',{id:s.id,old:13,qty:0},400)
  await jefe('/changePayment',{...reabrir,payment:'Tarjeta',request:nuevo()},409)
  const abierta=await get(),b=abierta.openSales[0]
  assert.equal(b.origen,s.id)
  assert.equal(b.abonos[0].importe,60000)
  assert.equal(stock(abierta),7)
  assert.deepEqual(abierta.sales,antes.sales)
  assert.equal(suma(abierta),suma(antes))
  const campos=b=>({id:b.id,name:b.cliente,version:b.version,cart:JSON.stringify(b.cart.map((l,idx)=>({...l,idx}))),total:b.total,request:nuevo()})
  const abonar={...campos(b),anticipo:40000,via:'Nequi'}
  await jefe('/cancelOpenSale',campos(b),400)
  await jefe('/openSale',{...abonar,anticipo:70001},400)
  await jefe('/openSale',abonar)
  await jefe('/openSale',abonar)
  await jefe('/openSale',{...abonar,request:nuevo()},409)
  const parcial=await get(),b2=parcial.openSales[0]
  assert.equal(b2.total-b2.abonos.reduce((n,a)=>n+a.importe,0),30000)
  await jefe('/openSale',{...campos(b2),cart:JSON.stringify([{...b2.cart[0],idx:0,qty:9}]),total:90000},400)
  const cierre={...campos(b2),payment:'Fiado'}
  await jefe('/closeSale',cierre)
  await jefe('/closeSale',cierre)
  const final=await get(),f=final.sales[0]
  assert.equal(f.ticket,s.id)
  assert.equal(f.abonos.length,2)
  assert.equal(stock(final),7)
  assert.equal(suma(final),suma(original))
  assert.equal(final.debts[0].amount,30000)
  assert.equal(final.debts.length,antes.debts.length+1)
  const cambio={id:f.id,total:130000,version:0,old:'Fiado',payment:'Tarjeta',request:nuevo()}
  await jefe('/changePayment',{...cambio,abono:f.abonos[0].id,anterior:'Efectivo'})
  await jefe('/changePayment',{...cambio,version:1,request:nuevo()})
  const pagado=await get()
  assert.equal(pagado.sales[0].abonos[0].medio,'Tarjeta')
  assert.deepEqual(pagado.debts,antes.debts)
  await jefe('/correct',{id:f.id,old:13,qty:9},400)
  await jefe('/reopenSale',{...reabrir,id:f.id,old:'Tarjeta',version:2,recibido:30000,via:'Tarjeta',request:nuevo()})
  const cubierta=(await get()).openSales[0]
  assert.equal(cubierta.abonos.length,3)
  await jefe('/closeSale',{...campos(cubierta),payment:'Fiado'},400)
  await jefe('/closeSale',campos(cubierta))
  const sinSaldo=await get()
  assert.equal(sinSaldo.sales[0].payment,'Abonos')
  assert.equal(sinSaldo.sales[0].ticket,s.id)
  assert.equal(suma(sinSaldo),suma(original))
  assert.equal(sinSaldo.abonosDia.reduce((n,x)=>n+x.importe,0),130000)
  assert.equal(stock(sinSaldo),7)
 })
 await t.test('Reabrir fiado abonado, añadir otra ronda y fiar solo el saldo',async()=>{
  const get=()=>jefe('/datos'),antes=await get()
  const {id,price}=antes.products.find(x=>x.name==='Prueba de producto')
  const cart=JSON.stringify([{id,qty:2,quoted:price},{id:base.id,qty:1,quoted:base.price}])
  const total=price*2+base.price
  await jefe('/sale',{cart,day,payment:'Fiado',name:'Ana',total,request:randomUUID()})
  const d=await get(),deuda=d.debts[0],venta=d.sales[0]
  const abono={id:deuda.id,oldname:'Ana',name:'Ana',oldpaid:0,paid:15000,amount:total,oldamount:total}
  await jefe('/account',abono)
  const reabrir={id:venta.id,name:'Ana',total,old:'Fiado',version:0,recibido:0,request:randomUUID()}
  await jefe('/reopenSale',reabrir,409)
  await jefe('/reopenSale',{...reabrir,wallet:15000})
  const a=await get(),b=a.openSales[0]
  assert.deepEqual(a.debts,antes.debts)
  assert.equal(b.abonos[0].importe,15000)
  assert.equal(a.abonosTrasladados,antes.abonosTrasladados+15000)
  await jefe('/account',{...abono,oldpaid:15000,paid:16000},400)
  const lineas=b.cart.map((l,idx)=>({...l,idx}))
  lineas.push({id,qty:1,quoted:price})
  await jefe('/closeSale',{id:b.id,version:b.version,name:b.cliente,cart:JSON.stringify(lineas),total:total+price,payment:'Fiado',request:randomUUID()})
  const final=await get()
  assert.equal(final.debts[0].amount,total+price-15000)
  assert.equal(final.debts.length,antes.debts.length+1)
  assert.equal(final.sales.filter(x=>x.ticket===venta.ticket).length,3)
  assert.equal(final.debts[0].lineas.length,3)
  assert.equal(final.products.find(x=>x.id===id).stock,antes.products.find(x=>x.id===id).stock-3)
 })
 await t.test('Cerveza en vaso, clásica y michelada. Precios y presentaciones por unidad',async()=>{
  const c=usuario()
  const info=await c('/carta/datos')
  assert.equal(info.shop.michelada,null)
  const cerveza=(await jefe('/datos')).products.find(x=>x.category==='Cervezas'&&!x.free)
  const {id,price}=cerveza
  await jefe('/product',{...cerveza,stock:12})
  const pedir=(items,total,estado=200)=>c('/carta/pedido',{...payload,request:randomUUID(),total,
   cart:JSON.stringify([{id,qty:items.length,price}]),groups:JSON.stringify(items.map(estilo=>({id,extra:[],qty:1,estilo})))},estado)
  await pedir(['michelada'],price,400)
  await pedir(['vaso'],price,400)
  await pedir(['otra'],price,400)
  const ajuste={active:1,radio:1,wheel:1,michelada:2000}
  await cajero('/shopSettings',ajuste,403)
  await jefe('/shopSettings',{...ajuste,michelada:-1},400)
  await jefe('/shopSettings',ajuste)
  const total=price*3+2500
  const nuevo=await pedir(['clasica','vaso','michelada'],total)
  const orden=nuevo.orders[0]
  assert.deepEqual(orden.lines.map(l=>l.price),[price,price+500,price+2000])
  assert.match(orden.lines[1].name,/En vaso/)
  assert.match((await cajero('/datos')).orders[0].lines[2].name,/Michelada/)
  await jefe('/manageOrder',{...entrega,id:orden.id})
  const d=await jefe('/datos'),venta=d.sales.find(l=>l.weborder===orden.id)
  assert.equal(d.products.find(x=>x.id===id).stock,9)
  await jefe('/reopenSale',{id:venta.id,old:venta.payment,version:0,total,name:'Prueba',recibido:0,request:randomUUID()})
  const [b]=(await jefe('/datos')).openSales
  assert.equal(b.cart.length,3)
  await jefe('/closeSale',{id:b.id,name:'Prueba',version:b.version,cart:JSON.stringify(b.cart.map((l,idx)=>({...l,idx}))),total,payment:'Tarjeta',request:randomUUID()})
  assert.equal((await jefe('/datos')).products.find(x=>x.id===id).stock,9)
  assert.equal((await c('/carta/datos')).orders[0].payment,'Tarjeta')
  await jefe('/shopSettings',{...ajuste,michelada:''})
  assert.equal((await c('/carta/datos')).shop.michelada,null)
 })
 await t.test('Dos turnos · pedido compartido, abonos protegidos, cierre y permisos de hoy',async()=>{
  await jefe('/team',{nick:'sol',password})
  const relevo=usuario(),c=usuario()
  const email=(await jefe('/datos')).team.find(x=>x.email.startsWith('sol')).email
  await relevo('/login',{email,password},303)
  await relevo('/')
  await c('/carta/datos')
  const bebida=(await jefe('/datos')).products.find(x=>x.category==='Cervezas'&&!x.free&&x.price>2000)
  const {id,price}=bebida,total=price+500
  await jefe('/product',{...bebida,stock:1})
  const pedido=await c('/carta/pedido',{...payload,total,request:randomUUID(),cart:JSON.stringify([{id,qty:1,price}]),groups:JSON.stringify([{id,qty:1,estilo:'vaso',extra:[]}])})
  const weborder=pedido.orders[0].id
  const abrir={...entrega,id:weborder,payment:'Cuenta abierta',name:'Luna',anticipo:1000,via:'Nequi'}
  await cajero('/manageOrder',{...abrir,anticipo:total+1},400)
  await cajero('/manageOrder',abrir)
  await cajero('/manageOrder',abrir,400)
  const vista=await relevo('/datos')
  assert(!vista.debts&&!vista.totals&&!vista.abonosDia&&!vista.team)
  assert.equal(vista.products.find(x=>x.id===id).stock,0)
  const a=vista.openSales.find(x=>x.pedido===weborder)
  assert.equal(a.abonos[0].importe,1000)
  assert.match(a.cart[0].name,/En vaso/)
  assert(!('cost' in a.cart[0]))
  const cart=[{...a.cart[0],idx:0},{id:base.id,qty:1,quoted:base.price,extras:[]}]
  const cuenta={name:a.cliente,id:a.id,version:a.version,total:total+base.price,cart:JSON.stringify(cart),request:randomUUID(),anticipo:1000,via:'Efectivo'}
  await relevo('/openSale',{...cuenta,ajustes:JSON.stringify([{id:a.abonos[0].id,medio:'Tarjeta'}])},403)
  await relevo('/openSale',cuenta)
  await relevo('/openSale',cuenta)
  await cajero('/closeSale',{...cuenta,payment:'Fiado',request:randomUUID()},409)
  await relevo('/closeSale',{...cuenta,anticipo:'',version:a.version+1,cart:JSON.stringify(cart.map((l,idx)=>({...l,idx}))),payment:'Fiado',request:randomUUID()})
  const caja=await jefe('/datos'), propia=await relevo('/datos')
  assert.equal(caja.debts[0].amount,cuenta.total-2000)
  assert.equal(caja.products.find(x=>x.id===id).stock,0)
  assert.equal(propia.sales.length,2)
  assert(propia.sales.every(x=>x.actor===email&&!('cost' in x)&&!('ref' in x)))
  assert(!(await cajero('/datos')).sales.some(x=>x.weborder===weborder))
  const cambio={id:propia.sales[0].id,version:0,total:cuenta.total,old:'Fiado',payment:'Tarjeta',name:'Luna',recibido:0,request:randomUUID()}
  for(const op of ['reopenSale','changePayment','correct'])await cajero('/'+op,cambio,403)
  await relevo('/changePayment',{...cambio,abono:a.abonos[0].id,anterior:'Nequi'},403)
  await relevo('/changePayment',cambio)
  await relevo('/reopenSale',{...cambio,version:1,old:'Tarjeta',request:randomUUID()})
  const b=(await cajero('/datos')).openSales.find(x=>x.pedido===weborder)
  assert.equal(b.abonos.length,2)
  assert.equal((await c('/carta/datos')).orders[0].payment,'Cuenta abierta')
  await cajero('/closeSale',{...cuenta,id:b.id,version:b.version,cart:JSON.stringify(b.cart.map((l,idx)=>({...l,idx}))),payment:'Efectivo',anticipo:'',request:randomUUID()})
  assert.equal((await relevo('/datos')).sales.length,0)
  await db.query("UPDATE dulcinea.ventas SET day='2026-01-01' WHERE weborder=$1",[weborder])
  const vieja=caja.sales.find(x=>x.weborder===weborder)
  const anterior=(await db.query('SELECT id FROM dulcinea.ventas WHERE weborder=$1 AND en_cuenta IS NULL',[weborder])).rows[0]
  assert(vieja&&anterior)
  for(const op of ['reopenSale','changePayment','correct'])await cajero('/'+op,{...cambio,id:anterior.id},403)
 })
 await t.test('Personal entrega directo a fiado con anticipo y registra una deuda',async()=>{
  const c=usuario()
  await c('/carta/datos')
  const pedido=await c('/carta/pedido',{...payload,total:base.price,request:randomUUID(),cart:JSON.stringify([{id:base.id,qty:1,price:base.price}]),groups:JSON.stringify([{id:base.id,qty:1,extra:[]}])})
  const cobrar={...entrega,id:pedido.orders[0].id,name:'Luna',payment:'Fiado',via:'Efectivo',anticipo:5000}
  const antes=await jefe('/datos')
  await cajero('/manageOrder',{...cobrar,anticipo:base.price},400)
  await cajero('/manageOrder',cobrar)
  await cajero('/manageOrder',cobrar,400)
  const despues=await jefe('/datos')
  assert.equal(despues.debts.length,antes.debts.length+1)
  assert.equal(despues.debts[0].amount,base.price-5000)
  assert.equal(despues.sales[0].abonos[0].importe,5000)
  assert.equal(despues.openSales.length,antes.openSales.length)
 })
 await t.test('Música · solicitudes ordenadas, por visita, sin exponer el perfil ni los premios',async()=>{
  const catalogo=JSON.parse(await readFile('app/carta/seleccion.json','utf8'))
  const ids=catalogo.map(t=>t.id)
  const uno=usuario(),dos=usuario()
  const enviar=(...temas)=>({request:randomUUID(),temas:JSON.stringify(temas)})
  const antes=await jefe('/datos')
  await uno('/musica',null,401)
  await cajero('/musica',null,403)
  await cajero('/musica',{op:'pausar'},403)
  await jefe('/musica',{op:'perfil',perfil:'https://otro.example.org/user/yo'},400)
  await jefe('/musica',{op:'perfil',perfil:'https://open.spotify.com/playlist/abc'},400)
  const perfil='https://open.spotify.com/user/perfil.test'
  assert.equal((await jefe('/musica',{op:'perfil',perfil:perfil+'?si=texto'})).perfil,perfil)
  const peticion=enviar(ids[2],ids[0])
  await uno('/carta/solicitar',peticion,403)
  const visita=await uno('/carta/musica')
  assert.deepEqual(visita,{abierta:true,items:[]})
  await dos('/carta/datos')
  await uno('/carta/solicitar',enviar(ids[0],ids[0]),400)
  await uno('/carta/solicitar',enviar('falsa'),400)
  await uno('/carta/solicitar',enviar(...ids.slice(0,6)),400)
  const cola=await uno('/carta/solicitar',peticion)
  assert.deepEqual(cola.items.map(t=>t.tema),[ids[2],ids[0]])
  assert(cola.items.every(t=>t.mia))
  assert.deepEqual(cola,await uno('/carta/solicitar',peticion))
  await uno('/carta/solicitar',{...enviar(ids[6]),request:peticion.request},409)
  await uno('/carta/solicitar',enviar(...ids.slice(3,7)),409)
  await dos('/carta/solicitar',enviar(ids[2]),409)
  const ajena=await dos('/carta/solicitar',enviar(ids[1]))
  assert.deepEqual(ajena.items.map(t=>t.mia),[false,false,true])
  assert(!JSON.stringify(ajena).match(/perfil|visita|premio|solicitud|csrf/))
  const [a,b,c]=ajena.items
  await jefe('/musica',{op:'pausar'})
  await dos('/carta/solicitar',enviar(ids[4]),409)
  const vivo=await jefe('/musica',{op:'actual',id:a.id,anterior:0})
  assert.equal(vivo.items[0].estado,'sonando')
  await jefe('/musica',{op:'actual',id:b.id,anterior:0},409)
  await jefe('/musica',{op:'quitar',id:a.id},409)
  await jefe('/musica',{op:'quitar',id:c.id})
  await jefe('/musica',{op:'actual',id:b.id,anterior:a.id})
  const desdeCarta=await uno('/carta/musica')
  assert.equal(desdeCarta.items.length,1)
  assert.equal(desdeCarta.items[0].titulo,catalogo[0].title)
  assert.equal(desdeCarta.items[0].estado,'sonando')
  await jefe('/musica',{op:'terminar',id:b.id})
  await jefe('/musica',{op:'abrir'})
  await jefe('/musica',{op:'perfil',perfil:''})
  assert.deepEqual((await uno('/carta/solicitar',peticion)).items,[])
  await dos('/carta/solicitar',enviar(ids[0]))
  await db.exec("UPDATE dulcinea.cola_musical SET creado=now()-interval '13 hours'")
  assert.deepEqual((await jefe('/musica')).items,[])
  assert.equal((await uno('/carta/solicitar',enviar(ids[0]))).items.length,1)
  assert.deepEqual(await jefe('/datos'),antes)
 })
 await t.test('Spotify simulado · conexión de administración, caducidad, reenvíos y desconexión',async t=>{
  const keys=['DUL_SPOTIFY_CLIENT_ID','DUL_SPOTIFY_KEY']
  const prev=keys.map(k=>process.env[k])
  t.after(()=>keys.forEach((k,i)=>{if(prev[i]===undefined)delete process.env[k];else process.env[k]=prev[i]}))
  for(const k of keys)delete process.env[k]
  await jefe('/musica',{op:'conectar'},409)
  process.env.DUL_SPOTIFY_CLIENT_ID='a'.repeat(32)
  process.env.DUL_SPOTIFY_KEY='b'.repeat(64)
  const urls=[],grants=[]
  let mockStatus=204
  t.mock.method(globalThis,'fetch',async(url,options)=>{
   if(url==='https://accounts.spotify.com/api/token'){
    grants.push(options.body.get('grant_type'))
    return Response.json({access_token:'respuesta-ficticia',refresh_token:'simulacion',expires_in:grants.length===1?30:3600,scope:'user-modify-playback-state'})
   }
   urls.push([url,options.method,options.headers.Authorization])
   return new Response(null,{status:mockStatus})
  })
  await cajero('/musica',{op:'conectar'},403)
  const login=new URL((await jefe('/musica',{op:'conectar'})).url)
  assert.equal(login.origin,'https://accounts.spotify.com')
  assert.equal(login.searchParams.get('scope'),'user-modify-playback-state')
  assert.equal(login.searchParams.get('code_challenge_method'),'S256')
  assert.equal(login.searchParams.get('redirect_uri'),url+'/spotify/retorno')
  const callback='/spotify/retorno?code=simulado&state='+login.searchParams.get('state')
  await cajero(callback,null,403)
  await jefe(callback+'x',null,403)
  await jefe(callback,null,303)
  await jefe(callback,null,403)
  assert((await jefe('/musica')).spotify.conectado)
  const c=usuario()
  await c('/carta/musica')
  const ids=JSON.parse(await readFile('app/carta/seleccion.json','utf8')).slice(8,12).map(s=>s.id)
  const f={request:randomUUID(),temas:JSON.stringify(ids.slice(0,2))}
  await c('/carta/solicitar',f)
  await c('/carta/solicitar',f)
  assert.deepEqual(grants,['authorization_code','refresh_token'])
  assert.deepEqual(urls,ids.slice(0,2).map(id=>['https://api.spotify.com/v1/me/player/queue?uri=spotify%3Atrack%3A'+id,'POST','Bearer respuesta-ficticia']))
  const cola=await c('/carta/musica')
  assert(!JSON.stringify(cola).match(/respuesta-ficticia|simulacion|spotify|credencial|perfil/))
  assert.equal(cola.items.filter(t=>t.envio==='enviado').length,2)
  const privado=(await db.query('SELECT credencial FROM dulcinea.sesion_musical')).rows[0].credencial
  assert(privado&&!privado.includes('respuesta-ficticia'))
  mockStatus=404
  const sinEquipo={request:randomUUID(),temas:JSON.stringify(ids.slice(2))}
  await c('/carta/solicitar',sinEquipo)
  await c('/carta/solicitar',sinEquipo)
  assert.equal(urls.length,3)
  assert.match((await jefe('/musica')).spotify.aviso,/dispositivo/)
  await jefe('/musica',{op:'desconectar'})
  assert.equal((await jefe('/musica')).spotify.conectado,false)
  assert.equal((await db.query('SELECT credencial FROM dulcinea.sesion_musical')).rows[0].credencial,null)
  assert.equal(urls.length,3)
 })
 await t.test('Cerrar caja · saldos parciales, cuentas cubiertas y pedidos sin descontar dos veces',async()=>{
  const antes=await jefe('/datos')
  assert.equal(antes.openSales.length,0)
  const producto=antes.products.find(p=>p.name==='Prueba de producto')
  await jefe('/product',{...producto,price:10000,stock:20})
  const a={id:producto.id,qty:13,quoted:10000,extras:[]}
  await cajero('/openSale',{name:'Eva',cart:JSON.stringify([a]),total:130000,via:'Nequi',anticipo:100000,request:randomUUID()})
  const resumen=d=>JSON.stringify(d.openSales.map(b=>[b.id,b.version,b.total,(b.abonos||[]).reduce((s,a)=>s+a.importe,0)]))
  const viejo={request:randomUUID(),day,resumen:resumen(await jefe('/datos'))}
  await cajero('/openSale',{name:'Saldada',cart:JSON.stringify([{...a,qty:1}]),total:10000,via:'Efectivo',anticipo:10000,request:randomUUID()})
  const c=usuario()
  await c('/carta/datos')
  const pedido=await c('/carta/pedido',{...payload,total:base.price,request:randomUUID(),cart:JSON.stringify([{id:base.id,qty:1,price:base.price}]),groups:JSON.stringify([{id:base.id,qty:1,extra:[]}])})
  await cajero('/manageOrder',{...entrega,id:pedido.orders[0].id,name:'Eva',payment:'Cuenta abierta'})
  const vista=await jefe('/datos')
  const cierre={...viejo,resumen:resumen(vista)}
  await cajero('/closeRegister',cierre,403)
  await jefe('/closeRegister',viejo,409)
  await jefe('/closeRegister',{...cierre,day:'2026-01-01'},409)
  assert.deepEqual((await jefe('/datos')).openSales,vista.openSales)
  await jefe('/closeRegister',cierre)
  await jefe('/closeRegister',cierre)
  await jefe('/closeRegister',{...cierre,request:randomUUID()},409)
  const fin=await jefe('/datos')
  assert.deepEqual(fin.openSales,[])
  assert.equal(fin.debts.length,antes.debts.length+2)
  assert.equal(fin.sales.length,antes.sales.length+3)
  assert.deepEqual(fin.products,vista.products)
  assert.equal(fin.products.find(p=>p.id===producto.id).stock,6)
  assert.equal(fin.debts[0].amount,30000)
  assert.deepEqual(fin.debts[0].lineas,[{name:producto.name,price:10000,qty:13,product:producto.id}])
  assert.equal(fin.debts[1].amount,base.price)
  assert.equal(fin.debts[1].lineas[0].name,base.name)
  assert.equal((await c('/carta/datos')).orders[0].payment,'Fiado')
  assert.equal(fin.sales.find(s=>s.cliente==='Saldada').payment,'Abonos')
  assert.equal(fin.sales.find(s=>s.ticket===fin.debts[0].ticket).abonos[0].importe,100000)
  assert.equal((await jefe('/datos?day=2026-12-12')).debts[0].lineas[0].qty,13)
  assert(!(await cajero('/datos')).debts)
 })
 await t.test('Renovar sesión anterior sin depender de la IP ni revivir una sesión vencida',async()=>{
  await db.query("UPDATE dulcinea.sesiones SET fin=now()+interval '2 hours' WHERE email=$1",[email])
  assert((await jefe('/datos')).admin)
  const [activa]=(await db.query("SELECT fin>now()+interval '89 days' AS ok FROM dulcinea.sesiones WHERE email=$1",[email])).rows
  assert(activa.ok)
  const vencida=usuario()
  await vencida('/login',{email:d.team[0].email,password},303)
  await db.query("UPDATE dulcinea.sesiones SET fin=now()-interval '1 minute' WHERE token=(SELECT token FROM dulcinea.sesiones WHERE email=$1 ORDER BY fin DESC LIMIT 1)",[d.team[0].email])
  await vencida('/datos',null,401)
  await cajero('/datos')
  await cliente('/datos',null,401)
 })
 await jefe('/team',{nick:'luz',disable:1})
 await cajero('/datos',null,401)
 await jefe('/logout',{})
 await jefe('/datos',null,401)
})

test('Enlace de administración y siete usuarios con contraseña de primer uso',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 for(const f of (await readdir('migrations')).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile('migrations/'+f,'utf8'))
 const url='https://dulcinea.amplify.app'
 const cuenta=(i)=>'nea'+i+'@example.org'
 const {randomBytes,scryptSync}=await import('node:crypto')
 function aplicar(v){
  const s=randomBytes(32).toString('hex')
  return s+':'+scryptSync(v,s,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}).toString('hex')
 }
 const admin='propietario@example.org', password=randomUUID(),codigo=randomUUID(),base=randomUUID()
 const secreto=new Secret({size:20})
 const otp=new TOTP({secret:secreto})
 await db.query('DELETE FROM dulcinea.alta')
 await db.query('UPDATE dulcinea.tienda SET dominio_personal=$1',['example.org'])
 await db.query('INSERT INTO dulcinea.usuarios(email,clave,admin,vinculacion,factor) VALUES($1,$2,true,$3,$4)',[admin,aplicar(password),aplicar(codigo),secreto.base32])
 for(let i=1;i<=7;i++)await db.query('INSERT INTO dulcinea.usuarios(email,clave,admin,cambio) VALUES($1,$2,false,true)',[cuenta(i),aplicar(base)])
 function sesion(){
  const jar={}
  return async(path,form,estado=200)=>{
   const req=new Request(url+path,{method:form?'POST':'GET',headers:{origin:url,cookie:Object.values(jar).join('; ')},body:form?new URLSearchParams(form):undefined})
   const res=await atenderHTTP(req,fn=>db.transaction(fn))
   for(const h of res.headers.getSetCookie()){
    const par=h.split(';')[0]
    jar[par.split('=')[0]]=par
   }
   assert.equal(res.status,estado,path+' · '+res.status)
   return res.headers.get('content-type')?.includes('json')?res.json():res.text()
  }
 }
 const jefe=sesion(),personal=sesion()
 const datos={email:admin,password,codigo}
 await jefe('/?perfil=admin',null,303)
 assert((await personal('/?perfil=personal')).includes('Dulcipersonal'))
 const inicioAlta=await jefe('/activar')
 assert(inicioAlta.includes('name="codigo"')&&!inicioAlta.includes('name="otp"')&&!inicioAlta.includes('data:image'))
 assert(!(await jefe('/activar',{...datos,codigo:randomUUID()})).includes('data:image'))
 assert(!(await jefe('/activar',{...datos,password:randomUUID()})).includes('data:image'))
 assert(!(await personal('/login',{email:cuenta(1),password:base})).includes('name="nueva"'))
 await personal('/datos',null,401)
 assert((await jefe('/activar',datos)).includes(secreto.base32))
 await jefe('/datos',null,401)
 assert((await jefe('/confirmar',{otp:'falso'})).includes('código nuevo'))
 const anterior=otp.generate()
 await jefe('/confirmar',{otp:anterior},303)
 assert(!(await jefe('/activar',datos)).includes(secreto.base32))
 const otro=sesion()
 assert((await otro('/?perfil=admin')).includes('name="otp"'))
 await otro('/login',{email:admin,password,otp:anterior})
 await otro('/datos',null,401)
 assert.equal((await db.query('SELECT vinculacion FROM dulcinea.usuarios WHERE admin')).rows[0].vinculacion,null)
 const d=await jefe('/datos')
 assert(d.admin&&d.directo&&d.domain==='example.org'&&d.team.length===7)
 const csrf=(await jefe('/')).match(/name="csrf" value="([^"]+)/)[1]
 for(let i=1;i<=7;i++){
  const empleado=sesion(), email=cuenta(i),nueva=randomUUID()
  assert((await empleado('/login',{email,password:base})).includes('name="nueva"'))
  await empleado('/datos',null,401)
  if(i===1)assert((await empleado('/confirmar',{nueva:base,repetir:base})).includes('diferente'))
  await empleado('/confirmar',{nueva,repetir:nueva},303)
  const p=await empleado('/datos')
  assert(!p.admin&&!p.sales.length&&!p.team)
  if(i===1){
   const separado=sesion()
   await separado('/login',{email,password:base})
   await separado('/datos',null,401)
   await separado('/login',{email,password:nueva},303)
   await jefe('/team',{nick:'nea1',disable:1,csrf})
   await separado('/datos',null,401)
   await jefe('/team',{nick:'nea1',password:randomUUID(),csrf})
  }
 }
 assert.equal((await jefe('/datos')).team.length,7)
 // La revinculación de AWS invalida sesiones una sola vez, sin tocar las claves ni los datos.
 const antes=await db.query('SELECT email,clave,active,cambio FROM dulcinea.usuarios ORDER BY email')
 const otroCodigo=randomUUID()
 process.env.DUL_REVINCULAR=aplicar(otroCodigo)
 try{
   await otro('/salud')
   await jefe('/datos',null,401)
   const [a]=(await db.query('SELECT factor,vinculacion FROM dulcinea.usuarios WHERE admin')).rows
   assert(a.vinculacion&&a.factor!==secreto.base32)
   await otro('/salud')
   assert.deepEqual((await db.query('SELECT factor,vinculacion FROM dulcinea.usuarios WHERE admin')).rows[0],a)
   assert.deepEqual((await db.query('SELECT email,clave,active,cambio FROM dulcinea.usuarios ORDER BY email')).rows,antes.rows)
   const rev=sesion()
   const pantalla=await rev('/activar',{email:admin,password,codigo:otroCodigo})
   assert(pantalla.includes('Activar Adminea'))
   await rev('/confirmar',{otp:new TOTP({secret:Secret.fromBase32(a.factor)}).generate()},303)
   await otro('/salud')
   assert((await rev('/datos')).admin)
 }finally{delete process.env.DUL_REVINCULAR}
})


test('Firma, versión e identidad de los accesos instalables', async ()=>{
 const version=JSON.parse(await readFile('package.json','utf8')).version
 const firma='Developed by dulcinea.dnd S.A.S & Ceege'
 assert.equal(version,'10.16.2026')
 for(const dir of ['app/assets','app/carta','carta-publica/public/carta']){
  const manifest=JSON.parse(await readFile(dir+'/app.webmanifest','utf8'))
  assert.equal(manifest.version,version)
  assert(manifest.description.includes(firma))
 }
 for(const asset of ['firma.js','firma.css','ceege.svg']){
  const original=await readFile('app/assets/'+asset,'utf8')
  assert.equal(await readFile('carta-publica/public/assets/'+asset,'utf8'),original)
  if(asset==='firma.js'){
   assert.match(original,/Developed by <b>Dulcinea DND<\/b>/)
   assert.match(original,/class="ceege">Ceege/)
   assert(!original.includes(version))
  }
  if(asset==='ceege.svg'){
   assert.match(original,/<path /)
   assert.doesNotMatch(original,/<image|<rect|data:image/)
  }
 }
 for(const dir of ['Clientes','Dulciclientes']){
  const android=await readFile(dir+'/Android/AndroidManifest.xml','utf8')
  assert(android.includes('versionName="'+version+'"')&&android.includes(firma.replace('&','&amp;')))
  for(const plat of ['iOS','Escritorio']){
   const apple=await readFile(dir+'/'+plat+'/Info.plist','utf8')
   assert(apple.includes('<string>'+version+'</string>')&&apple.includes(firma.replace('&','&amp;')))
  }
 }
 const windows=await readFile('instalador/demo.nsi','utf8')
 assert(windows.includes(firma)&&windows.includes(version)&&windows.includes('"DisplayVersion"')&&windows.includes('"Publisher"'))
})

test('Corrección del dominio conserva cuentas, sesiones y cambios pendientes',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 const archivo='20261222000003_dominio_personal.sql'
 for(const f of (await readdir('migrations')).filter(f=>f.endsWith('.sql')&&f<archivo).sort())
  await db.exec(await readFile('migrations/'+f,'utf8'))
 const migrar=await readFile('migrations/'+archivo,'utf8')
 await db.exec(`UPDATE dulcinea.tienda SET dominio_personal='duclinea.dnd';
 INSERT INTO dulcinea.usuarios(email,admin,active,clave,cambio)
 SELECT 'nea'||n||'@duclinea.dnd',false,n<>6,'digest'||n,n<>1 FROM generate_series(1,7) n;
 INSERT INTO dulcinea.sesiones VALUES ('s','nea1@duclinea.dnd','c',now());
 INSERT INTO dulcinea.confirmaciones VALUES ('nea7@duclinea.dnd','p',now());
 INSERT INTO dulcinea.usuarios(email,admin,clave,factor) VALUES ('jefe@duclinea.dnd',true,'digest','factor');
 INSERT INTO dulcinea.usuarios(email,admin,clave) VALUES ('nea7@dulcinea.dnd',false,'otra');`)
 await assert.rejects(db.exec(migrar), e=>e.code==='23505')
 await db.exec("DELETE FROM dulcinea.usuarios WHERE email='nea7@dulcinea.dnd'")
 const usuarios=async()=> (await db.query('SELECT * FROM dulcinea.usuarios ORDER BY email')).rows
 const antes=await usuarios()
 await db.exec(migrar)
 await db.exec(migrar)
 assert.deepEqual(await usuarios(),antes.map(u=>u.admin?u:{...u,email:u.email.replace('duclinea.dnd','dulcinea.dnd')}))
 assert.equal((await db.query('SELECT dominio_personal FROM dulcinea.tienda')).rows[0].dominio_personal,'dulcinea.dnd')
 assert.equal((await db.query('SELECT email FROM dulcinea.sesiones')).rows[0].email,'nea1@dulcinea.dnd')
 assert.equal((await db.query('SELECT email FROM dulcinea.confirmaciones')).rows[0].email,'nea7@dulcinea.dnd')
})
