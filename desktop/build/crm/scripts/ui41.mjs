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
vm.runInContext(source('v41.js')+source('v40.js')+parts('function paidTotal','SM41.init()')+parts('function reportData','function renderReports')+';SM41.init();',ctx);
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
assert.equal(groups.length,4);assert.equal(groups[0].children[1].children[0].textContent,'A');
assert(html.includes('SM41.action(p.visit,true)')&&html.includes('SM41.action(r,true)'));
console.log('PASS search, selection, yes/no, receipt dialog, rollback, income, hints, groups');
assert(!source('v40.js').includes('Nazorat qabuli'));
assert(source('v40.js').includes('Keyingi qabullar'));
assert(!html.includes('#paymentList table{table-layout:fixed'));
assert(source('settings.css').includes('#payments button.payPlus'));
assert(app.action(visit,true).disabled);
console.log('PASS v42 compact receipt and debt actions, card without recall');
