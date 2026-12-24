const byId=id=>document.getElementById(id);
const ui={};
for(const id of [
  'home','game','ending','scrim','dialog','field','cover-art','clock','frog-score','otter-score','team-frog','team-otter',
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
for(const [key,url] of Object.entries(EMBEDDED)) {
  const image=key==='opening'?ui['cover-art']:new Image();
  ART[key]=image;
  image.src=url;
}

let screen='home';
let game=null;
let paused=false;
let dialog='';
let focusBefore=null;
let frameTime=0;
let backlog=0;
let lastHud='';
let result=null;
let resultTimer=0;
let endFrame=0;
let guideUntil=0;
let mousePoint=null;
let lastAim=null;
let attack=null;
let stick=null;
let pinnedMemory=undefined;
let pinId=0;
const held=new Set();
let viewedGuide=false;
const AIM_DEAD_ZONE=.27;
const DRAG_DEAD_ZONE=11;
const CANCEL_EDGE=.29;
const movements={
  KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],
  KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]
};

function openScreen(which) {
  screen=which;
  for(const id of ['home','game','ending']) ui[id].hidden=id!==which;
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
  if (game) {
    game.input={x:0,y:0};
    game.actions.length=0;
    game.cancel(game.player);
  }
}

function start(side) {
  closeDialog();
  clearTimeout(resultTimer);
  resetInput();
  game=new Arena(side);
  paused=false;
  backlog=0;
  frameTime=performance.now();
  endFrame=0;
  lastHud='';
  guideUntil=viewedGuide?0:7;
  viewedGuide=true;
  ui['actor-title'].textContent=side===FROG?'奶蛙':'阿拖';
  ui['team-frog'].classList.toggle('mine',side===FROG);
  ui['team-otter'].classList.toggle('mine',side===OTTER);
  ui['check-note'].hidden=true;
  openScreen('game');
  view.resize();
  updateHud();
}

function active() { return screen==='game' && !paused && !dialog && !game.winner; }

function showDialog(kind,title,markup) {
  if (!dialog) focusBefore=document.activeElement;
  dialog=kind;
  ui.scrim.hidden=false;
  ui[screen].inert=true;
  ui.dialog.innerHTML='<h2 id="dialog-title">'+title+'</h2>'+markup;
  ui.dialog.querySelector('button')?.focus({preventScroll:true});
}

function closeDialog() {
  if (!dialog) return;
  dialog='';
  ui.scrim.hidden=true;
  ui[screen].inert=false;
  ui.dialog.replaceChildren();
  if (focusBefore?.isConnected && !focusBefore.closest('[hidden]')) focusBefore.focus({preventScroll:true});
  focusBefore=null;
}

function pause(background=false) {
  if (!active()) return;
  paused=true;
  resetInput();
  showDialog('pause','中场歇一下',
    '<p>'+(background?'切回游戏后，点击继续。':'洗地机与检查计时已暂停。')+'</p>'+
    '<div class="dialog-actions"><button class="primary" data-do="resume">继续</button>'+
    '<button class="small" data-do="restart">重开</button><button class="small" data-do="switch">换边</button>'+
    '<button class="small" data-do="help">操作提示</button><button class="small" data-do="home">回到开场</button></div>');
}

function resume() {
  closeDialog();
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
    '<li>两端马桶互通。每 30 秒检查一次，彩砖满 51 格奶蛙得分，先得两分收工。</li></ol>'+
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
  if ((gesture?.kind==='key' || gesture?.kind==='pad') && lastAim!==null) return lastAim;
  if (!gesture) return aimAt(mousePoint)??game.smartAim(game.player,big);
  return game.smartAim(game.player,big);
}

function beginAttack(kind,id,x=0,y=0,node=null) {
  if (!active() || attack || !game.canCharge(game.player)) return false;
  const actor=game.player;
  const current={kind,id,node,x,y,dir:null,point:null,cancel:false,started:false};
  attack=current;
  if (kind==='mouse') updateAttack(x,y);
  ui.action.classList.add('holding');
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
  if (active()) game.actions.push(()=>game.useItem(game.player));
}

