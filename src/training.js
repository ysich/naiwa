const audioTrack=byId('disco-audio');
let soundOn=true;
try{soundOn=localStorage.getItem('just-mopped-v04/sound')!=='off';}catch{}
let musicReady=false;
audioTrack.volume=.63;
function soundText(){return '对战音效 '+(soundOn?'开':'关');}
function showSound(){
  for(const node of document.querySelectorAll('.sound-toggle')){
    if(node.id==='home-audio'){
      node.innerHTML=soundGlyph(soundOn)+'<span>'+soundText()+'</span>';node.title=soundText()+'（M）';
    }else node.textContent=soundText();
    node.setAttribute('aria-pressed',String(soundOn));
  }
}
function warmSound(){
  warmCheer('battle');
  if(!soundOn||musicReady)return;
  // Unlock this single embedded recording on a user gesture. No oscillator or external source.
  audioTrack.muted=true;
  const token=audioTrack.play();
  token?.then(()=>{
    musicReady=true;
    if(!game?.dance?.played){audioTrack.pause();audioTrack.currentTime=0;}
    audioTrack.muted=false;
  }).catch(()=>{audioTrack.muted=false;});
}
function playDisco(dance){
  if(!soundOn||dance.played||dance.clock<.5||dance.clock>2.24)return;
  dance.played=true;
  audioTrack.muted=false;
  audioTrack.currentTime=Math.max(0,dance.clock-.5);
  audioTrack.play().catch(()=>{musicReady=false;});
}
function stopDisco(){
  audioTrack.pause();
  if(game?.dance)game.dance.played=false;
}
function soundKey(){
  soundOn=!soundOn;
  try{localStorage.setItem('just-mopped-v04/sound',soundOn?'on':'off');}catch{}
  if(!soundOn)stopDisco();else warmSound();
  showSound();updateReelSound();
  if(screen==='ending')syncCheerVoice();
}
byId('home-audio').addEventListener('click',soundKey);
showSound();
function readSkates(){
  try{return localStorage.getItem(FIELD_SKATE)==='on';}catch{return false;}
}
function skateKey(){
  if(!active()||game.mode!=='rink')return;
  if(game.online){friends.round.command(NET.boots);return;}
  game.actions.push(()=>{
    const a=game.player;
    if(!toggleSkates(game,a))return;
    try{localStorage.setItem(FIELD_SKATE,a.skates?'on':'off');}catch{}
    lastHud='';
  });
}
function skillKey(){
  if(!active()||!game.route||game.dance||game.turning)return;
  if(game.online){friends.round.command(NET.skill,aimAt(mousePoint)??-1);return;}
  game.actions.push(()=>{
    const a=game.player;
    if(a.technique==='dash'&&!a.charge){
      const aim=aimAt(mousePoint);
      if(aim!==null)game.aim(a,aim);
    }
    performTechnique(game,a);lastHud='';
  });
}
byId('tech').addEventListener('click',skillKey);
byId('skates').addEventListener('click',skateKey);
function updateTools(g){
  const a=g.player,onTouch=touchMode.matches;
  const tech=byId('tech'),shoe=byId('skates');
  const blocked=!!g.dance||!!g.turning;
  const wait=a.techReady-g.t;
  const name=a.diving?'现身':techniqueName(a);
  const reason=techniqueStop(g,a);
  byId('tech-name').textContent=name;
  byId('tech-count').textContent=a.queueDive?'落地潜':a.diving?(a.skillEnd-g.t).toFixed(1)+'s':
    wait>0?Math.ceil(wait)+' 秒':(onTouch?'':'F · ')+'Lv.'+a.grade;
  tech.disabled=blocked||wait>0&&!a.diving;
  tech.dataset.move=a.technique;
  tech.setAttribute('aria-label',name+'，特训技能 F，'+(reason||'已就绪'));
  tech.title=name+' · F　'+(reason||MOVES[a.technique].explain);
  tech.classList.toggle('submerged',a.diving);
  tech.classList.toggle('need-ink',!!reason&&!tech.disabled);
  if(g.puck){
    shoe.disabled=!!a.warp||a.diving;
    shoe.setAttribute('aria-pressed',String(a.skates));
    shoe.querySelector('small').textContent=(onTouch?'':'C ')+(a.skates?'脱冰鞋':'穿冰鞋');
    shoe.title=a.skates?'C · 脱下冰鞋，滑得更远':'C · 穿上冰鞋，加快转向和刹车';
  }
  const action=g.dance?'踩拍':g.puck&&stickReady(g,a)?'射门':'出招';
  ui.action.textContent=action;
  ui.action.setAttribute('aria-label',action+'，轻点或按住');
  ui.game.classList.toggle('dance-time',!!g.dance);
}
function fieldTip(g,ev){
  const a=g.player,mode=g.mode;
  if(g.dance)return ['全员摇摆','跟灯点出招　'+g.dance.taps.length+' / 4　·　计时暂停','live'];
  if(g.turning)return ['转筒中','跟地砖一起转！','live'];
  if(a.diving)return [techniqueName(a),a.team===FROG?'留在彩砖上 · 再按一次现身':'留在净砖上 · 再按一次现身','live'];
  if(mode==='beat'&&nextDance(g)-g.t<=1.75)return ['摇摆倒计时 '+Math.ceil(nextDance(g)-g.t),'全员停手，准备跟灯踩拍','warning'];
  if(mode==='baths'){
    const v=ventInfo(g);
    if(v.next-g.t<=2.4)return ['喷泉 '+Math.ceil(v.next-g.t),'甲乙丙'[v.pool]+'池起飞 → '+'甲乙丙'[v.to]+'池 · 搭乘加能量','warning'];
  }
  if(mode==='laundry'){
    const t=6-g.t%6;
    if(t<2)return ['滚筒 '+Math.ceil(t),'顺时针转 90° · 守住虚线区','warning'];
    if(!ev)return ['转转洗','每 12 秒出口查 7 格 · 先得 3 分'];
  }
  if(mode==='rink'){
    if(g.puck.ready>g.t)return ['先入 3 球',a.team===FROG?'右边蓝门！近球出招射门':'左边黄门！近球出招射门'];
    if(!ev&&a.skates)return ['冰鞋已穿','急转快停 · 近球点按或蓄力射门'];
    if(!ev)return ['冰面惯性',(touchMode.matches?'点冰鞋':'按 C')+'换鞋 · 近球点按射门'];
  }
  if(mode==='express'&&!ev&&g.t%8>=5)return ['传送带 '+Math.ceil(8-g.t%8),'即将换向 · 顺着箭头跑得更快','warning'];
  return null;
}
function xpState(b){
  const lv=levelOf(b),next=LEVEL_GATES[lv],base=LEVEL_GATES[lv-1],earned=b.xp-base;
  return {lv,base,next,percent:next?100*earned/(next-base):100,
    summary:next?earned+' / '+(next-base)+' 经验':'已满级'};
}
function refreshTraining(){
  const book=profile.training,{lv,next,percent,summary}=xpState(book);
  byId('level-tag').textContent='Lv.'+lv;
  byId('shift-name').textContent=LEVEL_TITLES[lv-1]+'　'+summary;
  byId('bank').textContent=pointsIn(book)?'可用 '+pointsIn(book)+' 点':'布丁 × '+book.puddings;
  byId('xp-lobby').style.width=percent+'%';
  const count=jobCount(profile),done=book.jobs[selectedVenue]>0;
  const job=selectedVenue==='classic'?'蓄喷或强拦一次':TRAIN_JOBS[selectedVenue][0];
  byId('map-job').textContent=(done?'已达成':'挑战')+' · '+job+(next?' +2 经验':'')+'　'+(count<3?'限定配色 '+count+'/3':'毕业贴纸 '+count+'/6');
  document.querySelector('#home .train-open').classList.toggle('can-train',pointsIn(book)>0);
}
let selectedMove='dive',modelSide=FROG,modelAnimation=0;
function trainingRoom(id=profile.training.active,side=screen==='ending'&&result?result.side:FROG,notice='',action='idle'){
  if(!Object.hasOwn(MOVES,id))return;
  selectedMove=id;modelSide=side;
  const b=profile.training,{lv,next,percent,summary}=xpState(b);
  const available=pointsIn(b),grade=b.grades[id],move=MOVES[id],has=grade>0,active=b.active===id;
  const slots=Object.entries(MOVES).map(([key,m])=>
    '<button data-do="see-move" data-move="'+key+'" aria-pressed="'+(key===id)+'" style="--tag:'+m.color+'">'+
      '<canvas width="96" height="96" data-art="'+m.icon+'"></canvas><span><strong>'+m.name+'</strong><small>'+
        (b.active===key?'上场中':b.grades[key]?'已学会':'未学习')+'</small></span>'+
      '<i aria-label="'+b.grades[key]+' 级">'+'●'.repeat(b.grades[key])+'○'.repeat(3-b.grades[key])+'</i></button>').join('');
  const canFeed=b.puddings>0&&!!next;
  const labelText=grade===3?'已经满阶':available?((has?'升至 '+(grade+1)+' 阶':'学习招式')+' · 1 点'):'升级得技能点';
  const effect=move.sizes.map((size,i)=>'<b class="'+(grade===i+1?'current':'')+'">'+size+move.unit+'</b>').join(' → ');
  const hint=!profilePersistent?'本次变化只保存在当前页面。':notice||(available?'有技能点可用。学习或升级会自动装备。':'每局得经验和布丁。升一级得 1 点，两个阵营共用。');
  showDialog('training','夜班训练馆',
    '<div class="club-rank"><b>Lv.'+lv+'　'+LEVEL_TITLES[lv-1]+'</b><span class="xp-rail"><i style="width:'+percent+'%"></i></span><span>'+summary+'</span><strong>技能点 '+available+'</strong></div>'+
    '<div class="club-grid"><div class="puppet">'+
      '<div class="choice-pair"><button data-do="model-frog" aria-pressed="'+(side===FROG)+'">奶蛙</button><button data-do="model-otter" aria-pressed="'+(side===OTTER)+'">阿拖</button></div>'+
      '<button data-do="try-move" id="tech-stage" style="--tint:'+move.color+'"><canvas id="skill-demo" width="396" height="280"></canvas><small>点我试招</small></button>'+
      '<button data-do="snack" id="snack" '+(canFeed?'':'disabled')+'><canvas width="72" height="72" data-art="pudding"></canvas>'+
        (next?'喂布丁 × '+b.puddings+'　+4 经验':'已满级')+'</button></div>'+
      '<div class="move-list">'+slots+'</div></div>'+
    '<div class="move-info"><strong>'+move.names[teamNumber(side)]+'　'+(grade?'第 '+grade+' 阶':'可预览')+'</strong><span>F / 技能键 · 冷却 '+move.recovery+' 秒</span>'+
    '<p>'+move.explain+'</p><span>'+move.stat+'　'+effect+'</span></div>'+
    '<p id="coach" role="status">'+hint+'</p>'+
    '<div class="dialog-actions"><button class="primary" data-do="upgrade" '+(grade>=3||!available?'disabled':'')+'>'+labelText+'</button>'+
    '<button class="small" data-do="equip" '+(!has||active?'disabled':'')+'>'+(active?'已装备':'装备')+'</button>'+
    '<button class="small" data-do="reset-tech" '+(lv-available===1?'disabled':'')+'>重分配</button>'+
    '<button class="small" data-do="close">返回</button></div>');
  fillIcons(ui.dialog);
  playModel(action);
}
function playModel(action){
  const cv=byId('skill-demo');
  if(!cv)return;
  const ctx=cv.getContext('2d'),id=selectedMove,side=modelSide;
  const start=performance.now();
  cancelAnimationFrame(modelAnimation);
  function frame(now){
    if(!cv.isConnected||dialog!=='training')return;
    const dt=(now-start)/1000,t=Math.min(1,dt/1.55);
    const frog=side===FROG,skin=profile.wearing[side],c=SKINS[skin].ink;
    const demo=action==='try'&&t<1,feeding=action==='feed'&&t<1;
    const dive=demo&&id==='dive'&&t>.12&&t<.8;
    const x=dive?198-108*Math.sin(t*6.28):demo&&id==='dash'?198+125*Math.sin(t*6.28):198;
    const y=244+(demo?-27*Math.sin(Math.PI*t):Math.sin(dt*4)*3);
    const flip=frog?1:-1;
    ctx.clearRect(0,0,396,280);
    for(let i=0;i<7;i++)spark(ctx,22+i*59,58+(i*53)%155,9+3*Math.sin(dt*3+i),'#fffdf3',4,dt*.32,1.7);
    shade(ctx,x,247,104,18);
    if(demo&&id==='dash'){
      for(let i=0;i<9;i++)splat(ctx,25+i*44,230+Math.sin(i)*8,28,c,2,i);
    }
    if(demo&&id==='ward'){
      oval(ctx,x,y-98,122,115,c+'60',INK,7);
      oval(ctx,x,y-98,116,109,null,'#fffcda',6);
      oval(ctx,x-50,y-176,19,8,'#fffcda');
    }
    if(dive){
      oval(ctx,x,220,83,27,c,INK,5);
      oval(ctx,x,217,59,17,null,'#fff',3);
      for(let i=0;i<5;i++)oval(ctx,x-64+i*22,198-((i*16+dt*90)%64),7,7,'#ffffffba',INK,2);
      oval(ctx,x,193,25,26,c,INK,4);oval(ctx,x+6,186,12,14,'#86dc68',INK,2);oval(ctx,x+7,184,6,7,INK);
    }else{
      const pose=feeding&&t>.36?(frog?7:3):demo?(frog?5:2):0;
      sprite(ctx,side,pose,x,y,frog?.54:.52,flip,Math.sin(dt*4)*.028,1,skin);
    }
    if(feeding){
      if(t<.48)graphic(ctx,'pudding',350-242*t,16+155*t,76,-.27+t);
      else{
        for(let i=0;i<5;i++)graphic(ctx,'heart',76+i*60,90-97*(t-.5)+30*Math.sin(i*4),36,Math.sin(i)*.18);
        label(ctx,'+4 经验',198,43,29);
      }
    }
    modelAnimation=requestAnimationFrame(frame);
  }
  frame(start);
}
function handleTraining(event,action){
  const button=event.target.closest('button');
  if(action==='audio'){soundKey();return;}
  if(dialog!=='training')return;
  const book=profile.training;
  const refresh=(notes,motion='idle')=>{
    refreshTraining();if(screen==='ending')updatePay();
    trainingRoom(selectedMove,modelSide,notes,motion);
  };
  if(action==='model-frog'||action==='model-otter')trainingRoom(selectedMove,action==='model-frog'?FROG:OTTER);
  if(action==='see-move')trainingRoom(button.dataset.move,modelSide,'','try');
  if(action==='try-move')playModel('try');
  if(action==='snack'){
    const lv=levelOf(book);
    if(feed())refresh(levelOf(book)>lv?'升级啦！现在有 '+pointsIn(book)+' 点可用。':'好吃！默契经验 +4。','feed');
  }
  if(action==='upgrade'&&develop(selectedMove)){
    refresh('学会了！下局用 F 或点「'+MOVES[selectedMove].names[teamNumber(modelSide)]+'」。','try');
  }
  if(action==='equip'&&equip(selectedMove))refresh('装备好了，下局生效。','try');
  if(action==='reset-tech'){
    button.dataset.do='confirm-reset';button.textContent='确认返还？';
    byId('coach').textContent='保留潜行一阶，返还其他全部点数，等级和布丁不变。';
  }else if(action==='confirm-reset'){
    book.grades={dive:1,dash:0,ward:0};book.active='dive';selectedMove='dive';
    saveProfile();refresh('技能点已返还，可以重新选择。');
  }
}

