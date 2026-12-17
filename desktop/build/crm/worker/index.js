function json(body,status=200){return Response.json(body,{status,headers:{'Cache-Control':'no-store'}});}
const REQUIRED_BOT_USERNAME='smdental_bot';
const TECH_BOT_USERNAME='smdentallab_bot';
const patientBotName=env=>env.SM_PATIENT_BOT||REQUIRED_BOT_USERNAME;
const techBotName=env=>env.SM_LAB_BOT||TECH_BOT_USERNAME;
const PATIENT_WEBHOOK_PATH='/api/telegram/patient-webhook';
const LEGACY_WEBHOOK_PATH='/api/telegram/webhook';
const MINI_APP_URL='https://smdental-mini-app.tinymill32.chatgpt.site/?launch=keyboard';
const MINI_DOCTORS=['Vrach1','Vrach2','Vrach3','Vrach4','Vrach5','Vrach6','Vrach7'];
const MINI_TIMES=['09:00','09:30','10:30','11:00','11:30','14:00','15:00','15:30','16:00','16:30'];
const patientMiniApp=env=>env.SM_PATIENT_MINI_APP??(env.SM_PATIENT_BOT?'':MINI_APP_URL);
function patientMenu(env){
  const miniApp=patientMiniApp(env);
  const keyboard=[[{text:'📅 Qabulga yozilish'}],[{text:'Bekor qilish'}]];
  if(miniApp)keyboard.unshift([{text:'📱 Qabulga yozilish (Mini App)',web_app:{url:miniApp}}]);
  return {keyboard,resize_keyboard:true};
}
function admin(request){
  if(!request.headers.get('oai-authenticated-user-id'))return json({ok:false,message:'Avval tizimga kiring.'},401);
  const origin=request.headers.get('Origin');
  if(origin&&origin!==new URL(request.url).origin)return json({ok:false,message:'So‘rov ruxsat etilmagan.'},403);
  return null;
}
function telegramBase(env){return 'https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN;}
async function telegram(env,method,payload={}){
  const response=await fetch(telegramBase(env)+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(12000)});
  const result=await response.json();
  if(!response.ok||!result.ok)throw new Error('telegram_request_failed');
  return result.result;
}
async function botStatus(request,env){
  if(!env.TELEGRAM_BOT_TOKEN)return json({ok:false,message:'Bot tokeni sozlanmagan.'},503);
  try{
    const [me,webhook]=await Promise.all([
      telegram(env,'getMe').then(result=>({ok:true,result})),
      telegram(env,'getWebhookInfo').then(result=>({ok:true,result}))
    ]);
    if(!me.ok||!webhook.ok)return json({ok:false,message:'Telegram botini tekshirib bo‘lmadi.'},502);
    if(me.result.username?.toLowerCase()!==patientBotName(env))return json({ok:false,message:'Token @'+me.result.username+' botiga tegishli. @'+(patientBotName(env))+' tokenini sozlang.'},409);
    const owned=[PATIENT_WEBHOOK_PATH,LEGACY_WEBHOOK_PATH].map(path=>new URL(path,request.url).toString());
    return json({ok:true,bot:me.result.username,mode:!webhook.result.url?'polling':owned.includes(webhook.result.url)?'site_webhook':'other_webhook',configured:!!env.DB});
  }catch{return json({ok:false,message:'Telegram aloqasi tasdiqlanmadi.'},502);}
}
async function setupBot(request,env){
  if(!env.TELEGRAM_BOT_TOKEN||!env.DB)return json({ok:false,message:'Bot tokeni va DB sozlanishi kerak.'},503);
  try{
    const url=new URL(PATIENT_WEBHOOK_PATH,request.url).toString();
    const legacyUrl=new URL(LEGACY_WEBHOOK_PATH,request.url).toString();
    const [me,current]=await Promise.all([
      telegram(env,'getMe').then(result=>({ok:true,result})),
      telegram(env,'getWebhookInfo').then(result=>({ok:true,result}))
    ]);
    if(!me.ok||me.result.username?.toLowerCase()!==patientBotName(env))return json({ok:false,message:'Bu token @'+(patientBotName(env))+' botiga tegishli emas.'},409);
    if(!current.ok)return json({ok:false,message:'Webhook holatini o‘qib bo‘lmadi.'},502);
    if(current.result.url&&current.result.url!==url&&current.result.url!==legacyUrl)return json({ok:false,message:'Bu botda boshqa webhook mavjud. Uni tekshirmasdan almashtirmadim.'},409);
    if(current.result.url)await telegram(env,'deleteWebhook',{drop_pending_updates:false});
    return json({ok:true});
  }catch{return json({ok:false,message:'Telegram orqali so‘rovlarni olish sozlanmadi.'},502);}
}
async function sendMessage(env,chatId,text,replyMarkup){
  const payload={chat_id:chatId,text,disable_web_page_preview:true};
  if(replyMarkup)payload.reply_markup=replyMarkup;
  return telegram(env,'sendMessage',payload);
}
const removeKeyboard={remove_keyboard:true};
const serviceKeyboard={keyboard:[[{text:'Terapiya'},{text:'Ortopediya'}],[{text:'Implantatsiya'},{text:'Boshqa'}]],resize_keyboard:true,one_time_keyboard:true};
function phoneKeyboard(){return {keyboard:[[{text:'Telefon raqamni yuborish',request_contact:true}],[{text:'Bekor qilish'}]],resize_keyboard:true,one_time_keyboard:true};}
function safeName(value){return String(value||'').trim().replace(/\s+/g,' ').slice(0,90);}
function phoneDigits(value){return String(value||'').replace(/[^0-9]/g,'').slice(-12);}
function parseDate(value){
  const match=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(value||'').trim());
  if(!match)return null;
  const [,day,month,year]=match, iso=year+'-'+month+'-'+day, date=new Date(iso+'T00:00:00Z');
  if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==iso)return null;
  if(iso<new Date().toISOString().slice(0,10))return null;
  return iso;
}
function parseTime(value){const match=/^(\d{1,2}):(\d{2})$/.exec(String(value||'').trim());if(!match)return null;const h=Number(match[1]),m=Number(match[2]);return h<24&&m<60?String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'):null;}
const botChatKey=(env,chatId)=>env.SM_PATIENT_BOT?env.TELEGRAM_BOT_TOKEN.split(':')[0]+':'+chatId:String(chatId);
async function loadSession(env,chatId){
  const row=await env.DB.prepare('SELECT data_json FROM telegram_sessions WHERE chat_id = ?').bind(botChatKey(env,chatId)).first();
  if(!row)return {};
  try{return JSON.parse(row.data_json)}catch{return {}}
}
async function saveSession(env,chatId,data){
  await env.DB.prepare('INSERT INTO telegram_sessions(chat_id,data_json,updated_at) VALUES(?,?,?) ON CONFLICT(chat_id) DO UPDATE SET data_json=excluded.data_json,updated_at=excluded.updated_at').bind(botChatKey(env,chatId),JSON.stringify(data),new Date().toISOString()).run();
}
async function clearSession(env,chatId){await env.DB.prepare('DELETE FROM telegram_sessions WHERE chat_id = ?').bind(botChatKey(env,chatId)).run();}
async function forgetUser(env,userId,chatId){
  await env.DB.batch([
    env.DB.prepare('DELETE FROM telegram_requests WHERE telegram_user_id = ?').bind(String(userId)),
    env.DB.prepare('DELETE FROM telegram_sessions WHERE chat_id = ?').bind(botChatKey(env,chatId))
  ]);
}
async function acceptUpdate(env,updateId){
  const result=env.SM_PATIENT_BOT
    ? await env.DB.prepare('INSERT OR IGNORE INTO sm_bot_updates(bot_id,update_id) VALUES(?,?)').bind(env.TELEGRAM_BOT_TOKEN.split(':')[0],updateId).run()
    : await env.DB.prepare('INSERT OR IGNORE INTO telegram_updates(update_id,created_at) VALUES(?,?)').bind(updateId,new Date().toISOString()).run();
  return result.meta?.changes===1;
}
async function handleBotMessage(update,env){
  const message=update.message;
  if(!message||message.chat?.type!=='private'||!message.from)return;
  const chatId=String(message.chat.id), userId=String(message.from.id);
  if(message.web_app_data){
    let data;try{data=JSON.parse(message.web_app_data.data);}catch{}
    const day=typeof data?.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.day)?parseDate(data.day.split('-').reverse().join('.')):null;
    if(data?.type!=='smdental-demo-booking'||!MINI_DOCTORS.includes(data.doctor)||!day||!MINI_TIMES.includes(data.time)){
      await sendMessage(env,chatId,'Sinov so‘rovi noto‘g‘ri. Mini dasturni qayta oching.',patientMenu(env));return;
    }
    // Only the allowlisted synthetic demo fields are retained; no real patient profile is accepted.
    const requestId='00000000-0000-4000-8000-'+String(update.update_id).padStart(12,'0');
    await env.DB.prepare('INSERT OR IGNORE INTO telegram_requests(request_id,telegram_user_id,chat_id,name,phone,service,preferred_date,preferred_time,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(requestId,'demo','demo','Sinov bemor','+998000000000','Mini App · '+data.doctor,day,data.time,'new',new Date().toISOString()).run();
    await sendMessage(env,chatId,'Sinov so‘rovi qabul qilindi!\nShifokor: '+data.doctor+'\nSana: '+day.split('-').reverse().join('.')+'\nVaqt: '+data.time+'\nBu haqiqiy navbat emas. So‘rov saqlandi.',patientMenu(env));return;
  }
  const text=String(message.text||'').trim();
  const command=text.split(/\s/)[0].split('@')[0].toLowerCase();
  if(command==='/forget'){
    await forgetUser(env,userId,chatId);
    await sendMessage(env,chatId,'Botdagi so‘rovlaringiz o‘chirildi. Agar klinika so‘rovni bemor kartasiga import qilgan bo‘lsa, klinikaga alohida murojaat qiling.',removeKeyboard);return;
  }
  if(command==='/start'||command==='/menu'){
    await saveSession(env,chatId,{stage:'menu',telegramUserId:userId,username:message.from.username||''});
    await sendMessage(env,chatId,'Assalomu alaykum! Sodiq Maxsum klinikasiga xush kelibsiz. Sinov uchun menyudan qabulga yoziling. Haqiqiy bemor yoki tibbiy ma’lumotlarni yozmang.',patientMenu(env));
    return;
  }
  if(command==='/cancel'||text.toLowerCase()==='bekor qilish'){
    await clearSession(env,chatId);
    await sendMessage(env,chatId,'So‘rov bekor qilindi. Yangi qabul uchun /start yuboring.',removeKeyboard);
    return;
  }
  const session=await loadSession(env,chatId);
  if(text==='📅 Qabulga yozilish'||session.stage==='menu'){
    await saveSession(env,chatId,{stage:'consent',telegramUserId:userId,username:message.from.username||''});
    await sendMessage(env,chatId,'Ro‘yxatdan o‘tish uchun ismingiz, telefon raqamingiz va so‘ragan qabul vaqtingiz klinikaga yuboriladi. Rozimisiz?',{keyboard:[[{text:'Roziman'},{text:'Rozimasman'}]],resize_keyboard:true,one_time_keyboard:true});
    return;
  }
  if(session.stage==='consent'){
    if(text.toLowerCase()==='rozimasman'){
      await clearSession(env,chatId);await sendMessage(env,chatId,'Tushunarli. Ma’lumotlaringiz olinmadi. Kerak bo‘lsa, klinikaga telefon orqali murojaat qiling.',removeKeyboard);return;
    }
    if(text.toLowerCase()!=='roziman'){
      await sendMessage(env,chatId,'Davom etish uchun “Roziman” yoki “Rozimasman” tugmasini tanlang.');return;
    }
    session.stage='name';await saveSession(env,chatId,session);
    await sendMessage(env,chatId,'Ism va familiyangizni yozing.',removeKeyboard);return;
  }
  if(session.stage==='name'){
    const name=safeName(text);
    if(name.length<4){await sendMessage(env,chatId,'Iltimos, ism va familiyangizni to‘liq yozing.');return;}
    session.name=name;session.stage='phone';await saveSession(env,chatId,session);
    await sendMessage(env,chatId,'Telefon raqamingizni yuboring yoki pastdagi tugmani bosing.',phoneKeyboard());return;
  }
  if(session.stage==='phone'){
    const contact=message.contact;
    if(contact&&String(contact.user_id)===userId){session.phone=phoneDigits(contact.phone_number)}
    else if(text){session.phone=phoneDigits(text)}
    if(session.phone?.length===9)session.phone='998'+session.phone;
    if(!session.phone||session.phone.length!==12||!session.phone.startsWith('998')){await sendMessage(env,chatId,'Telefon raqamini +998 90 123 45 67 shaklida yuboring yoki o‘z kontaktingizni ulashing.',phoneKeyboard());return;}
    session.phone='+'+session.phone;session.stage='service';await saveSession(env,chatId,session);
    await sendMessage(env,chatId,'Qaysi xizmat bo‘yicha qabul kerak?',serviceKeyboard());return;
  }
  if(session.stage==='service'){
    const service=text.replace(/^📌\s*/,'');
    if(!['Terapiya','Ortopediya','Implantatsiya','Boshqa'].includes(service)){await sendMessage(env,chatId,'Tugmalardan birini tanlang.',serviceKeyboard());return;}
    session.service=service;session.stage='date';await saveSession(env,chatId,session);
    await sendMessage(env,chatId,'Sizga qulay sanani kk.oo.yyyy shaklida yozing. Masalan: 15.12.2026',removeKeyboard);return;
  }
  if(session.stage==='date'){
    const date=parseDate(text);
    if(!date){await sendMessage(env,chatId,'Sanani kelajakdagi kun sifatida kk.oo.yyyy shaklida yozing.');return;}
    session.date=date;session.stage='time';await saveSession(env,chatId,session);
    await sendMessage(env,chatId,'Sizga qulay vaqtni HH:MM shaklida yozing. Masalan: 14:30');return;
  }
  if(session.stage==='time'){
    const time=parseTime(text);
    if(!time){await sendMessage(env,chatId,'Vaqtni 09:30 kabi 24 soatlik shaklda yozing.');return;}
    session.time=time;session.stage='confirm';await saveSession(env,chatId,session);
    await sendMessage(env,chatId,'So‘rov ma’lumotlari:\n'+session.name+'\n'+session.phone+'\n'+session.service+'\n'+session.date.split('-').reverse().join('.')+' · '+session.time+'\n\nKlinika vaqtni tasdiqlashi kerak. Yuboraymi?',{keyboard:[[{text:'Yuborish'},{text:'Bekor qilish'}]],resize_keyboard:true,one_time_keyboard:true});return;
  }
  if(session.stage==='confirm'){
    if(text.toLowerCase()!=='yuborish'){await sendMessage(env,chatId,'So‘rovni yuborish uchun “Yuborish” tugmasini bosing yoki /cancel yuboring.');return;}
    const requestId=crypto.randomUUID(), createdAt=new Date().toISOString();
    await env.DB.prepare('INSERT INTO telegram_requests(request_id,telegram_user_id,chat_id,name,phone,service,preferred_date,preferred_time,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(requestId,userId,chatId,session.name,session.phone,session.service,session.date,session.time,'new',createdAt).run();
    await clearSession(env,chatId);
    await sendMessage(env,chatId,'Rahmat! So‘rovingiz klinikaga yuborildi. Bu vaqt hozircha band qilingan hisoblanmaydi; klinika siz bilan bog‘lanib tasdiqlaydi.',removeKeyboard);
    if(env.TELEGRAM_ADMIN_CHAT_ID&&/^\d+$/.test(env.TELEGRAM_ADMIN_CHAT_ID)){
      try{await sendMessage(env,env.TELEGRAM_ADMIN_CHAT_ID,'Yangi qabul so‘rovi · '+requestId.slice(0,8)+'\n'+session.name+' · '+session.phone+'\n'+session.service+' · '+session.date.split('-').reverse().join('.')+' · '+session.time+'\nSo‘rov Sodiq Maxsum tizimida saqlandi.');}catch{}
    }
    return;
  }
  await saveSession(env,chatId,{stage:'menu',telegramUserId:userId,username:message.from.username||''});
  await sendMessage(env,chatId,'Qabulga yozilish uchun /start yuboring.',removeKeyboard);
}
async function webhook(request,env){
  if(!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_WEBHOOK_SECRET||!env.DB)return json({ok:false},503);
  if(request.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.TELEGRAM_WEBHOOK_SECRET)return json({ok:false},401);
  let update;try{update=await request.json()}catch{return json({ok:false},400);}
  if(!Number.isInteger(update?.update_id))return json({ok:false},400);
  try{
    const fresh=await acceptUpdate(env,update.update_id);
    if(fresh)await handleBotMessage(update,env);
    return json({ok:true});
  }catch{return json({ok:false},500);}
}
async function pollBot(env){
  if(!env.TELEGRAM_BOT_TOKEN||!env.DB)return json({ok:false,message:'Bemorlar boti sozlanmagan.'},503);
  const owner=crypto.randomUUID(),now=Date.now();
  const lock=await env.DB.prepare('INSERT INTO telegram_poll_lock(id,owner,expires_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at WHERE telegram_poll_lock.expires_at <= ?').bind(owner,now+90000,now).run();
  if(lock.meta?.changes!==1)return json({ok:true,processed:0,busy:true});
  try{
    const me=await telegram(env,'getMe');
    if(me.username?.toLowerCase()!==patientBotName(env))return json({ok:false,message:'Bemorlar botining tokenini tekshiring.'},409);
    const updates=await telegram(env,'getUpdates',{timeout:0,limit:10,allowed_updates:['message']});
    let processed=0,last=null;
    for(const update of updates){
      if(!Number.isInteger(update.update_id))continue;
      const fresh=await acceptUpdate(env,update.update_id);
      if(fresh){
        try{await handleBotMessage(update,env);}catch(error){if(env.SM_PATIENT_BOT)await env.DB.prepare('DELETE FROM sm_bot_updates WHERE bot_id=? AND update_id=?').bind(env.TELEGRAM_BOT_TOKEN.split(':')[0],update.update_id).run();
          else await env.DB.prepare('DELETE FROM telegram_updates WHERE update_id=?').bind(update.update_id).run();
          throw error;}
        processed++;
      }
      last=update.update_id;
    }
    if(last!==null)await telegram(env,'getUpdates',{offset:last+1,timeout:0,limit:1,allowed_updates:['message']});
    return json({ok:true,processed});
  }catch{console.warn('Patient bot polling failed');return json({ok:false,message:'Telegramdan so‘rov olishda xato. Botni qayta ulang.'},502);}
  finally{await env.DB.prepare('DELETE FROM telegram_poll_lock WHERE id=1 AND owner=?').bind(owner).run();}
}
async function requestList(request,env){
  const denied=admin(request);if(denied)return denied;
  if(!env.DB)return json({ok:false,message:'Ma’lumotlar bazasi sozlanmagan.'},503);
  try{
    const {results=[]}=await env.DB.prepare("SELECT request_id,name,phone,service,preferred_date,preferred_time,status,created_at FROM telegram_requests WHERE status IN ('new','contacted') ORDER BY created_at DESC LIMIT 100").all();
    return json({ok:true,requests:results});
  }catch{return json({ok:false,message:'Telegram so‘rovlarini yuklab bo‘lmadi.'},502);}
}
async function requestUpdate(request,env,requestId){
  const denied=admin(request);if(denied)return denied;
  if(!env.DB)return json({ok:false,message:'Ma’lumotlar bazasi sozlanmagan.'},503);
  let body;try{body=await request.json()}catch{return json({ok:false},400);}
  const status=body?.status;
  if(!['contacted','imported','cancelled'].includes(status))return json({ok:false,message:'Holat noto‘g‘ri.'},400);
  try{
    const result=await env.DB.prepare("UPDATE telegram_requests SET status=? WHERE request_id=? AND status IN ('new','contacted')").bind(status,requestId).run();
    if(!result.meta?.changes)return json({ok:false,message:'So‘rov topilmadi yoki oldin ko‘rib chiqilgan.'},404);
    return json({ok:true});
  }catch{return json({ok:false,message:'So‘rov holatini saqlab bo‘lmadi.'},502);}
}
function technicianEnv(env){return {TELEGRAM_BOT_TOKEN:env.TELEGRAM_TECH_BOT_TOKEN};}
function technicians(env){return [{name:'Texnik 1',chat:env.TELEGRAM_TECH_CHAT_ID},{name:'Texnik 2',chat:env.TELEGRAM_TECH_SECOND_CHAT_ID}];}
async function technicianStatus(request,env,setup=false){
  if(!env.TELEGRAM_TECH_BOT_TOKEN)return json({ok:false,message:'@smdentallab_bot uchun TELEGRAM_TECH_BOT_TOKEN maxfiy kalitini sozlang.'},503);
  const tech=technicianEnv(env);
  try{
    const me=await telegram(tech,'getMe');
    if(me.username?.toLowerCase()!==techBotName(env))return json({ok:false,message:'Texnik uchun @'+(techBotName(env))+' tokenini sozlang.'},409);
    let info=await telegram(tech,'getWebhookInfo');
    if(info.url&&setup){
      const owned=[LEGACY_WEBHOOK_PATH,PATIENT_WEBHOOK_PATH].map(path=>new URL(path,request.url).toString());
      if(!owned.includes(info.url))return json({ok:false,message:'Laboratoriya botida boshqa tizimning webhooki bor. Avval uni tekshiring.'},409);
      await telegram(tech,'deleteWebhook',{drop_pending_updates:false});
      info=await telegram(tech,'getWebhookInfo');
    }
    const recipients=await Promise.all(technicians(env).map(async ({name,chat})=>{
      let ready=false;
      if(chat&&/^\d+$/.test(chat)){try{const details=await telegram(tech,'getChat',{chat_id:chat});ready=details.type==='private'&&String(details.id)===String(chat);}catch{}}
      return {name,ready};
    }));
    return json({ok:true,bot:me.username,webhook_removed:!info.url,recipients});
  }catch{return json({ok:false,message:'Laboratoriya botini tekshirib bo‘lmadi. Tokenni tekshiring.'},502);}
}
async function send(request,env){
  const denied=admin(request);if(denied)return denied;
  const token=env.TELEGRAM_TECH_BOT_TOKEN;
  if(!token)return json({ok:false,message:'Laboratoriya boti hali sozlanmagan.'},503);
  try{
    const tech=technicianEnv(env);
    const me=await telegram(tech,'getMe');
    if(me.username?.toLowerCase()!==techBotName(env))return json({ok:false,message:'PDF uchun laboratoriya botini sozlang.'},409);
    const info=await telegram(tech,'getWebhookInfo');
    if(info.url)return json({ok:false,message:'Telegram so‘rovlari bo‘limida laboratoriya botini ulang.'},409);
    if(Number(request.headers.get('Content-Length')||0)>15000000)return json({ok:false,message:'PDF juda katta.'},413);
    const input=await request.formData(),file=input.get('document');
    const recipient=technicians(env).find(t=>t.name===input.get('technician'));
    if(!recipient)return json({ok:false,message:'Texnikni tanlang.'},400);
    const chat=recipient.chat;
    if(!chat||!/^\d+$/.test(chat))return json({ok:false,message:recipient.name+' uchun shaxsiy chat ID sozlanmagan.'},503);
    if(!(file instanceof File)||file.type!=='application/pdf'||!file.size||file.size>14000000)return json({ok:false,message:'PDF fayl noto‘g‘ri yoki juda katta.'},400);
    if(await file.slice(0,5).text()!=='%PDF-')return json({ok:false,message:'PDF format noto‘g‘ri.'},400);
    const data=new FormData();data.set('chat_id',chat);data.set('document',file,file.name.replace(/[^a-zA-Z0-9._-]/g,'_'));data.set('caption','Sodiq Maxsum · Ortopediya ish kartasi');
    const response=await fetch('https://api.telegram.org/bot'+token+'/sendDocument',{method:'POST',body:data});
    const result=await response.json();
    if(!response.ok||!result.ok)return json({ok:false,message:'Telegram faylni qabul qilmadi. Bot va chat ID sozlamalarini tekshiring.'},502);
    return json({ok:true,technician:recipient.name});
  }catch{return json({ok:false,message:'Telegram bilan bog‘lanish tasdiqlanmadi.'},502);}
}
export default {async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/staff/'))return staffApi(request,env,path);
  if(path.startsWith('/api/telegram/')||path.startsWith('/api/technician/')){
    const u=await staffSession(request,env);
    if(!u||!(u.role==='admin'||(u.role==='doctor'&&path==='/api/technician/send')))return json({ok:false,message:'Bu amal uchun huquq yo‘q.'},403);
  }
  if(path===LEGACY_WEBHOOK_PATH)return json({ok:false},410);
  if(path===PATIENT_WEBHOOK_PATH)return json({ok:false},410);
  if(path==='/api/telegram/status')return request.method==='GET'?(admin(request)||await botStatus(request,env)):json({ok:false},405);
  if(path==='/api/telegram/setup')return request.method==='POST'?(admin(request)||await setupBot(request,env)):json({ok:false},405);
  if(path==='/api/telegram/poll')return request.method==='POST'?(admin(request)||await pollBot(env)):json({ok:false},405);
  if(path==='/api/telegram/requests')return request.method==='GET'?requestList(request,env):json({ok:false},405);
  const updateMatch=/^\/api\/telegram\/requests\/([a-f0-9-]+)$/i.exec(path);
  if(updateMatch)return request.method==='PATCH'?requestUpdate(request,env,updateMatch[1]):json({ok:false},405);
  if(path==='/api/technician/status')return request.method==='GET'?(admin(request)||await technicianStatus(request,env)):json({ok:false},405);
  if(path==='/api/technician/setup')return request.method==='POST'?(admin(request)||await technicianStatus(request,env,true)):json({ok:false},405);
  if(path==='/api/technician/send')return request.method==='POST'?send(request,env):json({ok:false},405);
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  const asset=ASSETS[path==='/'?'/index.html':path];
  if(!asset)return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache'}});
}};
