const SM40=(()=>{
 let list=[],seq=0,version=null;
 const request=(path,data)=>telegramCall('/api/staff/'+path,data?{method:'POST',body:JSON.stringify(data)}:{});
 const node=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt!=null)a.textContent=['button','label','h2','h3','summary','small'].includes(tag)?ui(txt):txt;if(cls)a.className=cls;return a};
 const act=(txt,fn,cls='')=>{const a=node('button',txt,cls);a.type='button';a.onclick=async()=>{a.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{a.disabled=false}};return a};
 const line=(...els)=>{const a=node('div',null,'line40');a.append(...els);return a};
 const input=(parent,label,val='',tag='input')=>{const f=node(tag),l=node('label',label);f.value=val||'';l.append(f);parent.append(l);return f};
 const choose=(parent,label,items,val)=>{const f=input(parent,label,'','select');for(const x of items)f.add(new Option(...(Array.isArray(x)?x:[ui(x),x])));if(val!=null)f.value=val;return f};
 const kinds=['Terapiya','Xirurgiya','Ortopediya','Implantatsiya'];
 const money=v=>format(v)+' so‘m';
 function rates(k){return Object.fromEntries(list.filter(x=>x.kind===k&&x.active).map(x=>[x.name,x.price]))}
 async function load(){
 const r=await request('catalog');list=r.items;version=r.version;
 for(const k of kinds.slice(0,2))procedurePrices[k]=Object.fromEntries(Object.entries(rates(k)).map(([n,p])=>[n.toLowerCase(),p]));
 for(const n of Object.keys(constructionPrices))delete constructionPrices[n];
 Object.assign(constructionPrices,rates(kinds[2]));
 const f=treatment.elements.brand,old=f.value;f.replaceChildren(...priceOptions(rates(kinds[3]),'Implantni tanlang'));f.value=old;
 for(const select of el('constructionFields').querySelectorAll('select')){const x=select.value;select.replaceChildren(...priceOptions(constructionPrices,'Konstruksiyani tanlang'));select.value=x}
 for(const select of el('toothDetailsFields').querySelectorAll('select'))select.replaceChildren(...priceOptions(procedurePrices[treatment.elements.kind.value]||{},'Tanlang va rejaga qo‘shing'));
 }
 async function catalog(){
 if(staffRole!=='admin')return;
 const root=el('plans40');root.replaceChildren();await load();
 const editor=node('article'),results=node('article');root.replaceChildren(editor,results);
 function edit(x={}){
 editor.replaceChildren(node('h2',x.id?'Rejani tahrirlash':'Yangi davo rejasi'));
 const fields=line();editor.append(fields);
 const k=choose(fields,'Bo‘lim',kinds,x.kind),n=input(fields,'Davo rejasi',x.name),p=input(fields,'Narx (so‘m)',String(x.price??'')),on=choose(fields,'Holat',['Faol','Nofaol'],x.active===false?'Nofaol':'Faol');
 n.dataset.hint='Davo rejasi nomini kiriting';p.dataset.hint='Narxni butun so‘mda kiriting';k.disabled=!!x.id;p.inputMode='numeric';n.maxLength=80;
 editor.append(line(act('Saqlash',async()=>{
 if(!/^\d+$/.test(p.value.trim())||!n.value.trim())throw Error('Nom va butun narxni kiriting.');
 await request('catalog',{version,id:x.id,kind:k.value,name:n.value.trim(),price:Number(p.value),active:on.value==='Faol'});
 await reloadClinic();await catalog();
 },'primary'),act('Yangi reja',()=>edit())));
 }
 edit();results.append(node('h2','Davo rejalari'));
 for(const k of kinds){
 const items=list.filter(x=>x.kind===k).sort((a,b)=>Number(b.active)-Number(a.active)||a.name.localeCompare(b.name,'uz',{numeric:true}));
 const group=node('details',null,'group41');group.open=false;
 group.append(node('summary',ui(k)+' · '+items.length));results.append(group);
 if(!items.length)group.append(node('p','Bu bo‘limda reja yo‘q.'));
 for(const x of items)group.append(line(node('strong',ui(x.name)),node('span',money(x.price)),node('small',x.active?'Faol':'Nofaol'),act('Tahrirlash',()=>{edit(x);editor.scrollIntoView({block:'center'})})));}
 }
 async function profile(p,tab='Umumiy'){
 const root=el('card40'),turn=++seq;root.replaceChildren(node('small','Yuklanmoqda…'));
 const path='card?patient='+encodeURIComponent(p.id);
 const [r]=await Promise.all([request(path),load()]);if(turn!==seq)return;
 const c=r.card,clinical=staffRole!=='registrar',financial=staffRole!=='doctor';
 const rows=state.records.filter(x=>x.patient===p.id),panel=node('div',null,'body40'),menu=line();
 const tabs=['Umumiy',...(clinical?['Anamnez','Tish tarixi','Fotogalereya','Rentgen','Hujjatlar','O‘zgarishlar']:[]),...(financial?['Moliya']:[])];
 const draw=async name=>{
 tab=name;panel.replaceChildren();for(const a of menu.children){const active=a.dataset.tab===tab;a.classList.toggle('primary',active);a.setAttribute('aria-pressed',active)}
 const save=async(op,data)=>{await request('card',{patient:p.id,version:r.version,op,...data});await reloadClinic();refresh();await profile(p,tab)};
 if(name==='Umumiy'){
 const top=line();panel.append(top);
 top.classList.add('contact422');
 const digits=String(p.phone||'').replace(/\D/g,'');
 const num=digits.length===9?'998'+digits:digits;
 for(const [key,label,url] of [['phone','Qo‘ng‘iroq','tel:+'+num],['bots','Telegram','https://t.me/+'+num]]){
   const a=node('a',label);smIcon(a,key,label,true);
   if(/^[1-9][0-9]{6,14}$/.test(num)){
     a.href=url;
     if(key==='bots'){a.target='_blank';a.rel='noopener noreferrer'}
   }else{a.setAttribute('aria-disabled','true');a.title='Telefon raqami kiritilmagan yoki noto‘g‘ri'}
   top.append(a);
 }
 panel.append(node('h3','Keyingi qabullar'));
 const upcoming=state.bookings.filter(b=>b.patient===p.id&&b.date>=today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 if(!upcoming.length)panel.append(node('p','Navbat belgilanmagan'));
 for(const b of upcoming)panel.append(node('p',date(b.date)+' · '+b.time+' · '+b.doctor));
 if(!isDoctor())panel.append(act('Qabulga yozish',()=>{location.hash='calendar';booking.elements.patient.value=p.id;booking.elements.doctor.value=p.registeredDoctor||'';booking.elements.date.value=date(today);booking.scrollIntoView()}));
 }else if(name==='Anamnez'){
 const a=input(panel,'Allergiyalar',c.allergy,'textarea'),b=input(panel,'Surunkali kasalliklar',c.conditions,'textarea'),d=input(panel,'Dorilar',c.medications,'textarea');
 panel.append(act('Saqlash',()=>save('medical',{allergy:a.value,conditions:b.value,medications:d.value}),'primary'));
 }else if(name==='Tish tarixi'){
 const all=[...new Set(rows.flatMap(x=>String(x.tooth||'').split(' ')).filter(Boolean))].sort();
 const t=choose(panel,'Tish',all),out=node('div');panel.append(out);t.onchange=()=>{out.replaceChildren();for(const v of rows.filter(x=>String(x.tooth||'').split(' ').includes(t.value)))out.append(node('p',[date(v.date),v.kind,v.bridges?.find(g=>g.includes(t.value))?.join('-'),plan431(v.toothDetails?.[t.value]?.plan||v.constructions?.[t.value]||v.brand||v.plan),v.note].filter(Boolean).join(' · ')))};t.onchange();
 }else if(name==='Moliya'){
 for(const [k,fn] of [['Jami',v=>number(v.cost)],['To‘langan',paidTotal],['Chegirma',SM41.discount],['Qarz',balance]])panel.append(line(node('strong',k),node('span',money(rows.reduce((a,b)=>a+fn(b),0)))));
 for(const v of rows)panel.append(node('p',[date(v.date),v.kind,money(paidTotal(v))+' / '+money(v.cost)].join(' · ')));
 }else if(name==='O‘zgarishlar'){
 for(const e of c.log){const d=new Date(e.at);panel.append(node('p',d.toLocaleString('uz-UZ')+' · '+e.by+' · '+e.action))}
 }else{
 const types=name==='Fotogalereya'?['Oldin','Keyin']:name==='Rentgen'?['Rentgen']:['Shartnoma','Rozilik','Hujjat'];
 const fields=line();panel.append(fields);const type=choose(fields,'Tur',types),d=input(fields,'Sana',date(today)),t=input(fields,'Tish (ixtiyoriy)'),file=input(panel,'Fayl · 5 MB gacha');
 file.type='file';file.accept='image/jpeg,image/png'+(name==='Fotogalereya'?'':',application/pdf');
 panel.append(act('Faylni saqlash',async()=>{
 const f=file.files[0];if(!f||f.size>5*1024*1024||!iso(d.value))throw Error('Fayl va sanani tekshiring.');
 const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)});
 await save('file',{data,type:type.value,tooth:t.value.trim(),date:iso(d.value)})
 },'primary'));
 const filter=input(panel,'Sana yoki tish bo‘yicha qidirish'),out=node('div',null,'grid40');panel.append(out);
 for(const item of c.files.filter(i=>types.includes(i.type)).sort((a,b)=>b.date.localeCompare(a.date))){
 const title=[item.type,date(item.date),item.tooth].join(' · '),box=node('div');box.append(node('strong',title));out.append(box);
 const fetchData=async()=>(await request(path+'&file='+item.id)).data;
 if(item.mime.startsWith('image/')){const img=node('img');img.alt=title;box.append(img);fetchData().then(data=>img.src=data).catch(()=>img.alt='Yuklanmadi')}
 box.append(act('Yuklab olish',async()=>{const a=node('a');a.href=await fetchData();a.download='SM-'+item.date+'.'+item.mime.split('/')[1];a.click()}));
 }
 filter.oninput=()=>{for(const box of out.children)box.hidden=!box.textContent.includes(filter.value)};
 }
 };
 menu.classList.add('tabs421');for(const k of tabs){const b=act(k,()=>draw(k));b.dataset.tab=k;smIcon(b,k,k,true);menu.append(b)}
 root.replaceChildren(menu,panel);await draw(tab);
 }
 function isDoctor(){return staffRole==='doctor'}
 return {load,catalog,profile,implant:()=>rates('Implantatsiya')[treatment.elements.brand.value]||0};
})();

