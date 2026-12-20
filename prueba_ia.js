'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const a=vm.runInNewContext(fs.readFileSync('app/assets/dulce.js','utf8')+';Dulce;',{}),day='2026-12-19';
const products=JSON.parse(fs.readFileSync('app/catalogo.json')).map((x,i)=>({...x,id:i+1,available:true}));
const d={products,day,today:day,admin:true,orders:[{id:4,total:25000,status:'Recibido'}],shop:{active:true,wheel:true},
debts:[{amount:23500,paid:10000}],expenses:[{day,amount:98100,category:'Personal'}],
totals:[{day,amount:31000,units:4},{day:'2026-12-01',amount:4000,units:1},{day:'2026-12-14',amount:7000,units:1}],
movement:[{day,units:4,product:1},{day,units:2,product:2}]};
const ask=(role,q,remote={})=>a.respond(q,{role,d,totals:{n:1,amount:32000,rebate:0}},remote);
const checks=[
 ['cliente','Somos 5 con $50.000',/Mero Drama.*45.000/,'details'],
 ['cliente','Quiero gastar 26 mil para 3 amigos',/Dulce y Nea/,'details'],
 ['cliente','¿Qué granizados hay?',/Bombombum.*13.000/,'tab'],
 ['cliente','¿Cómo uso la ruleta?',/15 %/,'wheel'],
 ['cliente','¿Cómo va mi pedido?',/Recibido/,'status'],
 ['cliente','Total de mi carrito',/32.000/,'cart'],
 ['cliente','¿Cuánto cuesta el agua?',/2.000/,'tab'],
 ['cliente','¿Qué adicionales tienen para peceras?',/5.000/,'tab'],
 ['personal','¿Cómo registro un fiado?',/Fiado/,'sale'],
 ['personal','Precio de Mero Drama',/45.000/,'sale'],
 ['personal','¿Cómo cobro por Nequi?',/Nequi/,'sale'],
 ['personal','¿Qué pedidos hay?',/Recibido/,'pedidos'],
 ['admin','Ventas de la semana',/38.000/,'informes'],
 ['admin','¿Cuánto vendimos este mes?',/42.000/,'informes'],
 ['admin','¿Qué se vende más este mes?',/Mítica Original · 4/,'informes'],
 ['admin','¿Qué se vende menos hoy?',/Águila · 2/,'informes'],
 ['admin','Gastos de hoy',/98.100/,'gastos'],
 ['admin','¿Cuánto me deben?',/13.500/,'cartera'],
 ['admin','¿Qué hace falta reponer?',/mínimo/,'inventario']
];
for(const [r,q,reg,action] of checks){const t=ask(r,q);assert.match(t.text,reg,q+' => '+t.text);assert.equal(t.action,action,q)}
for(const r of ['cliente','personal'])for(const intent of ['ventas','gastos','cartera','reponer','top']){
 const t=ask(r,'Ventas del día',{engine:'bedrock',intent,period:'day'});assert.match(t.text,/privada/);assert.equal(t.action,'')
}
d.shop.wheel=false;assert.equal(ask('cliente','ruleta').action,'tab');
console.log('IA local · 19 consultas de los 3 perfiles, 10 restricciones y ruleta en pausa OK.');
