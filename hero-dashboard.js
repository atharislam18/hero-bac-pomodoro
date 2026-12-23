
/* Pomodoro Hero BAC — local-first student experience layer */
(() => {
  'use strict';
  const APP_KEY='hero-dashboard-v1';
  const AVATARS=['🌟','📚','🦊','🐼','🐻','🦋','🎀','🦄','🚀','🦁','🐨','🌙'];
  const BADGES=[
    {id:'first',icon:'🌱',name:'أول خطوة',desc:'أكملت أول جلسة تركيز.',test:s=>s.lifetimeSessions>=1},
    {id:'five',icon:'🔥',name:'همة متواصلة',desc:'أنجزت خمس جلسات دراسة.',test:s=>s.lifetimeSessions>=5},
    {id:'hour',icon:'⏳',name:'ساعة إنجاز',desc:'جمعت ساعة دراسة على الأقل.',test:s=>s.lifetimeMinutes>=60},
    {id:'streak',icon:'⚡',name:'سلسلة الالتزام',desc:'حافظت على الدراسة ثلاثة أيام متتالية.',test:s=>s.streak>=3},
    {id:'goal',icon:'🏆',name:'هدف اليوم',desc:'حققت هدفك اليومي للجلسات.',test:s=>s.sessions>=s.goal&&s.goal>0}
  ];
  const safe={
    get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(_){return d}},
    set(k,v){try{localStorage.setItem(k,String(v))}catch(_){}},
    json(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'?v:d}catch(_){return d}}
  };
  function dateKey(d){const x=d||new Date();return new Date(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())).toISOString().slice(0,10)}
  const today=dateKey();
  let state=Object.assign({name:'',avatar:'🌟',xp:0,earned:{},lastAwardDay:today,lastAwardSessions:0,reduceMotion:false,compact:false},safe.json(APP_KEY,{}));
  if(!AVATARS.includes(state.avatar))state.avatar='🌟';
  state.xp=Math.max(0,Number(state.xp)||0);
  state.earned=state.earned&&typeof state.earned==='object'?state.earned:{};
  if(state.lastAwardDay!==today){state.lastAwardDay=today;state.lastAwardSessions=0;}
  function persist(){safe.set(APP_KEY,JSON.stringify(state))}
  function intText(id,fallback){
    const el=document.getElementById(id);if(!el)return fallback||0;
    const n=parseInt(String(el.textContent||'').replace(/[^\d-]/g,''),10);
    return Number.isFinite(n)?n:(fallback||0);
  }
  function countAll(prefix,days){
    let total=0;
    try{
      const cutoff=Date.now()-days*86400000;
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(!key||!key.startsWith(prefix))continue;
        const stamp=Date.parse(key.slice(prefix.length)+'T00:00:00Z');
        if(Number.isFinite(stamp)&&stamp>=cutoff&&stamp<=Date.now()+86400000)total+=Math.max(0,parseInt(localStorage.getItem(key)||'0',10)||0);
      }
    }catch(_){}
    return total;
  }
  function getStats(){
    const sessions=intText('hb-sessions-count',0);
    const minutesEl=document.getElementById('hb-minutes-count');
    const minutesText=minutesEl?minutesEl.textContent:'0 د';
    const streak=intText('hb-streak-count',0);
    const goal=Math.max(1,parseInt(safe.get('hb_daily_goal','6'),10)||6);
    return {sessions,minutesText,streak,goal,lifetimeSessions:countAll('hb_sessions_',3650),lifetimeMinutes:countAll('hb_minutes_',3650)};
  }
  function levelFor(xp){return {level:Math.floor(xp/100)+1,progress:xp%100}}
  const app=document.getElementById('hb-app');
  if(!app||document.getElementById('hero-command-center'))return;

  const dashboard=document.createElement('section');
  dashboard.id='hero-command-center';
  dashboard.setAttribute('aria-label','لوحة التحكم الرئيسية');
  dashboard.innerHTML=
    '<div class="hc-topline">'+
      '<div class="hc-brand"><div class="hc-logo" aria-hidden="true">HB</div><div class="hc-brand-copy"><p class="hc-brand-name">Pomodoro Hero BAC</p><div class="hc-brand-caption">مساحتك الذكية للتركيز والإنجاز</div></div></div>'+
      '<div class="hc-top-actions"><button class="hc-action" type="button" id="hc-theme"><span>🎨</span> المودات</button><button class="hc-action" type="button" id="hc-backup"><span>💾</span> نسخة احتياطية</button><button class="hc-profile" type="button" id="hc-profile" aria-haspopup="dialog" aria-controls="hc-profile-dialog"><span class="hc-avatar" id="hc-avatar">🌟</span><span class="hc-profile-name" id="hc-profile-name">ملفي</span></button></div>'+
    '</div>'+
    '<div class="hc-welcome"><div><div class="hc-eyebrow"><span>✦</span><span>YOUR STUDY SPACE</span><span>✦</span></div><h1 class="hc-title" id="hc-greeting">أهلاً بك في مساحتك للإنجاز</h1><p class="hc-subtitle" id="hc-welcome-copy">خطوة صغيرة بتركيز صادق تصنع فرقاً كبيراً.</p></div><div class="hc-date" id="hc-date"></div></div>'+
    '<div class="hc-stat-grid" aria-label="إحصائياتك">'+
      '<div class="hc-stat"><div class="hc-stat-top"><span>جلسات اليوم</span><span class="hc-stat-icon">🎯</span></div><strong class="hc-stat-value" id="hc-sessions">0</strong><small class="hc-stat-foot">جلسات مكتملة</small></div>'+
      '<div class="hc-stat"><div class="hc-stat-top"><span>وقت الدراسة</span><span class="hc-stat-icon">⏱️</span></div><strong class="hc-stat-value" id="hc-minutes">0 د</strong><small class="hc-stat-foot">إنجاز اليوم</small></div>'+
      '<div class="hc-stat"><div class="hc-stat-top"><span>سلسلة الأيام</span><span class="hc-stat-icon">🔥</span></div><strong class="hc-stat-value" id="hc-streak">0</strong><small class="hc-stat-foot">أيام متتالية</small></div>'+
      '<div class="hc-stat"><div class="hc-stat-top"><span>نقاطك</span><span class="hc-stat-icon">✨</span></div><strong class="hc-stat-value" id="hc-xp">0 XP</strong><small class="hc-stat-foot" id="hc-level-label">المستوى 1</small></div>'+
    '</div>'+
    '<div class="hc-progress-card"><div class="hc-progress-copy"><div class="hc-progress-title"><span id="hc-mission-title">مهمة اليوم</span><span id="hc-mission-fraction">0 / 6</span></div><div class="hc-progress-caption" id="hc-mission-copy">ابدأ بجلسة واحدة، ثم واصل بهدوء.</div><div class="hc-progress-track" role="progressbar" id="hc-mission-progress" aria-label="تقدم هدف اليوم" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="hc-progress-fill" id="hc-mission-fill"></div></div></div><div class="hc-progress-percent" id="hc-mission-percent">0%</div></div>'+
    '<div class="hc-quickbar" aria-label="الوصول السريع">'+
      '<button class="hc-quicklink" type="button" data-hc-scroll="hb-section-timer" id="hc-start"><span>▶️</span><span>ابدأ التركيز</span></button>'+
      '<button class="hc-quicklink" type="button" data-hc-scroll="hb-section-quran"><span>📖</span><span>المصحف والتلاوات</span></button>'+
      '<button class="hc-quicklink" type="button" data-hc-scroll="hb-section-planner"><span>🗓️</span><span>خطة الدراسة</span></button>'+
      '<button class="hc-quicklink" type="button" data-hc-scroll="hb-section-mixer"><span>🎧</span><span>أجواء التركيز</span></button>'+
    '</div>'+
    '<div class="hc-bottomline"><div class="hc-level-wrap"><span class="hc-level-pill" id="hc-level-pill">المستوى 1</span><span>التقدم للمستوى التالي</span><span class="hc-xp-track"><span class="hc-xp-fill" id="hc-xp-fill" style="display:block"></span></span><strong id="hc-xp-progress">0 / 100 XP</strong></div><button class="hc-achievement-btn" type="button" id="hc-achievements">عرض إنجازاتي وشاراتي</button></div>';
  const anchor=app.querySelector('.hb-container')||app.firstElementChild;
  app.insertBefore(dashboard,anchor);

  function showToast(message){
    let toast=document.getElementById('hc-toast');
    if(!toast){toast=document.createElement('div');toast.id='hc-toast';toast.className='hc-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);}
    toast.textContent=message;toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),3300);
  }
  function celebrate(){
    if(state.reduceMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const layer=document.createElement('div');layer.className='hc-celebration';layer.setAttribute('aria-hidden','true');
    const marks=['✦','⭐','✨','✧','🌟'];
    for(let i=0;i<26;i++){const p=document.createElement('span');p.className='hc-confetti';p.textContent=marks[i%marks.length];p.style.left=(Math.random()*100)+'%';p.style.animationDelay=(Math.random()*.55)+'s';p.style.setProperty('--drift',((Math.random()-.5)*180)+'px');layer.appendChild(p);}
    document.body.appendChild(layer);setTimeout(()=>layer.remove(),3200);
  }
  function renderAchievements(){
    const host=document.getElementById('hc-badge-grid');if(!host)return;host.innerHTML='';
    BADGES.forEach(b=>{const earned=!!state.earned[b.id];const card=document.createElement('div');card.className='hc-badge'+(earned?' is-earned':'');card.innerHTML='<span class="hc-badge-icon">'+b.icon+'</span><span><strong>'+b.name+'</strong><small>'+b.desc+'</small></span>';host.appendChild(card);});
  }
  function unlockBadges(stats){
    let changed=false;
    BADGES.forEach(b=>{if(!state.earned[b.id]&&b.test(stats)){state.earned[b.id]=new Date().toISOString();changed=true;showToast('إنجاز جديد: '+b.name+' '+b.icon);}});
    if(changed){persist();renderAchievements();}
  }
  function render(){
    const s=getStats(),hour=new Date().getHours();
    const prefix=hour<12?'صباح الخير':hour<18?'مرحباً بك':'مساء الإنجاز';
    document.getElementById('hc-greeting').textContent=prefix+(state.name?'، '+state.name:' 👋');
    document.getElementById('hc-welcome-copy').textContent=s.sessions>=s.goal?'رائع! حققت هدف اليوم. خذ لحظة فخر وراحة.':'كل جلسة تقرّبك من هدفك. ابدأ بالخطوة التالية.';
    document.getElementById('hc-date').textContent=new Date().toLocaleDateString('ar-DZ',{weekday:'long',day:'numeric',month:'long'});
    document.getElementById('hc-sessions').textContent=s.sessions;
    document.getElementById('hc-minutes').textContent=s.minutesText;
    document.getElementById('hc-streak').textContent=s.streak;
    document.getElementById('hc-xp').textContent=state.xp+' XP';
    const lvl=levelFor(state.xp);
    document.getElementById('hc-level-label').textContent='المستوى '+lvl.level;
    document.getElementById('hc-level-pill').textContent='المستوى '+lvl.level;
    document.getElementById('hc-xp-fill').style.width=lvl.progress+'%';
    document.getElementById('hc-xp-progress').textContent=lvl.progress+' / 100 XP';
    const pct=Math.min(100,Math.round(s.sessions/s.goal*100));
    document.getElementById('hc-mission-title').textContent=s.sessions>=s.goal?'أكملت تحدي اليوم! 🏆':'تحدي اليوم';
    document.getElementById('hc-mission-fraction').textContent=s.sessions+' / '+s.goal+' جلسات';
    document.getElementById('hc-mission-copy').textContent=s.sessions>=s.goal?'إنجاز رائع. حافظ على توازنك وخذ استراحة تستحقها.':'أكمل '+s.goal+' جلسات تركيز حسب وتيرتك.';
    document.getElementById('hc-mission-fill').style.width=pct+'%';
    document.getElementById('hc-mission-percent').textContent=pct+'%';
    document.getElementById('hc-mission-progress').setAttribute('aria-valuenow',String(pct));
    document.getElementById('hc-avatar').textContent=state.avatar;
    document.getElementById('hc-profile-name').textContent=state.name||'ملفي';
    app.classList.toggle('hc-compact',!!state.compact);
    unlockBadges(s);
  }

  dashboard.querySelectorAll('[data-hc-scroll]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const id=btn.getAttribute('data-hc-scroll'),el=document.getElementById(id);
      if(el)el.scrollIntoView({behavior:state.reduceMotion?'auto':'smooth',block:'start'});
      if(btn.id==='hc-start'){
        const main=document.getElementById('hb-main-btn');
        if(main&&!main.textContent.includes('إيقاف مؤقت')&&typeof window.hbToggleTimer==='function')window.hbToggleTimer();
      }
    });
  });
  document.getElementById('hc-theme').addEventListener('click',()=>{const b=document.getElementById('hero-theme-launch');if(b)b.click();});

  function makeDialog(id,title,copy){
    const overlay=document.createElement('section');overlay.id=id;overlay.className='hc-overlay';overlay.hidden=true;
    overlay.innerHTML='<div class="hc-dialog" role="dialog" aria-modal="true" aria-labelledby="'+id+'-title"><div class="hc-dialog-head"><h2 class="hc-dialog-title" id="'+id+'-title">'+title+'</h2><button class="hc-close" type="button" data-hc-close aria-label="إغلاق">×</button></div><p class="hc-dialog-copy">'+copy+'</p><div data-hc-content></div></div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click',e=>{if(e.target===overlay||e.target.closest('[data-hc-close]'))overlay.hidden=true;});
    return overlay;
  }
  const profile=makeDialog('hc-profile-dialog','ملفي الدراسي','خصص واجهتك. تبقى هذه المعلومات على جهازك ولا تحتاج إلى إنشاء حساب.');
  profile.querySelector('[data-hc-content]').innerHTML=
    '<label class="hc-form-label" for="hc-name-input">الاسم أو اللقب الذي يظهر لك</label>'+
    '<input class="hc-input" id="hc-name-input" maxlength="24" placeholder="مثلاً: بطل البكالوريا" autocomplete="nickname">'+
    '<div class="hc-form-label">اختر صورتك الرمزية</div><div class="hc-avatar-picks" id="hc-avatar-picks"></div>'+
    '<label class="hc-form-label"><input type="checkbox" id="hc-reduce-motion" style="accent-color:#70dfb5"> تقليل الحركة والمؤثرات</label>'+
    '<label class="hc-form-label"><input type="checkbox" id="hc-compact" style="accent-color:#70dfb5"> عرض أكثر إحكاماً</label>'+
    '<div class="hc-dialog-actions"><button type="button" class="hc-action hc-action-primary" id="hc-save-profile">حفظ التغييرات</button><button type="button" class="hc-action" id="hc-export">تصدير البيانات</button></div>'+
    '<div class="hc-dialog-actions"><button type="button" class="hc-action" id="hc-import">استيراد نسخة احتياطية</button><button type="button" class="hc-action" id="hc-reset-profile">إعادة ضبط التخصيص</button></div>'+
    '<input type="file" id="hc-import-file" accept="application/json,.json" hidden>'+
    '<p class="hc-dialog-copy" style="margin-top:12px">النسخة الاحتياطية تحفظ الإعدادات والمهام والملاحظات والإحصائيات المحلية المتاحة في المتصفح.</p>';
  function renderAvatarPicks(){
    const host=document.getElementById('hc-avatar-picks');host.innerHTML='';
    AVATARS.forEach(avatar=>{
      const b=document.createElement('button');b.type='button';b.className='hc-avatar-pick';b.textContent=avatar;b.setAttribute('aria-label','اختيار '+avatar);b.setAttribute('aria-pressed',String(state.avatar===avatar));
      b.addEventListener('click',()=>{state.avatar=avatar;host.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});host.appendChild(b);
    });
  }
  document.getElementById('hc-profile').addEventListener('click',()=>{
    document.getElementById('hc-name-input').value=state.name||'';
    document.getElementById('hc-reduce-motion').checked=!!state.reduceMotion;
    document.getElementById('hc-compact').checked=!!state.compact;
    renderAvatarPicks();profile.hidden=false;
  });
  document.getElementById('hc-save-profile').addEventListener('click',()=>{
    state.name=document.getElementById('hc-name-input').value.trim().slice(0,24);
    state.reduceMotion=document.getElementById('hc-reduce-motion').checked;
    state.compact=document.getElementById('hc-compact').checked;
    persist();render();profile.hidden=true;showToast('تم حفظ تخصيص مساحتك بنجاح.');
  });
  document.getElementById('hc-reset-profile').addEventListener('click',()=>{
    if(!window.confirm('إعادة ضبط الاسم والصورة وإعدادات العرض فقط؟ لن تُحذف المهام أو الإحصائيات.'))return;
    state.name='';state.avatar='🌟';state.reduceMotion=false;state.compact=false;persist();render();profile.hidden=true;showToast('تمت إعادة ضبط التخصيص.');
  });

  const achievements=makeDialog('hc-achievement-dialog','إنجازاتي وشاراتي','تُفتح الشارات تلقائياً مع تقدمك. لا توجد خسارة نقاط عند أخذ الاستراحة.');
  achievements.querySelector('[data-hc-content]').innerHTML='<div class="hc-badge-grid" id="hc-badge-grid"></div>';
  document.getElementById('hc-achievements').addEventListener('click',()=>{renderAchievements();achievements.hidden=false;});

  function exportBackup(){
    const data={};
    try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&(key.startsWith('hb_')||key.startsWith('hero-'))){const value=localStorage.getItem(key);if(value!==null)data[key]=value;}}}catch(_){}
    data[APP_KEY]=JSON.stringify(state);
    const payload={app:'Pomodoro Hero BAC',schema:1,exportedAt:new Date().toISOString(),data};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='pomodoro-hero-bac-backup-'+today+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    showToast('تم تجهيز نسخة احتياطية لبياناتك المحلية.');
  }
  document.getElementById('hc-backup').addEventListener('click',exportBackup);
  document.getElementById('hc-export').addEventListener('click',exportBackup);
  document.getElementById('hc-import').addEventListener('click',()=>document.getElementById('hc-import-file').click());
  document.getElementById('hc-import-file').addEventListener('change',async e=>{
    const file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return;
    if(file.size>2*1024*1024){showToast('حجم النسخة الاحتياطية أكبر من الحد المسموح.');return;}
    try{
      const parsed=JSON.parse(await file.text());
      if(parsed.app!=='Pomodoro Hero BAC'||parsed.schema!==1||!parsed.data||typeof parsed.data!=='object')throw new Error('backup');
      if(!window.confirm('استيراد النسخة سيستبدل البيانات المحلية المتطابقة. هل تريد المتابعة؟'))return;
      Object.keys(parsed.data).forEach(key=>{if((key.startsWith('hb_')||key.startsWith('hero-'))&&typeof parsed.data[key]==='string'&&parsed.data[key].length<1500000){try{localStorage.setItem(key,parsed.data[key]);}catch(_){}}});
      showToast('تم استيراد النسخة. سيتم تحديث التطبيق الآن.');setTimeout(()=>location.reload(),800);
    }catch(_){showToast('تعذر قراءة الملف. اختر نسخة احتياطية صادرة من التطبيق.');}
  });
  function awardSessions(newCount){
    if(newCount<=state.lastAwardSessions)return;
    const delta=newCount-state.lastAwardSessions;state.lastAwardSessions=newCount;state.xp+=delta*25;persist();render();
    showToast('أحسنت! +'+(delta*25)+' نقطة خبرة لجلسة التركيز ✨');
    const s=getStats();if(s.sessions>=s.goal&&s.sessions-delta<s.goal)celebrate();
  }
  const sessionNode=document.getElementById('hb-sessions-count');
  const initialSessions=intText('hb-sessions-count',0);
  if(state.lastAwardDay!==today){state.lastAwardDay=today;state.lastAwardSessions=initialSessions;persist();}
  else if(!Number.isFinite(Number(state.lastAwardSessions))||state.lastAwardSessions<0){state.lastAwardSessions=initialSessions;persist();}
  else if(state.lastAwardSessions===0&&initialSessions>0&&state.xp===0){state.lastAwardSessions=initialSessions;persist();}
  if(sessionNode&&window.MutationObserver){
    let debounce=0;const observer=new MutationObserver(()=>{
      clearTimeout(debounce);debounce=setTimeout(()=>{
        const now=intText('hb-sessions-count',0);
        if(now<state.lastAwardSessions){state.lastAwardSessions=now;persist();}else awardSessions(now);
        render();
      },80);
    });
    observer.observe(sessionNode,{childList:true,characterData:true,subtree:true});
  }
  ['hb-minutes-count','hb-streak-count','hb-tasks-progress','hb-goal-progress-text'].forEach(id=>{
    const node=document.getElementById(id);
    if(node&&window.MutationObserver){const ob=new MutationObserver(()=>render());ob.observe(node,{childList:true,characterData:true,subtree:true});}
  });
  window.addEventListener('storage',e=>{if(e.key===APP_KEY){state=Object.assign(state,safe.json(APP_KEY,{}));render();}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){profile.hidden=true;achievements.hidden=true;}});
  render();renderAchievements();persist();
})();
