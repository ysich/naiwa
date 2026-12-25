const bz=id=>byId('bz-'+id);
const breeze={round:null,source:null,stamp:0,lastPaint:0,clip:null,fan:null,sound:soundOn,toast:0,effect:null};
const BREEZE_SOUND='just-mopped-v08/pier-sound';
try{
  const pref=localStorage.getItem(BREEZE_SOUND);
  if(pref!==null)breeze.sound=pref==='on';
}catch{}
function bzText(id,text){
  if(bz(id).textContent!==text)bz(id).textContent=text;
}
function breezeMessage(text){
  clearTimeout(breeze.toast);
  bz('toast').hidden=false;bzText('toast',text);
  breeze.toast=setTimeout(()=>bz('toast').hidden=true,1950);
}
function breezeAudioButton(){
  const key=bz('sound');
  key.innerHTML=soundGlyph(breeze.sound);
  key.title=breeze.sound?'静音（M）':'打开声音（M）';
  key.setAttribute('aria-pressed',String(breeze.sound));
}
function stopBreezeFan(){
  const fan=breeze.fan;
  if(!fan)return;
  breeze.fan=null;
  try{
    const now=tea.voice.currentTime;
    fan.volume.gain.cancelScheduledValues(now);
    fan.volume.gain.setTargetAtTime(0,now,.016);
    fan.source.stop(now+.08);
  }catch{}
}
function startBreezeFan(){
  if(!breeze.sound||document.hidden)return;
  teaUnlock(true);
  const ctx=tea.voice;
  if(!ctx||breeze.fan)return;
  reelBuffer('rings');
  try{
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
    const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(2*Math.random()-1)*(.88+.12*Math.sin(i*22*Math.PI/data.length));
    source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=350;
    volume.gain.value=0;source.connect(filter);filter.connect(volume);volume.connect(ctx.destination);
    source.onended=()=>{source.disconnect();filter.disconnect();volume.disconnect();};
    source.start();breeze.fan={source,filter,volume};
  }catch{}
}
function breezeVoice(){
  if(breeze.clip)silenceClip(breeze.clip);
  breeze.clip=null;
  const g=breeze.round;
  if(!g||g.phase!=='reveal'||g.time<BREEZE_LAUGH||!breeze.sound||document.hidden||dialog)return;
  breeze.clip={ticket:0,id:'rings',start:performance.now()-(g.time-BREEZE_LAUGH)*1000};
  playLocalClip(breeze.clip,true);
}
// Short non-musical mechanical cues. The fan, click and laugh respect one mute switch.
function pierClick(kind){
  stopPierClick();
  const ctx=tea.voice;
  if(!breeze.sound||!ctx||document.hidden||dialog)return;
  const [a,b,d,v]={
    tip:[155,31,.22,.15],heat:[413,82,.22,.075],off:[915,75,.083,.13],warn:[460,213,.14,.057],snap:[287,97,.13,.062]
  }[kind];
  try{
    const source=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
    source.type=kind==='heat'?'sawtooth':'triangle';
    source.frequency.setValueAtTime(a,now);source.frequency.exponentialRampToValueAtTime(b,now+d);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(v,now+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,now+d);
    source.connect(gain);gain.connect(ctx.destination);
    source.onended=()=>{source.disconnect();gain.disconnect();if(breeze.effect===source)breeze.effect=null;};
    breeze.effect=source;source.start();source.stop(now+d+.01);
  }catch{}
}
function stopPierClick(){
  const s=breeze.effect;breeze.effect=null;
  if(s)try{s.stop();s.disconnect();}catch{}
}
function clearBreezeGrip(){
  breeze.round?.cancel();
  const input=breeze.source;
  breeze.source=null;
  if(input?.node?.hasPointerCapture(input.id))input.node.releasePointerCapture(input.id);
  bz('hold').setAttribute('aria-pressed','false');
}
function stopBreezeInput(){
  clearBreezeGrip();
  if(breeze.round)breeze.round.puff=0;
  stopBreezeFan();stopPierClick();
}
function leaveBreeze(){
  stopBreezeInput();
  clearTimeout(breeze.toast);bz('toast').hidden=true;
  breeze.round=null;breezeVoice();breeze.stamp=0;
}
function exitBreeze(){
  closeDialog();
  if(/^#breeze$/i.test(location.hash))try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
  openScreen('home');
  byId('open-breeze').focus({preventScroll:true});
}
function breezePanel(){
  const g=breeze.round,state=g.phase;
  ui.breeze.dataset.state=state;
  const failure=state==='failed'||state==='caught',photo=state==='deadpan'||state==='end';
  bz('hold').hidden=state!=='ready';
  bz('after').hidden=!['suspense','reveal','caught'].includes(state);
  bz('retry').hidden=state!=='failed';
  bz('play').hidden=photo;bz('end').hidden=state!=='end';
  bz('skip').hidden=state!=='reveal';
  bz('photo').hidden=!photo;
  bz('stage').hidden=photo;
  if(photo){clearTimeout(breeze.toast);bz('toast').hidden=true;byId('focus-notice').hidden=true;}
  bz('stage').setAttribute('aria-label',state==='ready'?'轻点画面，一次吹一口。长按会被发现，连点会过热。':
    failure?(g.fault==='heat'?'电扇冒烟了。':'电扇倒了。')+'海边店长走过来关掉风扇。':
    state==='suspense'?'风停了一下。':state==='reveal'?'裙摆被风吹走了。':'海边图鉴。');
  if(state==='end'){
    const album=profile.breeze;
    bzText('count','海边图鉴 '+album.seen.length+'/'+BEACH_SKINS.length);
    bz('album').replaceChildren();
    for(const id of BEACH_SKINS){
      const btn=document.createElement('button');
      btn.disabled=!album.seen.includes(id);
      if(btn.disabled){btn.textContent='?';btn.setAttribute('aria-label','待发现');}
      else{
        btn.dataset.skin=id;
        btn.title='重播'+SKINS[id].name;btn.setAttribute('aria-label',btn.title);
        btn.setAttribute('aria-pressed',String(id===g.skin));
        const icon=document.createElement('canvas');icon.width=icon.height=146;icon.setAttribute('aria-hidden','true');
        btn.append(icon);pierBadge(icon,id);
        btn.addEventListener('click',()=>repeatBreeze(id));
      }
      bz('album').append(btn);
    }
  }
}
function freshBreeze(){
  leaveBreeze();
  breeze.round=new BreezeRound();breeze.stamp=performance.now();
  breezePanel();renderBreeze();
}
function openBreeze(){
  if(screen!=='home'||friends||!boot.hidden||!BREEZE_ART.pumps)return;
  closeDialog();resetInput();openScreen('breeze');breezeAudioButton();freshBreeze();
}
// Re-check the real interval at release, even between two animation frames.
function blowBreeze(source){
  if(screen!=='breeze'||breeze.source||dialog||document.hidden||breeze.round?.phase!=='ready')return;
  advancePier(performance.now());
  if(!breeze.round.press())return;
  breeze.source=source;
  bz('hold').setAttribute('aria-pressed','true');
  startBreezeFan();
  renderBreeze();
}
function releaseBreeze(id){
  if(!breeze.source||breeze.source.id!==id)return;
  advancePier(performance.now());
  if(!breeze.source)return; // The hold already tipped the fan.
  const g=breeze.round;
  g.release();clearBreezeGrip();
  if(g.phase==='caught')pierClick('heat');
  if(g.phase!=='ready')breezePanel();
  renderBreeze();
}
function liftBreeze(){
  stopBreezeInput();
  const album=profile.breeze,skin=nextBeachSkin(album);
  breeze.round.reveal(skin);
  album.last=skin;
  if(!album.seen.includes(skin))album.seen.push(skin);
  saveProfile();
  breezePanel();
}
function repeatBreeze(id){
  if(breeze.round?.phase!=='end'||!profile.breeze.seen.includes(id))return;
  if(breeze.sound){teaUnlock(true);reelBuffer('rings');}
  freshBreeze();breeze.round.reveal(id);breeze.round.wind=1;
  breezePanel();renderBreeze();
}
function finishBreeze(skip=false){
  const g=breeze.round;
  if(!g||!['reveal','deadpan'].includes(g.phase))return;
  if(g.phase==='reveal'&&!skip)g.cut();else g.finish();
  stopBreezeInput();breezeVoice();breezePanel();renderBreeze();
  if(g.phase==='end'&&!profilePersistent)breezeMessage('图鉴只保留到关闭本页');
}
function pierMeter(id,valueId,amount){
  const percent=String(Math.round(amount*100));
  if(bz(id).getAttribute('aria-valuenow')===percent)return;
  bzText(valueId,percent+'%');
  bz(id).style.setProperty('--empty',(100-Number(percent))+'%');
  bz(id).setAttribute('aria-valuenow',percent);
}
function pierMeters(g){
  pierMeter('meter','power',g.power);
  pierMeter('heat','temperature',g.heat);
  const risk=g.held>=PIER_WARN?'tip':g.heat+PIER_HEAT>=1?'hot':g.heat>=.53?'warm':'cool';
  if(ui.breeze.dataset.risk!==risk)ui.breeze.dataset.risk=risk;
  if(g.phase==='ready'){
    bzText('verb',risk==='tip'?'快松手！':g.pressed?'松手吹':risk==='hot'?'等一等':'吹一口');
    bzText('message',risk==='tip'?'要被发现了！':risk==='hot'?'烫！先停一停':risk==='warm'?'慢点，别过热':
      g.taps===9?'就差最后一口…':g.taps===0?'轻点，长按会被发现':g.taps<4?'隔一会儿再点':g.taps<7?'嘘，慢慢来…':'快看裙摆！');
  }else if(g.phase==='caught'||g.phase==='failed'){
    bzText('message',g.phase==='caught'?(g.fault==='heat'?'连点太快，过热了！':'长按被发现了！'):
      (g.fault==='heat'?'隔一会儿再吹':'轻点一下就松手'));
    bzText('after',g.time<PIER_OFF?'被发现了！':'咔哒。');
  }else if(g.phase==='suspense'){
    bzText('message','怎么没动静了？');bzText('after','……');
  }else if(g.phase==='reveal'){
    const lifted=g.time>=BREEZE_LIFT,laugh=g.time>=BREEZE_LAUGH;
    bzText('message',laugh?'这腿，真是它的！':lifted?'风停了。':'吹走了！');
    bzText('after',laugh?'哈哈哈哈！':lifted?'…'.repeat(1+Math.floor((g.time-BREEZE_LIFT)*1.46)):'呼——');
  }
}
function renderBreeze(){
  const g=breeze.round,canvas=bz('stage');
  if(!g||g.phase==='end'||g.phase==='deadpan')return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(window.devicePixelRatio||1,2,2100/Math.max(w,h));
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  pierMeters(g);drawPier(canvas,g);
}
function advancePier(now){
  const g=breeze.round;
  if(!g||document.hidden||dialog){breeze.stamp=0;return;}
  const dt=breeze.stamp?Math.max(0,(now-breeze.stamp)/1000):0;
  breeze.stamp=Math.max(now,breeze.stamp);
  const phase=g.phase,before=g.time,held=g.held;
  g.advance(dt);
  if(g.phase!==phase){
    clearBreezeGrip();breezePanel();renderBreeze();
  }
  if(g.phase==='ready'&&held<PIER_WARN&&g.held>=PIER_WARN)pierClick('warn');
  if(g.phase==='caught'||g.phase==='failed'){
    if(g.fault==='topple'&&before<.31&&g.time>=.31)pierClick('tip');
    if(before<PIER_OFF&&g.time>=PIER_OFF)pierClick('off');
  }
  if(g.phase==='suspense'&&g.time>=PIER_SUSPENSE){liftBreeze();renderBreeze();return;}
  if(g.phase==='reveal'){
    if(g.time>=BREEZE_END){finishBreeze();return;}
    if(before<BREEZE_LAUGH&&g.time>=BREEZE_LAUGH)breezeVoice();
  }else if(g.phase==='deadpan'&&g.time>=PIER_STARE){finishBreeze();return;}
  const motor=g.pressed||g.puff>0||g.phase==='caught'&&g.time<PIER_OFF;
  if(!motor)stopBreezeFan();
  if(breeze.fan){
    const time=tea.voice.currentTime;
    breeze.fan.filter.frequency.setTargetAtTime(360+g.power*810+g.heat*600+g.held*850,time,.047);
    breeze.fan.volume.gain.setTargetAtTime(.045+g.wind*.15,time,.033);
  }
}
function runBreeze(now){
  if(!breeze.round||document.hidden||dialog){breeze.stamp=0;return;}
  const state=breeze.round.phase;
  if(state==='end'||state==='failed')return;
  advancePier(now);
  if(now-breeze.lastPaint>14){breeze.lastPaint=now;renderBreeze();}
}
function breezeKey(e){
  if(e.code==='Escape'){
    e.preventDefault();if(e.repeat)return;
    if(dialog)closeDialog();
    else if(['reveal','deadpan'].includes(breeze.round.phase))finishBreeze(true);
    else exitBreeze();
  }else if(!dialog&&e.code==='KeyM'){
    if(!e.repeat)bz('sound').click();
  }else if(!dialog&&(e.code==='Space'||['Enter','NumpadEnter'].includes(e.code)&&e.target===bz('hold'))){
    if(e.target.closest?.('button')&&e.target!==bz('hold'))return;
    e.preventDefault();
    if(e.repeat)return;
    if(breeze.round.phase==='failed')freshBreeze();
    else if(breeze.round.phase==='ready')blowBreeze({id:e.code});
  }
}
window.addEventListener('keyup',e=>{
  if(e.code&&breeze.source?.id===e.code){e.preventDefault();releaseBreeze(e.code);}
});
for(const node of [bz('hold'),bz('stage')]){
  node.addEventListener('pointerdown',e=>{
    if(e.button!==0||breeze.source||breeze.round?.phase!=='ready'||dialog)return;
    e.preventDefault();node.setPointerCapture(e.pointerId);
    blowBreeze({id:e.pointerId,node});
  });
  node.addEventListener('pointerup',e=>releaseBreeze(e.pointerId));
  for(const type of ['pointercancel','lostpointercapture'])node.addEventListener(type,e=>{
    if(breeze.source?.id===e.pointerId)stopBreezeInput();
  });
  node.addEventListener('contextmenu',e=>e.preventDefault());
}
// Screen-reader activation represents exactly one puff, never a toggle.
bz('hold').addEventListener('click',e=>{
  if(e.detail!==0||breeze.source||e.pointerType)return;
  blowBreeze({id:'click'});releaseBreeze('click');
});
window.addEventListener('blur',()=>{if(breeze.source)stopBreezeInput();});
document.addEventListener('visibilitychange',()=>{
  if(screen!=='breeze')return;
  breeze.stamp=0;stopBreezeInput();breezeVoice();
});
new ResizeObserver(()=>{if(screen==='breeze'&&breeze.round)renderBreeze();}).observe(bz('stage'));
byId('open-breeze').addEventListener('click',openBreeze);
bz('back').addEventListener('click',exitBreeze);
bz('skip').addEventListener('click',()=>finishBreeze(true));
bz('retry').addEventListener('click',freshBreeze);
bz('again').addEventListener('click',freshBreeze);
bz('replay').addEventListener('click',()=>repeatBreeze(breeze.round.skin));
bz('sound').addEventListener('click',()=>{
  breeze.sound=!breeze.sound;
  try{localStorage.setItem(BREEZE_SOUND,breeze.sound?'on':'off');}catch{}
  if(!breeze.sound){stopBreezeFan();stopPierClick();}
  else if(breeze.source)startBreezeFan();
  else{teaUnlock(true);reelBuffer('rings');}
  breezeAudioButton();breezeVoice();
});
bz('save').addEventListener('click',()=>{
  const g=breeze.round;
  if(g?.phase!=='end')return;
  try{
    const page=document.createElement('canvas'),link=document.createElement('a');
    page.width=2160;page.height=1440;
    drawPier(page,g,true);
    link.download='夏日微风 · '+SKINS[g.skin].name+'.png';
    link.href=page.toDataURL('image/png');
    document.body.append(link);link.click();link.remove();
    breezeMessage('明信片已生成');
  }catch{breezeMessage('明信片没存好，请再试一次');}
});
bz('link').addEventListener('click',async()=>{
  stopBreezeInput();
  const round=breeze.round,url=PARTY_LINK+'#breeze';
  try{
    await navigator.clipboard.writeText(url);
    if(round===breeze.round)breezeMessage('已复制小游戏链接');
  }catch{
    if(round!==breeze.round||dialog)return;
    showDialog('breeze-link','复制小游戏链接','<input type="text" readonly aria-label="小游戏链接" value="'+url+'"><button class="primary" data-do="close">返回</button>');
    const field=ui.dialog.querySelector('input');field.focus();field.select();
    breeze.stamp=0;breezeVoice();
  }
});
