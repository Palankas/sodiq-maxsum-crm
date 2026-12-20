import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
class E{
 constructor(tag){this.style={};this.tag=tag;this.children=[];this.classList={add:k=>this.className+=' '+k};this.dataset={}}
 append(...items){this.children.push(...items)}
 add(...items){this.append(...items)}
 replaceChildren(...items){this.children=items}
 setAttribute(k,v){this[k]=v}
 all(){return [this,...this.children.flatMap(x=>x instanceof E?x.all():[])]}
}
const root=new E('section'),day=new Date(Date.now()+18000000).toISOString().slice(0,10);
const visit={patient:'p',tooth:'11 12 13',kind:'Ortopediya',bridges:[['11','12','13']],constructions:{11:'Test'},date:day};
const state={records:[visit],bookings:[{patient:'p',date:day,time:'11:00',status:'Kutmoqda'}],patients:[{id:'p',name:'Demo',patientNumber:5}]};
const ctx=vm.createContext({state,ui:String,staffRole:'doctor',name:()=> 'Demo',date:String,format:String,balance:()=>0,doctorName:String,SM41:{action:()=>new E('button')},document:{createElement:t=>new E(t)},alert:s=>{throw Error(s)}});
const desk=vm.runInContext(fs.readFileSync('web/bridge.js','utf8')+fs.readFileSync('web/desk.js','utf8')+';Desk',ctx);
desk.home(root,{lab:[]});
const all=root.all();
assert.equal(all.filter(x=>x.className?.includes('linked43')).length,2);
assert.equal(all.filter(x=>x.title==='Most · 11-12-13').length,3);
assert.equal(all.filter(x=>x.className?.includes('metric43')).length,4);
assert(all.some(x=>x.textContent==='11-12-13'));
await all.find(x=>x.title==='Most · 11-12-13').onclick();
assert(root.all().some(x=>x.textContent==='13-tish tarixi'));
ctx.staffRole='registrar';desk.home(root,{lab:[]});assert(!root.all().some(x=>x.className?.includes('formula43')));
state.bookings=[];desk.home(root,{lab:[]});
assert(root.all().some(x=>x.textContent==='Bemorni tanlang'));
console.log('PASS desktop dashboard cards, selected bridge, tooth history, registrar and empty queue');
const colors=desk.formula([
 visit,{tooth:'14',kind:'Ortopediya'},{tooth:'15',kind:'Terapiya'},{tooth:'16',kind:'Xirurgiya'},{tooth:'21',kind:'Implantatsiya'},{tooth:'22',kind:'Terapiya',plan:'kanal'}
],()=>{});
assert.equal(colors.all().filter(x=>x.dataset.tooth).length,32);
for(const [tooth,cls] of Object.entries({'11':'bridge43','14':'crown431','15':'done43','16':'surgery431','21':'implant43','22':'canal431'})){
 assert(colors.all().find(x=>x.dataset.tooth===tooth).className.includes(cls));
}
console.log('PASS FDI chart, 32 teeth, six treatment colors');
assert(!all.some(x=>x.children.includes('Smeta')));
const lab=new E('section'),top=new E('header'),connection=new E('div');
top.firstChild=new E('div');connection.lastChild=new E('span');
const job={id:'job',stage:'Tayyor',ready:day};
visit.id=job.id;state.records=[visit];let submitted=null;
Object.assign(ctx,{saving:false,revision:1,allowed:()=>true,Option:class extends E{constructor(label,value){super('option');this.label=label;this.value=value}},el:key=>({lab,top43:top,connection43:connection}[key]||new E('div')),telegramCall:async(path,opt)=>{if(opt)submitted=JSON.parse(opt.body);return {version:1,lab:[job]}},reloadClinic:async()=>{},route:()=>{},refresh:()=>{}});
const action=()=>lab.all().find(x=>x.children.includes('Qabul qilish'));
for(const role of ['technician','doctor','admin']){
 ctx.staffRole=role;await desk.showPage('lab');assert.equal(!!action(),role!=='technician',lab.textContent);
}
ctx.confirm=()=>false;await action().onclick();assert.equal(submitted,null);
ctx.confirm=()=>true;await action().onclick();assert.deepEqual(submitted,{op:'receive',id:'job',version:1});
job.stage='Qabul qilindi';job.received=day;job.receivedBy='admin';
await desk.showPage('lab');assert(!action());assert(lab.all().some(x=>x.textContent==='Qabul qilgan xodim · admin'));
console.log('PASS lab receipt control, confirmation, display and estimate removal');
