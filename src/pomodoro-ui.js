// Independent local clock. Opening a game never stops the current session.
const STUDY_KEY='just-mopped/pomodoro-v1',studyTitle=document.title;
const studyNode=id=>byId('focus-'+id);
const studySheet=byId('study-dialog');
let studyEdit=null,studyCache='',studyToast=0,studyPersistent=true,studyPending=false;
function readStudy(raw,now){
  try{return new TomatoClock(JSON.parse(raw||'null'),now);}
  catch{return new TomatoClock(null,now);}
}
function resumeStudy(){
  try{return readStudy(localStorage.getItem(STUDY_KEY),Date.now());}
  catch{studyPersistent=false;return new TomatoClock(null,Date.now());}
}
let studyClock=resumeStudy();
function rememberStudy(){
  try{localStorage.setItem(STUDY_KEY,JSON.stringify(studyClock));studyPersistent=true;}
  catch{studyPersistent=false;}
}
function studyRing(){
  const ctx=tea.voice;
  if(!ctx||ctx.state!=='running'||!studyClock.sound)return false;
  try{
    // One mechanical bell strike and its inharmonic partials.
    const now=ctx.currentTime;
    for(const [pitch,level,decay] of [[965,.094,.91],[1517,.032,.68],[2581,.02,.23],[6127,.009,.084]]){
      const ring=ctx.createOscillator(),amp=ctx.createGain();
      ring.frequency.value=pitch;
      amp.gain.setValueAtTime(.0001,now);
      amp.gain.exponentialRampToValueAtTime(level,now+.006);
      amp.gain.exponentialRampToValueAtTime(.0001,now+decay);
      ring.connect(amp);amp.connect(ctx.destination);
      ring.onended=()=>{ring.disconnect();amp.disconnect();};
      ring.start(now);ring.stop(now+decay+.024);
    }
    return true;
  }catch{return false;}
}
function studyReminder(){
  // Never interrupt the silent jump cut. A running audio context may still
  // sound the bell in a background tab, subject to browser suspension.
  if(screen==='breeze'&&['suspense','reveal','deadpan'].includes(breeze.round?.phase)){
    studyPending=true;return;
  }
  const rang=studyRing();
  studyPending=document.hidden&&!rang;
  if(document.hidden||screen==='focus')return;
  const el=studyNode('notice');
  el.textContent=studyClock.period==='focus'?'专注完成，收获一颗番茄！':'休息结束，准备好再出发。';
  el.hidden=false;
  clearTimeout(studyToast);studyToast=setTimeout(()=>el.hidden=true,4200);
}
function paintStudy(now,force=false){
  const g=studyClock,active=g.status==='running',paused=g.status==='paused',done=g.status==='done';
  const ms=g.left(now),time=studyTime(ms),label=STUDY_NAMES[g.period];
  const key=[time,g.status,g.period,g.count,g.sound,studyPersistent].join('/');
  if(!force&&key===studyCache)return;
  studyCache=key;
  const next=STUDY_NAMES[g.next()];
  const home=done?'已完成':active?label+'中':paused?'已暂停':g.period==='focus'?'番茄钟':label;
  studyNode('home-label').textContent=home;
  studyNode('home-time').textContent=time;
  byId('open-focus').dataset.state=g.status;
  byId('open-focus').setAttribute('aria-label','打开奶蛙番茄钟，'+home+' '+time);
  const title=active?time+' '+label+' · '+studyTitle:done?label+'结束 · '+studyTitle:studyTitle;
  if(document.title!==title)document.title=title;
  if(screen!=='focus')return;
  ui.focus.dataset.period=g.period;
  ui.focus.dataset.state=g.status;
  for(const el of ui.focus.querySelectorAll('button[data-period]')){
    el.setAttribute('aria-pressed',String(el.dataset.period===g.period));
  }
  const audio=studyNode('audio');
  if(audio.getAttribute('aria-pressed')!==String(g.sound)||!audio.firstElementChild){
    audio.setAttribute('aria-pressed',String(g.sound));audio.innerHTML=soundGlyph(g.sound);
    audio.title=g.sound?'关闭到点铃声':'打开到点铃声';
  }
  const caption=done?(g.period==='focus'?'收获一颗番茄！':'休息好啦！'):
    paused?'计时已暂停':active?(g.period==='focus'?'奶蛙正在陪你专注':'歇一会儿，看看海'):(g.period==='focus'?'和奶蛙一起专注':g.period==='short'?'起来走两步吧':'去吹吹海风吧');
  studyNode('caption').textContent=caption;
  studyNode('time').textContent=time;studyNode('time').dataset.long=String(time.length>5);
  studyNode('fill').style.width=Math.min(100,100*(1-ms/g.total))+'%';
  studyNode('reset').disabled=g.status==='idle';
  studyNode('go').textContent=done?'开始'+next:active?'暂停':paused?'继续'+label:'开始'+label;
  studyNode('today').textContent='今日 '+g.count+' 颗';
  const basket=studyNode('basket');
  const filled=g.count===0?0:(g.count-1)%4+1;
  if(basket.dataset.filled!==String(filled)){
    basket.dataset.filled=filled;
    basket.innerHTML=[0,1,2,3].map(i=>'<svg viewBox="0 0 80 80" class="'+(i<filled?'ripe':'empty')+'"><use href="#tomato-dial"/></svg>').join('');
  }
  studyNode('rule').textContent=!studyPersistent?'当前浏览器无法保存进度，关闭本页后计时会重置。':
    active?'回到开场也会继续计时。':done?(g.period==='focus'?'这一轮完成啦。准备好再开始'+next+'。':'下一轮专注由你开始。'):
    '每完成一次专注收一颗番茄，集满四颗享受长休。';
}
function tickStudy(notify=true){
  const now=Date.now();
  const day=studyClock.day;
  const completed=studyClock.tick(now);
  if(completed||day!==studyClock.day)rememberStudy();
  if(studyClock.status!=='done')studyPending=false;
  if(completed&&notify||studyPending&&!document.hidden)studyReminder();
  paintStudy(now,completed);
  return completed;
}
function openStudy(){
  if(screen!=='home'||friends||!boot.hidden||dialog)return;
  resetInput();openScreen('focus');studyNode('notice').hidden=true;
  if(location.hash!=='#focus')try{history.replaceState(null,'',location.href.split('#')[0]+'#focus');}catch{}
  tickStudy();paintStudy(Date.now(),true);
}
function leaveStudy(){
  if(studySheet.open)studySheet.close();
  studyEdit=null;
}
function exitStudy(){
  if(location.hash.toLowerCase()==='#focus')try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
  openScreen('home');byId('open-focus').focus({preventScroll:true});
}
function changeStudy(action){
  if(tickStudy())return;
  action(studyClock,Date.now());
  if(studyClock.status!=='done')studyPending=false;
  rememberStudy();paintStudy(Date.now(),true);
}
function studyToggle(){
  if(studyClock.sound)teaUnlock(true);
  changeStudy((g,now)=>g.toggle(now));
}
function studyDialog(mode,period){
  const g=studyClock,edit=mode==='edit';
  studyEdit={mode,period};
  byId('study-dialog-title').textContent=edit?'设置时长':mode==='reset'?'重置本轮？':'改成'+STUDY_NAMES[period]+'？';
  byId('study-fields').hidden=!edit;
  byId('study-hint').textContent=edit?(['running','paused'].includes(g.status)?'本轮时长保持不变，下轮生效。':'专注 1–120 分钟，休息 1–60 分钟。'):'本轮进度会清零，已经收获的番茄会保留。';
  byId('study-apply').textContent=edit?'保存':mode==='reset'?'重置':'切换';
  if(edit)for(const id of STUDY_PERIODS)byId('minutes-'+id).value=g.minutes[id];
  studySheet.showModal();
}
function studyPick(id,reset=false){
  if(tickStudy())return;
  const g=studyClock;
  if(!reset&&g.period===id&&g.status!=='done')return;
  if(['running','paused'].includes(g.status))studyDialog(reset?'reset':'switch',id);
  else changeStudy(clock=>clock.reset(id));
}
function studyKey(e){
  if(studySheet.open){
    if(e.code==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();byId('study-apply').click();}
    return;
  }
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)exitStudy();}
  if(e.code==='Space'&&!e.target.closest?.('button')){
    e.preventDefault();if(!e.repeat)studyToggle();
  }
}
studyNode('go').addEventListener('click',studyToggle);
studyNode('reset').addEventListener('click',()=>studyPick(studyClock.period,true));
studyNode('options').addEventListener('click',()=>studyDialog('edit'));
studyNode('audio').addEventListener('click',()=>{
  changeStudy(g=>g.sound=!g.sound);
  if(studyClock.sound)teaUnlock(true);
});
byId('study-cancel').addEventListener('click',()=>studySheet.close());
byId('study-apply').addEventListener('click',()=>{
  if(!studyEdit)return;
  if(studyEdit.mode==='edit'){
    const values={};
    for(const id of STUDY_PERIODS){
      const input=byId('minutes-'+id);
      if(!validStudyLength(id,input.valueAsNumber)){
        byId('study-hint').textContent=STUDY_NAMES[id]+'请输入 1 到 '+input.max+' 之间的整数。';
        input.focus();return;
      }
      values[id]=input.valueAsNumber;
    }
    changeStudy(g=>g.configure(values));
  }else changeStudy(g=>g.reset(studyEdit.period));
  studySheet.close();
});
for(const el of document.querySelectorAll('#focus button[data-period]'))el.addEventListener('click',()=>studyPick(el.dataset.period));
byId('open-focus').addEventListener('click',openStudy);
studyNode('home').addEventListener('click',exitStudy);
window.addEventListener('storage',e=>{
  if(e.key!==STUDY_KEY&&e.key!==null)return;
  studyClock=resumeStudy();tickStudy(false);paintStudy(Date.now(),true);
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickStudy();});
window.addEventListener('pageshow',()=>{if(studyPersistent)studyClock=resumeStudy();tickStudy(false);paintStudy(Date.now(),true);});
tickStudy(false);
setInterval(tickStudy,250);
