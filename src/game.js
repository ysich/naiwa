const byId=id=>document.getElementById(id);
const ui={};
for(const id of [
  'home','game','ending','date','kitchen','cheer','breeze','focus','scrim','dialog','field','cover-art','clock','frog-score','otter-score','team-frog','team-otter',
  'painted','paint-meter','target','check-note','quick-guide','hide-guide','actor-title','ability','instruction','joystick',
  'stick','action','item','charge-meter','charge-fill','charge-text','pause','ending-art','stamp','result-kicker','result-title','result-score','check-list','gag-line',
  'gag-actions','again','switch-side','download','pin','save-note','end-home'
]) ui[id]=byId(id);
const view=new ArenaView(ui.field);
const touchMode=matchMedia('(pointer:coarse),(max-width:600px)');
const stageObserver=new ResizeObserver(()=>{
  if (screen!=='game') return;
  view.resize();
  if (paused) view.render(game,getAim,false);
});
stageObserver.observe(ui.field.parentElement);
// The date can start while the arena and kitchen atlases are still streaming.
const TEA_ART={},WOK_ART={},CHEER_ART={},BREEZE_ART={};
const boot=byId('boot');
let dateReady=false;
function brokenArt(){
  boot.classList.add('failed');
  byId('boot-message').textContent='有张原画没有加载好，请重新打开游戏。';
}
async function loadCast(names,destination=ART){
  const images=await Promise.all(names.map(name=>bundledArt.get(name)));
  if(images.some(image=>!image?.naturalWidth))return false;
  for(const [i,name] of names.entries()){
    destination[name]=images[i];
  }
  return true;
}
const terraceReady=Promise.all([loadCast(['frog']),loadCast(['lake','date'],TEA_ART)]).then(ready=>ready.every(Boolean));
terraceReady.then(ok=>{
  if(!ok){brokenArt();return;}
  dateReady=true;
  paintDatePoster();
  byId('boot-date').hidden=!!location.hash&&location.hash.toLowerCase()!=='#date';
  if(location.hash.toLowerCase()==='#date')openTea();
  else if(duetLink()){boot.hidden=true;checkInvite();}
});
byId('boot-date').addEventListener('click',()=>openTea());
document.addEventListener('DOMContentLoaded',async()=>{
  const ready=await Promise.all([
    terraceReady,loadCast(['otter','ending','opening']),loadCast(['chef','dishes','flame'],WOK_ART),loadCast(['podium'],CHEER_ART),
    loadCast(['pier','pumps','keeper','deadpan'],BREEZE_ART),bundledArt.get('study')
  ]);
  if(!ready.every(Boolean)||!await loadCast(['kitchen'])){brokenArt();return;}
  paintCookPoster(byId('wok-poster'),'rings');
  paintBreezePoster();
  if(screen!=='home'||!dialog)ui.home.inert=false;
  boot.hidden=true;
  checkInvite();
},{once:true});

let screen='home';
let selectedVenue=profile.map;
let game=null;
let paused=false;
let dialog='';
let focusBefore=null;
let frameTime=0;
let backlog=0;
let lastHud='';
let result=null;
let endFrame=0;
let guideUntil=0;
let mousePoint=null;
let lastAim=null;
let attack=null;
let stick=null;
let pinnedMemory=undefined;
let pinId=0;
const held=new Set();
const guidesSeen=new Set();
const AIM_DEAD_ZONE=.27;
const DRAG_DEAD_ZONE=11;
const CANCEL_EDGE=.29;
const movements={
  KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],
  KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]
};

function openScreen(which) {
  if(screen==='breeze')leaveBreeze();
  if(screen==='focus')leaveStudy();
  stopCheer();
  screen=which;
  for(const id of ['home','game','ending','encore','date','kitchen','cheer','breeze','focus']) byId(id).hidden=id!==which;
  byId(which).scrollTop=0;
  if(which==='home') refreshLobby();
  if(which!=='game')stopDisco();
}

