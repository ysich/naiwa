function fillIcons(root=document) {
  for(const node of root.querySelectorAll('canvas[data-art]')){
    const ctx=node.getContext('2d');
    ctx.clearRect(0,0,node.width,node.height);
    graphic(ctx,node.dataset.art,node.width/2,node.height/2,node.width*.9,-.07);
  }
}
function refreshLobby() {
  refreshTraining();
  const dish=packedMeal(profile);
  byId('k-lunch-note').textContent=dish?'已带 '+RECIPES[dish].short:'没空忧伤。';
  if(boot.hidden)paintDatePoster();
  byId('balance').textContent=profile.rolls;
  byId('medals').textContent=profile.badges.length+'/'+BADGES.length;
  byId('venue-intro').textContent=venueOf(selectedVenue).intro;
  for(const btn of document.querySelectorAll('#map-list [data-map]')){
    const id=btn.dataset.map;
    btn.setAttribute('aria-pressed',id===selectedVenue);
    const done=profile.training.jobs[id]>0;
    btn.querySelector('i').textContent=done?'★':profile.plays[id]?'✓':id===selectedVenue?'●':'';
    btn.setAttribute('aria-label',venueOf(id).name+'，'+venueOf(id).tag+(done?'，已完成挑战':''));
    btn.classList.toggle('job-done',done);
  }
  ui.home.style.setProperty('--stamp-color',venueOf(selectedVenue).color);
}
function selectVenue(id) {
  if(!Object.hasOwn(VENUES,id))return;
  selectedVenue=profile.map=id;
  saveProfile();
  refreshLobby();
}
function makeLobby() {
  const online=location.protocol==='https:'||location.protocol==='http:';
  byId('take-offline').hidden=!online;
  byId('local-release').hidden=online;
  byId('map-list').innerHTML=VENUE_IDS.map((id,index)=>{
    const v=VENUES[id];
    return '<button data-map="'+id+'" style="--paper:'+v.paper+';--tint:'+v.color+'" aria-label="'+v.name+'，'+v.tag+'">'+
      '<canvas width="150" height="150" data-art="'+v.icon+'"></canvas><span class="map-copy"><small>0'+(index+1)+'　'+v.tag+'</small><strong>'+v.name+'</strong></span><i aria-hidden="true"></i></button>';
  }).join('');
  for(const button of document.querySelectorAll('#map-list [data-map]'))button.addEventListener('click',()=>selectVenue(button.dataset.map));
  for(const button of document.querySelectorAll('.closet-open'))button.addEventListener('click',()=>closet(result?.side||FROG));
  for(const button of document.querySelectorAll('.train-open'))button.addEventListener('click',()=>trainingRoom());
  for(const button of document.querySelectorAll('.badge-open'))button.addEventListener('click',badges);
  byId('shuffle').addEventListener('click',()=>{
    const list=VENUE_IDS.filter(id=>id!==selectedVenue);
    selectVenue(list[Math.floor(Math.random()*list.length)]);
  });
  fillIcons(ui.home);fillIcons(byId('field-tools'));fillIcons(byId('field-task'));refreshLobby();
}