function playerInput() {
  let x=stick?.dx??0, y=stick?.dy??0;
  for(const key of held) {
    x+=movements[key][0];
    y+=movements[key][1];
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
  if (!active() || stick) return;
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
    if (touch && node===ui.field && event.clientX<innerWidth*.47) return;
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
  if (event.code==='Tab' && dialog) {
    const controls=[...ui.dialog.querySelectorAll('button:not(:disabled)')];
    const edge=event.shiftKey?controls[0]:controls.at(-1);
    if (document.activeElement===edge) {
      event.preventDefault();
      (event.shiftKey?controls.at(-1):controls[0]).focus();
    }
    return;
  }
  if (event.code==='Escape') {
    if (screen==='game' || dialog) event.preventDefault();
    if (event.repeat) return;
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
  if (event.code==='KeyQ') finishAttack(true);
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
  const ability=g.side===FROG
    ? (actor.ban>g.t ? '禁喷 '+(actor.ban-g.t).toFixed(1)+' 秒'
      : '<i class="fuel '+(actor.gas>=1?'on':'')+'"></i><i class="fuel '+(actor.gas>=2?'on':'')+'"></i>'+
        (actor.gas===2?'满气':(actor.refill-g.t).toFixed(1)+' 秒')+(actor.guard>g.t?' · 护身':''))
    : (actor.cooldown>g.t?'皮搋子 '+(actor.cooldown-g.t).toFixed(1)+' 秒':'皮搋子就绪');
  const onTouch=touchMode.matches;
  const instructions=onTouch?'左摇杆移动 · 右手拖动瞄准':'WASD / 方向键 · 左键或空格出招 · Q 取消 · E 道具';
  const chargeText=cancel?'松手取消':charged?'蓄满 · 松手出强招':charge===1?'气量不足 · 松手出短招':charge>0?'蓄力中':'轻点短招 · 长按蓄力';
  const itemLabel=actor.item==='battery'?'电池':actor.item==='seal'?'止喷贴':'道具';
  const itemHint=actor.item==='battery'
    ? (g.side===FROG?'回复一格气':'洗地机加速')
    : actor.item==='seal' ? (g.side===FROG?'抵挡一次禁喷':'布置止喷贴') : '经过道具架拾取';
  ui['charge-fill'].style.width=(charge*100)+'%';
  ui['charge-meter'].setAttribute('aria-valuenow',Math.round(charge*100));
  ui['charge-meter'].classList.toggle('ready',charged);
  ui['charge-meter'].classList.toggle('cancel',cancel);
  ui['charge-text'].textContent=chargeText;
  ui.joystick.classList.toggle('cancel-target',cancel);
  const note=check && g.t-check.at<1.6;
  const target=g.side===FROG
    ? (g.painted<51?'再喷 '+(51-g.painted)+' 格':'已达标 · 守住 '+(g.painted-50)+' 格')
    : (g.painted>=51?'再洗 '+(g.painted-50)+' 格':'再丢 '+(51-g.painted)+' 格就失分');
  const time=countdown.toFixed(1);
  const state=[time,g.painted,g.score.frog,g.score.otter,ability,instructions,!!note,!!(guideUntil>g.t),actor.item,target].join('|');
  if (state===lastHud) return;
  lastHud=state;
  ui.clock.textContent=time;
  ui.clock.parentElement.classList.toggle('urgent',countdown<=5);
  ui['frog-score'].textContent=g.score.frog;
  ui['otter-score'].textContent=g.score.otter;
  ui.painted.textContent=g.painted;
  ui['paint-meter'].style.width=g.painted+'%';
  ui.target.textContent=target;
  ui.ability.innerHTML=ability;
  ui.instruction.textContent=instructions;
  ui.item.disabled=!actor.item;
  ui.item.textContent=itemLabel;
  ui.item.title=itemHint;
  ui.item.setAttribute('aria-label',itemLabel+' · '+itemHint+' · E');
  ui['quick-guide'].hidden=guideUntil<=g.t;
  ui['check-note'].hidden=!note;
  if (note) {
    ui['check-note'].className='check-note '+check.team;
    ui['check-note'].textContent=check.at+' 秒检查 · '+check.painted+' 格 · '+(check.team===FROG?'奶蛙':'阿拖')+'得分';
  }
}

function animate(timestamp) {
  const delta=clamp((timestamp-frameTime)/1000,0,2.5);
  frameTime=timestamp;
  if (screen==='game') {
    if (active()) {
      backlog+=delta;
      while (backlog>=1/RATE && !game.winner) {
        playerInput();
        game.step();
        if (attack?.started && !game.player.charge) finishAttack(true);
        backlog-=1/RATE;
      }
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
    score:{...game.score},stats:{...game.player.stats},
    created:Date.now()+pinId++,pose:'default'
  };
  openScreen('ending');
  ui['result-kicker'].textContent=result.side===result.winner?'我方获胜':'对方获胜';
  ui['result-title'].textContent=result.winner===FROG?'奶蛙赢了！':'阿拖赢了！';
  ui['result-score'].textContent='奶蛙 '+result.score.frog+' : '+result.score.otter+' 阿拖';
  ui['check-list'].replaceChildren(...result.marks.map(check=>{
    const li=document.createElement('li');
    li.textContent=check.at+' 秒 / '+check.painted+' 格';
    return li;
  }));
  ui['save-note'].textContent='';
  ui.pin.disabled=false;
  ui.pin.textContent='钉到主页';
  renderResult(false);
  resultTimer=setTimeout(()=>renderResult(true),8000);
}

function caption(record) {
  if (record.winner===OTTER) return record.pose==='small'?'只剩两双绿眼睛':'已冲走，又回来了';
  return record.pose==='pose'?'这一张，阿拖抢镜！':'我刚洗的！';
}

function renderResult(done) {
  if (!result || screen!=='ending') return;
  const {width,height}=ui['ending-art'];
  drawEnding(ui['ending-art'].getContext('2d'),width,height,result.winner,result.pose);
  ui.stamp.textContent=caption(result);
  const otter=result.winner===OTTER;
  if (done) {
    ui['gag-actions'].replaceChildren();
    ui['gag-line'].textContent=result.pose==='default'?'默认留影已就绪。':'咔嚓！留影已就绪。';
    return;
  }
  ui['gag-line'].textContent=otter?'阿拖的手已经搭在冲水键上了。':'阿拖还吊着呢。现在抓拍？';
  const choices=otter?[['small','小冲'],['big','大冲']]:[['big','泼彩漆'],['pose','阿拖比耶']];
  choices.push(['skip','跳过']);
  ui['gag-actions'].replaceChildren(...choices.map(([pose,text])=>{
    const button=document.createElement('button');
    button.textContent=text;
    button.addEventListener('click',()=>{
      clearTimeout(resultTimer);
      if (pose!=='skip') result.pose=pose;
      renderResult(true);
    });
    return button;
  }));
}

function photo(record) {
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1280;
  const ctx=canvas.getContext('2d');
  box(ctx,0,0,1080,1280,0,'#fff5d4');
  ctx.fillStyle=ctx.createPattern(view.texture,'repeat');
  ctx.fillRect(0,0,1080,1280);
  box(ctx,38,35,1004,1210,23,'#a5e9cd',INK,8);
  label(ctx,'我刚拖的！',72,90,62,INK,'left');
  label(ctx,'最后一班岗',1009,92,36,INK,'right');
  ctx.save();
  ctx.translate(66,139);
  drawEnding(ctx,948,885,record.winner,record.pose);
  ctx.restore();
  box(ctx,66,139,948,885,10,null,INK,7);
  box(ctx,578,944,426,58,11,'#ae255b',INK,4);
  label(ctx,caption(record),791,975,36,'#fff9e6');
  const name=record.winner===FROG?'奶蛙赢了':'阿拖赢了';
  label(ctx,name+'   奶蛙 '+record.score.frog+' : '+record.score.otter+' 阿拖',74,1069,43,INK,'left');
  label(ctx,record.marks.map(check=>check.at+'秒 '+check.painted+'格').join('   /   '),74,1130,30,INK,'left');
  const personal=record.side===FROG?'我方补彩砖 '+record.stats.paint+' 格 · 大喷 '+record.stats.charged+' 次'
    :'我方打断 '+record.stats.interrupts+' 次 · 电池 '+record.stats.batteries+' 次 · 止喷贴 '+record.stats.seals+' 次';
  label(ctx,personal,74,1184,28,INK,'left');
  return canvas;
}

const SAVED='just-mopped-v02/photo';
function readPin() {
  if (pinnedMemory!==undefined) return pinnedMemory;
  try {
    const stored=JSON.parse(localStorage.getItem(SAVED));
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
    link.download='我刚拖的！留影-'+(record.winner===FROG?'奶蛙':'阿拖')+'.png';
    link.href=photo(record).toDataURL('image/png');
    document.body.append(link);
    link.click();
    link.remove();
    return true;
  } catch { return false; }
}

function gallery() {
  const record=readPin();
  showDialog('gallery','个人主页',
    (record?'<p>这一张留影已钉在本机主页。</p><div id="album-slot"></div>':'<p>相框还是空的。打一局，在结算页把留影钉到这里。</p>')+
    '<div class="dialog-actions"><button class="primary" data-do="close">返回</button>'+
    (record?'<button class="small" data-do="download-pin">下载留影</button><button class="small" data-do="remove-pin">移除留影</button>':'')+'</div>');
  if (record) {
    const canvas=photo(record);
    canvas.className='album-canvas';
    canvas.setAttribute('aria-label','本机留影与战报');
    byId('album-slot').append(canvas);
  }
}

ui.dialog.addEventListener('click',event=>{
  const action=event.target.closest('button')?.dataset.do;
  if (action==='resume') resume();
  if (action==='restart') start(game.side);
  if (action==='switch') start(game.side===FROG?OTTER:FROG);
  if (action==='home') { closeDialog(); openScreen('home'); }
  if (action==='help') showHelp();
  if (action==='close') closeDialog();
  if (action==='remove-pin') {
    writePin(null);
    ui.pin.disabled=false;
    ui.pin.textContent='钉到主页';
    gallery();
  }
  if (action==='download-pin') downloadPhoto(readPin());
});
for(const button of document.querySelectorAll('.start')) button.addEventListener('click',()=>start(button.dataset.side));
for(const button of document.querySelectorAll('.gallery-open')) button.addEventListener('click',gallery);
ui.again.addEventListener('click',()=>start(result.side));
ui['switch-side'].addEventListener('click',()=>start(result.side===FROG?OTTER:FROG));
ui['end-home'].addEventListener('click',()=>openScreen('home'));
ui.download.addEventListener('click',()=>{
  ui['save-note'].textContent=downloadPhoto(result)?'已生成 PNG 留影。':'生成失败，请重新试一次。';
});
ui.pin.addEventListener('click',()=>{
  const saved=writePin({...result});
  ui['save-note'].textContent=saved?'已钉到个人主页。':'本机存储暂不可用，留影保留在当前页面。';
  ui.pin.textContent='已钉到主页';
  ui.pin.disabled=true;
});

requestAnimationFrame(animate);