function resetInput() {
  held.clear();
  const captures=[stick,attack];
  stick=null;
  attack=null;
  mousePoint=null;
  lastAim=null;
  for(const capture of captures) {
    if (capture?.node?.hasPointerCapture(capture.id)) capture.node.releasePointerCapture(capture.id);
  }
  ui.stick.style.transform='';
  ui.action.classList.remove('holding');
  if (game && !game.online) {
    game.input={x:0,y:0};
    game.actions.length=0;
    game.cancel(game.player);
    game.player.queueDive=null;
  }
}

function start(side,mode=selectedVenue,shared=null) {
  closeDialog();
  resetInput();
  stopDisco();
  if(mode==='beat')warmSound();else warmCheer('battle');
  if(shared){
    game=shared;
    for(const a of game.actors)atlasFor(a.team,a.skin);
  } else if(mode==='classic') {
    game=new Arena(side);
    game.mode='classic';
  } else game=new NightArena(side,mode);
  if(!shared){
    applyOutfits(game);
    game.player.item=packedMeal(profile)||null;
    if(mode==='rink')game.player.skates=readSkates();
  }
  const packed=shared?friends.round.config.seats[game.player.id].gear[5]:game.player.item;
  if(packed)takeLunch(packed);
  result=null;
  setPartyButtons(!!shared);
  view.mode=mode;
  prepareStage(game);
  paused=false;
  backlog=0;
  frameTime=performance.now();
  endFrame=0;
  lastHud='';
  const lesson=mode+'-'+side;
  guideUntil=shared||guidesSeen.has(lesson)?0:5;
  guidesSeen.add(lesson);
  ui['actor-title'].textContent=side===FROG?'奶蛙':'阿拖';
  ui['team-frog'].classList.toggle('mine',side===FROG);
  ui['team-otter'].classList.toggle('mine',side===OTTER);
  ui['check-note'].hidden=true;
  openScreen('game');
  view.resize();
  updateHud();
}

function active() {
  return screen==='game'&&!paused&&!dialog&&!game.winner&&(!game.online||!!friends?.round?.canAct);
}

function showDialog(kind,title,markup) {
  stopCheer();
  if (!dialog) focusBefore=document.activeElement;
  dialog=kind;
  ui.scrim.hidden=false;
  ui[screen].inert=true;
  ui.dialog.innerHTML='<h2 id="dialog-title">'+title+'</h2>'+markup;
  ui.dialog.dataset.kind=kind;
  ui.dialog.scrollTop=0;
  ui.dialog.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}

function closeDialog() {
  if (!dialog) return;
  const resumePier=dialog==='breeze-link';
  dialog='';
  if(resumePier){breeze.stamp=0;breezeVoice();}
  candidateSave=null;
  ui.scrim.hidden=true;
  ui[screen].inert=false;
  ui.dialog.replaceChildren();
  if (focusBefore?.isConnected && !focusBefore.closest('[hidden]')) focusBefore.focus({preventScroll:true});
  focusBefore=null;
}

function pause(background=false) {
  if(screen==='game'&&game?.online){partyPause(background);return;}
  if (!active()) return;
  paused=true;
  stopDisco();
  resetInput();
  showDialog('pause','中场歇一下',
    '<p>'+(background?'切回游戏后，点击继续。':'洗地机与检查计时已暂停。')+'</p>'+
    '<div class="dialog-actions"><button class="primary" data-do="resume">继续</button>'+
    '<button class="small" data-do="restart">重开</button><button class="small" data-do="switch">换边</button>'+
    '<button class="small" data-do="help">操作提示</button><button class="small" data-do="home">回到开场</button></div><p>'+venueOf(game.mode).guide+'</p>'+
    (game.route?'<p>F · '+techniqueName(game.player)+'　'+MOVES[game.player.technique].explain+'</p>':'')+
    '<p>本场挑战　'+TRAIN_JOBS[game.mode][teamNumber(game.side)]+'，完成加 2 经验。</p>'+
    (game.mode==='beat'?'<button class="small sound-toggle" data-do="audio">'+soundText()+'</button>':''));
}

function resume() {
  closeDialog();
  if(game.dance)warmSound();
  resetInput();
  paused=false;
  backlog=0;
  frameTime=performance.now();
}

