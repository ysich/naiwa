// The date reuses the encrypted friend room. No network is opened by viewing an invite.
const teaSkin=()=>tea.match?.config.seats[MILK_SEAT].gear[0]||profile.wearing.frog;
const milkCanPlay=()=>tea.match?.seat===MILK_SEAT&&tea.match.canAct;
const chefPlaying=()=>tea.match?.seat===CHEF_SEAT;
function duetPoster(c){
  const ctx=c.getContext('2d');
  ctx.save();
  ctx.fillStyle='#ffe584';ctx.fillRect(0,0,800,228);
  ctx.fillStyle='#ffafba';ctx.beginPath();ctx.moveTo(443,0);ctx.lineTo(359,228);ctx.lineTo(800,228);ctx.lineTo(800,0);ctx.fill();
  for(let i=0;i<32;i++)for(let j=0;j<10;j++)oval(ctx,8+i*26,8+j*26,4,4,'#ffffff6d');
  teaStroke(ctx,INK,6,443,0,359,228);
  for(const [x,y,r] of [[59,58,26],[308,183,20],[506,43,22],[742,152,27]])spark(ctx,x,y,r,'#fffef5',4,.18,3);
  shade(ctx,177,206,94,13);shade(ctx,623,209,100,12);
  sprite(ctx,FROG,0,177,219,.548,1,-.06,1,profile.wearing.frog);
  teaCast(ctx,4,622,215,202,-1,.12);
  teaFood(ctx,3,322,72,98,-.39);
  ctx.translate(405,132);ctx.rotate(-.12);
  box(ctx,-76,-42,152,89,19,INK,INK,6);
  box(ctx,-76,-51,152,89,19,'#fffef0',INK,6);
  label(ctx,'1v1',0,-8,53);
  ctx.restore();
}
function duetInvite(code,note){
  const invited=!!code;
  const carry=packedMeal(profile);
  showDialog('party-entry',invited?'朋友约你来对战！':'双人约会',
    partyClose+'<canvas id="duet-banner" width="800" height="228" aria-hidden="true"></canvas>'+
    '<p class="invite-caption">奶蛙要撑过 <b>45 秒</b>。小浣熊亲手投喂，让它在女神面前喷出来，或丢光三颗心。</p>'+
    (carry?'<p id="duet-lunch-note">已带 '+RECIPES[carry].name+' · 开局扣 1 份，按 E 或点菜名使用。</p>':'')+
    (invited?'':'<div class="pick-duet"><button aria-pressed="true" class="small" id="duet-as-frog">我当奶蛙</button><button aria-pressed="false" class="small" id="duet-as-chef">我当小浣熊</button></div>'+
      '<button class="primary party-wide" data-party="create">创建双人房</button><div class="invite-or">或者加入朋友的房间</div>')+
    '<div class="join-row"><input id="party-code" maxlength="320" aria-label="房间码或邀请链接" placeholder="房间码或邀请链接" autocorrect="off" autocapitalize="characters" autocomplete="off" spellcheck="false">'+
    '<button class="secondary" data-party="join">'+(invited?'加入房间':'加入')+'</button></div>'+
    '<p id="entry-tip" role="status" hidden></p>'+
    '<div class="privacy-line">请房主保留页面。仅在建房或加入后，通过 itty.ws 中转对局。邀请只发给朋友。</div>'+
    (invited?'<button class="text-link" data-party="new">自己开一间</button>':''));
  byId('party-code').value=prettyCode(code);
  duetPoster(byId('duet-banner'));
  const roles=ui.dialog.querySelectorAll('.pick-duet button');
  for(const btn of roles)btn.addEventListener('click',()=>{
    for(const b of roles)b.setAttribute('aria-pressed',String(btn===b));
  });
  if(note)entryTip(note);
  ui.dialog.querySelector(invited?'[data-party="join"]':'[data-party="create"]').focus({preventScroll:true});
}
function duetRoom(r){
  const role=(id,name,guide)=>'<section id="duet-'+id+'" class="duet-card">'+
    '<header><b>'+name+'</b><small></small></header><canvas width="278" height="151" aria-hidden="true"></canvas>'+
    '<strong></strong><p>'+guide+'</p></section>';
  showDialog('party-room','双人约会 <small id="head-count"></small>',
    '<button class="leave-room" data-party="leave">'+(r.host?'解散房间':'退出房间')+'</button>'+
    invitationTicket(r)+
    '<div class="duet-roles">'+role('frog','奶蛙','转身按住消化，黄灯松手。')+role('chef','小浣熊','点菜或按 1–4，趁她看时喂。')+'<b class="versus">VS</b></div>'+
    '<div class="party-tools"><span id="duet-tally">我的战绩　'+profile.duet.frog+' 次忍住 · '+profile.duet.chef+' 次得逞</span>'+
    (r.host?'<button class="small switch-teams" data-party="swap">交换角色</button>':'<span>房主可换角色</span>')+'</div>'+
    '<div class="party-bottom"><strong id="party-status" role="status" aria-live="polite"></strong>'+
    '<button class="primary" data-party="'+(r.host?'begin':'ready')+'"></button></div>');
  lobbyHintUntil=0;lobbyFace='';paintDuetRoom(r);
}
function paintDuetRoom(r){
  if(!r.mine||!byId('duet-frog'))return;
  const members=r.people,other=members.find(p=>p.num!==r.num),here=members.filter(p=>p.here);
  byId('head-count').textContent=here.length+' / 2';
  const face=JSON.stringify(r.seats.map(p=>p?[p.num,p.gear[0]]:null));
  for(const seat of [MILK_SEAT,CHEF_SEAT]){
    const frog=seat===MILK_SEAT,p=r.seats[seat],mine=p?.num===r.num;
    const card=byId(frog?'duet-frog':'duet-chef');
    card.classList.toggle('empty',!p);card.classList.toggle('mine',mine);
    card.querySelector('small').textContent=mine?'我':p?p.num===0?'房主':'朋友':'空位';
    const status=!p?'等待朋友':!p.here?'重连中…':p.post?'在看结果':!p.num?'房主':p.ready?'已准备':'未准备';
    card.querySelector('strong').textContent=status+(!p?.post&&p?.gear[5]?' · '+RECIPES[p.gear[5]].short:'');
    if(face===lobbyFace)continue;
    const c=card.querySelector('canvas').getContext('2d');
    c.clearRect(0,0,278,151);shade(c,135,139,79,11);
    if(frog){sprite(c,FROG,0,138,151,.38,1,-.05,1,p?.gear[0]||'milk');teaLove(c,211,46,51,.12);}
    else{teaCast(c,4,148,141,137,-1,.04);teaFood(c,0,64,37,58,-.25);}
    spark(c,frog?59:221,92,13,'#fffef0',4,.2,3);
  }
  lobbyFace=face;
  const go=ui.dialog.querySelector('.party-bottom button');
  go.disabled=r.host?!r.canBegin:!r.online||!r.mine.here||r.mine.post;
  go.textContent=r.host?'开始约会':r.mine.ready?'取消准备':'准备好了';
  go.classList.toggle('readied',!!(!r.host&&r.mine.ready));
  if(r.host)ui.dialog.querySelector('[data-party="swap"]').disabled=!r.online||members.some(p=>!p.here||p.post);
  const status=!r.online?'掉线了，正在重连…':!other?'把邀请发给朋友，两人到齐就能玩。':
    !other.here?'朋友断线了，正在保留座位。':other.post?'等朋友看完留影回房。':
    r.host?r.canBegin?'两人到齐，开饭！':'等朋友点准备。':r.mine.ready?'已准备，等房主开始。':'确认角色，点准备。';
  if(gamesNow()>lobbyHintUntil||!r.online)byId('party-status').textContent=status;
}
function duetRole(role){
  const chef=role==='chef';
  ui.date.dataset.role=role;
  teaTextSet('title',chef?'小浣熊 · 投喂':role?'奶蛙 · 忍住':'女神，别回头！');
  teaTextSet('home',role?'‹ 退出':'‹ 开场');
  te('home').setAttribute('aria-label',role?'退出房间':'回到开场');
  teaTextSet('player',chef?'对方压力':'肚子压力');
  te('lunch').hidden=true;
  te('press').hidden=chef;te('tray').hidden=!chef;te('curtain').hidden=true;
  if(!chef)return;
  te('tray').replaceChildren();
  for(const [i,food] of DATE_FOOD.entries()){
    const button=document.createElement('button');
    button.dataset.food=i;
    button.setAttribute('aria-label',food.name+'，压力加 '+food.load+'，数字 '+(i+1));
    button.title=food.name+'　飞行 '+(menuCards[i].fly/RATE).toFixed(1)+' 秒　补货 '+(menuCards[i].refill/RATE).toFixed(1)+' 秒';
    button.innerHTML='<kbd>'+(i+1)+'</kbd><canvas width="108" height="94" aria-hidden="true"></canvas>'+
      '<b>'+menuCards[i].label+' +'+food.load+'</b><i></i><span></span>';
    te('tray').append(button);
    teaFood(button.querySelector('canvas').getContext('2d'),i,54,48,92,-.09);
    button.addEventListener('click',()=>duetToss(i));
  }
}
function duetEvent(r,kind,data){
  if(kind==='launch'){
    closeDialog();resetInput();openScreen('date');
    tea.match=r.round;tea.round=r.round.game;tea.source=null;
    takeLunch(tea.match.config.seats[tea.match.seat].gear[5]);
    tea.lastIcon='';tea.lastMenu=-5;tea.heard=new Set();tea.status='';
    tea.report=null;tea.photo=null;tea.age=0;tea.clock=0;
    teaState('play');duetRole(chefPlaying()?'chef':'frog');
    teaTextSet('limit','剩余');te('press').disabled=false;
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    atlasFor(FROG,teaSkin());setTeaHUD();runDuet(performance.now());
    return true;
  }
  if(kind==='error'){
    const after=tea.match?.finished;
    friends=null;cleanFragment();closeDialog();
    if(after){
      teaTextSet('home','‹ 开场');te('home').setAttribute('aria-label','回到开场');
      teaTextSet('retry','再开一间');teaTextSet('switch','回到开场');
      tea.status=data;
      if(tea.state==='done')duetReceipt(tea.round);
    }else{
      backToDate();showInvitation(r.host?'':r.code,data,true);
    }
    return true;
  }
  if(kind==='back'){backToDate();roomDialog();return true;}
  if(kind==='offline'&&tea.match)teaDrop(true);
  if(kind==='message'){lobbyHint(data);return true;}
  return false;
}
function duetBack(){
  if(friends?.duet)friends.back();
  else{backToDate();duetInvite('','');}
}
function duetToss(i){
  if(!chefPlaying()||screen!=='date'||tea.state!=='play'||dialog)return;
  const s=tea.match;
  if(!s.canAct||!s.game.canToss(i))return;
  teaUnlock();s.command(NET.item,i);s.flush();
}
function duetEat(){
  const s=tea.match;
  if(!s?.canAct||dialog||tea.state!=='play'||!s.game.canEat(s.seat))return;
  teaUnlock();s.command(NET.skill);s.flush();
}
te('lunch').addEventListener('click',duetEat);
function duetHUD(g,danger){
  const id=g.lunch[tea.match.seat],food=RECIPES[id];
  const live=te('lunch');
  const status=g.wardUntil>g.frame?'青菜护体 '+((g.wardUntil-g.frame)/60).toFixed(1)+' 秒':
    g.servings?'加料 +'+g.bonus+' ×'+g.servings:'';
  live.hidden=!!g.ended||!id&&!status;
  if(!live.hidden){
    live.disabled=!id||!tea.match.canAct||!g.canEat(tea.match.seat);
    teaTextSet('lunch',id?food.name+' · E　'+food.date[+chefPlaying()]:status);
  }
  if(!chefPlaying())return;
  if(!g.flying){
    const available=menuCards.some((_,i)=>g.canToss(i));
    teaTextSet('dish',available?'轮到你了':'补货中');
    teaTextSet('serving',available?'点下方投喂':'等下一口');
  }
  teaTextSet('tip',g.ended?'约会结束':g.spraying?'她没看见，等机会！':danger?'下一口就要喷！':
    g.digesting?'他在消化，盯紧黄灯':g.looking?'点菜投喂 · 数字 1–4':g.phase==='warn'?'趁她回头，快喂！':'她转身了，算好落点');
  for(const [i,btn] of [...te('tray').children].entries()){
    const labelPower=menuCards[i].label+' +'+(DATE_FOOD[i].load+(g.servings?g.bonus:0));
    const title=btn.querySelector('b');
    if(title.textContent!==labelPower)title.textContent=labelPower;
    const wait=Math.max(0,g.cooldown(i)),cd=Math.ceil(wait/6)/10;
    const label=cd?cd.toFixed(1)+'s':'';
    const blocked=g.ended||g.frame+menuCards[i].fly>=DATE_LIMIT;
    btn.setAttribute('aria-disabled',String(!tea.match.canAct||!g.canToss(i)));
    const stamp=btn.querySelector('span'),word=blocked?'收摊':label;
    if(stamp.textContent!==word)stamp.textContent=word;
    btn.style.setProperty('--refill',Math.max(0,1-wait/menuCards[i].refill).toFixed(3));
  }
}
function duetCurtain(txt){
  const curtain=te('curtain');
  curtain.hidden=!txt;if(txt)teaTextSet('curtain',txt);
}
function duetPause(ask=false){
  if(screen!=='date'||dialog||tea.state!=='play'||!friends?.active||tea.round.ended)return;
  teaDrop(true);friends.pause(true);
  if(ask)askToLeave();
}
function duetCanResume(){
  return friends?.online&&friends.people.length===2&&friends.people.every(p=>p.here)&&!tea.match?.gap;
}
function duetPauseMenu(){
  const r=friends;
  if(!r||!tea.match)return;
  showDialog('party-hold','约会暂停中',
    '<p id="duet-paused" role="status"></p>'+
    '<div class="dialog-actions"><button class="primary" data-party="resume">一起继续</button>'+
    (r.host?'<button class="small" data-party="abort">本局作废回房</button>':'')+
    '<button class="small" data-party="leave">'+(r.host?'解散房间':'退出房间')+'</button></div>'+
    '<p>'+(chefPlaying()?'按 1–4 或点菜投喂。布丁飞得快，泡面压力最大。卡在她转身回来时送到嘴里！':'女神转身时按住空格或消化键，黄灯松手。撑过 45 秒就赢！')+'</p>');
  duetUpdatePause();
}
function duetUpdatePause(){
  const r=friends,ok=duetCanResume(),absent=r.people.find(p=>!p.here);
  const left=absent?.until?Math.max(0,Math.ceil((absent.until-gamesNow())/1000)):0;
  const note=!r.online?'正在重连，双方计时已暂停。':absent?'朋友断线了，保留座位'+(left?' '+left+' 秒':'中')+'。':!ok?'正在同步进度…':'两人都在，继续后会先倒数。';
  const line=byId('duet-paused');
  if(line.textContent!==note)line.textContent=note;
  ui.dialog.querySelector('[data-party="resume"]').disabled=!ok;
}
function duetQuit(){
  const host=friends.host;
  showDialog('party-quit',host?'要解散双人房？':'要退出双人房？',
    '<p>'+(friends.active?'退出后本局作废，双方都不计成绩。':host?'朋友也会离开这间房。':'退出后房主可以邀请其他朋友。')+'</p>'+
    '<div class="dialog-actions"><button class="primary" data-party="stay">留下来</button>'+
    '<button class="small" data-party="confirm">'+(host?'解散房间':'退出房间')+'</button></div>');
}
function duetHelp(){
  showDialog('tea-help','双人约会',
    '<p>奶蛙撑过 45 秒就赢。当面喷射或好感扣完，小浣熊赢。背着女神喷，压力回落至 50，还能继续。</p>'+
    '<p>回到双人房，房主可以交换两个人的角色。</p><div class="dialog-actions"><button class="primary" data-do="close">知道了</button></div>');
}
function runDuet(now){
  const s=tea.match,g=s.game;
  s.run(gamesNow());
  if(s!==tea.match)return;
  tea.stamp=now;tea.clock=g.frame/RATE;
  if(s.hold!==-1&&!s.finished){
    if(tea.source!==null)teaDrop(true);
    if(!dialog)duetPauseMenu();
    else if(dialog==='party-hold')duetUpdatePause();
  }else if(dialog==='party-hold'||dialog==='party-abort')closeDialog();
  const left=Math.max(1,Math.ceil((s.waitFrame-s.clock())/RATE));
  const role=chefPlaying()?'你是小浣熊':'你是奶蛙';
  duetCurtain(s.finished||dialog?'':!s.room.online?'重连中…':s.gap?'同步中…':g.ended?'确认结果中…':!s.ready?role+'　'+left:'');
  for(const [at,name] of g.events){
    const id=at+'/'+name;
    if(g.frame-at>45||tea.heard.has(id))continue;
    tea.heard.add(id);
    if(name==='blast')teaDrop(true);
    teaFx(name);
  }
  g.events.length=0;
  setTeaHUD();
  if(s.finished){
    if(dialog)closeDialog();
    teaCommit();
  }
  renderTea();
}
function duetCommit(g){
  const role=chefPlaying()?'chef':'frog';
  const win=g.winner===role,token=tea.match.config.id;
  let paid=false;
  try{paid=sessionStorage.getItem('mop/last-friend-game')===token;}catch{}
  g.saved=true;
  if(!paid){
    profile.duet.plays++;if(win)profile.duet[role]++;
    saveProfile();
    try{sessionStorage.setItem('mop/last-friend-game',token);}catch{}
  }
  tea.report={win,role};
}
function duetReceipt(g){
  const {win,role}=tea.report;
  const what=g.ended==='spray'?'当面喷射！':g.ended==='caught'?'好感归零！':'忍满 45 秒！';
  teaTextSet('outcome',(win?'你赢了！':'差一点！')+(g.winner==='frog'?'奶蛙忍住了':'小浣熊得逞了'));
  teaTextSet('lesson',tea.status||what+(win?'回房换个角色，再来一局？':role==='chef'?'趁黄灯扔泡面，等她回头就能送到。':'等她转身按住消化，黄灯一亮就松手。'));
  teaTextSet('score',(g.resultTime/10).toFixed(1)+' 秒 · 投喂 '+g.biteCount+' 份 · 完美收手 '+g.perfects+' 次 · 偷喷 '+g.escapes+' 次');
  teaTextSet('retry',friends?'回双人房':'再开一间');
  te('switch').hidden=false;teaTextSet('switch',friends?'退出房间':'回到开场');
}
