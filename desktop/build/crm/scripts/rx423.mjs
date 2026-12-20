import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
class E{
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.textContent='';this.classList={add(){},remove(){}}}
 setAttribute(k,v){this[k]=v}
 append(...items){for(const i of items){i.parent=this;this.children.push(i)}}
 add(o){this.append(o)}
 replaceChildren(...items){this.children=[];this.append(...items)}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 nodes(){return [this,...this.children.flatMap(x=>x.nodes())]}
 querySelector(t){return this.nodes().find(x=>x.tag===t)}
 reportValidity(){return true}
 showModal(){this.open=true}
 close(){this.open=false;this.onclose()}
 focus(){}
}
const body=new E('body'),settings=new E('article');
const row={name:'Demo',text:'Test A'},r={id:'r',patient:'p',kind:'Demo',date:'2026-12-20'};
const data={version:'1',templates:{drugs:[row],advice:[{name:'Demo Y',text:'Test B'}]},document:null};
let printed=[];
const c=vm.createContext({URLSearchParams,document:{createElement:t=>new E(t),body},Option:class extends E{constructor(label,val){super('option');this.value=val}},smIcon(){},el:()=>settings,
 state:{patients:[{id:'p',name:'Test Patient',passport:'PRIVATE',phone:'PRIVATE'}]},revision:'1',
 window:{addEventListener(){},removeEventListener(){},print(){printed=body.children.at(-1).nodes().map(n=>n.textContent)}},
 doctorDisplay:()=> 'Test doctor',date:s=>s.split('-').reverse().join('.'),reloadClinic:async()=>{c.revision=data.version},
 telegramCall:async(url,options)=>{
 if(options.body){const b=JSON.parse(options.body);assert.equal(b.version,data.version);data.document={...b,issued:r.date};data.version='2'}
 return structuredClone(data)
 }});
const rx=vm.runInContext(fs.readFileSync('web/rx.js','utf8')+';SMRx',c);
await rx.settings();assert.equal(settings.nodes().filter(x=>x.tag==='input').length,2);
await rx.open(r);const dialog=body.children[0];
for(const s of dialog.nodes().filter(n=>n.tag==='select')){s.value='0';s.onchange()}
await dialog.nodes().find(n=>n.textContent==='Saqlash va chop etish').onclick();
assert(printed.includes('Test A')&&printed.includes('Test B'));
assert(printed.includes('Sana · 20.12.2026'));assert(!printed.join('').includes('PRIVATE'));
assert.equal(body.children.length,0);
await rx.open(r);assert.equal(body.querySelector('input').value,'Demo');
assert.equal(body.nodes().filter(x=>x.tag==='textarea').at(-1).value,'Test B');
const css=fs.readFileSync('web/settings.css','utf8');
assert(css.includes('#orthoForm .most421 label')&&css.includes('body.rxPrinting>:not(.rxPaper)'));
console.log('PASS template selection, save, print-only sheet, private fields excluded, reopen');