function smIcon(button,key,title,caption=false){
 const icons={
  backup:'M3 3h18v7H3zM3 14h18v7H3zM6 6h2m-2 11h2',
  rx:'M5 3h14v18H5z M9 9h6m-3-3v6m-4 4h8',
  work:'M6 4h12a2 2 0 0 1 2 2v15H4V6a2 2 0 0 1 2-2Z M9 2h6v5H9z M8 12h8m-8 4h5',
  receipt:'M3 6h18v13H3Z M3 10h18 M12 12v5m-2.5-2.5h5',
  phone:'M6 3H3a17 17 0 0 0 18 18v-5l-5-2-2 2a15 15 0 0 1-6-6l2-2-2-5Z',
  catalog:'M5 4h14v17H5zM9 2h6v4H9zM8 11h8M8 16h6',
  appearance:'M2 3h20v14H2zM12 17v4m-5 0h10M8 13l4-7 4 7M10 11h4',
  accounts:'M3 20a7 7 0 0114 0M14 7a4 4 0 11-8 0 4 4 0 018 0M17 4a4 4 0 010 7m1 3q4 1 4 6',
  bots:'M2 10L22 3l-4 18-7-6-4 3v-5z M7 13l10-6-6 8',
  updates:'M4 9a9 9 0 0116-2l1 2m0-6v6h-6M20 15a9 9 0 01-16 2l-1-2m0 6v-6h6M12 7v9m-3-3 3 3 3-3',
  connection:'M3 3h18v7H3zM3 14h18v7H3zM6 6h2m-2 11h2',
  Umumiy:'M4 21v-2a6 6 0 016-6h4a6 6 0 016 6v2 M16 7a4 4 0 11-8 0 4 4 0 018 0Z',
  Anamnez:'M5 3h14v18H5z M8 9h8m-4-4v8m-4 4h8',
  'Tish tarixi':'M12 5C3 0 1 7 5 14c2 9 4 9 5 3q2-8 4 0c1 6 3 6 5-3 4-7 2-14-7-9Z',
  Fotogalereya:'M3 4h18v16H3z M3 17l5-5 4 4 4-5 5 5 M10 8a1 1 0 11-2 0 1 1 0 012 0',
  Rentgen:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m2-4h14M9 7l2 10m4-10-2 10',
  Hujjatlar:'M3 20V4h7l3 3h8v13H3z M3 10h18',
  'O‘zgarishlar':'M3 4v6h6M3 10a9 9 0 119 11 9 9 0 01-8-5m8-9v5l4 2',
  Moliya:'M20 8H3V6l15-3v5 M3 8v12h18V8h-1 M21 12h-6v4h6',
  edit:'M4 16L16 4a3 3 0 014 4L8 20l-5 1z M14 6l4 4',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
 };
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
 path.setAttribute('d',icons[key]);svg.append(path);button.title=ui(title);button.setAttribute('aria-label',ui(title));
 if(caption)button.prepend(svg);else button.replaceChildren(svg);
}