function showHelp() {
  const frog=game.side===FROG;
  showDialog('help','操作提示',
    '<ol><li>WASD / 方向键移动。触屏用左摇杆。</li>'+
    '<li>鼠标瞄准，用左键或空格出招。触屏在右侧按住「出招」拖动瞄准。点按出短招，蓄满 0.8 秒后松手出强招。没有指定方向时会自动选向。</li>'+
    '<li>按 Q、右键或向屏幕左侧滑出再松手可以取消。经过道具架拾取，按 E 或点右侧道具键使用。</li>'+
    (frog
      ? '<li>点喷用一格气喷 3 格，蓄喷用两格气喷 8 格。电池回一格气，止喷贴在 5 秒内挡一次禁喷。</li>'
      : '<li>点拦抓一只奶蛙，强拦范围更宽，最多抓两只。禁喷 1 秒后免控 2 秒。电池给洗地机加速 3 秒，止喷贴可封住脚前地砖。</li>')+
    '<li>两端马桶互通。'+venueOf(game.mode).guide+'</li>'+moreHelp(game)+'</ol>'+
    '<div class="dialog-actions"><button class="primary" data-do="resume">继续</button></div>');
}

function aimAt(point) {
  if (!point) return null;
  const x=point.x-game.player.x,y=point.y-game.player.y;
  return Math.hypot(x,y)>AIM_DEAD_ZONE ? direction(x,y) : null;
}

function getAim(big=false, gesture=attack) {
  const explicit=gesture?.kind==='mouse' ? aimAt(gesture.point) : gesture?.dir;
  if (explicit!=null) return explicit;
  if(game.mode==='rink'&&nearPuck(game,game.player)&&!gesture?.point)return game.side===FROG?0:2;
  if ((gesture?.kind==='key' || gesture?.kind==='pad') && lastAim!==null) return lastAim;
  if (!gesture) return aimAt(mousePoint)??game.smartAim(game.player,big);
  return game.smartAim(game.player,big);
}

function beginAttack(kind,id,x=0,y=0,node=null) {
  if(active()&&game.dance){
    if(game.online)friends.round.command(NET.tap);
    else takeBeat(game);
    lastHud='';return false;
  }
  if (!active() || game.turning || attack || !game.canCharge(game.player)) return false;
  const actor=game.player;
  const current={kind,id,node,x,y,dir:null,point:null,cancel:false,started:false};
  attack=current;
  if (kind==='mouse') updateAttack(x,y);
  ui.action.classList.add('holding');
  if(game.online){
    current.started=friends.round.sim.frame+1;
    friends.round.command(NET.down,getAim(false,current));
    return true;
  }
  game.actions.push(()=>{
    current.started=game.startCharge(actor);
    if (current.started) game.aim(actor,getAim(false,current));
    else if (attack===current) finishAttack(true);
  });
  return true;
}

function updateAttack(clientX,clientY) {
  if (!attack) return;
  if (attack.kind==='mouse') {
    attack.point=mousePoint=view.location(clientX,clientY);
    const dir=aimAt(mousePoint);
    if (dir!==null) lastAim=dir;
  } else if (attack.kind==='touch') {
    const x=clientX-attack.x,y=clientY-attack.y;
    attack.cancel=clientX<innerWidth*CANCEL_EDGE;
    attack.dir=Math.hypot(x,y)>DRAG_DEAD_ZONE?direction(x,y):null;
  }
  if (attack.dir!==null) lastAim=attack.dir;
}

function finishAttack(cancel=false) {
  if (!attack) return;
  const current=attack;
  attack=null;
  if (current.node?.hasPointerCapture(current.id)) current.node.releasePointerCapture(current.id);
  ui.action.classList.remove('holding');
  if (!active()) return;
  const actor=game.player;
  if(game.online){
    friends.round.command(cancel||current.cancel?NET.cancel:NET.up,getAim(game.strongReady(actor),current));
    return;
  }
  game.actions.push(()=>{
    if (!current.started) return;
    if (cancel || current.cancel) {
      game.cancel(actor);
      return;
    }
    game.release(actor,getAim(game.strongReady(actor),current));
  });
}

