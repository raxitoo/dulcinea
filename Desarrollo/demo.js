'use strict';
// Datos ficticios aislados en esta pestaña. Esta demostración nunca accede al servidor de caja.
const caja=(()=>{
  const store='dulcinea-demo-v4';
  const today=D.iso(new Date(Date.now()-5*3600000));
  const firstDay=D.shift(today,-89);
  const clock=()=>new Date(Date.now()-5*3600000).toISOString().slice(11,16);
  const catalog=[];
  function seed(){
    const products=catalog.map((r,i)=>({...r,id:i+1,version:0}));
    const sales=[];
    function sale(day, product, qty, clock) {
      const {id,name,price}=products[product];
      sales.push({payment:["Efectivo","Tarjeta","Nequi","PayPal","Llave Bre-B"][sales.length%5],day,product:id,price,name,qty,id:sales.length+1,clock});
    }
    const counts=[39,34,47,31,44,28,23,19,25,16,26,22,14,18,17,23,16,24,22,13,20,22,19,17,15,13,19,14,17,19];
    for (let i=89;i>=1;i--) {
      const n=counts[i]||14+(i*13)%12;
      for(let j=0;j<n;j++) {
        const t=480+Math.floor(j*670/n);
        sale(D.shift(today,-i),(7*j+i*3)%8,1+((j*5+3*i)%6),('0'+Math.floor(t/60)).slice(-2)+':'+String(t%60).padStart(2,'0'));
      }
    }
    const picks=[[0,7],[1,6],[2,4],[3,6],[0,4],[4,4],[1,3],[0,3],[2,6],[3,4],[1,4],[4,3],[0,5],[0,3],[1,4],[2,4],[3,3],[1,2],[0,4],[0,5],[2,4],[0,5],[1,3],[3,3],[4,2],[0,3],[2,3],[1,3],[0,4],[2,2],[1,3],[0,4]];
    picks.forEach(([p,q],i)=>{
      const t=480+Math.floor(i*666/picks.length);
      sale(today,p,q,String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'));
    });
    const debts=['Valentina R.','Diego M.','Laura G.','Daniela P.','Samuel T.'].map((name,i)=>({
      id:5-i,day:D.shift(today,-i*2),name,amount:[85000,45000,125000,79000,38000][i],paid:[15000,0,30000,79000,10000][i]
    }));
    const bowl=products.find(p=>p.name.startsWith('Pecera Mero Drama')),extra=products.find(p=>p.name==='Tajín · Pecera');
    return {today,admin:true,products,sales,debts,qr:{},shop:{active:true,wheel:true},
     expenses:[{id:1,day:today,label:'Turno de Ana',category:'Personal',amount:65000},{id:2,day:D.shift(today,-1),label:'Hielo',category:'Insumos',amount:25000}],
     orders:[{id:1,day:today,clock:'18:25',alias:'Sofi',pickup:'Mesa 3',payment:'Nequi',status:'Recibido',discount:0,prize:0,total:bowl.price+extra.price,preparations:[{name:bowl.name,qty:1,extras:['Tajín']}],
     lines:[bowl,extra].map(p=>({id:p.id,name:p.name,price:p.price,original:p.price,qty:1}))}]};
  }
  let data;
  try{data=JSON.parse(sessionStorage.getItem(store))}catch{}
  if(!data||data.today!==today)data=seed();
  const persist=()=>{try{sessionStorage.setItem(store,JSON.stringify(data))}catch{}};
  return {
    demo:true,
    read:async(day=today)=>{
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<firstDay||day>'9998-12-31'||!Number.isFinite(+D.parse(day))||D.shift(day,0)!==day) day=today;
      const {sales,debts,products,admin}=data;
      const byDay=new Map(),movement=[],lastOut={},tickets=new Set();
      for (const row of sales) {
        if(!row.qty)continue;
        movement.push({day:row.day,product:row.product,units:row.qty,amount:row.qty*row.price});
        if(row.day<=day&&(!lastOut[row.product]||lastOut[row.product]<row.day))lastOut[row.product]=row.day;
        const t=D.get(byDay,row.day);
        const ticket=row.ticket??row.id;
        if(!tickets.has(ticket)){tickets.add(ticket);t.entries++}
        t.units+=row.qty;t.amount+=row.qty*row.price;byDay.set(row.day,t);
      }
      return {day,today,firstDay,admin,qr:data.qr,shop:data.shop,orders:data.orders.filter(o=>admin?o.day===day||['Recibido','Preparando'].includes(o.status):['Recibido','Preparando'].includes(o.status)),products:products.slice().sort((a,b)=>a.name.localeCompare(b.name,'es')),
        ...(admin?{movement,lastOut,fieles:data.fieles||[],expenses:data.expenses,debts,sales:sales.filter(s=>s.day===day).reverse(),totals:[...byDay.values()]}:{})};
    },
    save:async (type,f)=>{
      const {sales,products,debts}=data;
      const product=products.find(p=>p.id===Number(f.id));
      const name=f.name?.trim();
      if('name' in f && !name)throw Error('Escribe un nombre.');
      if(!data.admin && !['sale','debt','manageOrder'].includes(type))throw Error('Solo administración.');
      if(type==='expense'){
        if(f.day>today||+f.amount<1)throw Error('Revisa fecha e importe.');
        if(!data.expenses.some(x=>x.request===f.request))data.expenses.unshift({id:Date.now(),category:f.category,day:f.day,amount:+f.amount,label:name,request:f.request});
      }else if(type==='voidExpense'){
        data.expenses=data.expenses.filter(x=>x.id!==+f.id);
      }else if(type==='paycode'){
        if(f.remove)delete data.qr[f.kind];else data.qr[f.kind]=f.image;
      }else if(type==='fiel'){
        const telefono=f.telefono.replace(/\D/g,'').replace(/^(3\d{9})$/,'57$1');
        data.fieles??=[];
        if(!/^[1-9]\d{7,14}$/.test(telefono))throw Error('Revisa el número.');
        if(data.fieles.some(x=>x.telefono===telefono))throw Error('Este número ya está registrado.');
        data.fieles.unshift({id:Date.now(),telefono,desde:today});
      }else if(type==='quitarFiel'){
        data.fieles=data.fieles.filter(p=>p.id!==+f.id);
      }else if(type==='shopSettings'){
        data.shop={vip:f.vip||'',active:f.active==='1',wheel:f.wheel==='1'};
      }else if(type==='manageOrder'){
        const order=data.orders.find(o=>o.id===+f.id);if(!order||!['Recibido','Preparando'].includes(order.status))throw Error('Pedido cerrado.');
        if(f.status==='Entregado'){
          if(!f.confirmed)throw Error('Confirma el cobro.');
          for(const l of order.lines){
            const p=products.find(p=>p.id===l.id);if(!p||p.price!==l.original||(!p.free&&p.stock<l.qty))throw Error('Revisa el pedido y las existencias.');
            if(!p.free)p.stock-=l.qty;p.version++;
            sales.push({id:sales.length+1,day:today,clock:clock(),product:p.id,name:p.name,qty:l.qty,price:l.price,weborder:order.id,payment:f.payment});
          }
          order.payment=f.payment;
        }
        order.status=f.status;
      }else if(type==='sale'){
        if(sales.some(s=>s.request===f.request))return;
        const cart=f.cart?JSON.parse(f.cart):[f],ticket=sales.length+1,stamp=f.day===today?clock():null;
        const used=new Map();
        let total=0;
        const rows=cart.map((line,i)=>{
          const p=products.find(p=>p.id===+line.id),qty=+line.qty;
          if(!p||p.price<=0||!Number.isSafeInteger(qty)||qty<1)throw Error('Revisa el producto y las unidades.');
          const extras=(f.cart?line.extras:JSON.parse(f.extras||'[]')).map(id=>products.find(e=>e.id===id));
          const price=extras.reduce((a,e)=>a+e.price,p.price);
          const label=p.name+extras.map(e=>' + '+e.name.split(' · ')[0]).join('');
          if(+line.quoted!==price)throw Error('Revisa los precios.');
          total+=price*qty;
          used.set(p,(used.get(p)||0)+qty);
          if(!p.free&&used.get(p)>p.stock)throw Error('Existencias insuficientes.');
          return {payment:f.payment,id:ticket+i,ticket,product:p.id,day:f.day,clock:stamp,name:label,qty,price,request:i?f.request+':'+i:f.request};
        });
        if(!total||total>1e9||(f.cart&&+f.total!==total))throw Error('Revisa el carrito.');
        for(const [p,n] of used){if(!p.free)p.stock-=n;p.version++}
        sales.push(...rows);
        if(f.payment==='Fiado')debts.unshift({id:debts.length+1,day:f.day,name,amount:total,paid:0,request:'sale:'+f.request});
      }else if(type==='debt'){
        if(!debts.some(s=>s.request===f.request))debts.unshift({id:debts.length+1,day:f.day,name,amount:+f.amount,paid:0,request:f.request});
      }else if(type==='product'){
        if(products.some(p=>p.id!==+f.id && p.name===name))throw Error('Ya existe un producto con ese nombre.');
        const record={name,category:f.category||'Oculto',cost:+f.cost,ref:+f.ref,free:+f.free,price:+f.price,stock:+f.free?0:+f.stock,pack:+f.pack};
        if(f.image)record.photo=f.image==='remove'?'':'data:image/jpeg;base64,'+f.image;
        if(product)Object.assign(product,record,{version:product.version+1});
        else products.push({id:products.length+1,...record,version:0});
      }else if(type==='correct'){
        const s=sales.find(s=>s.id===+f.id);
        const p=products.find(p=>p.id===s.product);
        if(!p.free&&p.stock+s.qty<+f.qty)throw Error('Existencias insuficientes.');
        const id=s.ticket??s.id;
        const total=sales.reduce((sum,l)=>(l.ticket??l.id)===id?sum+l.price*(l.id===s.id?+f.qty:l.qty):sum,0);
        if(total>1e9)throw Error('Divide la operación.');
        if(s.payment==='Fiado'){
          const d=debts.find(d=>d.request==='sale:'+sales.find(l=>l.id===id).request);
          if(d.paid>total)throw Error('Revisa los abonos.');
          d.amount=total;
        }
        if(!p.free)p.stock+=s.qty-Number(f.qty);p.version++;s.qty=+f.qty;
      }else if(type==='account'){
        if(debts.some(d=>d.id===+f.id&&d.request?.startsWith('sale:')&&d.amount!==+f.amount))throw Error('Corrige el importe en Ventas.');
        if(+f.paid>+f.amount)throw Error('El abono supera la deuda.');
        Object.assign(debts.find(d=>d.id===+f.id),{name,amount:+f.amount,paid:+f.paid});
      }
      persist();
    },
    switchRole:()=>{data.admin=!data.admin;persist()},
    reset:()=>{data=seed();persist()}
  };
})();
