const wok={phase:'menu',id:'rings',g:null,timer:0,source:null,added:0,winAt:0,paint:0};
const kt=id=>byId('k-'+id);
function kText(id,txt){const el=kt(id);if(el.textContent!==txt)el.textContent=txt;}
function kitchenState(state){
  stopCheer();
  wok.phase=state;ui.kitchen.dataset.mode=state;
  kt('menu').hidden=state!=='menu';kt('cook').hidden=state==='menu';
  kt('result').hidden=state!=='result';kt('console').hidden=state==='result';
  const rings=state==='result'&&wok.id==='rings';
  kt('laugh').hidden=!rings;
  kt('wok').setAttribute('aria-label',rings?'九转大肠出锅，奶蛙捧着肚子大笑。':state==='result'?'奶蛙捧着肚子，'+RECIPES[wok.id].name+'已经端上桌。':'奶蛙颠锅，松手时把锅里的菜抛起来。');
  kt('pause').hidden=state!=='play';kt('help').hidden=state==='play';
  kText('back',state==='menu'?'‹ 开场':'‹ 菜单');
  ui.kitchen.scrollTop=0;wok.paint=0;
}
function kitchenSound(){
  // Kitchen and date effects share one mute preference.
  const el=kt('sound');el.innerHTML=te('sound').innerHTML;
  el.setAttribute('aria-pressed',String(tea.sound));
  el.title=tea.sound?'关闭厨房和约会音效':'开启厨房和约会音效';
}
function openKitchen(){
  if(friends||!boot.hidden||!ART.kitchen)return;
  closeDialog();resetInput();openScreen('kitchen');kitchenSound();
  if(!kt('cards').children.length){
    for(const id of recipeKeys){
      const r=RECIPES[id],card=document.createElement('button');
      card.dataset.meal=id;card.style.setProperty('--dish-color',r.color);
      card.innerHTML='<canvas width="150" height="103" aria-hidden="true"></canvas><span><strong>'+r.name+'</strong><small></small></span><b></b>';
      wokPlate(card.querySelector('canvas').getContext('2d'),id,75,96,143);
      card.addEventListener('click',()=>{wok.id=id;kitchenMenu();});
      kt('cards').appendChild(card);
    }
  }
  wok.id=packedMeal(profile)||wok.id;kitchenMenu();
}
function kitchenMenu(){
  closeDialog();dropWok(true);wok.g=null;
  kitchenState('menu');
  const box=profile.pantry,id=wok.id,dish=RECIPES[id],carry=packedMeal(profile);
  for(const card of kt('cards').children){
    const key=card.dataset.meal,r=RECIPES[key];
    card.setAttribute('aria-pressed',String(id===key));
    card.querySelector('small').textContent=r.flips.length+' 颠 · '+(box.best[key]?'最佳 '+box.best[key]+' 完美':key==='rings'?'招牌':key==='greens'?'入门':'进阶');
    card.querySelector('b').textContent=key===carry?'已带':'×'+box.stock[key];
  }
  if(kt('image').dataset.dish!==id){
    paintCookPoster(kt('image'),id);
    kt('image').setAttribute('aria-label','奶蛙面无表情地猛火颠锅，'+dish.name+'飞在空中。');
  }
  kText('stock','饭盒 '+dishCount(box)+' 份');
  kText('name',dish.name);
  kText('flips',dish.caption);
  kt('uses').innerHTML='<div><b>喷色</b>'+dish.arena[0]+'</div><div><b>清扫</b>'+dish.arena[1]+'</div>'+
    '<div><b>约会奶蛙</b>'+dish.date[0]+'</div><div><b>小浣熊</b>'+dish.date[1]+'</div>';
  const full=box.stock[id]>=999;
  kt('start').disabled=full;
  kText('start',full?'饭盒已满':'开火做菜');
  kt('pack').disabled=!box.stock[id];
  kText('pack',carry===id?'已选带 · 回开场':box.stock[id]?'带一份回开场':'先做一份');
  kt('unpack').hidden=!carry;
  kText('carry',(carry?'已带「'+RECIPES[carry].name+'」':'选带一份菜')+'，下场喷色、清扫或双人约会开局扣 1 份。'+(profilePersistent?'':'仅在本页保留。'));
}
function returnFromKitchen(){
  dropWok(true);closeDialog();wok.g=null;
  if(/^#kitchen$/i.test(location.hash))try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
  openScreen('home');
}
function boxAndGo(){
  if(!profile.pantry.stock[wok.id])return;
  profile.pantry.packed=wok.id;saveProfile();returnFromKitchen();
}
function stoveStart(){
  if(screen!=='kitchen'||profile.pantry.stock[wok.id]>=999)return;
  closeDialog();teaUnlock();dropWok(true);
  if(wok.id==='rings')warmCheer('rings');
  wok.g=new WokRound(wok.id);wok.added=0;wok.timer=performance.now();wok.winAt=0;
  kitchenState('play');kText('dish',wok.g.recipe.name);
  kt('press').disabled=false;kt('press').setAttribute('aria-pressed','false');
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  cookHUD();renderWok();
}
function cookHUD(){
  const g=wok.g,done=g.done;
  const fresh=g.age<.48&&!g.fire;
  const tag={perfect:'完美！',good:'好锅！',cold:'火小了，再来',burnt:'糊啦，再来'};
  const inZone=g.grade==='good'||g.grade==='perfect';
  const signal=done?'出锅！':fresh?tag[g.just]:!g.fire?'按住升温':inZone?'松手！':g.grade==='cold'?'继续加火':'快松手！';
  kText('count',g.turn+' / '+g.total+' 颠');
  kText('bonus','完美 × '+g.perfect);
  kText('signal',signal);
  kText('guide',done?'准备装盘':g.fire&&inZone?'就是现在！':fresh&&['cold','burnt'].includes(g.just)?'没扣进度，继续颠':'指针进绿区就松手');
  kText('verb',done?'出锅！':g.fire?inZone?'松手颠锅':'加火中…':g.canStart?'按住加火':g.just==='burnt'?'火过了！':'颠锅中');
  kText('prompt',done?'饭盒加菜':g.fire?'对准绿区松手':'松手颠锅 · 空格');
  kt('press').dataset.inzone=String(g.fire&&inZone);
  kt('press').setAttribute('aria-pressed',String(!!g.fire));
  const f=done?g.total-1:fresh&&['perfect','good'].includes(g.just)?g.turn-1:g.turn;
  const target=g.recipe.flips[f],heat=g.fire||fresh?g.heat:0;
  kt('window').style.left=(target-g.recipe.half)+'%';
  kt('window').style.width=(2*g.recipe.half)+'%';
  kt('center').style.width=(100*g.recipe.perfect/g.recipe.half)+'%';
  kt('needle').style.left=heat.toFixed(2)+'%';
  kt('meter').setAttribute('aria-valuenow',String(Math.floor(heat)));
  kt('meter').setAttribute('aria-valuetext',signal);
}
function cookDone(){
  const g=wok.g;
  kitchenState('result');
  if(wok.id==='rings'&&g.done&&g.scored&&!document.hidden)startCheer('rings');
  else teaFx('win');
  kText('summary',g.recipe.name+'　+'+wok.added+' 份');
  kText('performance','完美 '+g.perfect+' / '+g.total+' · 失手 '+g.misses+' 次。'+(g.portions===3?'金牌大厨！':g.portions===2?'全程完美可得三份。':'半数完美可得两份。'));
  kText('prize',profilePersistent?'已装进饭盒。选带后，下一局用道具键或 E。':'本页可用。请导出进度以便保留。');
  kt('again').disabled=profile.pantry.stock[wok.id]>=999;
  kText('bring','带一份回开场');
}
function afterFlip(){
  const g=wok.g;
  if(!g)return;
  teaFx(g.just==='perfect'?'perfect':g.just==='good'?'throw':'caught');
  if(g.done&&!g.scored){
    wok.added=g.serve(profile.pantry);saveProfile();
    wok.winAt=g.time+.78;kt('press').disabled=true;
  }
  cookHUD();
}
function startHeat(source){
  if(screen!=='kitchen'||wok.phase!=='play'||dialog||wok.source!==null)return;
  teaUnlock();runKitchen(performance.now());
  if(!wok.g.start())return;
  wok.source=source;teaFx('away');cookHUD();
}
function dropWok(cancel=false){
  const from=wok.source;
  if(from===null)return;
  wok.source=null;
  if(!cancel)runKitchen(performance.now());
  if(wok.g?.flip(cancel))afterFlip();
  if(typeof from==='number'&&kt('press').hasPointerCapture(from))kt('press').releasePointerCapture(from);
  if(wok.g&&wok.phase==='play')cookHUD();
}
function kitchenPause(ask=false){
  if(screen!=='kitchen'||wok.phase!=='play'||dialog||wok.g.done)return;
  dropWok(true);
  showDialog('wok-hold',ask?'这一锅还没炒完':'灶台已关火',
    '<p>已成功 '+wok.g.turn+' 颠。继续时重新按住加火，回菜单会放弃这锅。</p>'+
    '<div class="dialog-actions"><button class="primary" data-k="resume">继续炒</button>'+
    '<button class="small" data-k="menu">放弃这锅</button></div>');
}
function kitchenHelp(){
  showDialog('wok-help','厨房小抄',
    '<p>按住加火键或空格，指针进绿区时松手颠锅。金色中心算完美。火候不对可以重试，已颠的次数保留。</p>'+
    '<p>出锅得 1 份，半数完美得 2 份，每次都完美且从未失手得 3 份。每道菜最多存 999 份。</p>'+
    '<p>选一份带去喷色、清扫或双人约会。开局就会扣掉，用道具键或 E 发动。单人约会不消耗。饭盒保存在这台设备上。</p>'+
    '<div class="dialog-actions"><button class="primary" data-do="close">记住了</button></div>');
}
function kitchenBack(){
  if(wok.phase==='menu')returnFromKitchen();
  else if(wok.phase==='result')kitchenMenu();
  else kitchenPause(true);
}
function kitchenKey(e){
  if(e.code==='Escape'){
    e.preventDefault();if(e.repeat)return;
    if(dialog){closeDialog();wok.timer=performance.now();}else kitchenBack();
    return;
  }
  if(dialog)return;
  if(e.code==='Space'&&wok.phase==='play'){
    e.preventDefault();if(!e.repeat)startHeat('key');
  }
  if(e.code==='KeyM'&&!e.repeat)kt('sound').click();
}
function runKitchen(now){
  if(screen!=='kitchen'||wok.phase==='menu'||!wok.g||now<wok.timer)return;
  const g=wok.g,dt=clamp((now-wok.timer)/1000,0,.175);wok.timer=now;
  if(!dialog){
    const fire=g.fire;
    g.step(dt);
    if(fire&&!g.fire){afterFlip();dropWok(true);}
    if(wok.phase==='play'){
      if(g.done&&g.time>=wok.winAt)cookDone();
      else cookHUD();
    }
  }
  if(wok.paint&&(dialog||wok.phase==='result'||!g.fire&&!g.flipping)&&now-wok.paint<40)return;
  renderWok();wok.paint=now;
}
byId('open-kitchen').addEventListener('click',openKitchen);
kt('sound').addEventListener('click',()=>{te('sound').click();kitchenSound();syncCheerVoice();});
kt('help').addEventListener('click',kitchenHelp);
kt('back').addEventListener('click',kitchenBack);
kt('pause').addEventListener('click',()=>kitchenPause());
kt('unpack').addEventListener('click',()=>{profile.pantry.packed='';saveProfile();kitchenMenu();});
for(const id of ['pack','bring'])kt(id).addEventListener('click',boxAndGo);
for(const id of ['start','again'])kt(id).addEventListener('click',stoveStart);
kt('pair').addEventListener('click',()=>{
  if(!profile.pantry.stock[wok.id])return;
  boxAndGo();showInvitation('','',true);
});
kt('press').addEventListener('pointerdown',e=>{
  if(e.button!==0||wok.source!==null)return;
  e.preventDefault();startHeat(e.pointerId);
  if(wok.source===e.pointerId)try{kt('press').setPointerCapture(e.pointerId);}catch{}
});
kt('press').addEventListener('lostpointercapture',e=>{if(wok.source===e.pointerId)dropWok(true);});
kt('press').addEventListener('contextmenu',e=>e.preventDefault());
kt('press').addEventListener('click',e=>{
  if(e.detail===0){if(wok.source==='assist')dropWok();else startHeat('assist');}
});
window.addEventListener('pointerup',e=>{if(wok.source===e.pointerId)dropWok();});
window.addEventListener('pointercancel',e=>{if(wok.source===e.pointerId)dropWok(true);});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&wok.source==='key')dropWok();});
window.addEventListener('blur',()=>kitchenPause());
document.addEventListener('visibilitychange',()=>{if(document.hidden)kitchenPause();});
ui.dialog.addEventListener('click',e=>{
  const cmd=e.target.closest('button')?.dataset.k;
  if(cmd==='resume'){closeDialog();wok.timer=performance.now();teaUnlock();}
  else if(cmd==='menu')kitchenMenu();
});
