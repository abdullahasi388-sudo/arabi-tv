// AL ARABI – بدون أي مكتبات. التشغيل: node server.js
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,DB=path.join(__dirname,'data.json');
const hash=(p,salt=crypto.randomBytes(16).toString('hex'))=>salt+':'+crypto.scryptSync(p,salt,32).toString('hex');
const check=(p,h)=>{const[s,x]=h.split(':');const y=crypto.scryptSync(p,s,32).toString('hex');return crypto.timingSafeEqual(Buffer.from(x),Buffer.from(y))};
let data;
try{data=JSON.parse(fs.readFileSync(DB,'utf8'))}catch(e){
 data={passHash:hash('alarabi123'),
  settings:{phone:'905356277053',addr_tr:'Şanlıurfa, Haliliye, Topçular Caddesi, Oto Yıkama Karşısı',addr_ar:'شانلي أورفا، هاليلية، شارع توبجولار، مقابل مغسلة السيارات',instagram:'',facebook:'',tiktok:''},
  products:[
   {id:1,name:'ONVO TV',brand:'ONVO',model:'ÖRNEK-1',size:55,price:0,cost:0,profit:0,smart:true,res:'4K UHD',stock:true,featured:true,desc:'Örnek ürün – gerçek bilgileri yönetim panelinden girin.',sample:true},
   {id:2,name:'REDLINE TV',brand:'REDLINE',model:'ÖRNEK-2',size:43,price:0,cost:0,profit:0,smart:true,res:'Full HD',stock:true,featured:true,desc:'Örnek ürün – gerçek bilgileri yönetim panelinden girin.',sample:true},
   {id:3,name:'RONAX TV',brand:'RONAX',model:'ÖRNEK-3',size:32,price:0,cost:0,profit:0,smart:false,res:'HD',stock:true,featured:false,desc:'Örnek ürün – gerçek bilgileri yönetim panelinden girin.',sample:true}]};
 save()}
function save(){fs.writeFileSync(DB+'.tmp',JSON.stringify(data,null,1));fs.renameSync(DB+'.tmp',DB)}
const tokens=new Map(),fails=new Map();
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))};
const body=req=>new Promise((ok,no)=>{let b='';req.on('data',c=>{b+=c;if(b.length>2e6){req.destroy();no()}});req.on('end',()=>{try{ok(JSON.parse(b||'{}'))}catch(e){no(e)}})});
const authed=req=>{const t=(req.headers.authorization||'').replace('Bearer ','');const e=tokens.get(t);return e&&e>Date.now()};
const str=(v,n=500)=>String(v??'').slice(0,n);
const link=v=>{v=str(v,300).trim();return v&&!/^https?:\/\//i.test(v)?'https://'+v:v};
const pages={'/':'index.html','/index.html':'index.html','/admin.html':'admin.html','/admin':'admin.html'};
http.createServer(async(req,res)=>{
 const u=req.url.split('?')[0];
 try{
  if(u==='/api/data'&&req.method==='GET'){
   return send(res,200,{settings:data.settings,products:data.products.map(({cost,profit,...p})=>p)}) // سعر الشراء والربح سري
  }
  if(u==='/api/login'&&req.method==='POST'){
   const ip=req.socket.remoteAddress,f=fails.get(ip)||{n:0,t:0};
   if(f.n>=5&&Date.now()-f.t<6e5)return send(res,429,{error:'محاولات كثيرة، انتظر 10 دقائق'});
   const b=await body(req);
   if(check(str(b.pass,100),data.passHash)){fails.delete(ip);const t=crypto.randomBytes(24).toString('hex');tokens.set(t,Date.now()+12*36e5);return send(res,200,{token:t})}
   fails.set(ip,{n:f.n+1,t:Date.now()});return send(res,401,{error:'كلمة المرور غير صحيحة'});
  }
  if(u==='/api/admin/data'){
   if(!authed(req))return send(res,401,{error:'unauthorized'});
   if(req.method==='GET')return send(res,200,{settings:data.settings,products:data.products});
   if(req.method==='PUT'){
    const b=await body(req);
    if(!Array.isArray(b.products))return send(res,400,{error:'bad data'});
    data.products=b.products.slice(0,2000).map(p=>({id:+p.id,name:str(p.name,120),brand:['ONVO','REDLINE','RONAX'].includes(p.brand)?p.brand:'ONVO',model:str(p.model,80),size:[32,43,50,55,65].includes(+p.size)?+p.size:55,cost:Math.max(0,+p.cost||0),profit:+p.profit||0,price:Math.max(0,+p.price||0),smart:!!p.smart,res:str(p.res,40),stock:!!p.stock,featured:!!p.featured,desc:str(p.desc,2000),sample:!!p.sample}));
    const s=b.settings||{};
    data.settings={phone:str(s.phone,20).replace(/\D/g,'')||data.settings.phone,addr_tr:str(s.addr_tr,300),addr_ar:str(s.addr_ar,300),instagram:link(s.instagram),facebook:link(s.facebook),tiktok:link(s.tiktok)};
    if(b.newPass&&String(b.newPass).length>=6)data.passHash=hash(String(b.newPass));
    save();return send(res,200,{ok:true,settings:data.settings});
   }
  }
  if(pages[u]&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,pages[u])));
  }
  send(res,404,{error:'not found'});
 }catch(e){send(res,400,{error:'bad request'})}
}).listen(PORT,'0.0.0.0',()=>console.log('AL ARABI يعمل على: http://localhost:'+PORT+'   (الإدارة: /admin.html)'));
