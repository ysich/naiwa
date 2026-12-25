// Shared scene, button, time windows and photo for solo dates and two-player rooms.
const teaNodes={};
for(const node of document.querySelectorAll('#date [id]'))teaNodes[node.id.slice(4)]=node;
const te=id=>teaNodes[id];
const tea={state:'intro',round:null,source:null,stamp:0,carry:0,clock:0,age:0,photo:null,lastIcon:'',lastMenu:-1,
  report:null,resize:true,metrics:null,voice:null,sound:soundOn};
const TEA_SOUND_KEY='just-mopped-v06/tea-sound';
try{
  const pref=localStorage.getItem(TEA_SOUND_KEY);
  if(pref)tea.sound=pref==='yes';
}catch{}
function teaSoundIcon(){
  const btn=te('sound');
  btn.setAttribute('aria-pressed',String(tea.sound));
  btn.title=tea.sound?'关闭约会音效':'开启约会音效';
  btn.innerHTML=soundGlyph(tea.sound);
}
function soundGlyph(on){
  return '<svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5">'+
    '<path fill="#8eeedf" d="M3 10H8L15 4V24L8 18H3Z"/>'+
    (on?'<path d="M19 9Q24 14 19 19M22 5Q31 14 22 23"/>':'<path d="M19 10L26 18M19 18L26 10"/>')+'</svg>';
}
teaSoundIcon();
function teaUnlock(arena=false){
  if(!arena&&!tea.sound)return;
  try{
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(!Engine)return;
    if(!tea.voice)tea.voice=new Engine();
    if(['suspended','interrupted'].includes(tea.voice.state))tea.voice.resume().catch(()=>{});
  }catch{}
}
// Short per-action effects only. A splash is filtered noise, bubbles are pitch sweeps.
function teaFx(id){
  const a=tea.voice;
  if(!tea.sound||!a||a.state!=='running')return;
  const curve={
    bite:[298,85,.147,.066],throw:[280,607,.106,.019],digest:[310,700,.084,.029],
    caught:[235,77,.255,.066],perfect:[620,1210,.157,.048],away:[288,482,.185,.034],
    warn:[848,501,.163,.057],watch:[167,88,.084,.024],win:[245,1050,.34,.058],blast:[276,38,.45,.067]
  }[id];
  if(!curve)return;
  try{
    const [low,high,duration,amp]=curve,at=a.currentTime;
    const tone=a.createOscillator(),gain=a.createGain();
    tone.type=['blast','caught','bite'].includes(id)?'triangle':'sine';
    tone.frequency.setValueAtTime(low,at);tone.frequency.exponentialRampToValueAtTime(high,at+duration);
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(amp,at+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    tone.connect(gain);gain.connect(a.destination);tone.start();tone.stop(at+duration+.025);
    if(id==='blast'){
      const noise=a.createBufferSource(),g=a.createGain(),filter=a.createBiquadFilter();
      const buffer=a.createBuffer(1,Math.ceil(a.sampleRate*.64),a.sampleRate),data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.59+.4*Math.sin(i*234/a.sampleRate));
      filter.type='lowpass';filter.frequency.setValueAtTime(3240,at);
      filter.frequency.exponentialRampToValueAtTime(170,at+.64);
      g.gain.setValueAtTime(.27,at);g.gain.exponentialRampToValueAtTime(.001,at+.64);
      noise.buffer=buffer;noise.connect(filter);filter.connect(g);g.connect(a.destination);noise.start();
    }
  }catch{}
}
te('sound').addEventListener('click',()=>{
  tea.sound=!tea.sound;teaSoundIcon();
  try{localStorage.setItem(TEA_SOUND_KEY,tea.sound?'yes':'no');}catch{}
  teaUnlock();teaFx('digest');
});
function teaTextSet(id,text){
  const el=te(id);
  if(el.textContent!==text)el.textContent=text;
}
const teaStars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function teaState(state){
  tea.state=state;
  ui.date.dataset.mode=state;
  te('intro').hidden=state!=='intro';
  te('receipt').hidden=state!=='done';
  te('controls').hidden=state==='intro'||state==='done';
  te('pause').hidden=state!=='play';
  te('help').hidden=state==='play';
  te('signs').hidden=state!=='play';
  te('pop').hidden=true;
  tea.resize=true;
  tea.stamp=performance.now();tea.carry=0;
  ui.date.scrollTop=0;
}
function openTea(){
  if(friends||!dateReady||screen!=='home')return;
  boot.hidden=true;
  if(dialog)closeDialog();
  backToDate();
}
function backToDate(){
  if(dialog)closeDialog();
  resetInput();openScreen('date');
  tea.match=null;duetRole('');
  tea.source=null;tea.age=0;tea.clock=0;
  tea.round=null;tea.photo=null;tea.report=null;
  teaState('intro');
  const d=profile.date;
  te('more').hidden=d.wins===0;
  teaTextSet('opener',d.wins?'又见面了，千万别露馅！':'第一次约会，千万别喷！');
  teaTextSet('best',d.wins?
    '最好成绩 '+teaStars(d.stars)+'　'+(d.longest?'加餐纪录 '+(d.longest/10).toFixed(1)+' 秒':'已解锁无尽加餐'):
    '乱动被发现会扣好感，三颗心用完也会失败。');
  atlasFor(FROG,profile.wearing.frog);
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  renderTea();
}
function teaLeave(){
  if(friends?.duet){askToLeave();return;}
  teaDrop(true);
  if(dialog)closeDialog();
  if(location.hash.toLowerCase()==='#date'){
    try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
  }
  tea.round=null;tea.photo=null;tea.report=null;
  if(ui.home.inert)boot.hidden=false;
  openScreen('home');
}
function teaStart(endless=false){
  if(screen!=='date'||friends||endless&&!profile.date.wins)return;
  if(dialog)closeDialog();
  teaUnlock();teaDrop(true);tea.match=null;duetRole('');
  tea.round=new TeaDate(endless);tea.lastIcon='';tea.lastMenu=-1;
  tea.report=null;tea.photo=null;tea.age=0;
  teaState('play');
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  te('press').disabled=false;
  teaTextSet('limit',endless?'无尽加餐':'还要忍');
  setTeaHUD();renderTea();
}
function teaHelp(){
  if(dialog||screen!=='date')return;
  if(tea.match){duetHelp();return;}
  showDialog('tea-help','今晚怎么忍？',
    '<p>浣熊小厨会一直投喂过期点心。肚子压力到 <b>100</b> 会自动喷射，斜纹预告下一口的压力。</p>'+
    '<ol><li><b>她在看</b>　忍住别按。当面消化一次，扣一颗心。三颗心用完就结束。</li>'+
    '<li><b>转身闻花</b>　轻点消化 8 点，按住持续消化。电脑可用空格。</li>'+
    '<li><b>快回头了</b>　趁黄灯松手。消化够 9 点，按住至少 0.2 秒，在黄灯收手可多消化 10 点。连续三次补一颗心。</li></ol>'+
    '<p>当面喷射就翻车。背着她喷，压力降到 50，还能继续。撑过 45 秒获胜。没被抓也没喷得两星，再完美收手四次得三星。</p>'+
    '<div class="dialog-actions"><button class="primary" data-do="close">记住了</button></div>');
}
function teaPause(ask=false){
  if(tea.match){duetPause(ask);return;}
  if(screen!=='date'||dialog||tea.state!=='play'||tea.round?.ended)return;
  teaDrop(true);
  tea.stamp=0;
  showDialog('tea-hold',ask?'要结束这次约会？':'约会暂停中',
    '<p>'+(ask?'这次不会计入成绩。':'女神转身时按住消化。黄灯一亮，赶紧松手。')+'</p>'+
    '<div class="dialog-actions"><button class="primary" data-tea="resume">继续约会</button>'+
    '<button class="small" data-tea="restart">重新开始</button><button class="small" data-tea="exit">回到开场</button></div>');
}
function teaResume(){
  if(dialog!=='tea-hold')return;
  closeDialog();teaUnlock();tea.stamp=performance.now();tea.carry=0;setTeaHUD();
}
function teaCommit(){
  const g=tea.round;
  if(!g?.ended||g.saved)return;
  if(g.duet)duetCommit(g);
  else{tea.report=finishDateProgress(g,profile);saveProfile();}
  // The act of saving is independent of viewing or pinning the ending.
  tea.photo={dateCard:1,created:Date.now()+pinId++,sequence:[],take:-1,
    reason:g.ended,skin:teaSkin(),...(g.duet?{duel:true}:{}),endless:g.endless,tenths:g.resultTime,
    eaten:g.biteCount,near:g.perfects,escaped:g.escapes,stars:g.stars};
  teaDrop(true);tea.age=0;
  teaState('finish');
  te('press').disabled=true;
  te('help').hidden=true;
  te('signs').hidden=true;
  teaTextSet('verb',g.ended==='win'?'忍住了！':g.ended==='spray'?'憋不住了！':'露馅了！');
  teaTextSet('key','约会结束');
}
function teaReceipt(){
  const g=tea.round,r=tea.report;
  teaState('done');
  if(g.duet){duetReceipt(g);return;}
  const win=g.ended==='win',elapsed=(g.resultTime/10).toFixed(1);
  const headline=win?'约会成功！ '+teaStars(g.stars):g.ended==='spray'?'没憋住，当场喷射！':'咕噜声出卖了你！';
  const title=g.endless? (r.best?'加餐新纪录！':'加餐结束！')+' '+elapsed+' 秒':headline;
  teaTextSet('outcome',title);
  const tip=win?r.first?'她想再约一次！无尽加餐已解锁。':g.stars===3?'一滴也没露馅，她约你明天见！':
    g.stars===2?'再试试黄灯松手，完美收手四次拿三星。':'全程没被发现也没喷射，就能多拿一星。':
    g.ended==='caught'?'三颗好感用完了。等她转身闻花再按，黄灯就松手。':
    '压力满了 100，刚好被她看见。她一转身就按住消化，黄灯松手。';
  teaTextSet('lesson',tip);
  const rewards=[...r.earned.map(id=>'贴纸「'+findBadge(id)[1]+'」'),...(r.rolls?['卷纸章 +'+r.rolls]:[])];
  teaTextSet('score',(g.endless?'':win?'撑过 45 秒':'撑了 '+elapsed+' 秒')+
    (g.endless?'':' · ')+'吃了 '+g.biteCount+' 份 · 完美 '+g.perfects+' 次'+(g.escapes?' · 偷喷 '+g.escapes+' 次':'')+
    (rewards.length?'　'+rewards.join('　'):'')+(profilePersistent?'':'　仅在本页保留'));
  teaTextSet('retry',g.endless?'再加一轮':'再约一次');
  te('switch').hidden=!profile.date.wins;
  teaTextSet('switch',g.endless?'45 秒约会':'无尽加餐');
}
function teaPhoto(){
  if(!tea.photo||tea.state!=='done')return;
  showDialog('tea-photo','心动留影','<div id="tea-print"></div>'+
    '<div class="dialog-actions"><button class="primary" data-tea="save">下载留影</button><button class="small" data-tea="pin">钉到主页</button><button class="small" data-do="close">返回</button></div>'+
    '<p class="tea-info" id="tea-photo-note" role="status">可保存 1080 × 1280 的 PNG。</p>');
  const art=photo(tea.photo);art.setAttribute('aria-label','奶蛙与女神的约会纪念照');
  byId('tea-print').append(art);
}
function teaPress(source){
  if(tea.state!=='play'||dialog||screen!=='date'||tea.source!==null||tea.round.ended)return;
  teaUnlock();
  // Bring the timing window up to the actual input event before applying the action.
  runTea(performance.now());
  if(tea.state!=='play'||tea.round.spraying)return;
  if(tea.match){
    if(!milkCanPlay())return;
    tea.source=source;
    tea.match.command(NET.down);tea.match.flush();return;
  }
  tea.source=source;
  tea.round.press();setTeaHUD();
  if(tea.round.ended){
    for(const event of tea.round.events)teaFx(event);
    tea.round.events.length=0;teaCommit();
  }
}
function teaDrop(cancel=false){
  const from=tea.source;
  tea.source=null;
  if(tea.match){
    if(from!==null&&milkCanPlay()){
      tea.match.command(cancel?NET.cancel:NET.up);tea.match.flush();
    }
  }else if(tea.round)tea.round.release(cancel);
  if(typeof from==='number'&&te('press').hasPointerCapture(from))te('press').releasePointerCapture(from);
  if(tea.state==='play'&&tea.round)setTeaHUD();
}
function teaRelease(source,cancel=false){
  if(tea.source!==source)return;
  if(!cancel&&tea.state==='play'&&!dialog)runTea(performance.now());
  teaDrop(cancel);
}
function teaKey(e){
  if(e.code==='Escape'){
    e.preventDefault();if(e.repeat)return;
    if(dialog.startsWith('party-')&&partyEscape())return;
    if(dialog==='tea-hold')teaResume();
    else if(dialog)closeDialog();
    else if(tea.state==='play')teaPause();
    else if(tea.state!=='finish')teaLeave();
    return;
  }
  if(dialog)return;
  if(tea.match&&e.code==='KeyE'&&tea.state==='play'){
    e.preventDefault();if(!e.repeat)duetEat();return;
  }
  if(tea.match?.seat===CHEF_SEAT&&tea.state==='play'&&/^(Digit|Numpad)[1-4]$/.test(e.code)){
    e.preventDefault();if(!e.repeat)duetToss(Number(e.code.slice(-1))-1);return;
  }
  if(e.code==='Space'&&tea.state==='play'){
    e.preventDefault();if(!e.repeat)teaPress('key');
  }else if(e.code==='KeyM'&&!e.repeat)te('sound').click();
}
byId('open-date').addEventListener('click',openTea);
te('home').addEventListener('click',()=>tea.state==='play'?teaPause(true):teaLeave());
te('start').addEventListener('click',()=>teaStart());
te('more').addEventListener('click',()=>teaStart(true));
te('help').addEventListener('click',teaHelp);
te('pause').addEventListener('click',()=>teaPause());
te('duet').addEventListener('click',()=>showInvitation('','',true));
te('retry').addEventListener('click',()=>tea.match?duetBack():teaStart(tea.round.endless));
te('switch').addEventListener('click',()=>tea.match?teaLeave():teaStart(!tea.round.endless));
te('photo').addEventListener('click',teaPhoto);
te('press').addEventListener('pointerdown',e=>{
  if(e.button!==0||tea.source!==null)return;
  e.preventDefault();teaPress(e.pointerId);
  if(tea.source===e.pointerId)try{te('press').setPointerCapture(e.pointerId);}catch{}
});
te('press').addEventListener('contextmenu',e=>e.preventDefault());
te('press').addEventListener('click',e=>{
  if(e.detail===0&&tea.source===null){teaPress('assist');teaRelease('assist');}
});
window.addEventListener('pointerup',e=>teaRelease(e.pointerId));
window.addEventListener('pointercancel',e=>teaRelease(e.pointerId,true));
te('press').addEventListener('lostpointercapture',e=>teaRelease(e.pointerId,true));
window.addEventListener('keyup',e=>{if(e.code==='Space')teaRelease('key');});
window.addEventListener('blur',()=>tea.match?teaDrop(true):teaPause());
window.addEventListener('pagehide',()=>teaPause());
document.addEventListener('visibilitychange',()=>{if(document.hidden)teaPause();});
ui.dialog.addEventListener('click',e=>{
  const op=e.target.closest('button')?.dataset.tea;
  if(!op||screen!=='date')return;
  if(op==='resume')teaResume();
  if(op==='restart')teaStart(tea.round.endless);
  if(op==='exit')teaLeave();
  if(op==='save')byId('tea-photo-note').textContent=downloadPhoto(tea.photo)?'留影 PNG 已生成。':'下载失败，请重试。';
  if(op==='pin')byId('tea-photo-note').textContent=pinPhoto(tea.photo)?'已钉到个人主页。':'已在本页保留。';
});