function scoreText(mode,m){
  const n=Math.floor(m.at)+' 秒';
  if(mode==='rink')return n+' · '+(m.team===FROG?'黄队':'蓝队')+'进球';
  if(mode==='laundry')return n+' · 出口 '+m.metric+' 格';
  if(mode==='express')return n+' · '+(m.team===FROG?'黄筐':'蓝筐')+' +1';
  if(mode==='beat')return n+' · '+m.metric+' 拍';
  if(mode==='baths')return n+' · 奶蛙 '+m.metric+' 池';
  return n+' · '+m.painted+' 格';
}
function prepareStage(g) {
  const v=venueOf(g.mode),frog=g.side===FROG;
  ui.game.dataset.map=g.mode;
  ui.game.style.setProperty('--venue',v.color);
  ui.game.querySelector('.stage').setAttribute('aria-label',v.name+'竞技场');
  ui.field.setAttribute('aria-label',v.name+'，'+v.guide);
  byId('field-tools').hidden=!g.route;
  byId('skates').hidden=g.mode!=='rink';
  ui.action.textContent='出招';
  ui.game.classList.remove('dance-time');
  byId('field-task').classList.remove('job-won');
  byId('job-progress').textContent='本场挑战 · 已完成 '+jobCount(profile)+' / 6 图';
  byId('job-name').textContent=TRAIN_JOBS[g.mode][teamNumber(g.side)];
  byId('job-reward').textContent=levelOf(profile.training)===LEVEL_GATES.length?'★':' +2 经验';
  byId('timer-title').textContent=['express','rink'].includes(g.mode)?'剩余时间':'下次检查';
  byId('bulletin').hidden=!g.route;
  byId('power').hidden=!g.route;
  ui['quick-guide'].querySelector('p').textContent=v.tips[teamNumber(g.side)]+' 轻点出招，按住蓄力。';
  byId('power').title=(frog?'彩虹喷泉':'龙卷拖把')+' · R';
  ui.game.querySelector('.team-frog').style.background=SKINS[g.wearing.frog].accent;
  ui.game.querySelector('.team-otter').style.background=SKINS[g.wearing.otter].accent;
}
function objectiveHUD(g,classicTarget) {
  const f=g.side===FROG;
  if(g.mode==='rink'){
    const aim=f?'右侧蓝门':'左侧黄门';
    const target=g.puck.ready>g.t?'开球倒计时 '+(g.puck.ready-g.t).toFixed(1):
      stickReady(g,g.player)?'点出招射向'+aim:'沿冰面滑向球 · '+aim;
    return {value:g.score[g.side],suffix:' / 3 进球',max:3,goal:3,target};
  }
  if(g.mode==='laundry'){
    const n=g.count(laundryTarget(g)),need=LAUNDRY_GOAL-n;
    return {value:n,suffix:' / 12 待转出',max:12,goal:LAUNDRY_GOAL,target:need>0?(f?'再喷 '+need+' 格':'阿拖占优'):(f?'守住虚线区':'再洗 '+(1-need)+' 格')};
  }
  if(g.mode==='baths'){
    const n=g.bathCount,me=f?n:3-n;
    return {value:me,suffix:' / 3 我方汤池',max:3,goal:2,
      target:me>=2?'守住两池':'再抢 '+(2-me)+' 池'};
  }
  if(g.mode==='beat'){
    const n=g.roundBeats,currently=g.count(g.spot());
    const need=13-n;
    return {value:n,suffix:f?' / 13 拍':' / 13 对方拍数',max:13,goal:13,
      target:'灯下 '+currently+' 格 · '+(need>0?(f?'还差 ':'再丢 ')+need+' 拍':'奶蛙达标')};
  }
  if(g.mode==='express'){
    const holder=g.rollActor;
    const basket=f?'左边黄筐':'右边蓝筐';
    const target=holder===g.player?'送去'+basket:holder?.team===g.side?'护送'+holder.name+'！':
      holder?(f?'喷中':'拦住')+holder.name+'，抢回来！':g.parcel.ready>g.t?'离到货 '+(g.parcel.ready-g.t).toFixed(1)+' 秒':'抢卷纸，送回'+basket;
    return {value:g.score[g.side],suffix:' / 3 卷',max:3,goal:3,target};
  }
  return {value:g.painted,suffix:' / 100 彩砖',max:100,goal:51,target:classicTarget};
}
function moreHelp(g) {
  if(!g.route)return '';
  return '<li>F 或特训键使用「'+techniqueName(g.player)+'」。'+MOVES[g.player.technique].explain+(g.mode==='rink'?' 按 C 或点冰鞋随时穿脱。':'')+'</li>'+
    '<li>蓄满 0.8 秒后，趁绿条亮起时松手，回气或冷却更快。阿拖挥动皮搋子也会洗地。</li>'+
    '<li>按 R 或点绝招。'+(g.side===FROG?'彩虹喷泉会跟着你喷三次，注意躲开拦截。':'龙卷拖把连续洗三片地，靠近奶蛙能打断。')+'</li>'+
    '<li>右上角的弹簧鞋朝前冲刺，能解除禁喷。左下的翻色桶在前方泼出 3×3 格，地面预警时能躲开。走近自动拿，按 E 或道具键使用。</li>'+
    '<li>每场有突发事件。看上方预告，躲水管，抢泡泡和星星！</li>';
}
function updateNightHUD(g) {
  const a=g.player,power=byId('power'),n=Math.floor(a.power);
  const available=g.canPower(a);
  power.disabled=!available;
  power.style.setProperty('--charge',n+'%');
  power.classList.toggle('loaded',n===100);
  byId('power-count').textContent=n===100?(touchMode.matches?'放！':'R'):n+'%';
  power.setAttribute('aria-label',(g.side===FROG?'彩虹喷泉':'龙卷拖把')+'，绝招 '+n+'%');
  updateTools(g);
  const message=g.episode;
  byId('bulletin').dataset.kind=message?(message.started?'live':'warning'):'normal';
  let topic=venueOf(g.mode).tag;
  let body=venueOf(g.mode).tips[teamNumber(g.side)];
  if(message){
    const data=SURPRISE[message.id];
    const seconds=Math.ceil((message.started?message.until:message.start)-g.t);
    topic=data[0]+' '+seconds;
    body=data[message.started?2:1];
  } else if(g.mode==='baths') {
    body='每池 5 格 · 占两池得分';
  } else if(g.mode==='beat'){
    body='灯下 8 格得 1 拍 · 攒满 13 拍';
  } else if(g.mode==='express'){
    body='先送 3 卷 · 命中对方能打落卷纸';
  }
  if(!message&&n===100&&Math.floor(g.t)%6<2){
    topic='绝招就绪';body=(g.side===FROG?'彩虹喷泉':'龙卷拖把')+' · '+(touchMode.matches?'点绝招，跟着你移动！':'按 R 连续发动三次');
  }
  const feature=fieldTip(g,message);
  if(feature){
    [topic,body]=feature;
    byId('bulletin').dataset.kind=feature[2]||'normal';
  }
  byId('arena-name').textContent=topic;
  byId('live-goal').textContent=body;
}

