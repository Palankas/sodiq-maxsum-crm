/* ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
 */
const Desk=(()=>{
 const icons={"LayoutDashboard":"<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\"/><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/>","Users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><path d=\"M16 3.128a4 4 0 0 1 0 7.744\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/>","CalendarDays":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"M8 14h.01\"/><path d=\"M12 14h.01\"/><path d=\"M16 14h.01\"/><path d=\"M8 18h.01\"/><path d=\"M12 18h.01\"/><path d=\"M16 18h.01\"/>","ClipboardPlus":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"M9 14h6\"/><path d=\"M12 17v-6\"/>","FlaskConical":"<path d=\"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2\"/><path d=\"M6.453 15h11.094\"/><path d=\"M8.5 2h7\"/>","Images":"<path d=\"m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16\"/><path d=\"M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2\"/><circle cx=\"13\" cy=\"7\" r=\"1\" fill=\"currentColor\"/><rect x=\"8\" y=\"2\" width=\"14\" height=\"14\" rx=\"2\"/>","ChartNoAxesCombined":"<path d=\"M12 16v5\"/><path d=\"M16 14v7\"/><path d=\"M20 10v11\"/><path d=\"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15\"/><path d=\"M4 18v3\"/><path d=\"M8 14v7\"/>","Settings":"<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","CalendarCheck":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"m9 16 2 2 4-4\"/>","Clock3":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6h4\"/>","CircleCheckBig":"<path d=\"M21.801 10A10 10 0 1 1 17 3.335\"/><path d=\"m9 11 3 3L22 4\"/>","PackageCheck":"<path d=\"M12 22V12\"/><path d=\"m16 17 2 2 4-4\"/><path d=\"M21 11.127V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.32-.753\"/><path d=\"M3.29 7 12 12l8.71-5\"/><path d=\"m7.5 4.27 8.997 5.148\"/>","ArrowUpRight":"<path d=\"M7 7h10v10\"/><path d=\"M7 17 17 7\"/>","Phone":"<path d=\"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384\"/>","Send":"<path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\"/><path d=\"m21.854 2.147-10.94 10.939\"/>","Ellipsis":"<circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/><circle cx=\"5\" cy=\"12\" r=\"1\"/>","Link2":"<path d=\"M9 17H7A5 5 0 0 1 7 7h2\"/><path d=\"M15 7h2a5 5 0 1 1 0 10h-2\"/><line x1=\"8\" x2=\"16\" y1=\"12\" y2=\"12\"/>","ChevronRight":"<path d=\"m9 18 6-6-6-6\"/>","ArrowRight":"<path d=\"M5 12h14\"/><path d=\"m12 5 7 7-7 7\"/>","CalendarPlus":"<path d=\"M16 19h6\"/><path d=\"M16 2v4\"/><path d=\"M19 16v6\"/><path d=\"M21 12.598V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.5\"/><path d=\"M3 10h18\"/><path d=\"M8 2v4\"/>","Plus":"<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>","ClipboardList":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"M12 11h4\"/><path d=\"M12 16h4\"/><path d=\"M8 11h.01\"/><path d=\"M8 16h.01\"/>","Printer":"<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\"/><path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\"/><rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\"/>","Search":"<path d=\"m21 21-4.34-4.34\"/><circle cx=\"11\" cy=\"11\" r=\"8\"/>","Moon":"<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\"/>","Sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>","RefreshCw":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>","Boxes":"<path d=\"M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z\"/><path d=\"m7 16.5-4.74-2.85\"/><path d=\"m7 16.5 5-3\"/><path d=\"M7 16.5v5.17\"/><path d=\"M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z\"/><path d=\"m17 16.5-5-3\"/><path d=\"m17 16.5 4.74-2.85\"/><path d=\"M17 16.5v5.17\"/><path d=\"M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z\"/><path d=\"M12 8 7.26 5.15\"/><path d=\"m12 8 4.74-2.85\"/><path d=\"M12 13.5V8\"/>","Mic":"<path d=\"M12 19v3\"/><path d=\"M19 10v2a7 7 0 0 1-14 0v-2\"/><rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\"/>","FileText":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/>","Signature":"<path d=\"m21 17-2.156-1.868A.5.5 0 0 0 18 15.5v.5a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1c0-2.545-3.991-3.97-8.5-4a1 1 0 0 0 0 5c4.153 0 4.745-11.295 5.708-13.5a2.5 2.5 0 1 1 3.31 3.284\"/><path d=\"M3 21h18\"/>","CloudCheck":"<path d=\"m17 15-5.5 5.5L9 18\"/><path d=\"M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327\"/>","ChevronDown":"<path d=\"m6 9 6 6 6-6\"/>"};
 const n=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=['h2','h3','label','small','p'].includes(tag)||cls?.startsWith('tag43')?ui(text):text;if(cls)a.className=cls;return a};
 const div=(cls,...xs)=>{const a=n('div',null,cls);a.append(...xs);return a};
 const icon=k=>{const x=n('span',null,'i43');x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';return x};
 const btn=(label,fn,k,cls='')=>{const b=n('button',null,'b43 '+cls);b.type='button';if(k)b.append(icon(k));if(label)b.append(k==='Users'?label:ui(label));b.onclick=async()=>{try{await fn()}catch(e){alert(e.message)}};return b};
 const tiny=(k,title,fn)=>{const b=btn('',fn,k);b.title=ui(title);b.setAttribute('aria-label',ui(title));return b};
 function input(parent,title,type='text',v=''){
   const label=n('label',title),f=n('input');f.type=type;f.value=v;f.title=title;label.append(f);parent.append(label);return f
 }
 function select(items,v,title){
   const a=n('select');for(const i of items)a.add(new Option(ui(Array.isArray(i)?i[0]:i),Array.isArray(i)?i[1]:i));
   a.title=ui(title);a.setAttribute('aria-label',ui(title));if(v!=null)a.value=v;return a
 }
 const endpoint='/api/staff/desk',get=()=>telegramCall(endpoint);
 async function change(data,v=revision){
   if(saving)throw Error('Boshqa amal saqlanmoqda.');
   saving=true;
   try{await telegramCall(endpoint,{method:'POST',body:JSON.stringify({...data,version:v})});await reloadClinic();refresh();route(false)}
   finally{saving=false}
 }
 const clinical=()=>staffRole!=='registrar';
 const panel=(title)=>{const box=n('dialog',null,'dlg43');box.append(div('row43',n('h2',title),btn('Yopish',()=>box.close())));box.onclose=()=>box.remove();document.body.append(box);box.showModal();return box};
 const day=()=>new Date(Date.now()+18000000).toISOString().slice(0,10);
 let focusId='',filter='',tab='Tishlar',turn=0,chosen='',labFilter='';
 const status=b=>b.status==='Keldi'?'Qabulda':b.status||'Rejada';
 const sorted=(a,b)=>String(b.date).localeCompare(a.date);
 const go=k=>{if(location.hash==='#'+k)route(false);else location.hash=k};
 function pickPatient(p){focusId=p.id;tab='Tishlar';chosen='';filter='';go('home')}
 function init(){
   for(const [key,title,k] of [['home','Bosh sahifa','LayoutDashboard'],['lab','Laboratoriya','FlaskConical'],['gallery','Fotogalereya','Images'],['stock','Ombor','Boxes']]){
     const b=btn(title,()=>go(key),k);b.dataset.tab=key;b.dataset.ui432=title;const anchor=document.querySelector('[data-tab="'+(key==='home'?'registration':'payments')+'"]');anchor.before(b);
     const section=n('section');section.id=key;section.hidden=true;el('settings').before(section)
   }
   const brand=document.querySelector('.clinic-header h1'),logo=brand.querySelector('img');
   brand.replaceChildren(logo,div('brand431',n('strong','Sodiq Maxsum'),n('small','STOMATOLOGIYA')));
   const nav=document.querySelector('.clinic-header nav');
   nav.before(n('small','ISH JOYI','caption431'));
   for(const k of ['home','patients','calendar','dental','lab','gallery','reports','settings','registration','payments','expenses','stock']){
     const b=nav.querySelector('[data-tab="'+k+'"]');if(b){b.title=b.textContent.trim();b.setAttribute('aria-label',b.title);nav.append(b)}
   }
   const header=el('top43'),q=n('input'),hits=div('hits43');q.type='search';q.placeholder='Ism, telefon yoki ID bo‘yicha qidirish';q.setAttribute('aria-label',q.placeholder);
   const search=div('search43',icon('Search'),q,n('kbd','Ctrl K'),hits);hits.hidden=true;
   const clear=()=>{q.value='';hits.hidden=true;hits.replaceChildren()};
   q.oninput=()=>{
     hits.replaceChildren();const value=q.value.trim(),digits=value.replace(/\D/g,'');hits.hidden=!value;if(!value)return;
     const list=state.patients.filter(p=>SM41.matches(p,value)||(digits.length>=3&&String(p.phone||'').replace(/\D/g,'').includes(digits))).slice(0,12);
     for(const p of list)hits.append(btn(p.name+' · ID '+p.patientNumber,()=>{clear();pickPatient(p)}));
     if(!list.length)hits.append('Bemor topilmadi')
   };
   q.onkeydown=e=>{if(e.key==='Escape')clear();if(e.key==='Enter')hits.querySelector('button')?.click()};
   document.addEventListener('click',e=>{if(!search.contains(e.target))clear()});
   document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&staffRole&&!document.querySelector('dialog[open]')){e.preventDefault();q.focus()}});
   const dark=tiny('Moon','Tungi rejim',()=>{document.documentElement.classList.toggle('night43');localStorage.setItem('night43',document.documentElement.classList.contains('night43')?'1':'0')});
   if(localStorage.getItem('night43')==='1')document.documentElement.classList.add('night43');
   const add=btn('Qabulga yozish',()=>go('calendar'),'CalendarPlus','primary');add.id='new43';
   header.append(div('title43',n('h2','Bosh sahifa'),n('small',ui(['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'][new Date(day()).getUTCDay()])+', '+date(day()))),search,tiny('RefreshCw','Yangilash',async()=>{await reloadClinic();refresh();route(false)}),dark,add);
   const connection=div('connection43',icon('CloudCheck'),n('span','Server ulangan'));connection.id='connection43';el('staffHeader').prepend(connection);
   window.addEventListener('offline',()=>connection.lastChild.textContent='Aloqa uzildi');
   window.addEventListener('online',()=>connection.lastChild.textContent='Tarmoq mavjud');
   header.querySelector('h2').dataset.ui432='Bosh sahifa';document.querySelector('.caption431').dataset.ui432='ISH JOYI';connection.lastChild.dataset.ui432='Server ulangan';
   const d=select([15,30,45,60,90,120].map(i=>[i+' daqiqa',i]),30,'Davomiyligi');d.name='duration';const l=n('label','Davomiyligi');l.append(d);booking.elements.time.closest('label').after(l);
   const voice=btn('Ovozli yozuv',async()=>{
     const C=window.SpeechRecognition||window.webkitSpeechRecognition;
     if(!C||!('processLocally' in C.prototype)||!C.available)throw Error('Qurilmada mahalliy ovozli yozuv mavjud emas. Matnni klaviaturada kiriting.');
     if(await C.available({langs:['uz-UZ'],processLocally:true})!=='available')throw Error('Qurilmada o‘zbekcha ovoz paketi topilmadi.');
     const sr=new C();sr.lang='uz-UZ';sr.processLocally=true;sr.onresult=e=>{const f=treatment.elements.note;f.value=[f.value,e.results[0][0].transcript].filter(Boolean).join(' ')};sr.onend=()=>voice.disabled=false;sr.onerror=()=>alert('Ovoz aniqlanmadi.');sr.start();voice.disabled=true
   },'Mic');treatment.elements.note?.closest('label')?.after(voice)
 }
 const colors431={bridge43:['Most','#1066dd'],crown431:['Qoplama','#297eaa'],done43:['Davolangan','#008977'],canal431:['Kanal','#bf7600'],implant43:['Implant','#7551c9'],surgery431:['Jarrohlik','#cb4261']};
 function shade431(r,t){
   if(!r)return '';
   if(r.bridges?.some(g=>g.includes(t)))return 'bridge43';
   if(r.kind==='Implantatsiya')return 'implant43';
   if(r.kind==='Ortopediya')return 'crown431';
   if(r.kind==='Xirurgiya')return 'surgery431';
   return /kanal|endodont|\bkp\b|pulpit/i.test(r.toothDetails?.[t]?.plan||r.plan||'')?'canal431':'done43'
 }
 function formula(records,choose,selection=null){
   const board=div('formula43');
   for(const row of [[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28],[48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38]]){
     const line=div('arch43');board.append(line);
     row.forEach((id,i)=>{
       const t=String(id),r=records.find(x=>String(x.tooth||'').split(' ').includes(t)),g=r?.bridges?.find(a=>a.includes(t));
       const b=btn('',()=>choose(t),null,shade431(r,t)+(!selection&&chosen===t?' picked43':''));
       b.dataset.tooth=t;if(selection)b.setAttribute('aria-pressed',selection.has(t));
       const num=id%10;
       const d=num>=6?'M-17 19Q-23 6 -17 -5L-18 -24Q-15 -33 -10 -23L-4 -8Q0 -5 2 -13L8 -24Q13 -32 15 -23L14 -5Q23 6 16 19Q10 25 1 21Q-12 27 -17 19Z':num>=4?'M-13 19Q-19 10 -12 -7L-11 -23Q-8 -30 -5 -21L0 -10L7 -23Q12 -28 11 -17L11 -6Q19 12 11 20Q4 24 0 21Q-9 25 -13 19Z':'M-12 20Q-16 13 -10 -6L-5 -22Q0 -34 5 -22L10 -6Q16 13 12 20Q0 25 -12 20Z';
       b.innerHTML='<span>'+t+'</span><svg viewBox="-23 -32 46 62"><path d="'+d+'"/><path d="M-8 10Q0 6 8 10" fill="none"/></svg>';
       if(g?.includes(String(row[i+1]))&&records.find(x=>String(x.tooth||'').split(' ').includes(String(row[i+1])))===r)b.classList.add('linked43');
       b.title=g?'Most · '+g.join('-'):t+' · '+(colors431[shade431(r,t)]?.[0]||'Yozuv yo‘q');line.append(b)
     });
   }
   return board
 }
 function profile(host,p){
   host.replaceChildren();if(!p){host.append(n('h3','Bemorni tanlang'),n('p','Qidiruv orqali bemorni toping yoki yangi karta oching.'),btn('Ro‘yxatdan o‘tkazish',()=>go('registration'),'Plus','primary'));return}
   const records=state.records.filter(r=>r.patient===p.id).sort(sorted),open=()=>go('bemor/'+encodeURIComponent(p.id));
   const head=div('row43',div('avatar43',p.name.split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase()),div('grow43',n('strong',p.name,'name432'),n('small',['ID '+p.patientNumber,p.year,records[0]?.kind].filter(Boolean).join('   ·   '))));
   const active=state.bookings.find(x=>x.patient===p.id&&x.date===day()&&status(x)==='Qabulda');
   if(active)head.append(n('span','Qabulda','tag43 doneTag43'));
   const digits=String(p.phone||'').replace(/\D/g,''),phone=digits.length===9?'998'+digits:digits;
   if(/^[1-9]\d{6,14}$/.test(phone))head.append(tiny('Phone','Qo‘ng‘iroq',()=>location.href='tel:+'+phone),tiny('Send','Telegram',()=>window.open('https://t.me/+'+phone,'_blank','noopener')));
   head.append(tiny('Ellipsis','Bemor kartasi',open));host.append(head);
   if(!clinical()){host.append(btn('To‘lovlar',open,'ClipboardList'));for(const v of records)host.append(div('row43',date(v.date),format(balance(v))+' so‘m',SM41.action(v,true)));return}
   const tabs=div('tabs43');for(const k of ['Tishlar','Kasallik tarixi','Rentgen','Fotolar','Hujjatlar'])tabs.append(btn(k,()=>{tab=k;chosen='';profile(host,p)},null,k===tab?'selected43':''));
   host.append(tabs);
   if(['Rentgen','Fotolar','Hujjatlar'].includes(tab)){files(host,p,tab).catch(e=>host.append(e.message));return}
   const shown=records.filter(r=>!chosen||String(r.tooth||'').split(' ').includes(chosen));
   if(tab==='Tishlar'){
     const legend=div('legend431',n('h3','Tish formulasi','grow43'));
     const used=new Set();for(const r of records)for(const t of String(r.tooth||'').split(' '))if(t)used.add(shade431(records.find(v=>String(v.tooth||'').split(' ').includes(t)),t));
     for(const [k,[label,color]] of Object.entries(colors431))if(used.has(k)){const mark=n('small','● '+ui(label),k);mark.style.color=color;legend.append(mark)}
     host.append(legend,formula(records,t=>{chosen=chosen===t?'':t;profile(host,p)}));
     const work=shown.find(x=>x.bridges?.some(g=>!chosen||g.includes(chosen)));
     if(work){const g=work.bridges.find(g=>!chosen||g.includes(chosen));host.append(div('bridgeInfo43',icon('Link2'),n('strong',g.join('-')),n('span',ui(work.constructions[g[0]])+' · '+g.length+' birlik','grow43'),btn('Ish kartasi',()=>openOrtho(work))))}
   }
   host.append(div('row43',n('h3',chosen?chosen+'-tish tarixi':tab==='Tishlar'?'So‘nggi yozuvlar':'Kasallik tarixi','grow43'),btn('Bemor kartasi',open)));
   const rows=div('recent43');host.append(rows);
   if(!shown.length)rows.append(n('p','Davolash yozuvlari yo‘q.'));
   for(const v of shown.slice(0,tab==='Tishlar'&&!chosen?3:undefined)){
     const summary=[Bridge.label(v),v.kind,plan431(v.toothDetails?.[chosen]?.plan||v.plan||v.work||v.note)].filter(Boolean).join(' · ');
     rows.append(div('row43',n('small',date(v.date)),btn(summary,open,null,'grow43'),tiny('ClipboardList','Tavsiya va retsept',()=>SMRx.open(v))))
   }
   const tools=div('tools43',btn('Davolash yozuvi',()=>{el('clearTreatment').click();treatment.elements.patient.value=p.id;if(chosen){picked.add(chosen);showTeeth()}go('dental')},'Plus','primary'),btn('Rozilik',()=>consent(p),'Signature'));
   if(shown.length)tools.append(btn('Tavsiya va retsept',()=>SMRx.open(shown[0]),'ClipboardList'));
   const job=shown.find(v=>v.kind==='Ortopediya');if(job)tools.append(btn('Ish kartasi',()=>openOrtho(job),'FlaskConical'));
   host.append(tools)
 }
 function badge433(ready){
   const labBtn=document.querySelector?.('.clinic-header [data-tab="lab"]');if(labBtn){labBtn.querySelector('.count431')?.remove();if(ready)labBtn.append(n('span',ready,'count431'))}
 }
 function home(root,data){
   const dayRows=state.bookings.filter(b=>b.date===day()).sort((a,b)=>a.time.localeCompare(b.time));
   const ready=data.lab.filter(v=>v.stage==='Tayyor').length;
   badge433(ready);
   const totals=div('metrics43'),grid=div('split43'),queue=n('article'),detail=n('article');
   const metrics=[['Bugungi qabullar',dayRows.length,'CalendarCheck',''],['Kutmoqda',dayRows.filter(b=>status(b)==='Kutmoqda').length,'Clock3','Kutmoqda'],['Yakunlandi',dayRows.filter(b=>status(b)==='Yakunlandi').length,'CircleCheckBig','Yakunlandi'],clinical()?['Tayyor ishlar',ready,'PackageCheck','lab']:['Rejada',dayRows.filter(b=>status(b)==='Rejada').length,'CalendarDays','Rejada']];
   for(const [title,value,k,f] of metrics){
     const card=btn('',()=>{if(f==='lab'){labFilter='Tayyor';go('lab')}else{filter=f;focusId='';chosen='';tab='Tishlar';home(root,data)}},null,'metric43');
     card.append(icon(k),div('grow43',n('small',title),n('strong',value)),icon('ArrowUpRight'));totals.append(card)
   }
   grid.append(queue,detail);root.replaceChildren(totals,grid);
   const tabs=div('tabs43');for(const s of ['','Kutmoqda','Yakunlandi'])tabs.append(btn(s||'Barchasi',()=>{filter=s;focusId='';chosen='';tab='Tishlar';home(root,data)},null,filter===s?'selected43':''));
   queue.append(n('h2','Qabul jadvali'),tabs);
   const rows=dayRows.filter(b=>!filter||status(b)===filter);
   const current=rows.find(b=>b.patient===focusId)||rows.find(b=>status(b)==='Qabulda')||rows[0];
   const patient=state.patients.find(p=>p.id===focusId)||state.patients.find(p=>p.id===current?.patient);
   if(!dayRows.length&&state.patients.length){const recent=state.patients.slice(0,6);queue.append(n('h3','Bemorni tanlang'));for(const p of recent)queue.append(btn(p.name,()=>pickPatient(p),'Users'))}
   if(!rows.length)queue.append(n('p','Bu ro‘yxatda hozircha qabul yo‘q.'));
   const list=div('schedule43');queue.append(list);
   for(const b of rows){
     const a=btn('',()=>{focusId=b.patient;tab='Tishlar';chosen='';home(root,data)},null,'slot43'+(b.patient===patient?.id?' selected43':''));
     a.append(n('strong',b.time),div('grow43',n('strong',name(b.patient)),n('small',clinical()?(state.records.find(r=>r.patient===b.patient&&r.date===b.date)?.kind||doctorName(b.doctor)):doctorName(b.doctor))),n('span',status(b),'tag43 '+(status(b)==='Kutmoqda'?'wait43':status(b)==='Yakunlandi'?'doneTag43':'')));
     const row=div('slotRow43',a);
     if(!clinical()&&!['Kutmoqda','Rejada'].includes(status(b))){list.append(row);continue}
     row.append(tiny('ChevronDown','Qabul holatini o‘zgartirish',()=>{
       const d=panel(name(b.patient)+' · '+b.time);for(const stage of clinical()?['Rejada','Kutmoqda','Qabulda','Yakunlandi','Kelmadi']:['Rejada','Kutmoqda'])d.append(btn(stage,async()=>{await change({op:'queue',id:b.id,stage},data.version);d.close()},null,status(b)===stage?'primary':''))
     }));list.append(row)
   }
   queue.append(btn('To‘liq jadvalni ochish',()=>{el('day').value=date(day());refresh();go('calendar')},'ArrowRight'));profile(detail,patient)
 }
 function labView(r,j){
   const d=panel(name(r.patient)+' · Ortopediya ish kartasi');
   d.append(n('h3',Bridge.label(r)),formula([r],()=>{}));
   for(const [k,v] of [['Konstruksiya',Bridge.entries(r).map(([t,c])=>t+' · '+ui(c)).join(', ')||r.work],['Tish rangi',r.shade],['Texnik ma’lumot',r.technical],['Qolip olindi',date(j.impression||r.impression||r.date)],['Texnikka berildi',date(j.sent)],['Tayyor bo‘ldi',date(j.ready)],['Qabul qilindi',date(j.received)],['Qabul qilgan xodim',j.receiver||j.receivedBy]])if(v)d.append(n('p',ui(k)+' · '+v));
   const photos=div('photos43');d.append(n('h3','Ish kartasidagi rasmlar'),photos);
   if(!r.photos?.length)photos.append('Rasm biriktirilmagan.');
   for(const [i,f] of (r.photos||[]).entries()){
     const img=n('img');img.alt='Ish rasmi '+(i+1);img.src=f.data;img.onclick=()=>{const z=panel(img.alt);z.classList.add('zoom431');z.append(img.cloneNode())};photos.append(img)
   }
 }
 function laboratory(root,data){
   const tech=staffRole==='technician',stages=['Qolip olindi','Texnikda','Tayyor','Qabul qilindi'];
   const filterBox=select([['Barchasi',''],...stages],labFilter,'Bosqich');
   filterBox.onchange=()=>{labFilter=filterBox.value;laboratory(root,data)};
   const search=n('input');search.type='search';search.placeholder=ui('Bemor yoki tish raqami');
   root.replaceChildren(div('row43',n('h2','Laboratoriya','grow43'),search,filterBox));
   const jobs=[];
   search.oninput=()=>{for(const [c,title] of jobs)c.hidden=!title.toLowerCase().includes(search.value.toLowerCase().trim())};
   for(const r of state.records.filter(v=>v.kind==='Ortopediya').sort(sorted)){
     const saved=data.lab.find(x=>x.id===r.id);
     const job=saved||{stage:r.fitted?'Taqilgan':'Qolip olindi',tech:r.lab};
     if(labFilter&&job.stage!==labFilter)continue;
     const title=name(r.patient)+' · '+(Bridge.label(r)||'Tish belgilanmagan'),card=n('article'),done=['Tayyor','Qabul qilindi','Taqilgan'].includes(job.stage);
     jobs.push([card,title]);
     const header=div('row43',n('h3',title,'grow43'),n('strong',job.stage,'tag43'+(done?' doneTag43':'')),btn('Ish kartasi va rasmlar',()=>labView(r,job),'Images'));
     if(!tech)header.append(btn('Tahrirlash',()=>openOrtho(r),'ClipboardList'));
     card.append(header,n('p',Bridge.entries(r).map(([t,c])=>t+' · '+ui(c)).join(', ')||r.work));
     const impression=job.impression||r.impression||r.date;
     const flow=div('flow431');
     for(const [i,dt] of [impression,job.sent,job.ready,job.received].entries()){
       const step=div(i<=stages.indexOf(job.stage)?'past431':'',n('strong',(i+1)+'. '+ui(stages[i])),n('span',dt?date(dt):'—'));flow.append(step)
     }
     if(job.stage!=='Taqilgan')card.append(flow);
     if(job.tech)card.append(n('p',ui('Texnik')+' · '+job.tech));
     if(job.due)card.append(n('small',ui('Muddat')+' · '+date(job.due),!done&&job.due<day()?'late43':''));
     const fields=div('fields43');card.append(fields);
     function dateInput(label,value){
       const f=input(fields,label,'text',value?date(value):'');attachCalendar(f);return f
     }
     if(job.receivedBy)card.append(n('p',ui('Qabul qilgan xodim')+' · '+(job.receiver||job.receivedBy)));
     if(!saved&&r.fitted)card.append(n('small',ui('Avval taqilgan ish. Qabul sanasi qayd etilmagan.')));
     if(saved&&job.stage==='Tayyor'&&['admin','doctor'].includes(staffRole)){
       fields.append(btn('Qabul qilish',async()=>{
         if(!confirm(title+' — '+ui('Tayyor ishni qabul qilasizmi?')))return;
         await change({op:'receive',id:r.id},data.version)
       },'CircleCheckBig','primary'))
     }else if(!done&&tech){
       const ready=dateInput('Tayyor bo‘lgan sana',day());
       fields.append(btn('Tayyor deb belgilash',async()=>{
         if(!iso(ready.value))throw Error('Sanani tanlang.');
         if(confirm(title+' — ish tayyorligini tasdiqlaysizmi?'))await change({op:'ready',id:r.id,ready:iso(ready.value)},data.version)
       },'CircleCheckBig','primary'))
     }else if(!done){
       const a=dateInput('Qolip olingan sana',impression);
       const who=select([['Texnikni tanlang',''],...data.techs.map(x=>[x.username,x.staff_key])],job.techKey||'','Texnik');
       const label=n('label','Texnik');label.append(who);fields.append(label);
       const sent=dateInput('Texnikka berilgan sana',job.sent),due=dateInput('Tayyorlash muddati',job.due);
       who.onchange=()=>{if(who.value&&!sent.value)sent.value=date(day());if(!who.value)sent.value=''};
       fields.append(btn('Saqlash',async()=>{
         if(!iso(a.value)||who.value&&!iso(sent.value)||due.value&&!iso(due.value))throw Error('Sanalarni tekshiring.');
         if(job.techKey&&job.techKey!==who.value&&!confirm('Avvalgi texnik bu ishni boshqa ko‘ra olmaydi. Davom etasizmi?'))return;
         await change({op:'lab',id:r.id,stage:who.value?'Texnikda':'Qolip olindi',impression:iso(a.value),techKey:who.value,sent:iso(sent.value),due:iso(due.value)||''},data.version)
       },null,'primary'));
       if(!data.techs.length)card.append(n('p','Administrator Sozlamalar → Xodimlar bo‘limidan texnik hisobini qo‘shishi kerak.'))
     }
     root.append(card)
   }
   if(!jobs.length)root.append(n('article','Mos ortopediya ishlari yo‘q.'))
 }
 function inventory(root,data){
   const add=n('article'),f=div('fields43'),title=input(f,'Material'),unit=input(f,'O‘lchov birligi','text','dona'),amount=input(f,'Boshlang‘ich son','number',0),min=input(f,'Minimal qoldiq','number',0);
   f.append(btn('Qo‘shish',()=>change({op:'stock',name:title.value,unit:unit.value,delta:+amount.value,min:+min.value},data.version),'Plus','primary'));
   add.append(n('h2','Ombor'),f);root.replaceChildren(add);
   for(const row of data.stock){
     const card=n('article'),actions=div('row43',n('h3',row.name,'grow43'),n('strong',row.count+' '+row.unit,row.count<=row.min?'late43':'green43'));
     if(row.count<=row.min)actions.append('Kam qoldi');
     const qty=input(actions,'Miqdor','number',1);
     for(const [title,dir] of [['Kirim',1],['Sarf',-1]])actions.append(btn(title,()=>{if(!(qty.value>0))throw Error('Musbat miqdor kiriting.');return change({op:'stock',id:row.id,delta:dir*qty.value},data.version)}));
     const log=n('details');log.append(n('summary','Harakatlar tarixi'));for(const l of row.log)log.append(n('p',new Date(l.at).toLocaleString('uz-UZ')+' · '+l.by+' · '+(l.delta>0?'+':'')+l.delta));
     card.append(actions,log);root.append(card)
   }
 }
 async function config431(root){
   const data=await get();
   const copies=n('article'),alerts=n('article'),history=n('ul'),notice=n('output');
   notice.setAttribute('aria-live','polite');
   copies.append(n('h2','Zaxira nusxalari'),n('p',ui('Kunlik zaxira')+' · '+(data.backup?date(data.backup):ui('Kutilmoqda'))));
   const load=async op=>{
     create.disabled=true;
     try{
       const result=await telegramCall(endpoint,{method:'POST',body:JSON.stringify({op,version:data.version})});
       history.replaceChildren();
       for(const row of result.history){
         const stamp=new Date(row.at+18000000).toISOString();
         history.append(n('li',date(stamp.slice(0,10))+' '+stamp.slice(11,16)+' · '+ui(row.manual?'Qo‘lda':'Kunlik')+' · '+Math.ceil(row.size/1024)+' KB'))
       }
       notice.textContent=op==='backup'?ui('Nusxa yaratildi va tekshirildi.'):result.history.length?'':ui('Hozircha nusxa yo‘q.')
     }catch(e){notice.textContent=ui(e.message)}finally{create.disabled=false}
   };
   const create=btn('Hozir zaxira olish',()=>load('backup'),null,'primary');
   if(data.manual)copies.append(create,notice,n('h3','Oxirgi 5 ta nusxa'),history,n('small','Nusxalar serverdagi data/backups papkasida saqlanadi.'));
   const lead=select([['30 daqiqa',30],['1 soat',60],['2 soat',120],['24 soat',1440]],data.lead,'Qabuldan oldin');
   const field=n('label','Qabuldan oldin');field.append(lead);
   const enabled=select([['O‘chirilgan','off'],['Yoqilgan','on']],data.remind?'on':'off','Eslatma holati');
   const status=n('label','Eslatma holati');status.append(enabled);
   alerts.append(n('h2','Telegram eslatmalari'),n('p','Faqat bemor roziligi bilan yoqing. Eslatma Telegram orqali tasdiqlangan qabul uchun bir marta yuboriladi.'),status,field,btn('Saqlash',()=>change({op:'remind',enabled:enabled.value==='on',lead:Number(lead.value)},data.version),null,'primary'));
   root.replaceChildren(copies,alerts);
   if(data.manual)await load('recent')
 }
 async function files(host,p,mode){
   const path='/api/staff/card?patient='+encodeURIComponent(p.id),{card}=await telegramCall(path);
   const list=card.files.filter(x=>mode==='Fotolar'?['Oldin','Keyin'].includes(x.type):mode==='Rentgen'?x.type==='Rentgen':!['Oldin','Keyin','Rentgen'].includes(x.type));
   const grid=div('photos43');host.append(grid);
   for(const type of mode==='Fotolar'?['Oldin','Keyin']:[mode]){
     const opts=list.filter(x=>mode!=='Fotolar'||x.type===type);const box=div('');grid.append(box);box.append(n('h3',type));
     if(!opts.length){box.append('Hali fayl yo‘q.');continue}
     const picker=select(opts.map(x=>[x.type+' · '+date(x.date)+' · '+x.tooth,x.id]),null,type),preview=div('');box.append(picker,preview);
     picker.onchange=async()=>{
       const f=opts.find(x=>x.id===picker.value);preview.textContent='Yuklanmoqda…';
       try{const {data}=await telegramCall(path+'&file='+encodeURIComponent(f.id));if(f.id!==picker.value)return;preview.replaceChildren();
         if(f.mime.startsWith('image/')){const img=n('img');img.src=data;img.alt=type;preview.append(img)}
         const a=n('a','Yuklab olish');a.download=f.type+'-'+f.date+'.'+f.mime.split('/')[1];a.href=data;preview.append(a)
       }catch(e){preview.textContent=e.message}
     };picker.onchange()
   }
   host.append(btn('Bemor kartasida ochish',()=>{window.smCardTab43=mode==='Fotolar'?'Fotogalereya':mode;go('bemor/'+encodeURIComponent(p.id))},'Images'))
 }
 function consent(p){
   const box=panel('Rozilik · '+p.name),txt=n('textarea'),canvas=n('canvas');txt.rows=6;txt.placeholder='Rozilik matnini to‘liq yozing';canvas.width=900;canvas.height=220;canvas.className='sign43';
   let ink=false;const ctx=canvas.getContext('2d');ctx.lineWidth=3;ctx.lineCap='round';
   const point=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*220/r.height]};
   canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...point(e))};
   canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){ctx.lineTo(...point(e));ctx.stroke();ink=true}};
   const clear=()=>{ink=false;ctx.clearRect(0,0,900,220)};txt.oninput=clear;
   box.append(txt,n('p','Bemor imzosi'),canvas,btn('Imzoni tozalash',clear),btn('Hujjatlarga saqlash',async()=>{
     if(!ink||!txt.value.trim())throw Error('Matn va imzo kerak.');
     const sheet=n('canvas');sheet.width=1000;const c=sheet.getContext('2d');c.font='24px Arial';const lines=[];
     for(const part of txt.value.split('\n')){let line='';for(const ch of part){if(c.measureText(line+ch).width>900){lines.push(line);line=''}line+=ch}lines.push(line)}
     if(lines.length>110)throw Error('Matn juda uzun.');
     sheet.height=440+lines.length*36;c.fillStyle='white';c.fillRect(0,0,1000,sheet.height);c.fillStyle='#123252';c.font='bold 28px Arial';c.fillText('Sodiq Maxsum · Rozilik · '+date(day()),50,50);c.font='24px Arial';c.fillText(p.name+' · ID '+p.patientNumber,50,100,900);lines.forEach((l,i)=>c.fillText(l,50,160+36*i));c.drawImage(canvas,50,sheet.height-240);
     await telegramCall('/api/staff/card',{method:'POST',body:JSON.stringify({op:'file',patient:p.id,type:'Rozilik',date:day(),tooth:'',data:sheet.toDataURL(),version:revision})});box.close();await reloadClinic();tab='Hujjatlar';route(false)
   },'Signature','primary'))
 }
 async function showPage(page){
   const seq=++turn;el('new43').hidden=staffRole==='doctor';el('top43').firstChild.hidden=page!=='home';
   if(!['home','lab','gallery','stock'].includes(page)||!allowed(page))return;
   const root=el(page);root.textContent='Yuklanmoqda…';
   try{
     const data=await get();if(seq!==turn)return;el('connection43').lastChild.textContent=ui('Server ulangan');
     if(data.version!==revision){await reloadClinic();if(seq!==turn)return;refresh()}
     if(page==='home')home(root,data);
     if(page==='lab'){badge433(data.lab.filter(x=>x.stage==='Tayyor').length);laboratory(root,data)}
     if(page==='stock')inventory(root,data);

     if(page==='gallery'){
       const article=n('article'),sel=select([['Bemorni tanlang',''],...state.patients.map(p=>[p.name+' · '+p.patientNumber,p.id])],focusId,'Bemor'),out=div('');
       const draw=()=>{const p=state.patients.find(x=>x.id===sel.value);const area=div('');out.replaceChildren(area);if(p)files(area,p,'Fotolar').catch(e=>area.textContent=e.message)};
       sel.onchange=draw;article.append(n('h2','Fotogalereya · Oldin va keyin'),sel,out);root.replaceChildren(article);draw()
     }
   }catch(e){root.textContent=e.message;el('connection43').lastChild.textContent='Ulanishni tekshiring'}
 }
 return {init,showPage,formula,home,config431};
})();