function setTeaHUD(){
  const g=tea.round;
  if(!g)return;
  const signal=g.phase;
  if(tea.lastIcon!==signal){
    tea.lastIcon=signal;
    ui.date.dataset.signal=signal;
    teaEye(te('icon').getContext('2d'),signal);
    const prompts=tea.match?.seat===CHEF_SEAT?{watch:['她在看','快投喂！'],away:['她转身了','小心偷喷'],warn:['快回头了','抢先投喂']}:{watch:['她在看','忍住别按'],away:['她转身了','按住消化'],warn:['快回头了','松手！']};
    teaTextSet('glance',prompts[signal][0]);
    teaTextSet('call',prompts[signal][1]);
  }
  const next=Number.isFinite(g.arrival);
  const menu=next?g.menu:-1; // Bonus dishes affect the next serving only.
  if(menu!==tea.lastMenu){
    tea.lastMenu=menu;
    const c=te('snack').getContext('2d');
    c.clearRect(0,0,124,124);
    if(next)teaFood(c,menu,62,62,120,-.1);
    else teaLove(c,62,62,100,.03);
    teaTextSet('dish',next?g.food.name:g.duet?'等待投喂':'最后一口');
    teaTextSet('serving',next?g.duet&&!g.food.load?'青菜护体':'压力 +'+g.food.load:g.duet?'小浣熊备餐':'快撑住了');
  }
  te('turn').style.transform='scaleX('+g.remaining.toFixed(3)+')';
  const duration=g.biteAt<0?g.arrival:g.arrival-g.biteAt;
  const eta=next?(g.duet?g.flight:1-(g.arrival-g.frame)/duration):0;
  te('delivery').style.transform='scaleX('+eta.toFixed(3)+')';
  const time=g.endless?g.resultTime/10:Math.ceil((DATE_LIMIT-g.frame)/6)/10;
  teaTextSet('seconds',time.toFixed(1));
  const n=Math.floor(g.pressure);
  teaTextSet('number',String(n));
  te('meter').setAttribute('aria-valuenow',String(n));
  te('meter').dataset.heat=n>=77?'2':n>=50?'1':'0';
  te('fill').style.transform='scaleX('+(g.pressure/100).toFixed(3)+')';
  te('shadow').style.transform='scaleX('+Math.min(1,(g.pressure+(next?g.food.load:0))/100).toFixed(3)+')';
  const hearts=te('hearts');
  hearts.setAttribute('aria-label','好感 '+g.hearts+' 颗心');
  for(let k=0;k<3;k++)hearts.children[k+1].classList.toggle('lost',k>=g.hearts);
  const danger=next&&n+g.food.load>=100;
  const lead=g.ended==='spray'?'她看见了！':g.ended==='caught'?'好感用完了':g.ended==='win'?'约会成功！':g.spraying?'她没发现！':g.lock?'先把手松开':g.grace?'松手！':danger?'下一口就要喷！':g.looking?'等她转身再按':signal==='warn'?'黄灯松手，多消化 10 点':'按住持续消化';
  teaTextSet('tip',lead);
  teaTextSet('count','已吃 '+g.biteCount+' 份');
  te('press').setAttribute('aria-pressed',String(!!g.held));
  const done=signal==='warn'&&!g.held&&g.claimed;
  teaTextSet('verb',g.spraying?'噗——！':g.lock?'快松手':done?'收手成功！':signal==='warn'?'赶紧松手':g.digesting?'咕噜咕噜…':'偷偷消化');
  teaTextSet('key',g.spraying?'蒙混过关':g.lock?'等她转身':g.looking?'她在看，别按！':signal==='warn'?'她要回头了':g.digesting?'黄灯亮了再松手':'轻点或按住 · 空格');
  if(g.duet)duetHUD(g,danger);
  const notice=g.frame-g.noticeAt;
  te('pop').hidden=notice>66||!g.notice;
  if(!te('pop').hidden){
    teaTextSet('pop',g.notice);
    te('pop').dataset.tone=g.theme;
    te('pop').style.opacity=String(Math.min(1,(67-notice)/12));
  }
}
new ResizeObserver(()=>{tea.resize=true;}).observe(te('scene'));
function renderTea(){
  const canvas=te('screen');
  if(tea.resize||!tea.metrics){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio||1,2000/Math.max(w,h));
    const ww=Math.round(w*ratio),hh=Math.round(h*ratio);
    if(canvas.width!==ww)canvas.width=ww;
    if(canvas.height!==hh)canvas.height=hh;
    tea.metrics={w:1200,h:1200*hh/ww};
    tea.resize=false;
  }
  const {w,h}=tea.metrics,c=canvas.getContext('2d');
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  c.imageSmoothingQuality='high';
  teaPicture(c,w,h,{kind:tea.state==='intro'?'intro':'play',g:tea.round,skin:teaSkin(),t:tea.clock,age:tea.age});
}
function runTea(now){
  if(screen!=='date')return;
  if(tea.match&&tea.state==='play'){runDuet(now);return;}
  if(dialog){tea.stamp=now;if(tea.resize)renderTea();return;}
  if(now<tea.stamp)return;
  const delta=tea.stamp?Math.min(.24,(now-tea.stamp)/1000):0;
  tea.stamp=now;
  tea.clock+=delta;
  const g=tea.round;
  if(tea.state==='play'){
    tea.carry+=delta*DATE_TICKS;
    while(tea.carry>=1&&!g.ended){g.step();tea.carry--;}
    for(const type of g.events){
      if(type==='blast')teaDrop(true);
      teaFx(type);
    }
    g.events.length=0;
    setTeaHUD();
    if(g.ended)teaCommit();
  }else if(tea.state==='finish'){
    tea.age+=delta;
    if(tea.age>=1.38)teaReceipt();
  }else if(tea.state==='done')tea.age+=delta;
  // Resting scenes only need their small ambient gestures.
  if(!tea.resize&&(tea.state==='intro'||tea.state==='done')&&now-(tea.lastPaint||0)<40)return;
  renderTea();tea.lastPaint=now;
}
