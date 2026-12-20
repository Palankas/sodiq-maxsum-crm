const appearanceDefaults = {language:'uz', fontSize:16, theme:'blue', width:'normal', density:'comfortable'};
const allowedChoices = {
  language:['uz','ru','en'], fontSize:Array.from({length:21},(_,index)=>12+index),
  theme:['blue','teal','violet','contrast'], width:['normal','wide'],
  density:['comfortable','compact','dense']
};
const botFields = {
  patient:{token:'TELEGRAM_BOT_TOKEN', username:'SM_PATIENT_BOT', chat:'TELEGRAM_ADMIN_CHAT_ID'},
  lab:{token:'TELEGRAM_TECH_BOT_TOKEN', username:'SM_LAB_BOT', chat:'TELEGRAM_TECH_CHAT_ID', extraChat:'TELEGRAM_TECH_SECOND_CHAT_ID'}
};

function botSummary(config) {
  return Object.fromEntries(Object.entries(botFields).map(([key, fields]) => [key, {
    configured:!!config[fields.token],
    username:config[fields.username] || (key==='patient'?'smdental_bot':'smdentallab_bot'),
    chat:config[fields.chat] || '',
    ...(fields.extraChat ? {extraChat:config[fields.extraChat] || ''} : {miniApp:patientMiniApp(config)})
  }]));
}

async function updateBotConfig(body, env) {
  if (!body || !Object.hasOwn(botFields,body.bot)) return json({ok:false,message:'Botni tanlang.'},400);
  const fields = botFields[body.bot];
  const token = typeof body.token==='string' ? body.token.trim() : '';
  const chat = typeof body.chat==='string' ? body.chat.trim() : '';
  const extraChat = typeof body.extraChat==='string' ? body.extraChat.trim() : '';
  const chatID = /^\d{1,20}$/;
  if ((chat && !chatID.test(chat)) || (extraChat && !chatID.test(extraChat))) {
    return json({ok:false,message:'Chat ID raqamlardan iborat bo‘lishi kerak.'},400);
  }
  const changes = {[fields.chat]:chat};
  if(body.bot==='patient'){
    const value=typeof body.miniApp==='string'?body.miniApp.trim():'';
    if(value){
      try{
        const url=new URL(value);
        if(value.length>2048||url.protocol!=='https:'||url.username||url.password)throw new Error('Invalid URL');
        changes.SM_PATIENT_MINI_APP=url.href;
      }catch{return json({ok:false,message:'Mini App uchun HTTPS manzilini kiriting.'},400);}
    }else changes.SM_PATIENT_MINI_APP='';
  }
  if (fields.extraChat) changes[fields.extraChat]=extraChat;
  if (body.remove===true) {
    changes[fields.token]='';
    changes[fields.username]='';
  } else if (token) {
    if (!/^\d{1,20}:[a-zA-Z0-9_-]{20,128}$/.test(token)) {
      return json({ok:false,message:'Telegram tokeni formati noto‘g‘ri.'},400);
    }
    try {
      const me = await telegram({TELEGRAM_BOT_TOKEN:token},'getMe');
      if (!me.is_bot || !/^[a-z0-9_]{5,32}$/i.test(me.username||'')) throw new Error('Invalid bot');
      const other = botFields[body.bot==='patient'?'lab':'patient'];
      const otherToken = env[other.token] || '';
      if (otherToken && token.split(':')[0]===otherToken.split(':')[0]) {
        return json({ok:false,message:'Har bir vazifa uchun alohida bot tanlang.'},409);
      }
      changes[fields.token]=token;
      changes[fields.username]=me.username.toLowerCase();
    } catch {
      return json({ok:false,message:'Telegram tokenni tasdiqlamadi. Token va internetni tekshiring.'},502);
    }
  }
  if (!(await env.SM_CONFIG.saveBots(changes, env.SM_BOT_VERSION))) {
    return json({ok:false,message:'Sozlamalar yangilandi. Sahifani yangilab qayta urinib ko‘ring.'},409);
  }
  return json({ok:true,bots:botSummary({...env,...changes})});
}