function useItem() {
  if(active()&&game.online){
    friends.round.command(NET.item,aimAt(mousePoint)??(attack?getAim():game.player.dir));return;
  }
  if (active()) game.actions.push(()=>{
    const a=game.player;
    if(a.item==='pail'||a.item==='boots'){
      const dir=aimAt(mousePoint)??(attack?getAim():a.dir);
      game.aim(a,dir);
    }
    game.useItem(a);
  });
}
function powerMove(){
  if(active()&&game.online){friends.round.command(NET.power);return;}
  if(active() && game.superMove)game.actions.push(()=>game.superMove(game.player));
}
byId('power').addEventListener('click',powerMove);

function playerInput() {
  if(game.dance||game.turning){game.input={x:0,y:0};return;}
  let x=stick?.dx??0, y=stick?.dy??0;
  for(const key of held) {
    x+=movements[key][0];
    y+=movements[key][1];
  }
  if(game.online){
    friends.round.driveTo(x,y,attack?getAim(game.strongReady(game.player)):-1);
    return;
  }
  game.input={x,y};
  if (game.player.charge) game.aim(game.player,getAim(game.strongReady(game.player)));
}

function updateStick(event) {
  const rect=ui.joystick.getBoundingClientRect();
  const range=rect.width*.35;
  const dx=(event.clientX-(rect.left+rect.width/2))/range;
  const dy=(event.clientY-(rect.top+rect.height/2))/range;
  const length=Math.max(1,Math.hypot(dx,dy));
  stick.dx=dx/length;
  stick.dy=dy/length;
  ui.stick.style.transform='translate('+stick.dx*range+'px,'+stick.dy*range+'px)';
}

ui.joystick.addEventListener('pointerdown',event=>{
  if (!active() || game.dance || game.turning || stick) return;
  event.preventDefault();
  stick={id:event.pointerId,node:ui.joystick,dx:0,dy:0};
  ui.joystick.setPointerCapture(event.pointerId);
  updateStick(event);
});
ui.joystick.addEventListener('pointermove',event=>{
  if (stick?.id===event.pointerId) updateStick(event);
});
for(const type of ['pointerup','pointercancel','lostpointercapture']) ui.joystick.addEventListener(type,event=>{
  if (stick?.id!==event.pointerId) return;
  stick=null;
  ui.stick.style.transform='';
});
for(const node of [ui.field,ui.action]) {
  node.addEventListener('pointerdown',event=>{
    if (!active()) return;
    if (event.button===2) {
      event.preventDefault();
      finishAttack(true);
      return;
    }
    if (event.button!==0) return;
    const touch=event.pointerType==='touch';
    if (touch && node===ui.field && !game.dance&&event.clientX<innerWidth*.47) return;
    event.preventDefault();
    if (beginAttack(touch?'touch':node===ui.field?'mouse':'pad',event.pointerId,event.clientX,event.clientY,node)) {
      node.setPointerCapture(event.pointerId);
    }
  });
  node.addEventListener('pointermove',event=>{
    if (!active()) return;
    if (attack?.id===event.pointerId) {
      updateAttack(event.clientX,event.clientY);
    } else if (!attack && node===ui.field && event.pointerType==='mouse') {
      mousePoint=view.location(event.clientX,event.clientY);
      const dir=aimAt(mousePoint);
      if (dir!==null) lastAim=dir;
    }
  });
  node.addEventListener('pointerup',event=>{
    if (attack?.id!==event.pointerId) return;
    updateAttack(event.clientX,event.clientY);
    finishAttack();
  });
  for(const type of ['pointercancel','lostpointercapture']) node.addEventListener(type,event=>{
    if (attack?.id===event.pointerId) finishAttack(true);
  });
}
ui.game.addEventListener('contextmenu',event=>{
  event.preventDefault();
  finishAttack(true);
});
ui.item.addEventListener('click',useItem);
ui.action.addEventListener('click',event=>{
  if (event.detail===0 && beginAttack('key','key')) finishAttack();
});
ui.pause.addEventListener('click',()=>pause());
ui['hide-guide'].addEventListener('click',()=>{guideUntil=0;ui['quick-guide'].hidden=true;});

