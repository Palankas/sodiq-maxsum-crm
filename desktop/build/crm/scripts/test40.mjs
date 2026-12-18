import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {once} from 'node:events';
const dir=mkdtempSync(join(tmpdir(),'sm40-'));
const proc=spawn(process.execPath,['local-server.mjs'],{env:{...process.env,SM_DESKTOP_DATA_DIR:dir,SM_HTTPS_ORIGIN:''}});
proc.stderr.pipe(process.stderr);
try{
const start=new URL(String((await once(proc.stdout,'data'))[0]).trim().slice(12)),base=start.origin;
const secret=crypto.randomUUID();
await fetch(start,{method:'POST',headers:{Origin:base},body:new URLSearchParams({password:secret,confirm:secret}),redirect:'manual'});
let v=null;
function api(){let cookie='';return async(p,b,expect=200,method=b?'POST':'GET')=>{
 const res=await fetch(base+'/api/staff/'+p,{method,headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:b?JSON.stringify({version:v,...b}):undefined});
 if(res.headers.get('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
 const r=await res.json();assert.equal(res.status,expect,p+' '+res.status+' '+(r.message||''));if(r.version)v=r.version;return r;
}}
const a=api(),d=api(),other=api(),reg=api();
await a('login',{username:'admin',password:secret});
for(const [username,role,f] of [['doc','doctor',d],['other','doctor',other],['reg','registrar',reg]]){
 await a('accounts',{username,role,password:secret});await f('login',{username,password:secret});
}
const save=async state=>(await a('state',{state},200,'PUT')).state;
let s=await save((await a('state')).state);
s.patients.push({id:'p',name:'Demo',year:'1990',registeredDoctor:'doc',patientNumber:1});
s=await save(s);
assert.equal((await d('state')).state.patients.length,1);
assert.equal((await other('state')).state.patients.length,0);
const item={name:'Sinov',kind:'Terapiya',price:123000,active:true};
await d('catalog',item,403);await reg('catalog',item,403);
const old=v;await a('catalog',item);
await a('catalog',{...item,version:old},409);
const x=(await d('catalog')).items.at(-1);
s.records.push({patient:'p',doctor:'doc',kind:'Terapiya',date:'2026-12-17',tooth:'11',id:'r',cost:1,toothDetails:{'11':{complaint:'',plan:item.name}},paid:20000});
s=await save(s);assert.equal(s.records[0].cost,123000);
await a('catalog',{...x,price:345000,active:false});
s=await save(s);assert.equal(s.records[0].cost,123000);assert.equal(s.records[0].paid,20000);
assert(!(await d('catalog')).items.some(y=>y.id===x.id));
await a('catalog',{...x,price:345000});
const post=(op,b)=>d('card',{op,patient:'p',...b});
await post('medical',{allergy:'A',conditions:'B',medications:'C'});
await post('status',{status:'Davolanmoqda'});
await post('recall',{date:'2027-01-30'});
await post('plan',{item:x.id,tooth:'11'});
const read=async()=>(await d('card?patient=p')).card;
await post('done',{id:(await read()).plans[0].id});
await post('file',{type:'Rozilik',data:'data:application/pdf;base64,JVBERi0xLjQK',date:'2026-12-17',tooth:''});
const card=await read();assert(card.plans[0].done&&card.log.length>=6&&card.allergy==='A');
const f='card?patient=p&file='+card.files[0].id;
assert((await a(f)).data.includes('pdf'));await other(f,null,403);await reg(f,null,403);
await other('card?patient=p',null,403);assert.equal((await reg('card?patient=p')).card.allergy,undefined);
await reg('card',{patient:'p',op:'status',status:'Faol'},403);
await d('treatment-history',{patient:'p',id:'r'},403,'DELETE');
assert.equal((await a('state')).state.extra40,undefined);
const ds=(await d('state')).state;
ds.records.push({patient:'p',id:'second',tooth:'12',kind:'Terapiya',date:'2026-12-17',toothDetails:{'12':{complaint:'',plan:item.name}}});
await d('state',{state:ds},200,'PUT');
const snapshot=(await a('state')).state;
assert.equal(snapshot.records.find(x=>x.id==='second').cost,345000);
assert.equal(snapshot.records.find(x=>x.id==='r').cost,123000);
assert.equal(snapshot.recalls40[0].date,'2027-01-30');
const regState=async()=>(await reg('state')).state;
const target=s=>s.records.find(x=>x.id==='r');
const charge=(amount,discount)=>({amount,discount,date:'2026-12-17'});
for(const f of [a,reg]){
 for(const bad of [charge(100,-1),charge(100,1.5),charge(103000,1),charge(0,123)]){
  const state=(await f('state')).state;
  target(state).payments=[bad];await f('state',{state},403,'PUT');
 }
}
const first=await regState();
target(first).payments=[charge(50000,10000)];
await reg('state',{state:first},200,'PUT');
const updated=(await a('state')).state;
assert.equal(target(updated).payments[0].discount,10000);
assert.equal(target((await d('state')).state).paymentStatus,'partial');
target(updated).payments.push(charge(40000,3000));
await save(updated);
assert.equal(target((await d('state')).state).paymentStatus,'paid');
assert.equal(target((await d('state')).state).payments,undefined);
const final=await regState();
assert.equal(target(final).payments.reduce((s,p)=>s+p.amount,0),90000);
target(final).payments[0].discount=0;
await reg('state',{state:final},403,'PUT');
await reg('treatment-history',{patient:'p',id:'r'},403,'DELETE');
await a('treatment-history',{patient:'p',id:'r'},200,'DELETE');
assert(!target((await a('state')).state));
console.log('PASS receipts, discounts, balance, delete');
console.log('PASS catalog, pricing, roles, conflicts, card, attachments, privacy');
}finally{proc.stdin.end();await once(proc,'exit');rmSync(dir,{recursive:true,force:true})}
