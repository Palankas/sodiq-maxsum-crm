const SM40=(()=>{
 let list=[],seq=0,version=null;
 const request=(path,data)=>telegramCall('/api/staff/'+path,data?{method:'POST',body:JSON.stringify(data)}:{});
 const node=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt!=null)a.textContent=txt;if(cls)a.className=cls;return a};
 const act=(txt,fn,cls='')=>{const a=node('button',txt,cls);a.type='button';a.onclick=async()=>{a.disabled=true;try{await fn()}catch(e){alert(e.message)}finally{a.disabled=false}};return a};
 const line=(...els)=>{const a=node('div',null,'line40');a.append(...els);return a};
 const input=(parent,label,val='',tag='input')=>{const f=node(tag),l=node('label',label);f.value=val||'';l.append(f);parent.append(l);return f};
 const choose=(parent,label,items,val)=>{const f=input(parent,label,'','select');for(const x of items)f.add(new Option(...(Array.isArray(x)?x:[x,x])));if(val!=null)f.value=val;return f};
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
 k.disabled=!!x.id;p.inputMode='numeric';n.maxLength=80;
 editor.append(line(act('Saqlash',async()=>{
 if(!/^\d+$/.test(p.value.trim())||!n.value.trim())throw Error('Nom va butun narxni kiriting.');
 await request('catalog',{version,id:x.id,kind:k.value,name:n.value.trim(),price:Number(p.value),active:on.value==='Faol'});
 await reloadClinic();await catalog();
 },'primary'),act('Yangi reja',()=>edit())));
 }
 edit();results.append(node('h2','Davo rejalari'));
 for(const k of kinds){results.append(node('h3',k));for(const x of list.filter(x=>x.kind===k))results.append(line(node('strong',x.name),node('span',money(x.price)),node('small',x.active?'Faol':'Nofaol'),act('Tahrirlash',()=>{edit(x);editor.scrollIntoView({block:'center'})})));}
 }
 function plus(months){const d=new Date(today+'T12:00:00');const target=new Date(d.getFullYear(),d.getMonth()+months,1,12);target.setDate(Math.min(d.getDate(),new Date(target.getFullYear(),target.getMonth()+1,0).getDate()));return [target.getFullYear(),String(target.getMonth()+1).padStart(2,'0'),String(target.getDate()).padStart(2,'0')].join('-')}
 async function profile(p,tab='Umumiy'){
 const root=el('card40'),turn=++seq;root.replaceChildren(node('small','Yuklanmoqda…'));
 const path='card?patient='+encodeURIComponent(p.id);
 const [r]=await Promise.all([request(path),load()]);if(turn!==seq)return;
 const c=r.card,clinical=staffRole!=='registrar',financial=staffRole!=='doctor';
 const rows=state.records.filter(x=>x.patient===p.id),panel=node('div',null,'body40'),menu=line();
 const tabs=['Umumiy',...(clinical?['Anamnez','Rejalar','Tish tarixi','Fotogalereya','Rentgen','Hujjatlar','O‘zgarishlar']:[]),...(financial?['Moliya']:[])];
 const draw=async name=>{
 tab=name;panel.replaceChildren();for(const a of menu.children)a.classList.toggle('primary',a.textContent===tab);
 const save=async(op,data)=>{await request('card',{patient:p.id,version:r.version,op,...data});await reloadClinic();refresh();await profile(p,tab)};
 if(name==='Umumiy'){
 const top=line();panel.append(top);
 const st=choose(top,'Bemor holati',['Faol','Davolanmoqda','Yakunlangan','Arxiv'],c.status);st.disabled=!clinical;
 if(clinical)top.append(act('Holatni saqlash',()=>save('status',{status:st.value})));
 const num=(p.phone||'').replace(/\D/g,'');
 if(num.length>=7)for(const [label,url] of [['Qo‘ng‘iroq','tel:+'+num],['Telegram','https://t.me/+'+num]]){const a=node('a',label);a.href=url;a.target='_blank';a.rel='noreferrer';top.append(a)}
 panel.append(node('h3','Keyingi qabullar'));
 const upcoming=state.bookings.filter(b=>b.patient===p.id&&b.date>=today).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 if(!upcoming.length)panel.append(node('p','Navbat belgilanmagan'));
 for(const b of upcoming)panel.append(node('p',date(b.date)+' · '+b.time+' · '+b.doctor));
 if(!isDoctor())panel.append(act('Qabulga yozish',()=>{location.hash='calendar';booking.elements.patient.value=p.id;booking.elements.doctor.value=p.registeredDoctor||'';booking.elements.date.value=date(c.recall||today);booking.scrollIntoView()}));
 panel.append(node('h3','Nazorat qabuli · '+date(c.recall)));
 if(clinical)panel.append(line(...[3,6,12].map(m=>act(m+' oy · '+date(plus(m)),()=>save('recall',{date:plus(m)}))),act('Bekor qilish',()=>save('recall',{date:''}))));
 }else if(name==='Anamnez'){
 const a=input(panel,'Allergiyalar',c.allergy,'textarea'),b=input(panel,'Surunkali kasalliklar',c.conditions,'textarea'),d=input(panel,'Dorilar',c.medications,'textarea');
 panel.append(act('Saqlash',()=>save('medical',{allergy:a.value,conditions:b.value,medications:d.value}),'primary'));
 }else if(name==='Rejalar'){
 const fields=line();panel.append(fields);const t=input(fields,'Tish raqami'),x=choose(fields,'Davo rejasi',list.filter(i=>i.active).map(i=>[i.kind+' · '+i.name+' · '+money(i.price),i.id]));
 panel.append(act('Rejaga qo‘shish',()=>save('plan',{item:x.value,tooth:t.value.trim()}),'primary'));
 panel.append(node('p','Rejalashtirilgan muolaja qarzga kiritilmaydi. Davolash yozuvini alohida saqlang.'));
 for(const i of c.plans)panel.append(line(node('strong',i.tooth+' · '+i.name),node('span',money(i.price)),node('span',i.done?'Bajarilgan':'Rejada'),act(i.done?'Qayta ochish':'Bajarildi',()=>save('done',{id:i.id}))));
 }else if(name==='Tish tarixi'){
 const all=[...new Set(rows.flatMap(x=>String(x.tooth||'').split(' ')).filter(Boolean))].sort();
 const t=choose(panel,'Tish',all),out=node('div');panel.append(out);t.onchange=()=>{out.replaceChildren();for(const v of rows.filter(x=>String(x.tooth||'').split(' ').includes(t.value)))out.append(node('p',[date(v.date),v.kind,v.toothDetails?.[t.value]?.plan||v.constructions?.[t.value]||v.brand||v.plan,v.note].filter(Boolean).join(' · ')))};t.onchange();
 }else if(name==='Moliya'){
 for(const [k,fn] of [['Jami',v=>number(v.cost)],['To‘langan',paidTotal],['Qarz',balance]])panel.append(line(node('strong',k),node('span',money(rows.reduce((a,b)=>a+fn(b),0)))));
 for(const v of rows)panel.append(node('p',[date(v.date),v.kind,money(paidTotal(v))+' / '+money(v.cost)].join(' · ')));
 }else if(name==='O‘zgarishlar'){
 for(const e of c.log){const d=new Date(e.at);panel.append(node('p',d.toLocaleString('ru-RU')+' · '+e.by+' · '+e.action))}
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
 for(const k of tabs)menu.append(act(k,()=>draw(k)));
 root.replaceChildren(menu,panel);await draw(tab);
 }
 function isDoctor(){return staffRole==='doctor'}
 return {load,catalog,profile,implant:()=>rates('Implantatsiya')[treatment.elements.brand.value]||0};
})();