window.addEventListener('keydown',event=>{
  if(screen==='encore')return;
  if (event.code==='Tab' && dialog) {
    const controls=[...ui.dialog.querySelectorAll('button:not(:disabled):not([hidden]),input:not([hidden]),select:not(:disabled)')];
    const edge=event.shiftKey?controls[0]:controls.at(-1);
    if (document.activeElement===edge) {
      event.preventDefault();
      (event.shiftKey?controls.at(-1):controls[0]).focus();
    }
    return;
  }
  if(screen==='breeze'){breezeKey(event);return;}
  if(screen==='focus'){studyKey(event);return;}
  if(screen==='kitchen'){
    kitchenKey(event);return;
  }
  if(screen==='date'){
    teaKey(event);return;
  }
  if(!dialog&&screen==='home'&&event.code==='KeyM'){
    if(!event.repeat)soundKey();
    return;
  }
  if(!dialog&&(screen==='cheer'||screen==='ending')&&reelKey(event))return;
  if (event.code==='Escape') {
    if (screen==='game' || dialog) event.preventDefault();
    if (event.repeat) return;
    if(partyEscape())return;
    if (dialog==='pause' || dialog==='help') resume();
    else if (dialog) closeDialog();
    else if (screen==='game') pause();
    return;
  }
  if (!active()) return;
  if (movements[event.code]) {
    event.preventDefault();
    held.add(event.code);
  }
  if (event.code==='Space') {
    event.preventDefault();
    if (!event.repeat) beginAttack('key','key');
  }
  if (event.code==='KeyE' && !event.repeat) useItem();
  if (event.code==='KeyR' && !event.repeat) powerMove();
  if (event.code==='KeyF' && !event.repeat) skillKey();
  if (event.code==='KeyC' && !event.repeat) skateKey();
  if (event.code==='KeyM' && !event.repeat) soundKey();
  if (event.code==='KeyQ') {
    if(game.online){if(!attack)friends.round.command(NET.cancel);}
    else game.player.queueDive=null;
    finishAttack(true);
  }
});
window.addEventListener('keyup',event=>{
  held.delete(event.code);
  if (active() && event.code==='Space') {
    event.preventDefault();
    if (attack?.kind==='key') finishAttack();
  }
});
window.addEventListener('blur',()=>pause(true));
window.addEventListener('pagehide',()=>pause(true));
document.addEventListener('visibilitychange',()=>{ if (document.hidden) pause(true); });
touchMode.addEventListener('change',()=>{lastHud='';});

