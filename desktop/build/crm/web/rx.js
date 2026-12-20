const SMRx=(()=>{
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=typeof ui==='function'&&['label','h2','h3','p','button'].includes(tag)?ui(text):text;if(cls)n.className=cls;return n};
 const button=(label,click,primary=false)=>{const b=node('button',label,primary?'primary':'');b.type='button';b.onclick=click;return b};
 const api=(query='',data)=>telegramCall('/api/staff/rx'+query,data?{method:'POST',body:JSON.stringify(data)}:{});
 function field(host,title,value,max,required=false){
   const l=node('label',title),f=node(max>120?'textarea':'input');
   f.value=value||'';f.maxLength=max;f.required=required;f.title=title;
   if(max>120)f.rows=max>2000?5:2;
   l.append(f);host.append(l);return f;
 }
 function list(host,advice=false,template=false){
   const box=node('div',null,'rxList');host.append(box);
   function add(item={}){
     const row=node('div',null,'rxRow');box.append(row);
     field(row,advice?'Tavsiya nomi':'Dori nomi',item.name,120,true);
     field(row,advice?'Tavsiya matni':template?'Qo‘llash tartibi (ixtiyoriy)':'Doza, qo‘llash usuli, tezligi va muddati',item.text,2000,advice||!template);
     const del=button('Olib tashlash',()=>{if(!template||confirm('Shablon ro‘yxatdan olib tashlansinmi?'))row.remove()});
     smIcon(del,'trash','Olib tashlash');row.append(del);
     return row;
   }
   return {add,values:()=>[...box.children].map(row=>({name:row.querySelector('input').value.trim(),text:row.querySelector('textarea').value.trim()}))};
 }
 function select(host,label,items,apply){
   if(!items.length)return;
   const sel=node('select');sel.setAttribute('aria-label',label);sel.add(new Option(label,''));
   items.forEach((x,i)=>sel.add(new Option(x.name,String(i))));
   sel.onchange=()=>{if(sel.value!=='')apply(items[Number(sel.value)]);sel.value=''};
   host.append(sel);
 }
 async function save(data){
   const result=await api('',data);
   await reloadClinic();
   return result.version;
 }
 async function settings(){
   const host=el('rxSettings');host.textContent='Yuklanmoqda…';
   try{
     const info=await api('?op=templates');
     const form=node('form',null,'rxForm'),status=node('output');
     host.replaceChildren(node('h2','Tavsiya va retsept'),node('p','Shablonlar yangi hujjatlarga qo‘shiladi. Avval berilgan retseptlar o‘zgarmaydi.'),form);
     form.append(node('h3','Dorilar'));const drugs=list(form,false,true);
     info.templates.drugs.forEach(x=>drugs.add(x));
     form.append(button('+ Dori qo‘shish',()=>drugs.add().querySelector('input').focus()),node('h3','Tavsiyalar'));
     const advice=list(form,true,true);info.templates.advice.forEach(x=>advice.add(x));
     const submit=node('button','Shablonlarni saqlash','primary');
     form.append(button('+ Tavsiya qo‘shish',()=>advice.add().querySelector('input').focus()),submit,status);
     form.oninput=()=>status.textContent='';
     form.onsubmit=async e=>{
       e.preventDefault();submit.disabled=true;status.textContent='';
       try{info.version=await save({op:'templates',version:info.version,drugs:drugs.values(),advice:advice.values()});status.textContent='Shablonlar saqlandi.'}
       catch(err){status.textContent=err.message}finally{submit.disabled=false}
     };
   }catch(err){host.textContent=err.message}
 }
 function printSheet(p,visit,doc){
   const paper=node('section',null,'rxPaper');
   paper.append(node('h1','Sodiq Maxsum'),node('h2',doc.drugs.length?(doc.advice?'Tavsiya va retsept':'Dori retsepti'):'Tavsiyalar'),
     node('p','Sana · '+date(doc.issued)),node('p','Bemor · '+p.name+(p.year?' ('+p.year+')':'')),
     node('p','Davolovchi vrach · '+doctorDisplay(visit)),node('p','Tashrif · '+date(visit.date)+' · '+visit.kind));
   if(doc.drugs.length){
     paper.append(node('h3','Dori retsepti'));
     doc.drugs.forEach((x,i)=>{const row=node('div');row.append(node('strong',(i+1)+'. '+x.name),node('p',x.text));paper.append(row)});
   }
   if(doc.advice)paper.append(node('h3','Tavsiyalar'),node('p',doc.advice));
   paper.append(node('footer','Vrach imzosi ________________________'));
   return paper;
 }
 function print(p,r,doc){
   const paper=printSheet(p,r,doc);
   document.body.append(paper);document.body.classList.add('rxPrinting');
   const clean=()=>{paper.remove();document.body.classList.remove('rxPrinting');window.removeEventListener('afterprint',clean)};
   window.addEventListener('afterprint',clean);
   try{window.print()}finally{clean()}
 }
 async function open(visit){
   const p=state.patients.find(x=>x.id===visit.patient);if(!p)return;
   const dialog=node('dialog',null,'rxDialog'),form=node('form',null,'rxForm'),status=node('output');
   dialog.append(node('h2','Tavsiya va retsept'),node('p',p.name+' · '+date(visit.date)+' · '+visit.kind),form);
   document.body.append(dialog);dialog.onclose=()=>dialog.remove();
   const close=button('Yopish',()=>dialog.close());form.append(close);dialog.showModal();
   const key={id:visit.id,patient:visit.patient},query='?'+new URLSearchParams(key);
   try{
     const info=await api(query);
     if(!dialog.open)return;
     if(info.version!==revision)throw Error('Ma’lumotlar yangilandi. Sahifani qayta oching.');
     const doc=info.document;
     form.replaceChildren(node('h3','Dorilar'));
     const drugs=list(form);doc?.drugs.forEach(x=>drugs.add(x));
     select(form,'Ro‘yxatdan dori tanlash',info.templates.drugs,item=>drugs.add(item));
     form.append(button('+ Dori yozish',()=>drugs.add().querySelector('input').focus()),node('h3','Tavsiyalar'));
     select(form,'Tavsiya shablonini tanlash',info.templates.advice,item=>{
       const next=[notes.value.trim(),item.text].filter(Boolean).join('\n\n');
       if(next.length>6000){status.textContent='Tavsiyalar 6000 belgidan oshmasin.';return}
       notes.value=next;
     });
     const notes=field(form,'Bemorga tavsiyalar',doc?.advice,6000);
     const actions=node('div',null,'rxActions'),store=button('Saqlash',()=>submit(false)),printBtn=button('Saqlash va chop etish',()=>submit(true),true);
     actions.append(close,store,printBtn);form.append(status,actions);
     if(doc)status.textContent='Saqlangan sana · '+date(doc.issued);
     form.onsubmit=e=>{e.preventDefault();submit(false)};
     form.oninput=()=>status.textContent='';
     async function submit(wantPrint){
       if(form.inert||!form.reportValidity())return;
       const data={drugs:drugs.values(),advice:notes.value.trim()};
       if(!data.drugs.length&&!data.advice){status.textContent='Kamida bitta dori yoki tavsiya kiriting.';return}
       form.inert=true;status.textContent='Tekshirilmoqda…';
       try{
         const unchanged=info.document&&JSON.stringify(info.document.drugs)===JSON.stringify(data.drugs)&&info.document.advice===data.advice;
         if(!unchanged)info.version=await save({...key,...data,version:info.version});
         const fresh=await api(query);
         if(fresh.version!==info.version||!fresh.document)throw Error('Yozuv yangilangan. Qayta ochib tekshiring.');
         info.document=fresh.document;
         status.textContent='Saqlandi · '+date(fresh.document.issued);
         if(wantPrint&&dialog.open){dialog.close();print(p,visit,fresh.document)}
       }catch(err){status.textContent=err.message}finally{form.inert=false}
     }
   }catch(err){form.replaceChildren(node('p',err.message),close)}
 }
 return {open,settings,printSheet};
})();
