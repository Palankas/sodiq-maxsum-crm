import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
class E {
 constructor(tag){this.tag=tag;this.children=[]}
 append(...els){for(const el of els){if(typeof el!=='string')el.parent=this;this.children.push(el)}}
 get lastChild(){return this.children.at(-1)}
 get firstChild(){return this.children[0]}
 before(){}
 remove(){this.parent.children.splice(this.parent.children.indexOf(this),1)}
 add(){}
 querySelectorAll(tag){return this.children.flatMap(e=>e.tag===tag?[e]:e.querySelectorAll?.(tag)||[])}
 querySelector(tag){return this.querySelectorAll(tag)[0]}
}
const B=vm.runInNewContext(fs.readFileSync('web/bridge.js','utf8')+';Bridge',{document:{createElement:t=>new E(t)},Option:class{}});
assert.equal(B.span('12','22').join('-'),'12-11-21-22');
assert.equal(B.span('31','42').join('-'),'31-41-42');
assert.equal(B.span('11','41').length,0);
const host=new E('div'),ids=[],groups=[],data={};
function render(g=[]){
 ids.push(...g);host.children=[];
 for(const t of ids){const row=new E('label');row.append(new E('text'),new E('select'));host.append(row)}
 B.editor(host,ids,groups,render,data);
}
render();host._most.children[2].onclick();
assert.equal(ids.join('-'),'11-12-13');
assert.equal(host.children.filter(x=>!x.hidden).length,1);
const input=host.querySelector('select');input.value='fulsirkon';input.oninput();
const record={kind:'Ortopediya',tooth:ids.join(' '),constructions:data,bridges:groups};
assert(B.valid(record));assert.equal(B.label(record),'11-12-13');
assert.equal(JSON.stringify(B.entries(record)),'[["11-12-13","fulsirkon"]]');
host._most.children[3].onclick();assert.equal(host.children.filter(x=>!x.hidden).length,3);
assert.equal(B.entries(record).length,3);
console.log('PASS bridge controls, FDI, display and material');
const chart=vm.runInNewContext(fs.readFileSync('web/ortho-chart.js','utf8')+';OrthoChart');
const links=[['11','12','13'],['35','36']];
const mixed={kind:'Ortopediya',tooth:'11 12 13 14 35 36',bridges:links,constructions:{11:'A',12:'A',13:'A',14:'A',35:'B',36:'B'}};
assert(B.valid(mixed));
assert.equal(B.label(mixed),'11-12-13 · 14 · 35-36');
assert.equal(B.entries(mixed).length,3);
for(const interactive of [true,false]){
 const sel=new Set(mixed.tooth.split(' '));
 const svg=chart.svg(sel,interactive,links);
 assert.equal(svg.match(/stroke="#0065bd"/g).length,3);
 assert.equal(svg.match(/<circle /g).length,5);
 assert(!chart.svg(sel,interactive,[]).includes('<circle '));
 if(!interactive)fs.writeFileSync('/tmp/ortho422.svg',svg);
}
console.log('PASS grouped work card and PDF diagrams, two bridges and an isolated tooth');
