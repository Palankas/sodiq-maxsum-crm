/* The desktop listener is loopback only. The clinic listener uses TLS. */
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync,backup} from 'node:sqlite';
import {createHash,randomBytes,pbkdf2Sync,createCipheriv,createDecipheriv} from 'node:crypto';

const root=path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const dataDir=process.env.SM_DESKTOP_DATA_DIR;
if(!dataDir||!path.isAbsolute(dataDir))throw Error('Invalid desktop data directory');
fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
const databasePath=path.join(dataDir,'clinic.sqlite');
const existingDb=fs.existsSync(databasePath)&&fs.statSync(databasePath).size>0;
const db=new DatabaseSync(databasePath);
const migrated=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='local_migrations'").get() &&
 db.prepare("SELECT 1 FROM local_migrations WHERE name=?").get('v431-initial');
let backupVersion;
if(existingDb&&!migrated){
 const target=path.join(dataDir,'backups','pre-v431-'+new Date().toISOString().replace(/[:.]/g,'-'));
 fs.mkdirSync(target,{recursive:true,mode:0o700});
 const dest=path.join(target,'clinic.sqlite');
 await backup(db,dest);
 const restored=new DatabaseSync(dest,{readOnly:true});
 try{
  if(restored.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Backup integrity check failed');
  const readState=conn=>conn.prepare('SELECT content FROM clinic_state_chunks JOIN clinic_state_head USING(version) ORDER BY part').all().map(x=>x.content).join('');
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='clinic_state_head'").get()&&readState(db)!==readState(restored))throw Error('Concurrent change during backup');
  if(restored.prepare("SELECT 1 FROM sqlite_master WHERE name='clinic_state_head'").get())
   backupVersion=restored.prepare('SELECT version FROM clinic_state_head WHERE id=1').get()?.version;
 }finally{restored.close()}
 const key=path.join(dataDir,'bot-settings.key');
 if(fs.existsSync(key))fs.copyFileSync(key,path.join(target,'bot-settings.key'),fs.constants.COPYFILE_EXCL);
}

db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY)');
for(const name of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort()){
 if(db.prepare('SELECT 1 FROM local_migrations WHERE name=?').get(name))continue;
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec(fs.readFileSync(path.join('drizzle',name),'utf8').replaceAll('--> statement-breakpoint',''));
  db.prepare('INSERT INTO local_migrations(name) VALUES(?)').run(name);db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}
