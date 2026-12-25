const bz=id=>byId('bz-'+id);
const breeze={round:null,source:null,stamp:0,lastPaint:0,clip:null,fan:null,sound:soundOn,toast:0};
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
function stopBreezeInput(){
  const input=breeze.source;
  breeze.source=null;
  if(input?.node?.hasPointerCapture(input.id))input.node.releasePointerCapture(input.id);
  bz('hold').setAttribute('aria-pressed','false');
  stopBreezeFan();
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
  bz('hold').hidden=state!=='ready';bz('after').hidden=state!=='reveal';
  bz('play').hidden=state==='end';bz('end').hidden=state!=='end';
  bz('skip').hidden=state!=='reveal';
  bz('stage').setAttribute('aria-label',state==='ready'?'海边栈桥上，一袭粉色百褶裙，一双蝴蝶结红高跟鞋。按住画面吹风。':
    state==='reveal'?'裙摆被风吹走了。':SKINS[g.skin].name+'奶蛙穿着红高跟鞋。'+BEACH_QUOTES[g.skin]);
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
function blowBreeze(source){
  if(screen!=='breeze'||breeze.source||dialog||breeze.round.phase!=='ready')return;
  breeze.source=source;
  bz('hold').setAttribute('aria-pressed','true');
  startBreezeFan();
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
function finishBreeze(){
  if(breeze.round?.phase!=='reveal')return;
  breeze.round.finish();breezeVoice();breezePanel();renderBreeze();
  if(!profilePersistent)breezeMessage('图鉴只保留到关闭本页');
}
function renderBreeze(){
  const g=breeze.round,canvas=bz('stage');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(window.devicePixelRatio||1,2,2100/Math.max(w,h));
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  if(g.phase!=='end'){
    const percent=Math.floor(g.power*100);
    bzText('power',percent+'%');
    if(bz('meter').getAttribute('aria-valuenow')!==String(percent)){
      bz('meter').style.setProperty('--empty',(100-percent)+'%');
      bz('meter').setAttribute('aria-valuenow',String(percent));
    }
    if(g.phase==='ready'){
      bzText('message',breeze.source?(percent<56?'裙摆飘起来了…':percent<87?'风有点大了！':'就差一点！'):percent?'别松手，继续吹！':'吹满会发生什么？');
    }else{
      const lifted=g.time>=BREEZE_LIFT,laugh=g.time>=BREEZE_LAUGH;
      bzText('message',laugh?'这腿，真是它的！':lifted?'风停了。':'吹走了！');
      bzText('after',laugh?'哈哈哈哈！':lifted?'…'.repeat(1+Math.floor((g.time-BREEZE_LIFT)*1.46)):'呼——');
    }
  }
  drawPier(canvas,g);
}
function runBreeze(now){
  const g=breeze.round;
  if(!g||document.hidden||dialog){breeze.stamp=0;return;}
  const dt=breeze.stamp?Math.max(0,(now-breeze.stamp)/1000):0;
  breeze.stamp=now;
  if(g.phase==='ready'){
    if(g.gust(Math.min(dt,.1),!!breeze.source))liftBreeze();
    if(breeze.fan){
      const time=tea.voice.currentTime;
      breeze.fan.filter.frequency.setTargetAtTime(360+g.power*1130,time,.08);
      breeze.fan.volume.gain.setTargetAtTime(.097+g.wind*.135,time,.05);
    }
  }else if(g.phase==='reveal'){
    const wasQuiet=g.time<BREEZE_LAUGH;
    g.time+=dt;
    if(g.time>=BREEZE_END){finishBreeze();return;}
    if(wasQuiet&&g.time>=BREEZE_LAUGH)breezeVoice();
  }else{
    if(teaMotion.matches)return;
    g.age+=Math.min(.06,dt);
    if(now-breeze.lastPaint<50)return;
  }
  if(now-breeze.lastPaint>14){
    breeze.lastPaint=now;renderBreeze();
  }
}
function breezeKey(e){
  if(e.code==='Escape'){
    e.preventDefault();if(e.repeat)return;
    if(dialog)closeDialog();
    else if(breeze.round.phase==='reveal')finishBreeze();
    else exitBreeze();
  }else if(!dialog&&e.code==='KeyM'){
    if(!e.repeat)bz('sound').click();
  }else if(!dialog&&e.code==='Space'&&breeze.round.phase==='ready'){
    if(e.target.closest?.('button')&&e.target!==bz('hold'))return;
    e.preventDefault();if(!e.repeat)blowBreeze({id:'space'});
  }
}
window.addEventListener('keyup',e=>{
  if(e.code==='Space'&&breeze.source?.id==='space'){e.preventDefault();stopBreezeInput();}
});
for(const node of [bz('hold'),bz('stage')]){
  node.addEventListener('pointerdown',e=>{
    if(e.button!==0||breeze.source||breeze.round?.phase!=='ready')return;
    e.preventDefault();node.setPointerCapture(e.pointerId);
    blowBreeze({id:e.pointerId,node});
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(type,e=>{
    if(breeze.source?.id===e.pointerId)stopBreezeInput();
  });
  node.addEventListener('contextmenu',e=>e.preventDefault());
}
// Assistive click and Enter can toggle the fan without maintaining a grip.
bz('hold').addEventListener('click',e=>{
  if(e.detail!==0)return;
  if(breeze.source)stopBreezeInput();else blowBreeze({id:'click'});
});
window.addEventListener('blur',()=>{if(breeze.source)stopBreezeInput();});
document.addEventListener('visibilitychange',()=>{
  if(screen!=='breeze')return;
  breeze.stamp=0;stopBreezeInput();breezeVoice();
});
new ResizeObserver(()=>{if(screen==='breeze'&&breeze.round)renderBreeze();}).observe(bz('stage'));
byId('open-breeze').addEventListener('click',openBreeze);
bz('back').addEventListener('click',exitBreeze);
bz('skip').addEventListener('click',finishBreeze);
bz('again').addEventListener('click',freshBreeze);
bz('replay').addEventListener('click',()=>repeatBreeze(breeze.round.skin));
bz('sound').addEventListener('click',()=>{
  breeze.sound=!breeze.sound;
  try{localStorage.setItem(BREEZE_SOUND,breeze.sound?'on':'off');}catch{}
  if(!breeze.sound)stopBreezeFan();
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
