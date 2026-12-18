/* The desktop listener is loopback only. The clinic listener uses TLS. */
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync,backup} from 'node:sqlite';
import {randomBytes,pbkdf2Sync,createCipheriv,createDecipheriv} from 'node:crypto';

const root=path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const dataDir=process.env.SM_DESKTOP_DATA_DIR;
if(!dataDir||!path.isAbsolute(dataDir))throw Error('Invalid desktop data directory');
fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
const databasePath=path.join(dataDir,'clinic.sqlite');
const existingDb=fs.existsSync(databasePath)&&fs.statSync(databasePath).size>0;
const db=new DatabaseSync(databasePath);
const migrated=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='local_migrations'").get() &&
 db.prepare("SELECT 1 FROM local_migrations WHERE name=?").get('v42-initial-backup');
if(existingDb&&!migrated){
 const target=path.join(dataDir,'backups','pre-v42-'+new Date().toISOString().replace(/[:.]/g,'-'));
 fs.mkdirSync(target,{recursive:true,mode:0o700});
 const dest=path.join(target,'clinic.sqlite');
 await backup(db,dest);
 const restored=new DatabaseSync(dest,{readOnly:true});
 try{
  if(restored.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Backup integrity check failed');
  const readState=conn=>conn.prepare('SELECT content FROM clinic_state_chunks JOIN clinic_state_head USING(version) ORDER BY part').all().map(x=>x.content).join('');
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='clinic_state_head'").get()&&readState(db)!==readState(restored))throw Error('Concurrent change during backup');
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
db.prepare('INSERT OR IGNORE INTO local_migrations(name) VALUES(?)').run('v42-initial-backup');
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
 </style><main><h1>Sodiq Maxsum v42</h1><p>Mahalliy administrator hisobi uchun parol yarating. Login <strong>admin</strong>.</p>
 <form method="post"><label for="password">Yangi parol</label><input title="Yangi parolni kiriting." id="password" name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password" required autofocus>
 <label for="confirm">Parolni takrorlang</label><input title="Parolni takrorlang." id="confirm" name="confirm" type="password" maxlength="128" autocomplete="new-password" required>
 <p>Parol kamida 12 belgidan iborat bo‘lsin.</p>${message ? '<p class="status" role="alert">'+message+'</p>' : ''}<button type="submit">Admin hisobini yaratish</button></form></main></html>`);
}
for(const k of ['TELEGRAM_ADMIN_CHAT_ID','TELEGRAM_BOT_TOKEN','TELEGRAM_TECH_BOT_TOKEN','TELEGRAM_TECH_CHAT_ID','TELEGRAM_TECH_SECOND_CHAT_ID','TELEGRAM_WEBHOOK_SECRET'])if(process.env[k])env[k]=process.env[k];
const {default:worker}=await import('./dist/server/index.js');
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
  const answer=await worker.fetch(request,{...env,...bots.values,SM_BOT_VERSION:bots.version,SM_DESKTOP:desktop,SM_SHARED:!!networkOrigin});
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
console.log('SODIQ_READY '+localOrigin+(setupPath||'/'));
process.stdin.on('end',()=>{
 network?.closeAllConnections();
 network?.close();
 server.closeAllConnections();
 server.close(()=>db.close());
});
process.stdin.resume();