if(!migrated){
 db.exec('BEGIN IMMEDIATE');
 try{
  const old=db.prepare('SELECT version FROM clinic_state_head WHERE id=1').get()?.version;
  if(old!==backupVersion)throw Error('Backup outdated. Stop other servers and restart.');
  if(old){
   const read=db.prepare('SELECT content FROM clinic_state_chunks WHERE version=? ORDER BY part');
   const data=JSON.parse(read.all(old).map(x=>x.content).join(''));
   let changed=Object.hasOwn(data,'recalls40');
   delete data.recalls40;
   for(const c of data.extra40?.cards??[]){
    if(Object.hasOwn(c,'recall')){delete c.recall;changed=true}
    if(c.log?.some(e=>e.action==='Nazorat sanasi')){
     c.log=c.log.filter(e=>e.action!=='Nazorat sanasi');changed=true;
    }
   }
   if(changed){
    const version=randomBytes(16).toString('hex'),content=JSON.stringify(data);
    const insert=db.prepare('INSERT INTO clinic_state_chunks(version,part,content) VALUES(?,?,?)');
    for(let i=0,part=0;i<content.length;part++){
     let end=Math.min(i+400000,content.length);
     if(content.charCodeAt(end-1)>=0xd800&&content.charCodeAt(end-1)<=0xdbff)end--;
     insert.run(version,part,content.slice(i,end));i=end;
    }
    if(read.all(version).map(x=>x.content).join('')!==content)throw Error('Clinic state mismatch');
    db.prepare('UPDATE clinic_state_head SET version=? WHERE id=1').run(version);
    db.prepare('DELETE FROM clinic_state_chunks WHERE version=?').run(old);
   }
  }
  db.prepare('INSERT INTO local_migrations(name) VALUES(?)').run('v431-initial');
  db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');throw error}
}
const D1={
 prepare(sql){
  const params=[];const op={
   bind(...args){params.splice(0,params.length,...args.map(v=>v===undefined?null:v));return op;},
   async first(){return db.prepare(sql).get(...params)??null;},
   async all(){return {results:db.prepare(sql).all(...params),success:true};},
   _run(){const result=db.prepare(sql).run(...params);return {success:true,meta:{changes:Number(result.changes),last_row_id:Number(result.lastInsertRowid)}};},
   async run(){return op._run();}
  };return op;
 },
 async batch(ops){db.exec('BEGIN IMMEDIATE');try{const result=ops.map(op=>op._run());db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
};
const readSetting = name => {
 const row=db.prepare('SELECT value FROM sm_settings WHERE name=?').get(name);
 return row ? JSON.parse(row.value) : null;
};
const writeSetting = (name,value) => db.prepare('INSERT INTO sm_settings VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value').run(name,JSON.stringify(value));
const tokenFields=['TELEGRAM_BOT_TOKEN','TELEGRAM_TECH_BOT_TOKEN'];
const keyFile=path.join(dataDir,'bot-settings.key');
function botKey(create=false){
 try{return fs.readFileSync(keyFile);}
 catch(error){
  if(!create||error.code!=='ENOENT')throw error;
  try{fs.writeFileSync(keyFile,randomBytes(32),{flag:'wx',mode:0o600});}
  catch(writeError){if(writeError.code!=='EEXIST')throw writeError;}
  return fs.readFileSync(keyFile);
 }
}
function sealToken(token){
 const nonce=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',botKey(true),nonce);
 return {sealed:Buffer.concat([nonce,cipher.update(token,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64')};
}
function readBots(){
 const current=readSetting('bots')||{version:0,values:{}};
 for(const field of tokenFields){
  if(!current.values[field]?.sealed)continue;
  try{
   const data=Buffer.from(current.values[field].sealed,'base64');
   const cipher=createDecipheriv('aes-256-gcm',botKey(),data.subarray(0,12));
   cipher.setAuthTag(data.subarray(-16));
   current.values[field]=Buffer.concat([cipher.update(data.subarray(12,-16)),cipher.final()]).toString('utf8');
  }catch{
   // A database restored without its key can still run and accept new tokens.
   current.values[field]='';
  }
 }
 return current;
}
const config={
 read:readSetting,
 write:writeSetting,
 saveBots(changes,version){
  const current=readSetting('bots')||{version:0,values:{}};
  if(current.version!==version)return false;
  const next={...changes};
  for(const field of tokenFields)if(next[field])next[field]=sealToken(next[field]);
  writeSetting('bots',{version:version+1,values:{...current.values,...next}});
  return true;
 }
};
const env={DB:D1,SM_CONFIG:config};
const localDay43=()=>new Date(Date.now()+18000000).toISOString().slice(0,10);
let copying43=false;
env.SM_MANUAL=()=>daily43(true);
env.SM_RECENT=()=>{
 const dir=path.join(dataDir,'backups');
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir).filter(x=>/^(daily|manual)-/.test(x)&&fs.existsSync(path.join(dir,x,'ready'))&&fs.existsSync(path.join(dir,x,'clinic.sqlite'))).map(x=>{
  const f=fs.statSync(path.join(dir,x,'clinic.sqlite'));
  return {manual:x.startsWith('manual-'),at:f.mtimeMs,size:f.size}
 }).sort((a,b)=>b.at-a.at).slice(0,5)
};
async function daily43(manual=false){
 if(copying43||!db.prepare('SELECT 1 FROM clinic_state_head WHERE id=1').get())return;
 const day=localDay43(),target=path.join(dataDir,'backups',manual?'manual-'+day+'-'+randomBytes(8).toString('hex'):'daily-'+day);
 if(fs.existsSync(path.join(target,'ready'))){env.SM_BACKUP_DATE=day;return}
 copying43=true;
 try{
   fs.mkdirSync(target,{recursive:true,mode:0o700});
   const tmp=path.join(target,'copy.tmp');
   await backup(db,tmp);
   const check=new DatabaseSync(tmp,{readOnly:true});
   try{if(check.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error()}finally{check.close()}
   if(fs.existsSync(keyFile))fs.copyFileSync(keyFile,path.join(target,'bot-settings.key'));
   fs.renameSync(tmp,path.join(target,'clinic.sqlite'));
   fs.writeFileSync(path.join(target,'ready'),day);if(!manual)env.SM_BACKUP_DATE=day;return true;
 }finally{copying43=false}
}
async function reminders43(){
 const bot=readBots().values.TELEGRAM_BOT_TOKEN;
 if(!bot)return;
 const parts=db.prepare('SELECT content FROM clinic_state_chunks JOIN clinic_state_head USING(version) ORDER BY part').all();
 if(!parts.length)return;
 const s=JSON.parse(parts.map(x=>x.content).join(''));
 if(!s.extra40?.remind43)return;
 for(const a of s.bookings){
   if(!a.telegramRequestId||a.status&&a.status!=='Rejada')continue;
   const left=Date.parse(a.date+'T'+a.time+'+05:00')-Date.now();
   if(!(left>=600000&&left<=60000*([30,60,120,1440].includes(s.extra40.lead432)?s.extra40.lead432:60)))continue;
   const key='sent43:'+a.id+':'+a.date+a.time;
   if(readSetting(key))continue;
   const req=db.prepare("SELECT * FROM telegram_requests WHERE request_id=? AND status='imported'").get(a.telegramRequestId);
   const digits=x=>String(x||'').replace(/\D/g,'');
   if(!req||String(req.chat_id)!==String(req.telegram_user_id)||!/^\d+$/.test(String(req.chat_id))||!digits(req.phone)||digits(req.phone)!==digits(s.patients.find(p=>p.id===a.patient)?.phone)||req.preferred_date!==a.date||req.preferred_time!==a.time)continue;
   const res=await fetch('https://api.telegram.org/bot'+bot+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:req.chat_id,text:'Sodiq Maxsum · Qabulingiz '+a.date.split('-').reverse().join('.')+' kuni soat '+a.time+' da.'}),signal:AbortSignal.timeout(8000)});
   if(res.ok&&(await res.json()).ok)writeSetting(key,true);
 }
}

let setupPath=db.prepare('SELECT 1 FROM staff_users LIMIT 1').get()
 ? null : '/_desktop/setup/'+randomBytes(24).toString('hex');

function setupPage(res, message='', status=200){
 res.writeHead(status,{
  'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
  'Referrer-Policy':'strict-origin',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
 });
 res.end(`<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Sodiq Maxsum · Birinchi kirish</title><style>
 body{font:16px system-ui;background:#e9f4fb;color:#102f49;min-height:100vh;margin:0;display:grid;place-items:center}
 main{box-sizing:border-box;width:min(92vw,460px);padding:32px;border:1px solid #c9deec;border-radius:20px;background:#fff}
 h1{margin-top:0}label,input,button{display:block;width:100%;box-sizing:border-box}
 input,button{font:inherit;padding:12px;margin:6px 0 16px;border:1px solid #adc3d3;border-radius:8px}
 button{background:#0c5a96;color:#fff;cursor:pointer;font-weight:600;margin-bottom:0}
 .status{color:#9e2638}
 </style><main><h1>Sodiq Maxsum v43.3.0</h1><p>Mahalliy administrator hisobi uchun parol yarating. Login <strong>admin</strong>.</p>
 <form method="post"><label for="password">Yangi parol</label><input title="Yangi parolni kiriting." id="password" name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password" required autofocus>
 <label for="confirm">Parolni takrorlang</label><input title="Parolni takrorlang." id="confirm" name="confirm" type="password" maxlength="128" autocomplete="new-password" required>
 <p>Parol kamida 12 belgidan iborat bo‘lsin.</p>${message ? '<p class="status" role="alert">'+message+'</p>' : ''}<button type="submit">Admin hisobini yaratish</button></form></main></html>`);
}
for(const k of ['TELEGRAM_ADMIN_CHAT_ID','TELEGRAM_BOT_TOKEN','TELEGRAM_TECH_BOT_TOKEN','TELEGRAM_TECH_CHAT_ID','TELEGRAM_TECH_SECOND_CHAT_ID','TELEGRAM_WEBHOOK_SECRET'])if(process.env[k])env[k]=process.env[k];
const channel='https://raw.githubusercontent.com/Palankas/sodiq-maxsum-crm/main/updates/';
const bundled={version:'43.3.0',build:2026122103};
const updates=path.join(dataDir,'updates');
const pointer=path.join(updates,'active.json');
const sha=b=>createHash('sha256').update(b).digest('hex');
const good=m=>m?.product==='SM-CRM'&&m.api===1&&Number.isSafeInteger(m.build)&&
 /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(m.version)&&/^[a-f0-9]{64}$/.test(m.sha256)&&
 Number.isSafeInteger(m.bytes)&&m.bytes>0&&m.bytes<=3000000;
let worker=(await import('./dist/server/index.js')).default,active=bundled,busyUpdate=false;
const original=worker;
let previous=null,warning='';
const summary=m=>({version:m.version,build:m.build});
function verifyPackage(m,b){
 if(!good(m)||b.length!==m.bytes||sha(b)!==m.sha256)throw Error('Package integrity');
}
async function loadPackage(m){
 if(m.build===bundled.build)return original;
 if(!good(m)||m.build<bundled.build)throw Error('Package version');
 const f=path.join(updates,m.sha256+'.mjs');
 verifyPackage(m,fs.readFileSync(f));
 const candidate=(await import(pathToFileURL(f).href)).default;
 if(typeof candidate?.fetch!=='function')throw Error('Invalid worker');
 const probe=await candidate.fetch(new Request('http://127.0.0.1/'),{});
 if(!probe.ok||!(await probe.text()).includes('id="updateCheck"'))throw Error('Invalid UI');
 return candidate;
}
if(fs.existsSync(pointer)){
 try{
  const info=JSON.parse(fs.readFileSync(pointer,'utf8'));
  if(info.current.build>=bundled.build){
   worker=await loadPackage(info.current);active=info.current;previous=info.previous;
  }
 }catch{warning='Yangilanish ochilmadi. Dastlabki nusxa ishga tushdi.'}
}
async function publicFile(name,max){
 const response=await fetch(channel+name,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Channel');
 let bytes=0;const parts=[];
 for await(const chunk of response.body){
  bytes+=chunk.length;if(bytes>max)throw Error('Too large');parts.push(chunk);
 }
 return Buffer.concat(parts);
}
async function updateApi(request){
 const status=()=>({ok:true,current:summary(active),previous:previous?summary(previous):null,warning});
 if(request.method==='GET')return Response.json(status(),{headers:{'Cache-Control':'no-store'}});
 const fail=(message,code=400)=>Response.json({ok:false,message},{status:code});
 if(busyUpdate)return fail('Yangilanish bajarilmoqda.',409);
 busyUpdate=true;
 try{
  const cmd=await request.json();
  let m,bytes;
  if(cmd.op==='rollback'){
   if(!previous||cmd.build!==previous.build)return fail('Avvalgi nusxa mavjud emas.');
   m=previous;
  }else{
   if(!['check','install'].includes(cmd.op))return fail('Noma’lum amal.');
   m=JSON.parse((await publicFile('stable.json',4096)).toString());
   if(!good(m))return fail('Paket mos emas. Yangi Windows paketini tekshiring.');
   if(cmd.op==='check')return Response.json({...status(),available:m.build>active.build?{...summary(m),sha256:m.sha256,notes:String(m.notes||'').slice(0,400)}:null});
   if(m.build<=active.build||cmd.build!==m.build||cmd.sha256!==m.sha256)return fail('Yangilanishni qaytadan tekshiring.',409);
   bytes=cmd.file===undefined?await publicFile('stable.smupdate',m.bytes):Buffer.from(cmd.file,'base64');
   try{verifyPackage(m,bytes)}catch{return fail('Paket tekshiruvdan o‘tmadi. Dastur o‘zgarmadi.')}
  }
  const folder=path.join(dataDir,'backups','before-update-'+randomBytes(10).toString('hex'));
  fs.mkdirSync(folder,{recursive:true,mode:0o700});
  const snapshot=path.join(folder,'clinic.sqlite');
  await backup(db,snapshot);
  const check=new DatabaseSync(snapshot,{readOnly:true});
  try{if(check.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Backup')}finally{check.close()}
  const key=path.join(dataDir,'bot-settings.key');
  if(fs.existsSync(key))fs.copyFileSync(key,path.join(folder,'bot-settings.key'));
  fs.mkdirSync(updates,{recursive:true,mode:0o700});
  const write=(file,b)=>{
   const temp=file+'.'+randomBytes(8).toString('hex');
   fs.writeFileSync(temp,b,{flag:'wx',mode:0o600,flush:true});fs.renameSync(temp,file);
  };
  if(bytes)write(path.join(updates,m.sha256+'.mjs'),bytes);
  const next=await loadPackage(m);
  const prev=cmd.op==='rollback'?null:active;
  write(pointer,JSON.stringify({current:m,previous:prev}));
  previous=prev;worker=next;active=m;warning='';
  return Response.json(status());
 }catch{return fail('Yangilash bajarilmadi. Internet, GitHub va diskdagi bo‘sh joyni tekshiring.',503)}
 finally{busyUpdate=false}
}

let localOrigin;
async function serve(req,res,origin,desktop){
 const trustedHeaders={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
 for(const [name,value] of Object.entries(trustedHeaders))res.setHeader(name,value);
 try{
  if(req.headers.host!==new URL(origin).host){res.writeHead(403).end('Local host only');return;}
  if(!req.url?.startsWith('/')||req.url.startsWith('//')){res.writeHead(400).end('Bad request');return;}
  if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==origin){res.writeHead(403).end('Origin denied');return;}
  const chunks=[];let length=0;
  if(!['GET','HEAD'].includes(req.method))for await(const chunk of req){length+=chunk.length;if(length>16000000){res.writeHead(413).end('Request too large');return;}chunks.push(chunk);}
  if(desktop&&setupPath&&req.url===setupPath){
   if(req.method==='GET')return setupPage(res);
   if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')){
    res.writeHead(405).end();return;
   }
   const form=new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
   const password=form.get('password')||'';
   if(password.length<12||password.length>128||password!==form.get('confirm')){
    return setupPage(res,'Parollar bir xil va 12–128 belgidan iborat bo‘lishi kerak.',400);
   }
   const salt=randomBytes(32).toString('hex');
   const hash=pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex');
   db.prepare('INSERT INTO staff_users(username,role,salt,password_hash,staff_key) VALUES(?,?,?,?,?)').run('admin','admin',salt,hash,'admin');
   setupPath=null;
   res.writeHead(303,{'Location':'/','Cache-Control':'no-store','Referrer-Policy':'strict-origin'}).end();
   return;
  }
  if(req.method==='GET'&&req.url==='/_desktop/connection'){
   const stored=desktop ? readSetting('connection') : null;
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
   res.end(JSON.stringify({desktop,shared:!!networkOrigin,serverUrl:networkOrigin||'',connection:stored||{mode:'local',url:''}}));
   return;
  }
  if(req.url.startsWith('/_desktop/')){res.writeHead(404).end();return;}
  const headers=new Headers();
  for(const [k,v] of Object.entries(req.headers))if(v!==undefined&&!k.startsWith('oai-authenticated-')&&k!=='x-sm-login-source')headers.set(k,Array.isArray(v)?v.join(', '):v);
  // The adapter supplies its own identity and rate-limit key.
  headers.set('oai-authenticated-user-id',desktop?'local-workstation':'shared-server');
  headers.set('x-sm-login-source',req.socket.remoteAddress||'unknown');
  const request=new Request(origin+req.url,{method:req.method,headers,body:chunks.length?Buffer.concat(chunks):undefined});
  const bots=readBots();
  const answer=await worker.fetch(request,{...env,...bots.values,SM_BOT_VERSION:bots.version,SM_DESKTOP:desktop,SM_UPDATE:desktop?updateApi:null,SM_SHARED:!!networkOrigin});
  for(const [k,v] of answer.headers)if(k!=='set-cookie')res.setHeader(k,v);
  const cookies=answer.headers.getSetCookie();
  if(cookies.length)res.setHeader('Set-Cookie',desktop?cookies.map(v=>v.replace(/; Secure(?=;|$)/gi,'')):cookies); // HTTP loopback only
  res.setHeader('X-Content-Type-Options','nosniff');
  res.writeHead(answer.status);res.end(Buffer.from(await answer.arrayBuffer()));
 }catch(e){console.error('Mahalliy server xatosi:',e.message);if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:false,message:'Mahalliy server xatosi.'}));}
}
const server=http.createServer((req,res)=>serve(req,res,localOrigin,true));
const networkOrigin=process.env.SM_HTTPS_ORIGIN;
let network;
function listening(httpServer, port, host){
 return new Promise((resolve,reject)=>{
  httpServer.once('error',reject);
  httpServer.listen(port,host,()=>{
   httpServer.removeListener('error',reject);
   resolve();
  });
 });
}
if(networkOrigin){
 const endpoint=new URL(networkOrigin);
 if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.pathname!=='/'||endpoint.search||endpoint.hash){
  throw new Error('Invalid HTTPS server origin');
 }
 const tls=process.env.SM_HTTPS_PFX ? {
  pfx:fs.readFileSync(process.env.SM_HTTPS_PFX),
  passphrase:process.env.SM_HTTPS_PFX_PASSWORD
 } : {
  key:fs.readFileSync(process.env.SM_HTTPS_KEY),
  cert:fs.readFileSync(process.env.SM_HTTPS_CERT)
 };
 network=https.createServer({...tls,minVersion:'TLSv1.2'},(req,res)=>serve(req,res,endpoint.origin,false));
 await listening(network,Number(endpoint.port)||443,process.env.SM_HTTPS_BIND||endpoint.hostname);
}
await listening(server,0,'127.0.0.1');
localOrigin='http://127.0.0.1:'+server.address().port;
const tick43=()=>{daily43().catch(()=>console.error('Daily backup failed'));reminders43().catch(()=>console.error('Reminder unavailable'))};
const timer43=setInterval(tick43,60000);timer43.unref();
await daily43().catch(()=>console.error('Daily backup failed'));
console.log('SODIQ_READY '+localOrigin+(setupPath||'/'));
process.stdin.on('end',()=>{
 clearInterval(timer43);network?.closeAllConnections();
 network?.close();
 server.closeAllConnections();
 server.close(()=>db.close());
});
process.stdin.resume();