function updateHud() {
  const g=game;
  const actor=g.player;
  const charge=g.chargeLevel(actor);
  const charged=g.strongReady(actor);
  const cancel=!!attack?.cancel;
  const countdown=Math.max(0,g.nextMark-g.t);
  const check=g.marks.at(-1);
  const ability=g.dance?'摇摆 '+g.dance.taps.length+' / 4':actor.diving?'潜行 '+(actor.skillEnd-g.t).toFixed(1)+' 秒':g.mode==='rink'&&stickReady(g,actor)?'可以射门':g.side===FROG
    ? (actor.ban>g.t ? '禁喷 '+(actor.ban-g.t).toFixed(1)+' 秒'
      : '<i class="fuel '+(actor.gas>=1?'on':'')+'"></i><i class="fuel '+(actor.gas>=2?'on':'')+'"></i>'+
        (actor.gas===2?'满气':(actor.refill-g.t).toFixed(1)+' 秒')+(actor.guard>g.t?' · 护身':''))
    : (actor.cooldown>g.t?'皮搋子 '+(actor.cooldown-g.t).toFixed(1)+' 秒':'皮搋子就绪');
  const onTouch=touchMode.matches;
  const instructions=onTouch?'左摇杆移动 · 右手瞄准':'WASD 移动 · 左键或空格出招\nQ 取消 · E 道具'+(g.mode!=='classic'?' · R 绝招 · F 技能':'');
  const chargeText=g.dance?'跟着闪光轻点出招':actor.diving?'再按一次现身':cancel?'松手取消':g.isPerfect?.(actor)?'完美窗口 · 快松手':charged?'蓄满 · 松手出强招':charge===1?'气量不足 · 松手出短招':charge>0?'蓄力中':'轻点短招 · 长按蓄力';
  const lunch=isDish(actor.item)?RECIPES[actor.item]:null;
  const itemLabel=lunch?.name||RACKS[actor.item]?.[0]||(actor.feast?'加宽 ×'+actor.feast:'道具');
  const itemHint=lunch?.arena[teamNumber(g.side)]||RACKS[actor.item]?.[1+teamNumber(g.side)]||'经过道具架拾取';
  ui['charge-fill'].style.width=(charge*100)+'%';
  ui['charge-meter'].setAttribute('aria-valuenow',Math.round(charge*100));
  ui['charge-meter'].classList.toggle('ready',charged);
  ui['charge-meter'].classList.toggle('perfect',!!g.isPerfect?.(actor));
  ui['charge-meter'].classList.toggle('cancel',cancel);
  ui['charge-text'].textContent=chargeText;
  ui.joystick.classList.toggle('cancel-target',cancel);
  const note=check && g.t-check.at<1.6;
  const classicTarget=g.side===FROG
    ? (g.painted<51?'再喷 '+(51-g.painted)+' 格':'已达标 · 守住 '+(g.painted-50)+' 格')
    : (g.painted>=51?'再洗 '+(g.painted-50)+' 格':'再丢 '+(51-g.painted)+' 格就失分');
  const {target,value,suffix,max,goal}=objectiveHUD(g,classicTarget);
  const time=countdown.toFixed(1);
  const jobDone=!!TRAIN_JOBS[g.mode||'classic'][2](actor.stats,g.side);
  const state=[time,jobDone,g.dance?.taps.length,g.turning?.frames,actor.skates,actor.diving,Math.ceil(actor.techReady-g.t),g.painted,g.score.frog,g.score.otter,ability,instructions,!!note,!!(guideUntil>g.t),actor.item,actor.feast,target,value,suffix,g.episode?.id,Math.floor(actor.power),g.canPower?.(actor)].join('|');
  if (state===lastHud) return;
  lastHud=state;
  ui.clock.textContent=time;
  ui.clock.parentElement.classList.toggle('urgent',countdown<=5);
  ui['frog-score'].textContent=g.score.frog;
  ui['otter-score'].textContent=g.score.otter;
  ui.painted.textContent=value;
  byId('counter-suffix').textContent=suffix;
  ui['paint-meter'].style.width=Math.min(100,value/max*100)+'%';
  ui['paint-meter'].nextElementSibling.style.left=(goal/max*100)+'%';
  if(g.route) updateNightHUD(g);
  updateChallenge(g,jobDone);
  ui.target.textContent=target;
  ui.ability.innerHTML=ability;
  ui.instruction.textContent=instructions;
  ui.item.disabled=!actor.item||!!g.dance||!!g.turning||!!actor.diving;
  ui.item.textContent=itemLabel;
  ui.item.classList.toggle('lunch',!!lunch);
  ui.item.title=itemHint;
  ui.item.setAttribute('aria-label',itemLabel+' · '+itemHint+' · E');
  ui['quick-guide'].hidden=guideUntil<=g.t||!!g.dance||!!g.turning;
  ui['check-note'].hidden=!note;
  if (note) {
    ui['check-note'].className='check-note '+check.team;
    ui['check-note'].textContent=scoreText(g.mode,check)+' · '+(check.team===FROG?'奶蛙':'阿拖')+'得分';
  }
}

function animate(timestamp) {
  const delta=clamp((timestamp-frameTime)/1000,0,2.5);
  frameTime=timestamp;
  if(screen==='encore') runShow(delta);
  if(screen==='date')runTea(timestamp);
  if(cheer)tickCheer(timestamp);
  if(screen==='kitchen')runKitchen(timestamp);
  if(screen==='breeze')runBreeze(timestamp);
  if (screen==='game'&&game.online) {
    animateParty(timestamp);
  }else if (screen==='game') {
    if (active()) {
      backlog+=delta;
      while (backlog>=1/RATE && !game.winner) {
        playerInput();
        const wasBreak=!!(game.dance||game.turning);
        game.step();
        if(!wasBreak&&(game.dance||game.turning)){
          resetInput();lastHud='';
        }else if(wasBreak&&!game.dance&&!game.turning){
          stopDisco();lastHud='';
        }
        if (attack?.started && !game.player.charge) finishAttack(true);
        backlog-=1/RATE;
      }
      if(game.dance)playDisco(game.dance);
      updateHud();
    }
    if (!paused) view.render(game,getAim,attack?.cancel);
    if (game.winner) {
      if (!endFrame) endFrame=timestamp;
      if (timestamp-endFrame>=450) finishMatch();
    }
  }
  requestAnimationFrame(animate);
}

