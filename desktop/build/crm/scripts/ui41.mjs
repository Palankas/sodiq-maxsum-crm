// Lightweight DOM doubles for the event handlers. No external browser required.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=file=>fs.readFileSync('web/'+file,'utf8');
const html=source('index.html');
for(const [,s] of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(s);
class Element{
 constructor(tag,text=''){this.tagName=tag.toUpperCase();this.textContent=text;this.children=[];this.dataset={};this.value=''}
 append(...args){this.children.push(...args)}
 add(...args){this.append(...args)}
 replaceChildren(...args){this.children=args}
 showModal(){this.open=true}
 close(value){this.returnValue=value;this.open=false;this.onclose()}
 remove(){this.removed=true}
 setAttribute(){}
 hasAttribute(){return false}
 focus(){}
 addEventListener(k,fn){this[k]=fn}
 dispatchEvent(e){this[e.type]?.()}
 matches(){return false}
 querySelectorAll(){return []}
 closest(){return this}
 before(...els){this.inserted=els}
}
const make=tag=>new Element(tag);
const form=()=>Object.assign(make('form'),{elements:{patient:make('select'),brand:make('select')}});
const body=make('body'),booking=form(),treatment=form(),plans=make('div');
const visit={id:'r',patient:'p',date:'2026-12-17',kind:'Terapiya',cost:100000,paid:20000};
const state={patients:[{name:'Demo O‘g‘li',patientNumber:12,id:'p'},{name:'Demo Test',patientNumber:13,id:'b'}],records:[visit]};
const ctx=vm.createContext({
 document:{createElement:make,body,addEventListener(){}},window:{addEventListener(){}},
 Event,MutationObserver:class{observe(){}},Option:class{},state,booking,treatment,
 yearButton:(text,onclick)=>Object.assign(new Element('button',text),{onclick}),
 number:x=>Number(x)||0,format:String,ui:String,doctorName:String,date:String,iso:String,name:String,
 today:'2026-12-17',saving:false,canFinance:()=>true,attachCalendar(){},save:async()=>true,refresh(){},route(){},
 staffRole:'admin',el:id=>id==='plans40'?plans:make('div'),procedurePrices:{},constructionPrices:{},priceOptions:()=>[],
 telegramCall:async()=>({items:['Z','A'].map(name=>({kind:'Terapiya',active:true,name,price:10}))})
});
const parts=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
vm.runInContext(source('bridge.js')+source('v41.js')+source('v40.js')+parts('function paidTotal','SM41.init()')+parts('function reportData','function renderReports')+';SM41.init();',ctx);
const app=vm.runInContext('SM41',ctx);
for(const f of [booking,treatment]){
 const select=f.elements.patient,[label,results]=select.inserted;
 const q=label.children[0];q.value="o'g'li de";q.oninput();assert.equal(results.children.length,1);
 results.children[0].onclick();assert.equal(select.value,'p');assert.equal(q.value,'');
 q.value='13';q.oninput();assert.equal(select.value,'');results.children[0].onclick();assert.equal(select.value,'b');
 assert.match(app.hint(q),/familiyasi/);
}
for(const yes of [false,true]){
 const result=app.confirmDelete(visit),d=body.children.at(-1);
 const buttons=d.children.at(-1).children;
 assert.deepEqual(buttons.map(x=>x.textContent),['Yo‘q','Ha']);
 buttons[+yes].onclick();assert.equal(await result,yes);
}
assert(!app.valid(80000,1,80000));
const plus=app.action(visit,true);assert.equal(plus.textContent,'+');assert.equal(plus.title,'To‘lov qo‘shish');assert.equal(app.action(visit).textContent,'To‘lov qo‘shish');plus.onclick();
const f=body.children.at(-1).children.at(-1),[amount,off,day]=f.children.map(x=>x.children[0]);
assert.equal(off.name,'discount');amount.value='50000';off.value='30000';f.oninput();
ctx.save=async()=>false;await f.onsubmit({preventDefault(){}});assert.equal(visit.payments,undefined);
ctx.save=async()=>true;await f.onsubmit({preventDefault(){}});
assert.equal(ctx.balance(visit),0);assert.equal(ctx.paidTotal(visit),70000);assert(app.action(visit).disabled);
assert.equal(ctx.reportData([visit],[],'2026-12-17',[]).income,50000);
await vm.runInContext('SM40.catalog()',ctx);
const groups=plans.children[1].children.slice(1);
assert.equal(groups.length,4);assert(groups.every(g=>g.open===false));assert.equal(groups[0].children[1].children[0].textContent,'A');
assert(html.includes('SM41.action(p.visit,true)')&&html.includes('SM41.action(r,true)'));
console.log('PASS search, selection, yes/no, receipt dialog, rollback, income, hints, groups');
assert(!source('v40.js').includes('Nazorat qabuli'));
assert(source('v40.js').includes('Keyingi qabullar'));
assert(!html.includes('#paymentList table{table-layout:fixed'));
assert(source('settings.css').includes('#payments button.payPlus'));
assert(app.action(visit,true).disabled);
console.log('PASS v42 compact receipt and debt actions, card without recall');
Element.prototype.classList={add(){},toggle(){}};
Element.prototype.prepend=function(child){this.children.unshift(child)};
Element.prototype.setAttribute=function(k,v){this[k]=String(v)};
ctx.document.createElementNS=(_,tag)=>make(tag);
const profile421=make('div');
ctx.el=id=>id==='card40'?profile421:make('div');
ctx.telegramCall=async()=>({items:[],card:{files:[],log:[]}});
state.bookings=[];
ctx.alert=message=>{throw new Error(message)};
ctx.balance=()=>0;
const sm40=vm.runInContext('SM40',ctx);
for(const [role,count] of [['admin',8],['doctor',7],['registrar',2]]){
 ctx.staffRole=role;
 await sm40.profile(state.patients[0]);
 const tabs=profile421.children[0].children;
 assert.equal(tabs.length,count);
 for(const b of tabs){
  assert.notEqual(b.dataset.tab,'Rejalar');assert.equal(b.children[0].tagName,'SVG');
  await b.onclick();assert.equal(b['aria-pressed'],'true');
  assert.equal(tabs.filter(x=>x['aria-pressed']==='true').length,1);
 }
}
assert(html.includes('visitActions(panel,v);\n   historyVisitControls(panel,v);'));
console.log('PASS selectable patient buttons by role, active section and action order');
ctx.staffRole='admin';
await sm40.profile({...state.patients[0],phone:'90 000 00 00'});
const contact=profile421.children[1].children[0].children;
assert.equal(contact[0].href,'tel:+998900000000');
assert.equal(contact[1].href,'https://t.me/+998900000000');
assert(!source('v40.js').includes('Bemor holati'));
vm.runInContext(parts('function historyVisitControls','function visitActions'),ctx);
ctx.staffUsername='test';ctx.canFinance=()=>ctx.staffRole!=='doctor';
for(const [role,n] of [['admin',5],['doctor',3],['registrar',1]]){
 ctx.staffRole=role;const box=make('div');
 ctx.historyVisitControls(box,{kind:'Ortopediya',doctor:'test',cost:1000});
 const icons=box.children[0].children;
 assert.equal(icons.length,n);
 assert(icons.every(b=>b.children[0].tagName==='SVG'&&b['aria-label']));
 assert.equal(icons.some(b=>b['aria-label'].includes('o‘chirish')),role==='admin');
}
console.log('PASS phone, Telegram and history icon permissions');
