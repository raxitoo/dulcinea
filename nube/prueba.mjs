import test from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {TOTP,Secret} from 'otpauth'
import QRCode from 'qrcode'
import {atenderHTTP} from './http.mjs'
import {hora} from './base.mjs'

test('Activación privada, tres perfiles, pedido, QR, factura, inventario y Wallet',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 await db.exec(await readFile('migrations/20261219000001_dulcinea.sql','utf8'))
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
  assert(contenido.includes('href="/carta/carta.css"'))
  assert(contenido.includes('src="/carta/carta.js"'))
 }
 await otro('/datos',null,401)
 assert.equal((await cliente('/salud')).ok,true)
 const alta=await jefe('/activar')
 const factor=alta.match(/name="factor" value="([^"]+)/)[1]
 const otp=new TOTP({secret:Secret.fromBase32(factor)}).generate()
 const codigo=(await db.query('SELECT codigo FROM dulcinea.alta')).rows[0].codigo
 const password=randomUUID(),email='propietario@example.org'
 await jefe('/activar',{codigo,factor,otp,password,email},303)
 assert.equal((await db.query('SELECT codigo FROM dulcinea.alta')).rows.length,0)
 await jefe('/')
 await jefe('/team',{nick:'luz',password},200)
 const d=await jefe('/datos'),day=d.today
 assert.equal(d.admin,true)
 assert.equal(d.products.length,36)
 assert(!d.products.some(p=>/red rosada/i.test(p.name)))
 assert.deepEqual(d.products.filter(p=>p.category==='Peceras').map(p=>p.price).sort(),[25000,45000,60000])
 await cajero('/login',{email:d.team[0].email,password},303)
 await cajero('/')
 const parcial=await cajero('/datos')
 assert(!parcial.admin&&!parcial.sales&&!parcial.totals&&!parcial.team&&!parcial.debts&&!parcial.expenses)
 await cajero('/expense',{amount:5},403)
 await jefe('/expense',{amount:20},403,'https://otro.invalid')
 const p=d.products.find(p=>p.name==='Mítica')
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
 const fiado={day,id:p.id,qty:2,payment:'Fiado',quoted:p.price,request:randomUUID(),name:'Sol'}
 await cajero('/sale',fiado);await cajero('/sale',fiado)
 await cajero('/sale',{...fiado,request:randomUUID()},400)
 await jefe('/expense',{amount:18000,day,category:'Personal',name:'Turno',request:randomUUID()})
 const final=await jefe('/datos')
 assert.equal(final.products.find(v=>v.id===p.id).stock,0)
 assert.equal(final.expenses[0].amount,18000)
 assert.equal(final.debts[0].amount,10000)
 assert.equal(final.totals[0].amount,total+10000)
 assert.equal(day,hora().slice(0,10))
 await jefe('/team',{nick:'luz',disable:1})
 await cajero('/datos',null,401)
 await jefe('/logout',{})
 await jefe('/datos',null,401)
})