function serverSelection(body) {
  if (body?.mode==='local') return {mode:'local',url:''};
  if (body?.mode!=='remote' || typeof body.url!=='string' || body.url.length>2048) return null;
  try {
    const url = new URL(body.url.trim());
    if (url.protocol!=='https:' || url.username || url.password || url.search || url.hash || url.pathname!=='/') return null;
    return {mode:'remote',url:url.origin+'/'};
  } catch {
    return null;
  }
}

async function settingsApi(request, env, user, path) {
  if (!env.SM_CONFIG) return json({ok:false},404);
  const key = 'appearance:'+user.staff_key;
  const appearance = path==='/api/staff/settings/appearance';
  const bots = path==='/api/staff/settings/bots';
  const connection = path==='/api/staff/settings/connection';
  if (!(appearance || bots || connection)) return json({ok:false},404);
  if (!appearance && (user.role!=='admin' || (connection && !env.SM_DESKTOP))) return json({ok:false,message:'Faqat administrator.'},403);
  if (request.method==='GET') {
    if (appearance) {const prefs={...appearanceDefaults,...env.SM_CONFIG.read(key)};if(!['uz','ru','en'].includes(prefs.language))prefs.language='uz';return json({ok:true,appearance:prefs});}
    if (bots) return json({ok:true,bots:botSummary(env)});
    return json({ok:true,connection:env.SM_CONFIG.read('connection') || {mode:'local',url:''}});
  }
  if (request.method!=='PUT' || !originOk(request)) return json({ok:false},405);
  const body = await request.json().catch(()=>null);
  if (bots) return updateBotConfig(body, env);
  if (appearance) {
    if (!body || Object.entries(allowedChoices).some(([name,choices])=>!choices.includes(body[name]))) {
      return json({ok:false,message:'Ko‘rinish sozlamasini tekshiring.'},400);
    }
    const next = Object.fromEntries(Object.keys(appearanceDefaults).map(name=>[name,body[name]]));
    env.SM_CONFIG.write(key,next);
    return json({ok:true,appearance:next});
  }
  const next = serverSelection(body);
  if (!next) return json({ok:false,message:'HTTPS server manzilini kiriting.'},400);
  env.SM_CONFIG.write('connection',next);
  return json({ok:true,connection:next});
}

async function changeOwnCredentials(request, env, user) {
  if (request.method!=='POST' || !originOk(request)) return json({ok:false},405);
  const body = await request.json().catch(()=>null);
  const username = typeof body?.username==='string' ? body.username.toLowerCase().trim() : '';
  const password = body?.password;
  const current = body?.currentPassword;
  if (!/^[a-z0-9_.-]{3,40}$/.test(username) || (username==='admin' && user.role!=='admin')
      || typeof password!=='string' || (password && password.length<12) || password.length>128
      || typeof current!=='string' || current.length>128 || (!password && username===user.username)) {
    return json({ok:false,message:'Yangi login yoki kamida 12 belgili yangi parol kiriting.'},400);
  }
  const old = await env.DB.prepare('SELECT salt,password_hash FROM staff_users WHERE username=?').bind(user.username).first();
  if (!old || await passwordHash(current,old.salt)!==old.password_hash) {
    return json({ok:false,message:'Joriy parol noto‘g‘ri.'},403);
  }
  const salt = random();
  const hash = await passwordHash(password || current,salt);
  try {
    const [result] = await env.DB.batch([
      env.DB.prepare('UPDATE staff_users SET username=?,salt=?,password_hash=? WHERE username=? AND salt=? AND password_hash=?')
        .bind(username,salt,hash,user.username,old.salt,old.password_hash),
      env.DB.prepare('DELETE FROM staff_sessions WHERE username=? AND EXISTS (SELECT 1 FROM staff_users WHERE username=? AND salt=?)').bind(user.username,username,salt)
    ]);
    if (!result.meta.changes) return json({ok:false,message:'Hisob yangilangan. Qayta kiring.'},409);
  } catch {
    return json({ok:false,message:'Bu login band.'},409);
  }
  return withCookie({ok:true},cookie('',0));
}