function finishMatch() {
  resetInput();
  result={
    winner:game.winner,side:game.side,marks:game.marks.map(check=>({...check})),
    score:{...game.score},stats:{...game.player.stats},mode:game.mode||'classic',tiebreak:game.tiebreak,
    wearing:game.wearing||{...profile.wearing},finalPaint:game.painted,
    created:Date.now()+pinId++,pose:'default',sequence:[],take:-1
  };
  if(game.online)savePartyResult();
  rewardMatch(result);
  openScreen('ending');
  ui['save-note'].textContent=profilePersistent?'':'存储不可用，进度仅保留在本页。';
  ui.pin.disabled=false;
  ui.pin.textContent='钉到主页';
  renderResult();
  if(!document.hidden)playVictory();
}

const SAVED='just-mopped-v03/photo';
function readPin() {
  if (pinnedMemory!==undefined) return pinnedMemory;
  try {
    const stored=JSON.parse(localStorage.getItem(SAVED));
    if (isTeaPhoto(stored)) return stored;
    if (stored && NAMES[stored.winner] && stored.marks.every(check=>Number.isFinite(check.painted)) && stored.score && stored.stats) return stored;
  } catch {}
  return null;
}

function writePin(record) {
  pinnedMemory=record;
  try {
    if (record) localStorage.setItem(SAVED,JSON.stringify(record));
    else localStorage.removeItem(SAVED);
    return true;
  } catch { return false; }
}

function downloadPhoto(record) {
  try {
    const link=document.createElement('a');
    link.download=record.dateCard?'我刚拖的！心动留影.png':record.teamShot?'我刚拖的！好友合影.png':'我刚拖的！留影-'+(record.winner===FROG?'奶蛙':'阿拖')+'.png';
    link.href=photo(record).toDataURL('image/png');
    document.body.append(link);
    link.click();
    link.remove();
    return true;
  } catch { return false; }
}

ui.dialog.addEventListener('click',event=>{
  const action=event.target.closest('button')?.dataset.do;
  if (action==='resume') resume();
  if (action==='restart') start(game.side,game.mode);
  if (action==='switch') start(game.side===FROG?OTTER:FROG,game.mode);
  if (action==='home') { closeDialog(); openScreen('home'); }
  if (action==='help') showHelp();
  if (action==='close') closeDialog();
  handleLobby(event,action);
  handleTraining(event,action);
  handleProgress(action);
});
for(const button of document.querySelectorAll('.start')) button.addEventListener('click',()=>start(button.dataset.side));
for(const button of document.querySelectorAll('.gallery-open')) button.addEventListener('click',gallery);
ui.again.addEventListener('click',()=>friends?friends.back():start(result.side,result.mode));
ui['switch-side'].addEventListener('click',()=>result?.crew?groupPortrait():start(result.side===FROG?OTTER:FROG,result.mode));
byId('next-map').addEventListener('click',()=>{
  selectVenue(VENUE_IDS[(VENUE_IDS.indexOf(result.mode)+1)%VENUE_IDS.length]);
  openScreen('home');
});
ui['end-home'].addEventListener('click',()=>friends?askToLeave():openScreen('home'));
ui.download.addEventListener('click',()=>{
  ui['save-note'].textContent=downloadPhoto(result)?'已生成 PNG 留影。':'生成失败，请重新试一次。';
});
ui.pin.addEventListener('click',()=>{
  const saved=pinPhoto(result);
  ui['save-note'].textContent=saved?'已钉到个人主页。':'本机存储暂不可用，留影保留在当前页面。';
  ui.pin.textContent='已钉到主页';
  ui.pin.disabled=true;
});

requestAnimationFrame(animate);
