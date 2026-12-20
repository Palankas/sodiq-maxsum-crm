const SM41=(()=>{
 const make=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
 const clean=s=>String(s??'').toLowerCase().replace(/[’‘'ʻʼ`]/g,'').trim();
 function matches(p,q){
   const value=clean(p.name)+' '+p.patientNumber;
   return clean(q).split(/\s+/).every(word=>value.includes(word));
 }
 function search(form){
   const select=form.elements.patient;
   const label=make('label','Bemorni qidirish'),q=make('input'),results=make('div');
   q.type='search';q.placeholder='Ism, familiya yoki ID';q.autocomplete='off';
   q.dataset.hint='Bemorning ismi, familiyasi yoki ID raqamini kiriting';
   results.className='suggest41';results.hidden=true;
   label.append(q);select.closest('label').before(label,results);
   const clear=()=>{q.value='';results.hidden=true;results.replaceChildren()};
   const choose=p=>{select.value=p.id;clear();select.dispatchEvent(new Event('change',{bubbles:true}));select.focus()};
   q.oninput=()=>{
     results.replaceChildren();results.hidden=!q.value.trim();
     if(results.hidden)return;
     select.value='';
     const hits=state.patients.filter(p=>matches(p,q.value));
     for(const p of hits.slice(0,12)){
       const b=make('button',p.name+' · ID '+p.patientNumber+(p.year?' · '+p.year:''));
       b.type='button';b.onclick=()=>choose(p);results.append(b);
     }
     if(!hits.length)results.append(make('span','Bemor topilmadi'));
     if(hits.length>12)results.append(make('span','Qidiruvni aniqlashtiring'));
   };
   q.onkeydown=e=>{
     if(e.key==='Escape')clear();
     if(e.key==='Enter'||e.key==='ArrowDown'){
       e.preventDefault();const b=results.querySelector('button');
       if(e.key==='Enter'&&results.childElementCount===1)b?.click();else b?.focus();
     }
   };
   select.addEventListener('change',clear);form.addEventListener('reset',clear);
   return clear;
 }
 function confirmDelete(v){
   return new Promise(resolve=>{
     const d=make('dialog');d.className='modal41';
     const no=yearButton('Yo‘q',()=>d.close('no')),yes=yearButton('Ha',()=>d.close('yes'));
     no.autofocus=true;yes.className='delete-patient';
     d.append(make('h2','Davolash yozuvi o‘chirilsinmi?'),make('p',[name(v.patient),date(v.date),v.kind,Bridge.label(v)].filter(Boolean).join(' · ')));
     if(number(v.paid)||v.payments?.length)d.append(make('p','Ushbu yozuvga tegishli to‘lovlar va chegirmalar ham o‘chadi.'));
     const buttons=make('div');buttons.className='line40';buttons.append(no,yes);d.append(buttons);
     d.onclose=()=>{d.remove();resolve(d.returnValue==='yes')};
     document.body.append(d);d.showModal();no.focus();
   });
 }
 function discount(v){return (v.payments||[]).reduce((sum,p)=>sum+number(p.discount),0)}
 function valid(a,b,due){return Number.isSafeInteger(a)&&a>0&&Number.isSafeInteger(b)&&b>=0&&a+b<=due}
 function pay(v){
   if(!canFinance()||saving||!state.records.includes(v)||!balance(v))return;
   const d=make('dialog'),f=make('form'),note=make('output'),status=make('p');
   d.className='modal41';d.append(make('h2','To‘lov qo‘shish'),make('p',[name(v.patient),date(v.date),v.kind,Bridge.label(v),doctorName(v.doctor)].filter(Boolean).join(' · ')),make('p','Qarz · '+format(balance(v))+' so‘m'),f);
   function field(label,key){
     const row=make('label',label),i=make('input');i.name=key;
     if(key==='date'){i.value=date(today);i.required=true;attachCalendar(i)}
     else{i.type='number';i.inputMode='numeric';i.min=key==='amount'?1:0;i.step=1;i.max=balance(v);i.required=key==='amount';i.placeholder=key==='discount'?'0':'Summani kiriting'}
     row.append(i);f.append(row);return i;
   }
   const cash=field('Summa (so‘m)','amount'),off=field('Chegirma (so‘m)','discount'),day=field('To‘lov sanasi','date');
   const submit=make('button','Saqlash'),cancel=yearButton('Bekor qilish',()=>d.close());
   submit.className='primary';submit.type='submit';
   const update=()=>{const left=balance(v)-number(cash.value)-number(off.value);
     status.textContent=left<0?'To‘lov va chegirma qarzdan oshmasin.':'Qoladigan qarz · '+format(left)+' so‘m';
     submit.disabled=!valid(Number(cash.value),Number(off.value),balance(v))};
   f.oninput=update;update();note.setAttribute('role','alert');
   const buttons=make('div');buttons.className='line40';buttons.append(cancel,submit);f.append(status,note,buttons);
   let pending=false;
   d.oncancel=e=>{if(pending)e.preventDefault()};d.onclose=()=>d.remove();
   f.onsubmit=async e=>{
     e.preventDefault();if(pending||saving)return;
     const amount=Number(cash.value),discount=Number(off.value),when=iso(day.value);
     if(!when||!state.records.includes(v)||!valid(amount,discount,balance(v))){note.textContent='Summa, chegirma va sanani tekshiring.';return}
     pending=true;f.inert=true;
     const previous=v.payments;v.payments=[...(previous||[]),{amount,discount,date:when}];
     if(!await save()){v.payments=previous;pending=false;f.inert=false;note.textContent='Saqlanmadi. Ma’lumotlarni yangilang.';return}
     d.close();refresh();route(false);
   };
   document.body.append(d);d.showModal();cash.focus();
 }
 function action(v,compact=false){
   const b=yearButton('To‘lov qo‘shish',()=>pay(v));
   if(compact){
     b.title=b.textContent;
     b.setAttribute('aria-label',b.title);
     b.className='payPlus';
     b.textContent='+';
   }
   b.disabled=balance(v)<=0;if(b.disabled)b.title='Qarz qolmagan';return b;
 }
 const hints={username:'Loginni kiriting',password:'Parolni kiriting',currentPassword:'Joriy parolni kiriting',token:'Telegram bot tokenini kiriting',chat:'Telegram chat raqamini kiriting',extraChat:'Qo‘shimcha chat raqamini kiriting',miniApp:'Mini ilovaning HTTPS manzilini kiriting',url:'Serverning HTTPS manzilini kiriting',name:'Bemorning ism va familiyasini kiriting',phone:'Telefon raqamini +998 bilan kiriting',passport:'Pasportning ikki bosh harfi va yetti raqamini kiriting',year:'Tug‘ilgan yilni to‘rt raqam bilan kiriting',address:'Yashash manzilini kiriting',note:'Qo‘shimcha izoh kiriting',paid:'To‘langan summani so‘mda kiriting',amount:'Summani butun so‘mda kiriting',discount:'Chegirmani butun so‘mda kiriting',search:'Ism, familiya, ID, manzil, yil yoki telefonni kiriting',time:'Qabul vaqtini tanlang',purpose:'Xarajat maqsadini yozing',shade:'Tish rangini kiriting',technical:'Texnik uchun izoh kiriting',plan:'Davolash rejasini kiriting',complaint:'Bemor shikoyatini yozing',cost:'Narx avtomatik hisoblanadi',reportYear:'Hisobot yilini kiriting',reportMonth:'Hisobot oyini tanlang'};
 function hint(i){
   const key=i.name||i.id||i.dataset.field;
   const text=i.dataset.hint||(i.hasAttribute('data-date')||i.type==='date'?'Sanani tanlang (kk.oo.yyyy)':hints[key])||
    (key?.startsWith('implantSize')?'O‘lchamni kiriting, masalan 4,5-8,5':i.type==='number'?'Raqam kiriting':i.tagName==='TEXTAREA'?'Izohni yozing':'Ma’lumotni kiriting');
   return text+'.';
 }
 function init(){
   const clear=[search(booking),search(treatment)];
   const reset=()=>clear.forEach(fn=>fn());
   window.addEventListener('hashchange',reset);
   const selector='textarea,input:not([type=checkbox],[type=hidden],[type=file],[type=range],[type=radio],[type=submit])';
   function apply(n){if(n.matches(selector))n.title=hint(n);for(const i of n.querySelectorAll(selector))i.title=hint(i)}
   apply(document.body);
   new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)apply(n)}).observe(document.body,{subtree:true,childList:true});
   document.addEventListener('mouseover',e=>{if(e.target.matches(selector))e.target.title=hint(e.target)},true);
   return reset;
 }
 return {init,confirmDelete,action,discount,valid,matches,hint};
})();
