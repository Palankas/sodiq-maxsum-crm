const enc=new TextEncoder();
const hex=a=>Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async v=>hex(await crypto.subtle.digest('SHA-256',enc.encode(v)));
async function passwordHash(password,salt){
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256));
}
const roles=['admin','registrar','doctor','technician'];
const platform=request=>request.headers.get('oai-authenticated-user-id');
const originOk=request=>request.headers.get('Origin')===new URL(request.url).origin;
const sessionToken=request=>request.headers.get('Cookie')?.match(/(?:^|;\s*)sm_staff=([a-f0-9]{64})(?:;|$)/)?.[1];
async function staffSession(request,env){
 const token=sessionToken(request),user=platform(request);
 if(!token||!user)return null;
 return env.DB.prepare('SELECT u.username,u.role,COALESCE(u.staff_key,u.username) AS staff_key FROM staff_sessions s JOIN staff_users u ON u.username=s.username WHERE s.token_hash=? AND s.platform_id=? AND s.expires>?').bind(await digest(token),user,Date.now()).first();
}
function cookie(token,age){return 'sm_staff='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age}
function withCookie(body,value){return Response.json(body,{headers:{'Set-Cookie':value,'Cache-Control':'no-store'}})}
async function staffLogin(request,env){
 const pid=platform(request);if(!pid||!originOk(request))return json({ok:false,message:'Kirish ruxsat etilmagan.'},403);
 const now=Date.now();
 const attemptKey=env.SM_CONFIG ? pid+':'+request.headers.get('x-sm-login-source') : pid;
 await env.DB.prepare('INSERT INTO staff_attempts(platform_id,count,until_ms) VALUES(?,1,?) ON CONFLICT(platform_id) DO UPDATE SET count=CASE WHEN until_ms<=? THEN 1 ELSE count+1 END,until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END').bind(attemptKey,now+600000,now,now).run();
 const attempt=await env.DB.prepare('SELECT count FROM staff_attempts WHERE platform_id=?').bind(attemptKey).first();
 if(attempt.count>10)return json({ok:false,message:'Juda ko‘p urinish. 10 daqiqadan keyin qayta urinib ko‘ring.'},429);
 let body;try{body=await request.json()}catch{return json({ok:false},400)}
 const username=String(body.username||'').trim().toLowerCase(),password=String(body.password||'');
 if(password.length>128)return json({ok:false,message:'Login yoki parol noto‘g‘ri.'},401);
 let user=await env.DB.prepare('SELECT * FROM staff_users WHERE username=?').bind(username).first();
 if(!user&&username==='admin'&&env.STAFF_BOOTSTRAP_HASH&&!(await env.DB.prepare('SELECT username FROM staff_users LIMIT 1').first())){
   const [salt,hash]=env.STAFF_BOOTSTRAP_HASH.split(':');
   if(await passwordHash(password,salt)===hash){
     await env.DB.prepare("INSERT OR IGNORE INTO staff_users(username,role,salt,password_hash,staff_key) VALUES('admin','admin',?,?,'admin')").bind(salt,hash).run();
     user=await env.DB.prepare("SELECT * FROM staff_users WHERE username='admin'").first();
   }
 }
 if(!user||await passwordHash(password,user.salt)!==user.password_hash)return json({ok:false,message:'Login yoki parol noto‘g‘ri.'},401);
 const token=random(),expires=now+8*3600000;
 await env.DB.batch([env.DB.prepare('DELETE FROM staff_attempts WHERE platform_id=?').bind(attemptKey),env.DB.prepare('DELETE FROM staff_sessions WHERE expires<=?').bind(now),env.DB.prepare('INSERT INTO staff_sessions VALUES(?,?,?,?)').bind(await digest(token),user.username,pid,expires)]);
 return withCookie({ok:true,username:user.username,role:user.role,staff_key:user.staff_key||user.username},cookie(token,28800));
}
async function staffAccounts(request,env,user){
 if(user.role!=='admin')return json({ok:false,message:'Faqat administrator.'},403);
 if(request.method==='GET'){const {results}=await env.DB.prepare('SELECT username,role,COALESCE(staff_key,username) AS staff_key FROM staff_users ORDER BY username').all();return json({ok:true,users:results});}
 if(request.method!=='POST'||!originOk(request))return json({ok:false},405);
 let b;try{b=await request.json()}catch{return json({ok:false},400)}
 const username=String(b.username||'').trim().toLowerCase(), password=String(b.password||''),role=b.role,original=String(b.originalUsername||'').trim().toLowerCase();
 if(!/^[a-z0-9_.-]{3,40}$/.test(username)||(!original&&password.length<12)||(password&&password.length<12)||password.length>128||!roles.includes(role)||(username==='admin'&&role!=='admin'))return json({ok:false,message:'Login 3–40 belgi (lotin harfi/raqam), yangi parol kamida 12 belgi bo‘lsin.'},400);
 const old=original?await env.DB.prepare('SELECT * FROM staff_users WHERE username=?').bind(original).first():null;
 if(original&&!old)return json({ok:false,message:'Xodim topilmadi.'},404);
 if(old&&old.username===user.username&&role!=='admin')return json({ok:false,message:'O‘z admin huquqingizni olib tashlay olmaysiz.'},400);
 const collision=await env.DB.prepare('SELECT username FROM staff_users WHERE username=?').bind(username).first();
 if(collision&&(!old||collision.username!==old.username))return json({ok:false,message:'Bu login band.'},409);
 // The permanent staff key never changes on login rename, so all past
 // appointment, patient and treatment ownership remains intact.
 const staffKey=old?(old.staff_key||old.username):username;
 if(!old&&await env.DB.prepare('SELECT username FROM staff_users WHERE staff_key=?').bind(staffKey).first())return json({ok:false,message:'Bu eski xodim identifikatori, boshqa login tanlang.'},409);
 const salt=password?random():old.salt,hash=password?await passwordHash(password,salt):old.password_hash;
 try{
   if(old){
     await env.DB.batch([env.DB.prepare('UPDATE staff_users SET username=?,role=?,salt=?,password_hash=?,staff_key=? WHERE username=?').bind(username,role,salt,hash,staffKey,old.username),env.DB.prepare('DELETE FROM staff_sessions WHERE username=?').bind(old.username)]);
   }else await env.DB.prepare('INSERT INTO staff_users(username,role,salt,password_hash,staff_key) VALUES(?,?,?,?,?)').bind(username,role,salt,hash,staffKey).run();
 }catch{return json({ok:false,message:'Xodimni saqlab bo‘lmadi. Login band bo‘lishi mumkin.'},409);}
 return json({ok:true,relogin:!!old&&old.username===user.username});
}
const emptyClinic=()=>({patients:[],bookings:[],records:[],expenses:[],attendance:[],lastPatientNumber:0});
async function readClinic(env){
 const head=await env.DB.prepare('SELECT version FROM clinic_state_head WHERE id=1').first();
 if(!head)return {version:null,state:emptyClinic()};
 const {results}=await env.DB.prepare('SELECT content FROM clinic_state_chunks WHERE version=? ORDER BY part').bind(head.version).all();
 if(!results.length){const newer=await env.DB.prepare('SELECT version FROM clinic_state_head WHERE id=1').first();if(newer?.version!==head.version)return readClinic(env);throw new Error('missing clinic state');}
 return {version:head.version,state:JSON.parse(results.map(x=>x.content).join(''))};
}
const patientFields=['id','patientNumber','name','year','phone','passport','address','photo','date','telegramRequestId','registeredDoctor'];
const clinicalFields=['cost','doctor','doctorSource','id','patient','kind','date','tooth','toothDetails','complaint','plan','brand','impression','note','work','bridges','constructions','implantSizes','shade','lab','technical','photos','fitted'];
const financialFields=['id','patient','kind','date','doctor','doctorSource','cost','paid','paymentDate','payments'];
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]));
function doctorPatientIds(s,username,shared){
 const ids=new Set(s.patients.filter(p=>p.registeredDoctor===username).map(p=>p.id));
 for(const r of s.records)if(r.doctor===username&&r.doctorSource!=='legacy-random')ids.add(r.patient);
 for(const b of s.bookings)if(b.doctor===username)ids.add(b.patient);
 return ids;
}
function paymentStatus(r){const price=Math.max(0,Number(r.cost)||0),paid=(Number(r.paid)||0)+(r.payments||[]).reduce((sum,p)=>sum+(Number(p.amount)||0)+(Number(p.discount)||0),0);return price===0&&paid===0?'free':paid>=price?'paid':paid>0?'partial':'unpaid';}
function roleView(s,role,username,shared){
 const view=basicView(s,role,username,shared);
 return view;
}
function basicView(s,role,username,shared){
 if(role==='admin'){const {extra40,...view}=s;return view;}
 const doctor=role==='doctor', own=doctor?doctorPatientIds(s,username,shared):null;
 const bookings=doctor?s.bookings.filter(b=>b.doctor===username):s.bookings;
 const bookingIds=new Set(bookings.map(b=>b.id));
 return {patients:s.patients.filter(p=>!doctor||own.has(p.id)).map(p=>pick(p,patientFields)),bookings,records:doctor?s.records.filter(r=>r.doctor===username&&own.has(r.patient)&&r.doctorSource!=='legacy-random').map(r=>({...pick(r,clinicalFields),paymentStatus:paymentStatus(r)})):s.records.map(r=>pick(r,financialFields)),expenses:role==='registrar'?s.expenses:[],attendance:doctor?s.attendance.filter(a=>bookingIds.has(a.booking)):[],lastPatientNumber:Math.max(s.lastPatientNumber||0,...s.patients.map(p=>Number(p.patientNumber)||0))};
}
function validState(s){return s&&['patients','bookings','records','expenses','attendance'].every(k=>Array.isArray(s[k])&&s[k].length<=10000&&s[k].every(x=>x&&typeof x==='object'&&!Array.isArray(x)));}
function normalizeClinic(s){for(const k of ['patients','bookings','records','expenses','attendance'])s[k]??=[];for(const k of ['patients','bookings','records','expenses'])for(const x of s[k])x.id??=crypto.randomUUID();return s;}
const orthoPrice={'metallokeramika':600000,'fulsirkon':1200000,'sirkon naneseniya':1200000,'shtampovka titan':200000,'shtampovka supergold':250000,'litoy titan':250000,'litoy supergold':300000,'oltin':1500000,'vremenniy pmma':100000,'vremenniy trantemp':100000};
const procedurePrice={Terapiya:{'kp tiedent':150000,'kp kalsiy':50000,ottok:100000,'vp dent':0,'pp sits':150000,'pp kompozit':200000},Xirurgiya:{udaleniya:150000,'slojniy udaleniya':200000,'milk rezeksiyasi':200000,'perikaronarit kyuretaj':100000,'detskiy udaleniya':100000}};
function procedureCost(kind,plan){
 return [...new Set(String(plan||'').toLowerCase().split(/[,;\n]/).map(s=>s.trim().replace(/^vp dentin$/,'vp dent')))].reduce((a,v)=>a+(Object.hasOwn(procedurePrice[kind]||{},v)?procedurePrice[kind][v]:0),0);
}
function selectedTeeth(r){return [...new Set(String(r.tooth||'').split(/\s+/).filter(t=>/^[1-4][1-8]$/.test(t)))];}
function validToothDetails(r){
 if(!['Terapiya','Xirurgiya'].includes(r.kind))return true;
 const teeth=selectedTeeth(r), details=r.toothDetails;
 return teeth.length>0&&details&&typeof details==='object'&&!Array.isArray(details)&&Object.keys(details).length===teeth.length&&teeth.every(t=>Object.hasOwn(details,t)&&details[t]&&typeof details[t].complaint==='string'&&details[t].complaint.length<=4000&&typeof details[t].plan==='string'&&details[t].plan.length<=4000);
}
function clinicalCost(r){
 if(r.kind==='Implantatsiya')return selectedTeeth(r).length*2400000;
 if(r.kind==='Ortopediya')return Object.values(r.constructions||{}).reduce((a,v)=>a+(orthoPrice[v]||0),0);
 if(r.toothDetails)return selectedTeeth(r).reduce((sum,t)=>sum+procedureCost(r.kind,r.toothDetails[t]?.plan),0);
 return procedureCost(r.kind,r.plan);
}
function validPatientPhoto(value){return value==null||value===''||(typeof value==='string'&&value.length<=60000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value));}
function validBirthYear(value){
 if(value==null||value==='')return true;
 return /^\d{4}$/.test(String(value))&&Number(value)>=1900&&Number(value)<=new Date().getUTCFullYear();
}
function validFinancialDate(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;}
function validAmount(value){const n=Number(value);return Number.isSafeInteger(n)&&n>0;}
function checkReceipts(old,record){
 const before=old.payments||[],after=record.payments??[];
 if(!Array.isArray(after)||after.length<before.length||JSON.stringify(after.slice(0,before.length))!==JSON.stringify(before))throw Error('changed receipts');
 let due=Number(old.cost||0)-Number(old.paid||0)-before.reduce((s,p)=>s+Number(p.amount||0)+Number(p.discount||0),0);
 for(const p of after.slice(before.length)){
   const off=p.discount===undefined?0:p.discount;
   if(!validFinancialDate(p.date)||!validAmount(p.amount)||!Number.isSafeInteger(off)||off<0||!Number.isSafeInteger(due)||Number(p.amount)+off>due)throw Error('invalid receipt');
   due-=Number(p.amount)+off;
 }
}
function combineClinic(current,submitted,role,username,shared){
 if(role==='admin'){
 const byId=new Map(current.records.map(r=>[r.id,r]));
 for(const r of submitted.records){
   const old=byId.get(r.id);
   if(old)checkReceipts(old,r);
   else if(r.payments?.length&&current.records.length)throw Error('new receipt without visit');
 }
 delete submitted.recalls40;return {...submitted,extra40:structuredClone(current.extra40)};}
 const next=structuredClone(current), ids=new Set(current.patients.map(p=>p.id));
 const own=role==='doctor'?doctorPatientIds(current,username,shared):null;
 let max=Math.max(current.lastPatientNumber||0,...current.patients.map(p=>Number(p.patientNumber)||0));
 for(const p of submitted.patients)if(!ids.has(p.id)){
   if(typeof p.id!=='string'||!String(p.name||'').trim())throw Error('invalid patient');
   next.patients.push({...pick(p,patientFields),patientNumber:++max,...(role==='doctor'?{registeredDoctor:username}:{})});ids.add(p.id);if(own)own.add(p.id);
 }
 next.lastPatientNumber=max;
 if(role==='registrar'){
   const known=new Set(current.bookings.map(b=>b.id));
   for(const b of submitted.bookings)if(!known.has(b.id)){
     if(!ids.has(b.patient)||!b.date||!b.time||typeof b.id!=='string')throw Error('invalid booking');
     next.bookings.push(pick(b,['id','patient','doctor','date','time','note','duration','telegramRequestId']));known.add(b.id);
   }
   // Registrators may append receipts to existing visits only. They cannot edit
   // clinical fields, prices, previous receipts, or initial payments.
   const records=new Map(next.records.map(r=>[r.id,r]));
   const seen=new Set();
   for(const r of submitted.records){
     const old=records.get(r.id);if(!old||seen.has(r.id))throw Error('invalid receipt record');seen.add(r.id);
     const before=old.payments||[], after=r.payments??[];
     checkReceipts(old,r);
     for(const payment of after.slice(before.length)){
       
       (old.payments??=[]).push({amount:Number(payment.amount),date:payment.date,...(payment.discount!==undefined?{discount:payment.discount}:{})});
     }
   }
   const expenses=new Set(next.expenses.map(e=>e.id));
   for(const e of submitted.expenses)if(!expenses.has(e.id)){
     if(typeof e.id!=='string'||!validAmount(e.amount)||!validFinancialDate(e.date)||typeof e.purpose!=='string'||!e.purpose.trim()||e.purpose.length>2000)throw Error('invalid expense');
     next.expenses.push({id:e.id,date:e.date,amount:Number(e.amount),purpose:e.purpose.trim()});expenses.add(e.id);
   }
 }
 if(role==='doctor'){
   // Doctors may mark attendance on their assigned appointments only.
   // Derive the missed-visit history from the actual booking, never from
   // arbitrary patient/date values supplied by the browser.
   const byBooking=new Map(next.bookings.map(b=>[b.id,b])),seenBookings=new Set();
   for(const submittedBooking of submitted.bookings){
     const booking=byBooking.get(submittedBooking.id);
     if(!booking||booking.doctor!==username||seenBookings.has(booking.id))throw Error('invalid appointment');
     seenBookings.add(booking.id);
     if(submittedBooking.status===booking.status)continue;
     if(!['Keldi','Kelmadi'].includes(submittedBooking.status))throw Error('invalid attendance status');
     booking.status=submittedBooking.status;
     next.attendance=next.attendance.filter(a=>a.booking!==booking.id);
     if(booking.status==='Kelmadi')next.attendance.push({booking:booking.id,patient:booking.patient,date:booking.date});
   }
   const known=new Map(next.records.map(r=>[r.id,r]));
   for(const r of submitted.records){
     if(!own.has(r.patient)||!['Terapiya','Ortopediya','Implantatsiya','Xirurgiya'].includes(r.kind)||typeof r.id!=='string')throw Error('invalid record');
     const fields=pick(r,clinicalFields);
     if(known.has(r.id)){
       const old=known.get(r.id);if(old.doctor!==username||old.patient!==r.patient||old.kind!==r.kind)throw Error('invalid record');
       const edit=pick(fields,['tooth','bridges','constructions','shade','lab','technical','photos','fitted']);const changed=JSON.stringify(old.constructions)!==JSON.stringify(edit.constructions);Object.assign(old,edit);if(old.kind==='Ortopediya'&&changed)old.cost=quote40(old,catalog40(current));
     }else{if(!validToothDetails(fields))throw Error('invalid tooth details');const record={...fields,cost:quote40(fields,catalog40(current)),paid:0,payments:[]};next.records.unshift(record);known.set(r.id,record);}
   }
 }
 return next;
}
const demoDoctors=['Vrach1','Vrach2','Vrach3','Vrach4','Vrach5','Vrach6','Vrach7'].map(name=>({username:name.toLowerCase(),name}));
async function doctorRoster(env){
 const {results}=await env.DB.prepare("SELECT username,COALESCE(staff_key,username) AS staff_key FROM staff_users WHERE role='doctor' ORDER BY username").all();
 const roster=new Map(env.SM_SHARED?[]:demoDoctors.map(d=>[d.username,d]));
 for(const {staff_key} of results)if(!roster.has(staff_key))roster.set(staff_key,{username:staff_key,name:staff_key.charAt(0).toUpperCase()+staff_key.slice(1)});
 return [...roster.values()];
}
async function writeClinic(env,current,next,attachment=null){
 if(next.extra40?.lab43)next.extra40.lab43=next.extra40.lab43.filter(x=>next.records.some(r=>r.id===x.id&&r.patient===x.patient));
 if(next.extra40?.estimates43)next.extra40.estimates43=next.extra40.estimates43.filter(x=>next.patients.some(p=>p.id===x.patient));
 if(next.extra40?.rxDocuments){
   const active=new Set(next.records.map(r=>JSON.stringify([r.patient,r.id])));
   const people=new Set(next.patients.map(p=>p.id));
   next.extra40.rxDocuments=next.extra40.rxDocuments.filter(x=>people.has(x.patient)&&active.has(JSON.stringify([x.patient,x.id])));
 }
 const serialized=JSON.stringify(next);
 if(serialized.length>8000000)return {error:'Ma’lumotlar hajmi juda katta.',status:413};
 const version=crypto.randomUUID(),inserts=[];
 for(let i=0;i<serialized.length;i+=400000)inserts.push(env.DB.prepare('INSERT INTO clinic_state_chunks VALUES(?,?,?)').bind(version,i/400000,serialized.slice(i,i+400000)));
 const head=current.version?env.DB.prepare('UPDATE clinic_state_head SET version=? WHERE id=1 AND version=?').bind(version,current.version):env.DB.prepare('INSERT OR IGNORE INTO clinic_state_head VALUES(1,?)').bind(version);
 const result=await env.DB.batch([...inserts,head,...(attachment?[attachment.stmt.bind(attachment.key,attachment.data,version)]:[])]);
 if(!result[inserts.length].meta?.changes){await env.DB.prepare('DELETE FROM clinic_state_chunks WHERE version=?').bind(version).run();return {error:'Boshqa xodim ma’lumotlarni yangiladi. Sahifani qayta yuklang.',status:409};}
 if(current.version)await env.DB.prepare('DELETE FROM clinic_state_chunks WHERE version=?').bind(current.version).run();
 return {version};
}
async function clinicApi(request,env,user){
 let current=await readClinic(env);
 const roster=await doctorRoster(env);
 if(request.method==='GET'){
   return json({ok:true,version:current.version,state:roleView(current.state,user.role,user.staff_key||user.username,env.SM_SHARED),doctors:roster});
 }
 if(request.method!=='PUT'||!originOk(request))return json({ok:false},405);
 let b;try{b=await request.json()}catch{return json({ok:false},400)}
 if(!validState(b.state))return json({ok:false,message:'Ma’lumotlar noto‘g‘ri.'},400);
 if(b.version!==current.version)return json({ok:false,message:'Boshqa xodim ma’lumotlarni yangiladi. Sahifani qayta yuklang.'},409);
 if(!current.version&&user.role!=='admin')return json({ok:false,message:'Avval administrator ma’lumotlar bazasini ishga tushirsin.'},403);

 let next;try{
   next=normalizeClinic(combineClinic(current.state,b.state,user.role,user.staff_key||user.username,env.SM_SHARED));
   const existing=new Map(current.state.records.map(r=>[r.id,r]));
   const previousPatients=new Map(current.state.patients.map(p=>[p.id,p]));
   if(current.version)for(const p of next.patients){
     const old=previousPatients.get(p.id);
     if((!old||String(old.year??'')!==String(p.year??''))&&!validBirthYear(p.year))return json({ok:false,message:'Tug‘ilgan yil 4 xonali bo‘lishi kerak.'},400);
     if((!old||old.photo!==p.photo)&&!validPatientPhoto(p.photo))return json({ok:false,message:'Rasm formati yoki hajmi noto‘g‘ri.'},400);
   }

   const allowedDoctors=new Set(roster.map(d=>d.username));
   if(env.SM_SHARED){
     for(const patient of next.patients){
       const prior=previousPatients.get(patient.id);
       if(prior&&prior.registeredDoctor===patient.registeredDoctor)continue;
       const assigned=allowedDoctors.has(patient.registeredDoctor);
       const hasBooking=next.bookings.some(b=>b.patient===patient.id&&allowedDoctors.has(b.doctor));
       if((patient.registeredDoctor&&!assigned)||(!prior&&!assigned&&!hasBooking)){
         return json({ok:false,message:'Ro‘yxatdan o‘tgan vrachni tanlang.'},400);
       }
     }
   }
   const existingBookings=new Map(current.state.bookings.map(b=>[b.id,b]));
   for(const booking of next.bookings){
     const old=existingBookings.get(booking.id);
     // Leave old unassigned appointments as they were; require a doctor on new
     // appointments, including Telegram imports. Preserve existing assignment.
     if(old){booking.doctor=old.doctor;continue;}
     if(current.version&&!allowedDoctors.has(booking.doctor))return json({ok:false,message:'Qabul uchun vrachni tanlang.'},400);
   }

   const mins=a=>Number(a.time.slice(0,2))*60+Number(a.time.slice(3,5));
   for(const a of next.bookings){
     const old=existingBookings.get(a.id);
     if(old&&['date','time','doctor','patient','duration'].every(k=>a[k]===old[k]))continue;
     if(!validFinancialDate(a.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)||![15,30,45,60,90,120].includes(Number(a.duration||30))||mins(a)+Number(a.duration||30)>1440)return json({ok:false,message:'Vaqt yoki davomiylik noto‘g‘ri.'},400);
     if(next.bookings.some(q=>q!==a&&q.date===a.date&&q.time&&q.status!=='Kelmadi'&&(q.doctor===a.doctor||q.patient===a.patient)&&mins(a)<mins(q)+Number(q.duration||30)&&mins(q)<mins(a)+Number(a.duration||30)))return json({ok:false,message:'Vrach yoki bemorning bu vaqtda boshqa qabuli bor.'},400);
   }
   for(const record of next.records){
     if(!Bridge.valid(record))return json({ok:false,message:'Most tishlari va konstruksiyasini tekshiring.'},400);
     const old=existing.get(record.id);
     if(old){if(old.kind===record.kind&&old.tooth===record.tooth&&JSON.stringify(old.constructions)===JSON.stringify(record.constructions)&&old.brand===record.brand)record.cost=old.cost;
 else if(old.kind==='Ortopediya'||old.kind==='Implantatsiya')record.cost=quote40(record,catalog40(current.state));record.doctor=old.doctor;record.doctorSource=old.doctorSource;continue;}
     if(!current.version)continue;
     if(!validToothDetails(record))return json({ok:false,message:'Har bir tanlangan tish uchun alohida shikoyat va davolash rejasini kiriting.'},400);
     record.cost=quote40(record,catalog40(current.state));
     delete record.paymentStatus;
     if(user.role==='doctor'){record.doctor=user.staff_key||user.username;record.doctorSource='assigned';}
     else if(user.role==='admin'){if(!allowedDoctors.has(record.doctor))return json({ok:false,message:'Vrachni tanlang.'},400);record.doctorSource='assigned';}
   }

 }catch{return json({ok:false,message:'O‘zgartirish ruxsat etilmagan.'},403)}
 changes40(current.state,next,user);
 const result=await writeClinic(env,current,next);
 if(!result.version)return json({ok:false,message:result.error},result.status);
 return json({ok:true,version:result.version,state:roleView(next,user.role,user.staff_key||user.username,env.SM_SHARED),doctors:roster});
}
function reviseTreatment(record,changes,list){
 if(!changes||typeof changes!=='object'||Array.isArray(changes))return null;
 const fields=new Set(['date','tooth','complaint','plan','note']);
 if(record.toothDetails)fields.add('toothDetails');
 if(record.kind==='Ortopediya')for(const key of ['impression','bridges','constructions','work'])fields.add(key);
 if(record.kind==='Implantatsiya')for(const key of ['brand','implantSizes','work'])fields.add(key);
 const next={...record};
 for(const [key,value] of Object.entries(changes)){
   if(!fields.has(key))return null;
   if(key==='bridges'){if(!Array.isArray(value))return null;}else if(['toothDetails','constructions','implantSizes'].includes(key)){
     if(!value||typeof value!=='object'||Array.isArray(value))return null;
   }else if(typeof value!=='string'||value.length>4000)return null;
   if((key==='date'||key==='impression')&&value&&value!==record[key]&&!validFinancialDate(value))return null;
   if(key==='tooth'&&value!==record.tooth&&!/^(?:[1-4][1-8](?: [1-4][1-8])*)?$/.test(value))return null;
   next[key]=value;
 }
 const changed=key=>JSON.stringify(next[key])!==JSON.stringify(record[key]);
 if(next.kind==='Ortopediya'&&changed('impression')&&!changed('date'))next.date=next.impression;
 const teeth=selectedTeeth(next);
 if(changed('tooth')&&next.tooth.split(' ').filter(Boolean).length!==teeth.length)return null;
 if(next.toothDetails&&(changed('tooth')||changed('toothDetails'))&&!validToothDetails(next))return null;
 for(const key of ['constructions','implantSizes']){
   if(!next[key]||(!changed('tooth')&&!changed(key)))continue;
   if(!teeth.length||Object.keys(next[key]).length!==teeth.length||teeth.some(t=>{
     const value=next[key][t];
     return typeof value!=='string'||value.length>100||
       (key==='constructions'?!list.some(x=>x.kind==='Ortopediya'&&x.active&&x.name===value):!value.trim());
   }))return null;
 }
 if(!Bridge.valid(next))return null;
 const reprice=next.kind==='Implantatsiya'?changed('tooth'):
   next.kind==='Ortopediya'?changed('constructions'):
   next.toothDetails?teeth.some(t=>next.toothDetails[t]?.plan!==record.toothDetails?.[t]?.plan)||changed('tooth'):changed('plan');
 if(reprice||changed('brand')){try{next.cost=quote40(next,list)}catch{return null;}}
 return next;
}