function closet(team,preview=profile.wearing[team],notice='') {
  const s=SKINS[preview];
  const owned=profile.owned.includes(preview);
  const worn=profile.wearing[team]===preview;
  const need=Math.max(0,(s.cost||0)-profile.rolls);
  const locked=s.challenge&&!owned;
  const progress=jobCount(profile);
  const fromResult=screen==='ending';
  const choices=Object.entries(SKINS).filter(([,data])=>data.team===team).map(([id,data])=>
    '<button data-do="try" data-skin="'+id+'" aria-pressed="'+(preview===id)+'" class="swatch" style="--swatch:'+data.ink+'">'+
    '<i></i><span>'+data.name+'</span><small>'+(id===profile.wearing[team]?'穿着中':profile.owned.includes(id)?'已收集':data.challenge?progress+'/3 图':data.cost+' 章')+'</small></button>').join('');
  const info=locked?'还差 '+(s.challenge-progress)+' 张图':worn?'穿着中':owned?'穿上这套':need?'还差 '+need+' 枚章':'花 3 枚章换装';
  showDialog('closet','夜班衣柜',
    '<div class="slim-bar"><div class="choice-pair"><button data-do="wear-frog" aria-pressed="'+(team===FROG)+'">奶蛙</button>'+
    '<button data-do="wear-otter" aria-pressed="'+(team===OTTER)+'">阿拖</button></div><b>卷纸章 × '+profile.rolls+'</b></div>'+
    '<div class="try-grid"><button class="fitting" data-do="poke" data-skin="'+preview+'" style="--paper:'+s.accent+'" aria-label="戳一下，预览动作"><canvas id="try-model" width="330" height="320"></canvas><span>戳一下试试</span></button>'+
    '<div class="swatches">'+choices+'</div></div>'+
    '<p class="closet-rule">'+(notice||(s.challenge?(locked?'完成任意 3 张不同地图的星星挑战，同时解锁「蜜桃流星」和「极光冰沙」。':'三场特训纪念款！走起来会有星星跟着你。'):'3 枚卷纸章换一套配色。完成 3 张图的挑战，双方各得一套限定配色。'))+'</p>'+
    '<div class="dialog-actions"><button class="primary" data-do="wear" data-skin="'+preview+'" '+(worn||locked||(!owned&&need)?'disabled':'')+'>'+info+'</button>'+
    '<button class="small" data-do="close">'+(fromResult?'回到结算':'返回')+'</button></div>');
  drawModel(preview,false);
}

