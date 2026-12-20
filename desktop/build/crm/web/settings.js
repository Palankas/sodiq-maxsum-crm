const SMSettings = (() => {
  const root = document.documentElement;
  const query = selector => document.querySelector(selector);
  const nodes = [];
  const attributes = [];
  const defaults = {language:'uz',fontSize:16,theme:'blue',width:'normal',density:'comfortable'};
  let appearance = {...defaults};
  let desktop = false;
  let shared = false;
  let admin = false;
  let staff;
  let connection = {mode:'local',url:''};
  let language = 'uz';
  const text = value => SMTranslations[value]?.[language] || (typeof uz431==='function'?uz431(value):value);
  const locale = () => ({uz:'uz-UZ',ru:'ru-RU',en:'en-GB'})[language];
  const savedLocale = () => {
    try { return localStorage.getItem('sm-login-language'); } catch { return null; }
  };
  const localize = next => {
    language = next;
    root.lang = next;
    const dow=query('#top43 .title43 small');
    if(dow)dow.textContent=new Intl.DateTimeFormat(locale(),{weekday:'long',timeZone:'Asia/Tashkent'}).format(new Date())+', '+dow.textContent.split(', ').at(-1);
    for (const [node, source] of nodes) node.data = source.replace(source.trim(),text(source.trim()));
    for (const [element,attribute,source] of attributes) element.setAttribute(attribute,text(source));

    for(const item of document.querySelectorAll('[data-ui432]')){
      const node=[...item.childNodes].find(c=>c.nodeType===3);
      if(node)node.nodeValue=text(item.dataset.ui432);
    }
    const search=query('#top43 input');
    if(search)search.placeholder=text('Ism, telefon yoki ID bo‘yicha qidirish');
    for(const b of document.querySelectorAll('.clinic-header [data-tab]')){
      const label=[...b.childNodes].filter(c=>c.nodeType===3).map(c=>c.nodeValue).join('').trim();
      if(label){b.title=label;b.setAttribute('aria-label',label)}
    }
    query('#loginLocale').value = next;
  };
  const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node = walker.currentNode;
    const source = node.data.trim();
    if (!Object.hasOwn(SMTranslations,source) || node.parentElement.closest('script,style')) continue;
    const option = node.parentElement.closest('option');
    if (option && !option.hasAttribute('value')) option.value = option.value;
    nodes.push([node,node.data]);
  }
  for(const item of document.querySelectorAll('[placeholder],[title],[aria-label],[alt]')){
    for(const key of ['placeholder','title','aria-label','alt']){
      const original=item.getAttribute(key);
      if(original && Object.hasOwn(SMTranslations,original))attributes.push([item,key,original]);
    }
  }
  const loginLocale = query('#loginLocale');
  if(['uz','ru','en'].includes(savedLocale()))localize(savedLocale());
  loginLocale.onchange=()=>{
    localize(loginLocale.value);
    rememberLocale(loginLocale.value);
  };
  function rememberLocale(next) {
    try { localStorage.setItem('sm-login-language',next); } catch {}
  }
  const sizeControl=query('#appearanceForm').elements.fontSize;
  function previewFontSize(size) {
    root.style.fontSize=size+'px';
    query('#fontSizeValue').textContent=size+' px';
  }
  sizeControl.oninput=()=>previewFontSize(sizeControl.value);
  function applyAppearance(next) {
    appearance = {...defaults,...next};if(!['uz','ru','en'].includes(appearance.language))appearance.language='uz';
    const controls = query('#appearanceForm').elements;
    for (const [key,value] of Object.entries(appearance)) controls[key].value=String(value);
    previewFontSize(appearance.fontSize);
    root.dataset.theme=appearance.theme;
    root.dataset.width=appearance.width;
    root.dataset.density=appearance.density;
    rememberLocale(appearance.language);
    localize(appearance.language);
  }
  function renderConnection(next) {
    if(next)connection=next;
    for(const anchor of document.querySelectorAll('#openRemote,#loginRemote')){
      anchor.hidden=connection.mode!=='remote';
      if(anchor.hidden)anchor.removeAttribute('href');
      else anchor.href=connection.url;
    }
    const form=query('#connectionForm');
    form.elements.mode.value=connection.mode;
    form.elements.url.value=connection.url;
    form.elements.mode.dispatchEvent(new Event('change'));
  }
  const bootstrap=fetch('/_desktop/connection',{cache:'no-store'})
    .then(response=>response.ok?response.json():null).then(result=>{
      desktop=!!result?.desktop;
      shared=!!result?.shared;
      document.documentElement.dataset.shared=String(shared);
      renderConnection(result?.connection);
    }).catch(()=>{ desktop=false; });
  function renderBots(bots) {
    for(const [role,bot] of Object.entries(bots)){
      const form=query('[data-bot="'+role+'"]');
      form.elements.chat.value=bot.chat;
      if(form.elements.extraChat)form.elements.extraChat.value=bot.extraChat;
      if(form.elements.miniApp)form.elements.miniApp.value=bot.miniApp;
      form.querySelector('[data-remove-bot]').disabled=!bot.configured;
      query('[data-bot-identity="'+role+'"]').textContent=bot.configured ? '@'+bot.username : text('Token kiritilmagan.');
    }
  }
  async function action(form, work) {
    const output=form.querySelector('output[aria-live]');
    output.textContent='';
    const buttons=[...form.querySelectorAll('button')].filter(button=>!button.disabled);
    for(const button of buttons)button.disabled=true;
    try{await work(output);}
    catch(error){output.textContent=text(error.message);}
    finally{for(const button of buttons)button.disabled=false;}
  }
  const saveAppearance=next=>action(query('#appearanceForm'),async output=>{
    const data=await telegramCall('/api/staff/settings/appearance',{method:'PUT',body:JSON.stringify(next)});
    const localeChanged=appearance.language!==data.appearance.language;
    applyAppearance(data.appearance);
    if(localeChanged){renderStaffLanguage(staff);refresh();visitFields();route(false);}
    output.textContent=text('Sozlamalar saqlandi.');
  });
  query('#appearanceForm').onsubmit=event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    values.fontSize=Number(values.fontSize);
    saveAppearance(values);
  };
  query('#resetAppearance').onclick=()=>saveAppearance(defaults);
  query('#credentialsForm').onsubmit=event=>{
    event.preventDefault();
    const form=event.currentTarget;
    action(form,async()=>{
      await telegramCall('/api/staff/credentials',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))});
      location.reload();
    });
  };
  const connectionForm=query('#connectionForm');
  connectionForm.elements.mode.onchange=()=>{
    const remote=connectionForm.elements.mode.value==='remote';
    query('#remoteUrlLabel').hidden=!remote;
    connectionForm.elements.url.required=remote;
    connectionForm.elements.url.disabled=!remote;
  };
  connectionForm.onsubmit=event=>{
    event.preventDefault();
    action(connectionForm,async output=>{
      const values=Object.fromEntries(new FormData(connectionForm));
      const data=await telegramCall('/api/staff/settings/connection',{method:'PUT',body:JSON.stringify(values)});
      renderConnection(data.connection);
      output.textContent=text('Sozlamalar saqlandi.');
    });
  };
  for(const form of document.querySelectorAll('[data-bot]')){
    const save=async remove=>{
      let updated;
      await action(form,async output=>{
        const body={...Object.fromEntries(new FormData(form)),bot:form.dataset.bot,remove};
        const response=await telegramCall('/api/staff/settings/bots',{method:'PUT',body:JSON.stringify(body)});
        form.elements.token.value='';
        updated=response.bots;
        output.textContent=text('Sozlamalar saqlandi.');
        if(form.dataset.bot==='patient'){stopPatientPolling();telegramStatus();}
      });
      if(updated)renderBots(updated);
    };
    form.onsubmit=event=>{event.preventDefault();save(false);};
    form.querySelector('[data-remove-bot]').onclick=()=>{if(confirm(text('Bot tokenini uzasizmi?')))save(true);};
  }
  for(const tab of document.querySelectorAll('[data-settings-tab]')){
    tab.onclick=()=>{location.hash='settings/'+tab.dataset.settingsTab;};
  }
  const checkBtn=query('#updateCheck'),installBtn=query('#updateInstall'),backBtn=query('#updateBack');
  const file=query('#updateFile'),progress=query('#updateStatus'),description=query('#updateCurrent');
  const updateControls=[checkBtn,installBtn,backBtn,file];
  let pending=null,old=null;
  async function update(op){
    if(checkBtn.disabled)return;
    if(op==='install'&&(!pending||!confirm('Ochiq ishlarni saqlang. Yangilanish o‘rnatilsinmi?')))return;
    if(op==='rollback'&&(!old||!confirm('Avvalgi dasturga qaytilsinmi? Bemorlar bazasi o‘zgarmaydi.')))return;
    for(const c of updateControls)c.disabled=true;
    progress.textContent=op==='check'?'GitHub tekshirilmoqda…':op==='status'?'':'Zaxira olinmoqda va dastur yangilanmoqda…';
    try{
      const data={op,...(op==='rollback'?old:pending)};
      if(op==='install'&&file.files.length){
        const local=file.files[0];
        if(!local.size||local.size>3000000)throw Error('Fayl hajmi mos emas.');
        data.file=await new Promise((resolve,reject)=>{
          const reader=new FileReader();reader.onerror=()=>reject(Error('Fayl ochilmadi.'));
          reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(local);
        });
      }
      const answer=await telegramCall('/api/staff/update',op==='status'?{}:{method:'POST',body:JSON.stringify(data)});
      description.textContent='Joriy versiya · '+answer.current.version+' · '+answer.current.build;
      pending=answer.available;old=answer.previous;
      installBtn.hidden=file.parentElement.hidden=!pending;
      backBtn.hidden=!old;
      if(pending)progress.textContent='Mavjud · '+pending.version+' · '+pending.build+' — '+pending.notes;
      else if(op==='check')progress.textContent='Eng so‘nggi yangilanish o‘rnatilgan.';
      else if(op==='status')progress.textContent=answer.warning||'';
      else{progress.textContent='Tayyor. Sahifa qayta ochiladi.';location.reload()}
    }catch(e){progress.textContent=e.message}
    finally{for(const c of updateControls)c.disabled=false}
  }
  checkBtn.onclick=()=>{file.value='';update('check')};
  installBtn.onclick=()=>update('install');
  backBtn.onclick=()=>update('rollback');
  async function init(user){
    staff=user;
    admin=user.role==='admin';
    await bootstrap;
    for(const node of document.querySelectorAll('[data-admin-settings]')){
      node.hidden=!admin||(node.hasAttribute('data-desktop-settings')&&!desktop);
    }
    query('#credentialsForm').reset();
    query('#credentialsForm').elements.username.value=user.username;
    const data=await telegramCall('/api/staff/settings/appearance').catch(()=>null);
    applyAppearance(data?.appearance||{...defaults,language});
  }
  function open(section){
    const tabs=[...document.querySelectorAll('[data-settings-tab]')];
    const active=tabs.find(node=>!node.hidden&&node.dataset.settingsTab===section)||tabs.find(n=>!n.hidden&&n.dataset.settingsTab==="appearance");
    const selected=active.dataset.settingsTab;
    for(const node of tabs){
      node.classList.toggle('active',node===active);
      node.setAttribute('aria-pressed',node===active);
    }
    for(const node of document.querySelectorAll('[data-settings-panel]'))node.hidden=node.dataset.settingsPanel!==selected;
    query('#staffAccounts').hidden=!admin||selected!=='accounts';
    if(selected==='updates'&&admin&&desktop)update('status');
    if(selected==='backup'&&admin)Desk.config431(query('#backup431')).catch(e=>query('#backup431').textContent=e.message);
    if(selected==='rx'&&admin)SMRx.settings();
    if(selected==='catalog'&&admin)SM40.catalog().catch(e=>query('#plans40').textContent=e.message);
    if(selected==='accounts'&&admin)loadAccounts();
    if(selected==='bots')telegramCall('/api/staff/settings/bots').then(renderBots)
      .catch(error=>{query('[data-bot="patient"] output').textContent=text(error.message);});
  }
  return {text,locale,init,open,isShared:()=>shared};
})();
