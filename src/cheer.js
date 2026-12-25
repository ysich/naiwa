// One local timeline per screen. Replaying a reaction has no access to the
// simulation, pantry, rewards, match packets or saved photo.
const reels={
  rings:{name:'九转大肠',seconds:3.96,level:.69,mp3:'/* FX rings */',alt:'九转大肠装盘，奶蛙憋了一下，捧着肚子笑翻了。'},
  relay:{name:'笑到打滚',seconds:7.58,level:.48,mp3:'/* FX relay */',alt:'四只奶蛙在台阶上排排站。每喊到一只，它就笑着滚下去，撞到下一只。'},
  clean:{name:'我刚拖的！',seconds:7.58,level:.68,mp3:'/* FX clean */',alt:'两只阿拖比赛抢麦，洗地机把两位冠军当成污渍，依次吸走。'}
};
const reelCanvas=byId('reel-film'),reelKeys=Array.from(document.querySelectorAll('[data-reel]'));
let cheer=null,reelSound=soundOn;
function reelBuffer(id){
  const fx=reels[id],ctx=tea.voice;
  if(!ctx)return Promise.resolve(null);
  if(!fx.decoded){
    const bytes=Uint8Array.from(atob(fx.mp3),ch=>ch.charCodeAt(0));
    fx.decoded=ctx.decodeAudioData(bytes.buffer).catch(()=>{fx.decoded=null;return null;});
  }
  return fx.decoded;
}
function warmCheer(id){
  if(id==='battle'?!soundOn:!tea.sound)return;
  teaUnlock(true);
  for(const name of id==='battle'?['relay','clean']:[id])reelBuffer(name);
}
function silenceClip(clip){
  clip.ticket++;
  if(!clip.source)return;
  try{clip.source.stop();clip.source.disconnect();}catch{}
  clip.source=null;
}
function syncCheerVoice(){
  const clip=cheer;
  if(!clip)return;
  const enabled=clip.place==='cheer'?reelSound:clip.place==='kitchen'?tea.sound:soundOn;
  playLocalClip(clip,enabled);
}
// The screen that owns a clip invalidates its ticket on pause, mute or exit.
function playLocalClip(clip,enabled){
  silenceClip(clip);
  if(!enabled||document.hidden)return;
  teaUnlock(true);
  const ctx=tea.voice,ticket=clip.ticket;
  if(!ctx)return;
  // A slow decoder or interrupted audio session must not start an old recording.
  const running=ctx.state==='running'?Promise.resolve():Promise.resolve().then(()=>ctx.resume());
  Promise.all([reelBuffer(clip.id),running]).then(([data])=>{
    if(!data||clip.ticket!==ticket||ctx.state!=='running')return;
    const offset=Math.max(0,(performance.now()-clip.start)/1000);
    if(offset>=data.duration)return;
    const node=ctx.createBufferSource(),volume=ctx.createGain();
    node.buffer=data;volume.gain.value=reels[clip.id].level;
    node.connect(volume);volume.connect(ctx.destination);
    node.onended=()=>{volume.disconnect();if(clip.source===node)clip.source=null;};
    clip.source=node;node.start(0,offset);
  }).catch(()=>{}); // Captions and motion remain available with audio blocked.
}
function updateReelSound(){
  const preview=screen==='cheer',on=preview?reelSound:soundOn;
  const key=byId(preview?'reel-volume':'end-volume');
  key.innerHTML=soundGlyph(on);key.setAttribute('aria-pressed',String(on));
  key.title=on?'静音（M）':'打开声音（M）';
}
function stopCheer(){
  const clip=cheer;
  if(!clip)return;
  silenceClip(clip);cheer=null;
  if(clip.place==='ending'){
    ui.stamp.hidden=false;
    ui['ending-art'].setAttribute('aria-label','本局结算插画');
    byId('end-replay').textContent='重播庆功';
    if(result)drawTaken(ui['ending-art'].getContext('2d'),950,887,result);
  }else if(clip.place==='kitchen'){
    kText('laugh','再笑一次');wok.paint=0;
    if(wok.phase==='result')renderWok();
  }else{
    byId('reel-skip').hidden=true;
    byId('reel-note').textContent='点同一幕重播，或选下一幕';
    for(const el of reelKeys)el.setAttribute('aria-pressed','false');
    // Hold a signature pose, including when skipping on the first frame.
    const pose=clip.time>=reels[clip.id].seconds&&clip.id!=='rings'?7:{relay:.975,clean:3.57,rings:1.36}[clip.id];
    drawReel(reelCanvas,clip.id,pose,clip.cast);
  }
}
function startCheer(id,cast=[]){
  stopCheer();
  const fx=reels[id];
  cheer={id,place:screen,cast,time:0,start:performance.now(),ticket:0,source:null};
  if(screen==='ending'){
    ui.stamp.hidden=true;
    ui['ending-art'].setAttribute('aria-label',fx.alt);
    byId('end-replay').textContent='跳过';
  }else if(screen==='kitchen'){
    kText('laugh','跳过');wok.paint=0;
  }else{
    reelCanvas.setAttribute('aria-label',fx.alt);
    byId('reel-note').textContent='正在放映 · '+fx.name;
    byId('reel-skip').hidden=false;
    for(const el of reelKeys)el.setAttribute('aria-pressed',String(el.dataset.reel===id));
  }
  syncCheerVoice();tickCheer(cheer.start);
}
function tickCheer(now){
  const clip=cheer;
  clip.time=Math.max(0,(now-clip.start)/1000);
  if(clip.time>=reels[clip.id].seconds||document.hidden||clip.place!==screen)return stopCheer();
  if(clip.place==='kitchen')return; // The plated dish uses the same clock.
  drawReel(clip.place==='cheer'?reelCanvas:ui['ending-art'],clip.id,clip.time,clip.cast);
}
function playVictory(){
  if(screen!=='ending'||!result||dialog)return;
  const id=result.winner===FROG?'relay':'clean';
  const cast=game.actors.filter(a=>a.team===result.winner).map(a=>a.skin);
  startCheer(id,cast);
}
function openReel(){
  if(screen!=='home'||friends||!CHEER_ART.podium)return;
  closeDialog();resetInput();openScreen('cheer');
  reelSound=soundOn;updateReelSound();
  drawReel(reelCanvas,'relay',.975,[]);
  reelCanvas.setAttribute('aria-label',reels.relay.alt);
  byId('reel-note').textContent='点一幕开演';
}
function exitReel(){
  if(location.hash.toLowerCase()==='#cheer')try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
  openScreen('home');
}
function reelKey(e){
  if(e.code==='KeyM'){
    if(!e.repeat)byId(screen==='cheer'?'reel-volume':'end-volume').click();
    return true;
  }
  if(e.code==='Escape'&&(cheer||screen==='cheer')){
    e.preventDefault();
    if(!e.repeat){if(cheer)stopCheer();else exitReel();}
    return true;
  }
  return false;
}
byId('open-reel').addEventListener('click',openReel);
for(const key of reelKeys)key.addEventListener('click',()=>startCheer(key.dataset.reel));
kt('laugh').addEventListener('click',()=>{
  if(screen!=='kitchen'||wok.id!=='rings'||wok.phase!=='result'||!wok.g?.scored)return;
  if(cheer)stopCheer();else startCheer('rings');
});
byId('end-replay').addEventListener('click',()=>cheer?stopCheer():playVictory());
byId('end-volume').addEventListener('click',soundKey);
byId('reel-volume').addEventListener('click',()=>{reelSound=!reelSound;updateReelSound();syncCheerVoice();});
byId('reel-home').addEventListener('click',exitReel);
byId('reel-skip').addEventListener('click',stopCheer);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCheer();});
window.addEventListener('pagehide',stopCheer);