async function treatmentHistoryApi(request,env,user){
 const deleting=request.method==='DELETE';
 if(!deleting&&request.method!=='PATCH')return json({ok:false},405);
 if(!originOk(request)||(user.role!=='admin'&&(deleting||user.role!=='doctor'))){
   return json({ok:false,message:'Bu amal uchun huquq yo‘q.'},403);
 }
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.id!=='string'||typeof body.patient!=='string')return json({ok:false},400);
 const current=await readClinic(env);
 if(body.version!==current.version)return json({ok:false,message:'Boshqa xodim ma’lumotlarni yangiladi. Sahifani qayta yuklang.'},409);
 const index=current.state.records.findIndex(record=>record.id===body.id&&record.patient===body.patient);
 if(index<0)return json({ok:false,message:'Davolash yozuvi topilmadi.'},404);
 const record=current.state.records[index];
 if(user.role==='doctor'&&(record.doctor!==user.staff_key||record.doctorSource==='legacy-random')){
   return json({ok:false,message:'Bu amal uchun huquq yo‘q.'},403);
 }
 if(deleting)current.state.records.splice(index,1);
 else{
   const revised=reviseTreatment(record,body.changes,catalog40(current.state));
   if(!revised)return json({ok:false,message:'Davolash yozuvidagi ma’lumotlarni tekshiring.'},400);
   current.state.records[index]=revised;
 }
 event40(current.state,body.patient,user,deleting?'Davolash o‘chirildi':'Davolash tahrirlandi');
 const result=await writeClinic(env,current,current.state);
 if(!result.version)return json({ok:false,message:result.error},result.status);
 return json({ok:true,version:result.version,state:roleView(current.state,user.role,user.staff_key,env.SM_SHARED)});
}