function drawModel(id,poke) {
  const c=byId('try-model');
  if(!c)return;
  const s=SKINS[id],ctx=c.getContext('2d'),frog=s.team===FROG;
  ctx.clearRect(0,0,c.width,c.height);
  ctx.save();
  for(let i=0;i<13;i++)spark(ctx,15+(i*307)%306,40+(i*79)%215,6+(i%3)*4,'#fffbe2',4,i,.5);
  shade(ctx,169,283,129,23);
  const frame=poke?(frog?7:2):0;
  if(poke)for(let i=0;i<10;i++)splat(ctx,10+(i*719)%320,26+(i*49)%235,8+(i%3)*4,s.ink,2,i);
  sprite(ctx,s.team,frame,165,285,frog?.645:.61,frog?1:-1,0,1,id);
  if(s.challenge)for(let i=0;i<5;i++)spark(ctx,35+61*i,64+(i*127)%195,13+i%3*3,'#fff186',5,i,2);
  if(poke){
    box(ctx,25,9,126,41,10,'#fffdf0',INK,4);
    label(ctx,frog?'噗哈哈！':'别踩！',88,30,26);
  }
  ctx.restore();
}
let pokeTimer=0;
function badges(){
  const choosing=screen==='ending'&&!!result;
  const active=choosing?result.badge:profile.equipped;
  const tip=choosing?'选中一枚，贴到这局的照片上。':'选中一枚，之后每局都贴在照片上。';
  showDialog('badges','战绩贴纸',
    '<div class="slim-bar"><span>'+tip+'</span><b>'+profile.badges.length+' / '+BADGES.length+'</b></div>'+
    '<div class="sticker-grid">'+BADGES.map(([id,name,rule])=>{
      const won=profile.badges.includes(id);
      return '<button data-do="badge" data-badge="'+id+'" aria-pressed="'+(active===id)+'" '+(won?'':'disabled')+'><canvas width="120" height="120"></canvas><strong>'+name+'</strong><small>'+(won?(active===id?'已贴上':'已收集'):rule)+'</small></button>';
    }).join('')+'</div>'+
    '<div class="dialog-actions"><button class="primary" data-do="close">返回</button><button class="small" data-do="badge" data-badge="">取下贴纸</button></div>');
  for(const node of ui.dialog.querySelectorAll('[data-badge] canvas')){
    badgeArt(node.getContext('2d'),node.parentNode.dataset.badge,60,57,50,-.1);
  }
}
let albumCache;
function getAlbum(){
  if(albumCache)return albumCache;
  let list=[];
  try{list=JSON.parse(localStorage.getItem(ALBUM_KEY));}catch{}
  albumCache=Array.isArray(list)?list.filter(r=>r&&(r.dateCard===1?isTeaPhoto(r):[FROG,OTTER].includes(r.winner)&&Array.isArray(r.marks)&&r.stats&&r.score)).slice(0,6):[];
  if(!albumCache.length&&readPin())albumCache=[readPin()];
  return albumCache;
}
function storeAlbum(list){
  albumCache=list;
  const saved=writePin(list[0]||null);
  try{localStorage.setItem(ALBUM_KEY,JSON.stringify(list));return saved;}catch{return false;}
}
function pinPhoto(record) {
  const unique=getAlbum().filter(p=>p.created!==record.created);
  const shot=record.sequence?.[record.take];
  const copy={...record,sequence:shot?[shot]:[],take:shot?0:-1};
  return storeAlbum([copy,...unique].slice(0,6));
}
function gallery(index=0) {
  const list=getAlbum();
  if(!Number.isInteger(index))index=0;
  const current=clamp(index,0,Math.max(0,list.length-1)),record=list[current];
  showDialog('gallery','个人主页',
    '<div class="stats-strip"><span><b>'+profile.matches+'</b> 对战</span><span><b>'+profile.wins+'</b> 胜</span><span><b>'+profile.rolls+'</b> 卷纸章</span><span><b>'+profile.badges.length+'</b> 贴纸</span></div>'+
    (profile.date.plays?'<div class="tea-profile">约会 '+profile.date.plays+' 次　成功 '+profile.date.wins+' 次'+(profile.date.longest?'　加餐纪录 '+(profile.date.longest/10).toFixed(1)+' 秒':'')+'</div>':'')+
    (record?'<div id="album-slot"></div><div class="photo-flip"><button class="small" data-do="photo-prev" '+(current===0?'disabled':'')+'>上一张</button>'+
      '<span>'+(current+1)+' / '+list.length+(current===0?' · 置顶':'')+'</span><button class="small" data-do="photo-next" '+(current+1===list.length?'disabled':'')+'>下一张</button></div>':
      '<p class="empty-photos">相框还是空的。打一局，把最想笑的那一刻钉在这里。</p>')+
    '<p class="save-foot">本机保留最近 6 张留影。'+(profilePersistent?'':'浏览器限制存储，关闭页面后可能丢失。')+'</p>'+
    (screen==='home'?'<button id="transfer-link" data-do="progress">Lv.'+levelOf(profile.training)+' · '+LEVEL_TITLES[levelOf(profile.training)-1]+'<span>导出 / 导入进度　›</span></button>':'')+
    '<div class="dialog-actions"><button class="primary" data-do="close">返回</button>'+
    (record?'<button class="small" data-do="download-pin">下载留影</button><button class="small" data-do="remove-pin">移除留影</button>':'')+'</div>');
  ui.dialog.dataset.photo=String(current);
  if(record){
    const canvas=photo(record);
    canvas.className='album-canvas';
    canvas.setAttribute('aria-label','本机留影与战报');
    byId('album-slot').append(canvas);
  }
}
function enablePin(){
  ui.pin.disabled=false;
  ui.pin.textContent='钉到主页';
  ui['save-note'].textContent='';
}
function handleLobby(event,action){
  if(!action)return;
  const btn=event.target.closest('button');
  const id=btn?.dataset.skin;
  const index=Number(ui.dialog.dataset.photo)||0;
  if(action==='wear-frog')closet(FROG);
  if(action==='wear-otter')closet(OTTER);
  if(action==='try')closet(SKINS[id].team,id);
  if(action==='poke'){
    clearTimeout(pokeTimer);
    drawModel(id,true);
    pokeTimer=setTimeout(()=>{if(byId('try-model')?.parentNode.dataset.skin===id)drawModel(id,false);},750);
  }
  if(action==='wear'&&chooseSkin(id)){
    refreshLobby();
    if(screen==='ending')updatePay();
    closet(SKINS[id].team,id,profilePersistent?'换好了！下一局穿「'+SKINS[id].name+'」出场。':'换好了。本机暂时无法保存，请保持此页面开启。');
  }
  if(action==='badge'){
    const badge=btn.dataset.badge;
    if(badge&&!profile.badges.includes(badge))return;
    if(screen==='ending'&&result) {
      result.badge=badge;result.choseBadge=true;enablePin();renderResult();closeDialog();
    } else {
      profile.equipped=badge;saveProfile();badges();
    }
  }
  if(action==='photo-prev') gallery(index-1);
  if(action==='photo-next') gallery(index+1);
  if(action==='remove-pin'){
    const list=getAlbum();
    if(result?.created===list[index]?.created)enablePin();
    storeAlbum(list.filter((_,i)=>i!==index));
    gallery(Math.min(index,list.length-2));
  }
  if(action==='download-pin'&&getAlbum()[index])downloadPhoto(getAlbum()[index]);
}

makeLobby();