function updateChallenge(g,done){
  const a=g.player,frog=g.side===FROG;
  const task=byId('field-task');
  if(done&&!task.classList.contains('job-won')){
    task.classList.add('job-won');
    byId('job-progress').textContent='完成挑战，打完本局领取';
    byId('job-reward').textContent='✓ 达成';
    if(!g.dance&&!g.turning)g.emit('挑战达成！',a.x,a.y,'mint');
  }
  if(!task.parentElement.classList.contains('room-for-tips'))return;
  const blocked=g.dance||g.turning;
  let title=g.route?techniqueName(a):'经典场';
  let tip='经过道具架拾取道具 · 两端马桶互通';
  if(g.route){
    if(a.technique==='dash')tip='朝面向方向冲刺，沿路'+(frog?'喷色，还能解禁喷':'清扫地砖');
    if(a.technique==='ward')tip='靠近队友放盾，两人都能挡一次攻击';
    if(a.technique==='dive')tip=frog?'先喷色，再点屎遁钻进附近的彩砖':'点水遁潜入净砖，抄近路去拦截';
    if(a.diving)tip='沿'+(frog?'彩砖':'净砖')+'加速潜行，点「现身」或出招';
    if(g.rollActor===a&&a.technique==='dive')tip='抱卷纸不能潜行，先送回自家筐';
  }
  if(blocked){
    title=g.dance?'踩拍':'滚筒';
    tip=g.dance?'跟灯点画面 · 四拍全中加 20 绝招能量':'人和地砖一起转，转完再动手！';
  }
  byId('move-title').textContent=title;
  byId('move-tip').textContent=tip;
}
