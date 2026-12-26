'use strict';
// La fecha de negocio es una fecha civil colombiana. Hacemos la aritmética en UTC
// para evitar que el huso horario o los cambios de horario del cliente la desplacen.
const D = (() => {
  const iso = dt => dt.toISOString().slice(0,10);
  const parse = day => new Date(day + 'T12:00:00Z');
  const shift = (day,n) => iso(new Date(+parse(day) + n*86400000));
  const serial = day => +parse(day) / 86400000;
  const days = (start,end) => Array.from({length:1+serial(end)-serial(start)},(_,i)=>shift(start,i));
  function bounds(day,period) {
    const dt=parse(day);
    let start=day,end=day;
    if (period==='week') {
      start=shift(day,-((dt.getUTCDay()+6)%7));
      end=shift(start,6);
    } else if(period==='month'){
      start=day.slice(0,8)+'01';
      dt.setUTCMonth(dt.getUTCMonth()+1,0);
      end=iso(dt);
    }
    return {start,end};
  }
  function get(totals,day) {
    return totals.get(day) || {day,amount:0,units:0,entries:0};
  }
  function sum(rows) {
    return rows.reduce((out,row)=>{
      out.amount+=row.amount;
      out.units+=row.units;
      out.entries+=row.entries;
      return out;
    },{amount:0,units:0,entries:0});
  }
  function periodInfo(data,period) {
    const {start,end}=bounds(data.day,period);
    const totals=new Map(data.totals.map(t=>[t.day,t]));
    const showEnd=data.today>=start && data.today<end ? data.today : end;
    const rows=days(start,end).filter(day=>day>=data.firstDay && (day<=showEnd || totals.has(day))).map(day=>get(totals,day));
    const total=sum(rows);
    return {start:start<data.firstDay?data.firstDay:start,end,rows,total,through:rows.length?rows[rows.length-1].day:showEnd};
  }
  function trend(data,n) {
    const totals=new Map(data.totals.map(t=>[t.day,t]));
    return days(shift(data.day,1-n),data.day).map(day=>{
      const prev=shift(day,-n);
      return {...get(totals,day),previous:get(totals,prev).amount,prev};
    });
  }
  function hourly(sales,corte='00:00') {
    const groups=Array.from({length:8},(_,i)=>({label:String(i*3).padStart(2,'0')+':00',amount:0}));
    const undated={label:'Sin hora',amount:0};
    for (const row of sales){
      const bucket=row.clock?groups[Math.floor(Number(row.clock.slice(0,2))/3)]:undated;
      bucket.amount+=row.price*row.qty;
    }
    // Mostrar las horas en el mismo orden en que transcurre la caja.
    const from=Number(corte.slice(0,2))/3;
    const ordered=groups.slice(from).concat(groups.slice(0,from));
    return undated.amount ? [...ordered,undated] : ordered;
  }
  function breakdown(sales) {
    const products=new Map();
    for(const row of sales){
      if(row.qty===0) continue;
      const product=products.get(row.product) || {name:row.name,units:0,amount:0};
      product.units+=row.qty;
      product.amount+=row.price*row.qty;
      products.set(row.product,product);
    }
    const top=Array.from(products.values()).sort((a,b)=>b.units-a.units);
    if (top.length>5) {
      const rest=top.splice(4);
      top.push({name:'Otros',units:rest.reduce((sum,p)=>sum+p.units,0),amount:rest.reduce((sum,p)=>sum+p.amount,0)});
    }
    return top;
  }
  return {iso,parse,shift,days,bounds,get,sum,periodInfo,trend,hourly,breakdown};
})();
if (typeof module!=='undefined') module.exports=D;
