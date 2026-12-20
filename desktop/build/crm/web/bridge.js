const terms431=Object.freeze({"udaleniya": "Tish olish", "slojniy udaleniya": "Murakkab tish olish", "detskiy udaleniya": "Bolalarda tish olish", "chistka": "Tish tozalash", "ottok": "Oqimni ta’minlash", "sirkon naneseniya": "Qoplamali sirkoniy", "fulsirkon": "Yaxlit sirkoniy", "shtampovka titan": "Shtamplangan titan", "shtampovka supergold": "Shtamplangan Supergold", "litoy titan": "Quyma titan", "litoy supergold": "Quyma Supergold", "vremenniy pmma": "Vaqtinchalik PMMA", "vremenniy trantemp": "Vaqtinchalik Trantemp"});
function uz431(s){return typeof s==='string'&&Object.hasOwn(terms431,s.toLowerCase())?terms431[s.toLowerCase()]:s}
function plan431(s){return typeof s==='string'?s.split(/([,;\n])/).map(x=>x.trim()?x.replace(x.trim(),uz431(x.trim())):x).join(''):s}
function priceKey431(k){return Object.keys(terms431).find(x=>terms431[x].toLowerCase()===k)||k}
const Bridge=(()=>{
 const arches=['18 17 16 15 14 13 12 11 21 22 23 24 25 26 27 28','48 47 46 45 44 43 42 41 31 32 33 34 35 36 37 38'].map(s=>s.split(' '));
 function span(a,b){
   const row=arches.find(x=>x.includes(a)&&x.includes(b));
   if(!row||a===b)return [];
   const i=row.indexOf(a),j=row.indexOf(b);
   return i<j?row.slice(i,j+1):row.slice(j,i+1).reverse();
 }
 function valid(r){
   if(r.bridges===undefined)return true;
   if(r.kind!=='Ortopediya'||!Array.isArray(r.bridges)||r.bridges.length>16)return false;
   const used=new Set(),ids=String(r.tooth||'').split(' ');
   for(const g of r.bridges){
     if(!Array.isArray(g)||g.length<2||g.length>16||JSON.stringify(span(g[0],g.at(-1)))!==JSON.stringify(g))return false;
     const material=r.constructions?.[g[0]];
     if(typeof material!=='string'||!material.trim())return false;
     for(const t of g){
       if(used.has(t)||!ids.includes(t)||r.constructions[t]!==material)return false;
       used.add(t);
     }
   }
   return true;
 }
 function parts(ids,groups){
   const seen=new Set(),out=[];
   for(const t of ids)if(!seen.has(t)){
     const g=groups?.find(x=>x.includes(t))||[t];out.push(g);g.forEach(k=>seen.add(k));
   }
   return out;
 }
 const label=r=>r.bridges?.length?parts(r.tooth.split(' '),r.bridges).map(g=>g.join('-')).join(' · '):r.tooth;
 const entries=r=>parts(Object.keys(r.constructions||{}),r.bridges).map(g=>[g.join('-'),r.constructions[g[0]]]);
 function editor(host,ids,groups,redraw,store){
   let bar=host._most;
   if(!bar){
     bar=host._most=document.createElement('div');bar.className='most421';host.before(bar);
     for(const [title,value] of [['Birinchi tish','11'],['Oxirgi tish','13']]){
       const field=document.createElement('label'),sel=document.createElement('select');
       field.append(title,sel);sel.title=title;
       for(const t of arches.flat())sel.add(new Option(t,t));
       sel.value=value;sel.oninput=e=>e.stopPropagation();bar.append(field);
     }
   }
   if(host.id==='orthoConstruct'&&bar._groups!==groups){
     bar._groups=groups;
     const pair=groups[0]||ids;
     const [start,end]=bar.querySelectorAll('select');
     start.value=pair[0]||'11';end.value=pair.length>1?pair.at(-1):'13';
   }
   bar.hidden=host.hidden;if(bar.hidden)return;
   while(bar.children.length>2)bar.lastChild.remove();
   const add=(title,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;bar.append(b)};
   add('Most yaratish',()=>{
     const g=span(...Array.from(bar.querySelectorAll('select'),s=>s.value));
     if(!g.length)return alert('Bitta jag‘dagi ikki xil tishni tanlang.');
     if(groups.some(x=>x.some(t=>g.includes(t))))return alert('Bu oraliqda boshqa most bor. Avval uni ajrating.');
     groups.push(g);redraw(g);
   });
   for(const g of [...groups]){
     if(!g.every(t=>ids.includes(t))){groups.splice(groups.indexOf(g),1);continue}
     add(g.join('-')+' · Ajratish',()=>{groups.splice(groups.indexOf(g),1);redraw([])});
   }
   const rows=[...host.children],controls=rows.map(r=>r.querySelector('select'));
   for(const [i,t] of ids.entries()){
     const g=groups.find(x=>x.includes(t)),row=rows[i],s=controls[i];
     const hidden=!!g&&g[0]!==t;
     row.hidden=hidden;s.required=!hidden;
     const text=g?'Most · '+g.join('-'):'Konstruksiya · '+t;
     (row.querySelector('legend')||row.firstChild).textContent=text;
     function sync(){
       for(const k of g||[t]){
         const other=controls[ids.indexOf(k)];other.value=s.value;
         if(store)store[k]=s.value;
       }
     }
     s.oninput=hidden?null:sync;
     if(!hidden)sync();
   }
 }
 return {span,valid,label,entries,editor};
})();
