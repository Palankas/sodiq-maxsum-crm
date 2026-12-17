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
 const n=String(name??'').trim().toLowerCase().replace(/^vp dentin$/,'vp dent');
 const row=list.find(x=>x.kind===r.kind&&x.name.toLowerCase()===n);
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
 if(path==='/api/staff/catalog'){
 const list=structuredClone(catalog40(s));
 if(get)return json({ok:true,version:current.version,items:list.filter(x=>admin||x.active)});
 if(!admin)return deny();
 const item=list.find(x=>x.id===b.id),name=String(b.name||'').trim();
 if((b.id&&!item)||!catalogKinds.includes(b.kind)||item&&item.kind!==b.kind||!name||name.length>80||/[,;\x00-\x1f<>]/.test(name)||['__proto__','constructor','prototype','vp dentin'].includes(name.toLowerCase())||!Number.isSafeInteger(b.price)||b.price<0||b.price>1e11||typeof b.active!=='boolean')return fail();
 if(list.some(x=>x!==item&&x.kind===b.kind&&x.name.toLowerCase()===name.toLowerCase()))return fail('Bu reja bo‘limda mavjud.');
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
 const out=admin||doc?{...c,log:c.log.filter(e=>admin||e.key===u.staff_key)}:{status:c.status,recall:c.recall};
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
 case 'recall':
 if(b.date!==''&&!validFinancialDate(b.date))return fail();
 c.recall=b.date;label='Nazorat sanasi';break;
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