function techState431(s,key){
 const jobs=s.extra40?.lab43||[];
 const rows=s.records.filter(r=>r.kind==='Ortopediya'&&jobs.some(j=>j.id===r.id&&j.patient===r.patient&&j.techKey===key&&['Texnikda','Tayyor','Qabul qilindi'].includes(j.stage)));
 const patients=s.patients.filter(p=>rows.some(r=>r.patient===p.id)).map(p=>pick(p,['id','name','patientNumber']));
 const records=rows.map(r=>{
   const out=pick(r,['id','patient','kind','date','impression','tooth','bridges','constructions','work','shade','technical']);
   out.photos=(r.photos||[]).filter(f=>typeof f?.data==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(f.data)).map(f=>({data:f.data}));
   return out
 });
 return {...emptyClinic(),patients,records}
}

async function staffApi(request,env,path){
 if(!platform(request))return json({ok:false,message:'Avval tizimga kiring.'},401);
 if(path==='/api/staff/login')return request.method==='POST'?staffLogin(request,env):json({ok:false},405);
 const user=await staffSession(request,env);
 if(!user)return json({ok:false,message:'Login va parol bilan kiring.'},401);
 if(user.role==='technician'){
   const key=path.slice('/api/staff/'.length);
   if(key==='state'&&request.method==='GET'){
     const current=await readClinic(env);
     return json({ok:true,version:current.version,state:techState431(current.state,user.staff_key),doctors:[]})
   }
   if(!['me','logout','credentials','settings/appearance','state-version','desk'].includes(key))return json({ok:false,message:'Ruxsat yo‘q.'},403);
 }
 if(['/api/staff/catalog','/api/staff/card','/api/staff/rx','/api/staff/desk'].includes(path))return api40(request,env,user,path);
 if(path==='/api/staff/update'){
   if(user.role!=='admin'||!env.SM_DESKTOP||!env.SM_UPDATE||
     !(request.method==='GET'||(request.method==='POST'&&originOk(request))))return json({ok:false,message:'Faqat lokal administrator.'},403);
   return env.SM_UPDATE(request);
 }
 if(path==='/api/staff/me')return json({ok:true,...user});
 if(path==='/api/staff/logout'&&request.method==='POST'&&originOk(request)){
   await env.DB.prepare('DELETE FROM staff_sessions WHERE token_hash=?').bind(await digest(sessionToken(request))).run();return withCookie({ok:true},cookie('',0));
 }
 if(path==='/api/staff/credentials')return changeOwnCredentials(request,env,user);
 if(path.startsWith('/api/staff/settings/'))return settingsApi(request,env,user,path);
 if(path==='/api/staff/accounts')return staffAccounts(request,env,user);
 if(path==='/api/staff/payment-status'){
   if(request.method!=='GET'||user.role!=='doctor')return json({ok:false},403);
   const {state}=await readClinic(env);
   return json({ok:true,statuses:state.records.filter(r=>r.doctor===(user.staff_key||user.username)&&r.doctorSource!=='legacy-random').map(r=>({id:r.id,paymentStatus:paymentStatus(r)}))});
 }
 if(path==='/api/staff/state-version'&&request.method==='GET'){
   const row=await env.DB.prepare('SELECT version FROM clinic_state_head WHERE id=1').first();
   return json({ok:true,version:row?.version??null});
 }
 if(path==='/api/staff/treatment-history')return treatmentHistoryApi(request,env,user);
 if(path==='/api/staff/state')return clinicApi(request,env,user);
 return json({ok:false},404);
}
