const catalogKinds=['Terapiya','Xirurgiya','Ortopediya','Implantatsiya'];
const default40=Object.entries({...procedurePrice,Ortopediya:orthoPrice,Implantatsiya:Object.fromEntries(['Osstem','MegaGen','DIO','Dentium','Straumann','Neobiotech'].map(n=>[n,2400000]))}).flatMap(([kind,prices])=>Object.entries(prices).map(([name,price],i)=>({id:kind+i,kind,name,price,active:true})));
function catalog40(s){return s.extra40?.catalog??default40}
function aux40(s){return s.extra40??={cards:[]}}
function card40(s,id){
 const cards=aux40(s).cards;
 let c=cards.find(x=>x.id===id);
 if(!c){c={id,status:'Faol',plans:[],files:[],log:[]};cards.push(c)}
 return c;
}
function event40(s,id,u,action){
 const log=card40(s,id).log;
 log.unshift({at:new Date().toISOString(),by:u.username,key:u.staff_key,action});
 log.splice(300);
}
function changes40(prev,next,u){
 for(const [key,type] of [['patients','Karta'],['records','Davolash'],['bookings','Qabul']]){
 const old=new Map(prev[key].map(r=>[r.id,r]));
 for(const r of next[key]){
 const before=old.get(r.id);old.delete(r.id);
 if(JSON.stringify(before)===JSON.stringify(r))continue;
 const label=before&&JSON.stringify(before.payments)!==JSON.stringify(r.payments)?'To‘lov':type;
 event40(next,r.patient||r.id,u,label+(before?' yangilandi':' qo‘shildi'));
 }
 for(const r of old.values())event40(next,r.patient||r.id,u,type+' o‘chirildi');
 }
}
function quote40(r,list){
 const price=(name,optional=false)=>{
 const n=priceKey431(String(name??'').trim().toLowerCase().replace(/^vp dentin$/,'vp dent'));
 const row=list.find(x=>x.kind===r.kind&&priceKey431(x.name.toLowerCase())===n);
 if(row?.active)return row.price;
 if(!row&&optional)return 0;
 throw Error('plan');
 };
 const teeth=selectedTeeth(r);
 if(r.kind==='Implantatsiya')return teeth.length*price(r.brand);
 if(r.kind==='Ortopediya')return Object.values(r.constructions||{}).reduce((a,v)=>a+price(v),0);
 const total=plan=>[...new Set(String(plan||'').toLowerCase().split(/[,;\n]/).map(x=>x.trim().replace(/^vp dentin$/,'vp dent')))].reduce((a,x)=>a+price(x,true),0);
 return r.toothDetails?teeth.reduce((a,t)=>a+total(r.toothDetails[t]?.plan),0):total(r.plan);
}
async function api40(request,env,u,path){
 const current=await readClinic(env),s=current.state;
 const get=request.method==='GET',admin=u.role==='admin',doc=u.role==='doctor';
 const fail=(message='Ma’lumotni tekshiring.',status=400)=>json({ok:false,message},status);
 const deny=()=>fail('Ruxsat yo‘q.',403);
 if(!get&&(request.method!=='POST'||!originOk(request)))return deny();
 const b=get?Object.fromEntries(new URL(request.url).searchParams):await request.json().catch(()=>null);
 if(!b)return fail();
 if(!get&&b.version!==current.version)return fail('Ma’lumot yangilangan. Qayta yuklang.',409);
 const str=(x,max)=>typeof x==='string'&&x.length<=max;
 let attachment=null;
 if(path==='/api/staff/desk'){
   const x=aux40(s);
   const lab=x.lab43??=[],stock=x.stock43??=[];
   const technician=u.role==='technician';
   const work=id=>s.records.find(r=>r.id===id&&r.kind==='Ortopediya'&&(admin||doc&&r.doctor===u.staff_key&&r.doctorSource!=='legacy-random'||technician&&lab.some(j=>j.id===id&&j.patient===r.patient&&j.techKey===u.staff_key&&['Texnikda','Tayyor','Qabul qilindi'].includes(j.stage))));
   const stages=['Qolip olindi','Texnikda','Tayyor'];
   const normalize=j=>({...j,stage:({Yangi:stages[0],Sinovda:stages[1],Topshirildi:stages[2]})[j.stage]||j.stage});
   if(get){
     const techs=admin||doc?(await env.DB.prepare("SELECT username,COALESCE(staff_key,username) AS staff_key FROM staff_users WHERE role='technician' ORDER BY username").all()).results:[];
     return json({ok:true,version:current.version,techs,lab:lab.filter(a=>work(a.id)).map(normalize),stock:admin?stock:[],remind:admin&&!!x.remind43,lead:admin?x.lead432||60:null,backup:admin?env.SM_BACKUP_DATE:null,manual:admin&&!!env.SM_MANUAL});
   }
   if(b.op==='backup'||b.op==='recent'){
     if(!admin)return deny();
     if(!env.SM_MANUAL)return fail();
     try{
       if(b.op==='backup'&&!await env.SM_MANUAL())return fail('Zaxira olinmadi. Keyinroq qayta urining.',409);
       return json({ok:true,history:env.SM_RECENT()});
     }catch{return fail('Zaxira olinmadi. Diskni tekshiring.',500)}
   }
   if(technician&&b.op!=='ready')return deny();
   const day=new Date(Date.now()+18000000).toISOString().slice(0,10);
   if(b.op==='ready'){
     if(!technician||!work(b.id))return deny();
     const j=lab.find(a=>a.id===b.id&&a.techKey===u.staff_key);
     if(!j||j.stage!=='Texnikda')return deny();
     const ready=b.ready||day;
     if(!validFinancialDate(ready)||ready<j.sent||ready>day)return fail('Tayyor bo‘lgan sanani tekshiring.');
     j.ready=ready;j.stage='Tayyor';j.completedBy=u.staff_key;
     event40(s,j.patient,u,'Laboratoriya · Tayyor');
   }else if(b.op==='receive'){
     const record=work(b.id);
     if(!record||(!admin&&!doc))return deny();
     const job=lab.find(j=>j.id===record.id&&j.patient===record.patient);
     if(!job||normalize(job).stage!=='Tayyor')return deny();
     if(job.ready&&job.ready>day)return fail('Tayyor bo‘lgan sanani tekshiring.');
     job.stage='Qabul qilindi';
     job.received=day;
     job.receivedBy=u.staff_key;
     job.receiver=u.username;
     event40(s,job.patient,u,'Laboratoriya · Qabul qilindi · '+record.tooth);
   }else if(b.op==='lab'){
     const r=work(b.id);if(!r||!admin&&!doc||!stages.slice(0,2).includes(b.stage))return deny();
     const i=lab.findIndex(v=>v.id===r.id),old=lab[i];
     if(old&&['Tayyor','Qabul qilindi'].includes(normalize(old).stage))return deny();
     const impression=b.impression||r.impression||r.date;
     if(!validFinancialDate(impression)||impression>day||(b.due&&!validFinancialDate(b.due)))return fail('Qolip sanasi yoki muddatni tekshiring.');
     const entry={id:r.id,patient:r.patient,stage:b.stage,impression,due:b.due||'',tech:'',techKey:'',sent:'',ready:''};
     if(b.stage==='Texnikda'){
       const tech=await env.DB.prepare("SELECT username FROM staff_users WHERE COALESCE(staff_key,username)=? AND role='technician'").bind(String(b.techKey||'')).first();
       if(!tech)return fail('Xodimlar ro‘yxatidan texnikni tanlang.');
       const sent=b.sent||day;
       if(!validFinancialDate(sent)||sent<impression||sent>day)return fail('Texnikka berilgan sanani tekshiring.');
       Object.assign(entry,{techKey:b.techKey,tech:tech.username,sent});
     }
     if(i<0)lab.push(entry);else lab[i]=entry;
     r.impression=impression;
     event40(s,r.patient,u,'Laboratoriya · '+b.stage);
   }else if(b.op==='stock'){
     if(!admin)return deny();
     if(!Number.isSafeInteger(b.delta)||Math.abs(b.delta)>10000000)return fail();
     let row=stock.find(v=>v.id===b.id);
     if(!row){
       if(b.id||!str(b.name,100)||!b.name.trim()||!str(b.unit,24)||!b.unit.trim()||!Number.isSafeInteger(b.min)||b.min<0||stock.some(v=>v.name.toLowerCase()===b.name.trim().toLowerCase()))return fail('Mahsulot nomi va qiymatlarini tekshiring.');
       row={id:crypto.randomUUID(),name:b.name.trim(),unit:b.unit.trim(),min:b.min,count:0,log:[]};stock.push(row);
     }
     if(row.count+b.delta<0||!Number.isSafeInteger(row.count+b.delta))return fail('Omborda yetarli miqdor yo‘q.');
     row.count+=b.delta;row.log.unshift({at:Date.now(),by:u.username,delta:b.delta});row.log.splice(100);
   }else if(b.op==='remind'&&admin&&typeof b.enabled==='boolean'){
     if(b.lead!==undefined&&![30,60,120,1440].includes(b.lead))return fail();
     x.remind43=b.enabled;x.lead432=b.lead??x.lead432??60;
   }
   else if(b.op==='queue'){
     const a=s.bookings.find(v=>v.id===b.id);if(!a||doc&&a.doctor!==u.staff_key)return deny();
     if(!['Rejada','Kutmoqda','Qabulda','Yakunlandi','Kelmadi'].includes(b.stage)||(!admin&&!doc&&!['Rejada','Kutmoqda'].includes(b.stage)))return deny();
     if(!admin&&!doc&&a.status&&!['Rejada','Kutmoqda'].includes(a.status))return deny();
     a.status=b.stage;s.attendance=s.attendance.filter(v=>v.booking!==a.id);
     if(b.stage==='Kelmadi')s.attendance.push({booking:a.id,patient:a.patient,date:a.date});
   }else return deny();
 }else
 if(path==='/api/staff/rx'){
   if(!admin&&!doc)return deny();
   const extra=aux40(s),templates=extra.rxTemplates||{drugs:[],advice:[]};
   function pairs(rows,max,optional=false){
     if(!Array.isArray(rows)||rows.length>max)return null;
     const clean=[];
     for(const row of rows){
       if(!str(row?.name,120)||!row.name.trim()||!str(row.text,2000)||(!optional&&!row.text.trim()))return null;
       clean.push({name:row.name.trim(),text:row.text.trim()});
     }
     return clean;
   }
   if(b.op==='templates'){
     if(!admin)return deny();
     if(get)return json({ok:true,version:current.version,templates});
     const drugs=pairs(b.drugs,150,true),advice=pairs(b.advice,150);
     if(!drugs||!advice)return fail('Shablon maydonlarini tekshiring.');
     extra.rxTemplates={drugs,advice};
   }else{
     const visit=s.records.find(x=>x.id===b.id&&x.patient===b.patient);
     const patient=s.patients.find(x=>x.id===b.patient);
     if(!visit||!patient||doc&&(visit.doctor!==u.staff_key||visit.doctorSource==='legacy-random'||!doctorPatientIds(s,u.staff_key,env.SM_SHARED).has(b.patient)))return deny();
     const docs=extra.rxDocuments??=[];
     const idx=docs.findIndex(x=>x.patient===b.patient&&x.id===b.id);
     if(get)return json({ok:true,version:current.version,templates,document:docs[idx]||null});
     const drugs=pairs(b.drugs,30);
     if(!drugs||!str(b.advice,6000)||(!drugs.length&&!b.advice.trim()))return fail('Tavsiyani yoki dori nomi va qo‘llash tartibini yozing.');
     const entry={id:visit.id,patient:visit.patient,drugs,advice:b.advice.trim(),by:u.staff_key,issued:new Date(Date.now()+5*3600000).toISOString().slice(0,10)};
     if(idx<0)docs.push(entry);else docs[idx]=entry;
     event40(s,visit.patient,u,idx<0?'Tavsiya va retsept saqlandi':'Tavsiya va retsept yangilandi');
   }
 }else
 if(path==='/api/staff/catalog'){
 const list=structuredClone(catalog40(s));
 if(get)return json({ok:true,version:current.version,items:list.filter(x=>admin||x.active)});
 if(!admin)return deny();
 const item=list.find(x=>x.id===b.id),name=String(b.name||'').trim();
 if((b.id&&!item)||!catalogKinds.includes(b.kind)||item&&item.kind!==b.kind||!name||name.length>80||/[,;\x00-\x1f<>]/.test(name)||['__proto__','constructor','prototype','vp dentin'].includes(name.toLowerCase())||!Number.isSafeInteger(b.price)||b.price<0||b.price>1e11||typeof b.active!=='boolean')return fail();
 if(list.some(x=>x!==item&&x.kind===b.kind&&priceKey431(x.name.toLowerCase())===name.toLowerCase()))return fail('Bu reja bo‘limda mavjud.');
 if(item)Object.assign(item,{name,price:b.price,active:b.active});
 else list.push({id:crypto.randomUUID(),name,kind:b.kind,price:b.price,active:b.active});
 aux40(s).catalog=list;
 }else{
 if(!s.patients.some(p=>p.id===b.patient)||doc&&!doctorPatientIds(s,u.staff_key,env.SM_SHARED).has(b.patient))return deny();
 const c=card40(s,b.patient);
 if(get){
 if(b.file){
 if(!(admin||doc)||!c.files.some(x=>x.id===b.file))return deny();
 return json({ok:true,data:env.SM_CONFIG.read('file40:'+b.file)});
 }
 const out=admin||doc?{...c,log:c.log.filter(e=>admin||e.key===u.staff_key)}:{status:c.status};
 return json({ok:true,version:current.version,card:out});
 }
 if(!(admin||doc))return deny();
 let label;
 switch(b.op){
 case 'medical':
 for(const k of ['allergy','conditions','medications'])if(!str(b[k],2000))return fail();
 for(const k of ['allergy','conditions','medications'])c[k]=b[k].trim();
 label='Anamnez';break;
 case 'status':
 if(!['Faol','Davolanmoqda','Yakunlangan','Arxiv'].includes(b.status))return fail();
 c.status=b.status;label='Holat · '+b.status;break;
 case 'plan':{
 const x=catalog40(s).find(x=>x.active&&x.id===b.item);
 if(!x||!/^([1-4][1-8])$/.test(b.tooth))return fail();
 c.plans.push({id:crypto.randomUUID(),tooth:b.tooth,kind:x.kind,name:x.name,price:x.price,done:false});label='Reja qo‘shildi';break;}
 case 'done':{
 const x=c.plans.find(x=>x.id===b.id);if(!x)return fail();
 x.done=!x.done;label=x.done?'Reja bajarildi':'Reja qayta ochildi';break;}
 case 'file':{
 if(!['Oldin','Keyin','Rentgen','Shartnoma','Rozilik','Hujjat'].includes(b.type)||!validFinancialDate(b.date)||!/^([1-4][1-8])?$/.test(b.tooth)||!str(b.data,7000000))return fail();
 const match=/^data:(image\/jpeg|image\/png|application\/pdf);base64,([A-Za-z0-9+/]+=*)$/.exec(b.data);
 if(!match||!match[2].startsWith({'image/jpeg':'/9j/','image/png':'iVBORw0KGgo','application/pdf':'JVBERi0'}[match[1]])||(['Oldin','Keyin'].includes(b.type)&&match[1]==='application/pdf'))return fail('JPEG, PNG yoki PDF tanlang.');
 const id=crypto.randomUUID();
 c.files.unshift({id,type:b.type,date:b.date,tooth:b.tooth,mime:match[1]});
 attachment=env.DB.prepare('INSERT INTO sm_settings(name,value) SELECT ?,? WHERE EXISTS(SELECT 1 FROM clinic_state_head WHERE version=?)');
 attachment={stmt:attachment,key:'file40:'+id,data:JSON.stringify(b.data)};
 label=b.type+' · fayl qo‘shildi';break;}
 default:return fail();
 }
 event40(s,c.id,u,label);
 }
 const out=await writeClinic(env,current,s,attachment);
 return out.version?json({ok:true,version:out.version}):fail(out.error,out.status);
}
