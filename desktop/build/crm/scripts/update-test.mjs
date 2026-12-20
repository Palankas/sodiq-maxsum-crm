import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const dir=mkdtempSync(join(tmpdir(),'sm-test-')),secret=crypto.randomUUID();
const js=Buffer.concat([readFileSync('dist/server/index.js'),Buffer.from('\n// test build\n')]);
const meta={product:'SM-CRM',api:1,version:'43.3.0',build:2026122104,sha256:createHash('sha256').update(js).digest('hex'),bytes:js.length};
const fixture=join(dir,'fixture.mjs');
writeFileSync(fixture,`import fs from 'node:fs';globalThis.fetch=async url=>{
if(!url.startsWith('https://raw.githubusercontent.com/Palankas/sodiq-maxsum-crm/main/updates/')) throw Error('origin');
return url.endsWith('stable.json')?Response.json(${JSON.stringify(meta)}):new Response(fs.readFileSync('dist/server/index.js','utf8')+'\\n// test build\\n')};`);
let proc,base,cookie;
async function api(path,body,expect=200){
 const r=await fetch(base+'/api/staff/'+path,{method:body?'POST':'GET',headers:{Origin:base,Cookie:cookie||'','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
 const j=await r.json();assert.equal(r.status,expect,path+' '+j.message);return j;
}
async function start(){
 cookie='';
 proc=spawn(process.execPath,['--import',fixture,'local-server.mjs'],{env:{...process.env,SM_DESKTOP_DATA_DIR:dir,SM_HTTPS_ORIGIN:''}});
 proc.stderr.pipe(process.stderr);
 const url=new URL(String((await once(proc.stdout,'data'))[0]).trim().slice(12));base=url.origin;
 if(url.pathname!=='/')await fetch(url,{method:'POST',headers:{Origin:base},body:new URLSearchParams({password:secret,confirm:secret}),redirect:'manual'});
 await api('update',null,401);await api('login',{username:'admin',password:secret});
}
async function stop(){if(proc&&proc.exitCode===null){proc.stdin.end();await once(proc,'exit')}}
const dbPath=join(dir,'clinic.sqlite');
try{
 await start();
 await api('accounts',{username:'testdoctor',role:'doctor',password:secret});
 await api('login',{username:'testdoctor',password:secret});
 await api('update',{op:'check'},403);await stop();
 const db=new DatabaseSync(dbPath);
 db.exec("DELETE FROM local_migrations WHERE name='v431-initial';INSERT INTO clinic_state_head VALUES(1,'test')");
 const old={patients:[{id:'p',name:'Test'}],records:[{id:'r',patient:'p',paid:1000}],bookings:[{patient:'p',date:'2027-01-30',time:'09:00'}],attendance:[],expenses:[],extra40:{cards:[{id:'p',recall:'2027-01-30',log:[{action:'Nazorat sanasi'},{action:'Karta'}]}]}};
 const add=db.prepare("INSERT INTO clinic_state_chunks VALUES('test',?,?)");
 add.run(0,JSON.stringify(old).slice(0,105));add.run(1,JSON.stringify(old).slice(105));db.close();
 await start();
 const read=path=>{const db=new DatabaseSync(path,{readOnly:true});try{return JSON.parse(db.prepare('SELECT content FROM clinic_state_chunks JOIN clinic_state_head USING(version) ORDER BY part').all().map(r=>r.content).join(''))}finally{db.close()}};
 const bdir=join(dir,'backups');assert.deepEqual(read(join(bdir,readdirSync(bdir).find(n=>n.startsWith('pre-v431-')),'clinic.sqlite')),old);
 delete old.extra40.cards[0].recall;old.extra40.cards[0].log.shift();assert.deepEqual(read(dbPath),old);
 assert.deepEqual(read(join(bdir,readdirSync(bdir).find(n=>n.startsWith('daily-')),'clinic.sqlite')),old);
 const m=(await api('update',{op:'check'})).available;assert.equal(m.build,meta.build);
 const op={op:'install',build:m.build,sha256:m.sha256};
 await api('update',{...op,file:'YmFk'},400);
 assert.equal((await api('update',op)).current.build,m.build);
 await api('update',op,409);await stop();await start();
 const status=await api('update');assert.equal(status.current.build,m.build);
 assert.equal((await api('update',{op:'rollback',build:status.previous.build})).current.build,status.previous.build);
 await api('update',{...op,file:js.toString('base64')});assert.deepEqual(read(dbPath),old);
 console.log('PASS recall cleanup, backup, admin-only, simulated GitHub, bad package, restart, rollback, local file');
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
