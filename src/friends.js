// Friend-room surfaces. A link opens an invitation, never a socket or an occupied seat.
let friends=null;
let lobbyHintUntil=0;
let netMessageTimer=0;
let lobbyFace='';
let partyDisco=-1;
let lastNetStage='';
let lastShoe=false;
const roomLabel=team=>team===FROG?'奶蛙队':'阿拖队';
const partyId=n=>(n+1)+'P';
const partyTitle=num=>num===0?'房主':partyId(num);
const partyClose='<button class="pop-close" aria-label="关闭" data-party="close">×</button>';
function duetLink(link=location.hash){
  return /^(?:#duet|#room=[^&]*&duet)$/i.test(link);
}
function checkInvite(){
  if(!boot.hidden||screen!=='home'||friends)return;
  if(duetLink()){
    const code=fromInvite(location.hash);
    showInvitation(code,!code&&location.hash.includes('=')?'请粘贴完整的约会邀请。':'',true);return;
  }
  if(location.hash.toLowerCase()==='#focus'){openStudy();return;}
  if(location.hash.toLowerCase()==='#breeze'){openBreeze();return;}
  if(location.hash.toLowerCase()==='#cheer'){openReel();return;}
  if(location.hash.toLowerCase()==='#kitchen'){openKitchen();return;}
  if(location.hash.toLowerCase()==='#date'){openTea();return;}
  if(location.hash.toLowerCase()==='#friends'){showInvitation();return;}
  if(location.hash.toLowerCase().startsWith('#room=')){
    const code=fromInvite(location.hash);
    showInvitation(code,code?'':'邀请链接不完整。请重新粘贴，或输入 12 位房间码。');
  }
}
window.addEventListener('hashchange',()=>{
  // Following a link in an existing tab should never interrupt a game or take a seat.
  if(friends||boot.hidden===false||dialog&&dialog!=='party-entry')return;
  if(screen==='focus'||screen==='cheer'||screen==='breeze'&&!breeze.source&&['ready','failed','end'].includes(breeze.round.phase)||screen==='date'&&tea.state==='intro'||screen==='kitchen'&&wok.phase==='menu'){
    closeDialog();openScreen('home');
    if(!ART.kitchen&&!duetLink()&&location.hash!=='#date'){boot.hidden=false;return;}
  }
  if(screen==='home'&&dialog==='party-entry')closeDialog();
  checkInvite();
});
function cleanFragment(){
  if(/^#(?:friends$|duet$|room=)/i.test(location.hash))try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
}
function puppetBanner(c){
  const ctx=c.getContext('2d');
  ctx.save();
  // A handmade team ticket, built from the owner's original sprite sheets.
  ctx.fillStyle='#ffe579';ctx.fillRect(0,0,800,228);
  ctx.fillStyle='#91def9';ctx.beginPath();ctx.moveTo(450,0);ctx.lineTo(367,228);ctx.lineTo(800,228);ctx.lineTo(800,0);ctx.fill();
  for(let i=0;i<32;i++)for(let j=0;j<10;j++)oval(ctx,10+i*26,10+j*26,4,4,'#ffffff65');
  ctx.strokeStyle=INK;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(450,0);ctx.lineTo(367,228);ctx.stroke();
  for(const [x,y,r] of [[62,150,29],[313,40,24],[704,31,24],[760,159,34]])spark(ctx,x,y,r,'#fffef5',4,.18,3);
  shade(ctx,181,210,93,13);shade(ctx,609,211,101,12);
  sprite(ctx,FROG,0,180,221,.55,1,-.09,1,profile.wearing.frog);
  sprite(ctx,OTTER,1,618,215,.54,-1,.12,1,profile.wearing.otter);
  ctx.translate(408,112);ctx.rotate(-.105);
  box(ctx,-104,-48,208,102,22,INK,INK,5);
  box(ctx,-104,-56,208,100,22,'#ff92b2',INK,5);
  label(ctx,'2 vs 2',0,-10,58);
  ctx.restore();
}
function showInvitation(code='',note='',duet=false){
  if(duet){
    if(screen==='home')openTea();
    duetInvite(code,note);return;
  }
  const invited=!!code;
  showDialog('party-entry',invited?'朋友喊你开黑！':'好友联机',
    partyClose+'<canvas id="duel-poster" width="800" height="228" aria-hidden="true"></canvas>'+
    '<p class="invite-caption">2 至 4 人一起玩。可以同队，也可以互相捣乱。</p>'+
    (invited?'':'<button class="primary party-wide" data-party="create">创建房间</button><div class="invite-or">或者加入朋友的房间</div>')+
    '<div class="join-row"><input id="party-code" maxlength="320" aria-label="房间码或邀请链接" placeholder="房间码或邀请链接" autocorrect="off" autocapitalize="characters" autocomplete="off" spellcheck="false">'+
    '<button class="secondary" data-party="join">'+(invited?'加入房间':'加入')+'</button></div>'+
    '<p id="entry-tip" role="status" hidden></p>'+
    '<div class="privacy-line">建房或加入后，通过 itty.ws 中转对局数据。无需账号，存档与照片留在本机。邀请只发给朋友。</div>'+
    (invited?'<button class="text-link" data-party="new">自己开一间</button>':'<button class="duet-jump" data-party="duet">奶蛙 × 小浣熊　双人约会 ›</button>'));
  byId('party-code').value=prettyCode(code);
  puppetBanner(byId('duel-poster'));
  if(note)entryTip(note);
  if(invited)ui.dialog.querySelector('[data-party="join"]').focus({preventScroll:true});
  else ui.dialog.querySelector('[data-party="create"]').focus({preventScroll:true});
}
function entryTip(text){
  const p=byId('entry-tip');
  if(p){p.hidden=false;p.textContent=text;}
}
function openParty(host){
  if(friends)return;
  if(!globalThis.crypto?.subtle||!window.WebSocket)return entryTip(roomErrors.blocked);
  if(!navigator.onLine)return entryTip('现在没有网络。联网后就能和朋友一起玩。');
  const code=host?inviteCode():fromInvite(byId('party-code').value);
  if(!code){entryTip('请输入完整的 12 位房间码，也可以粘贴邀请链接。');byId('party-code').focus();return;}
  const duel=!!byId('duet-banner')||(!host&&/#room=[^&]*&duet$/i.test(byId('party-code').value.trim()));
  if(duel)teaUnlock();else warmSound();
  friends=new FriendRoom(host,code,duel?DUET:selectedVenue,partyEvent);
  if(host&&duel&&byId('duet-as-chef').getAttribute('aria-pressed')==='true')friends.chefFirst=true;
  showDialog('party-link',host?duel?'正在布置月光露台':'正在摆好四个座位':'正在敲房门',
    '<div class="link-dots" role="status" aria-label="正在连接"><i></i><i></i><i></i></div>'+
    '<p>'+(host?'连上后就能发邀请。':'房间码　'+prettyCode(code))+'</p><button class="small" data-party="cancel">取消</button>');
  friends.open();
}
function lobbyHint(text,ms=2500){
  const line=byId('party-status');
  if(!line)return;
  lobbyHintUntil=gamesNow()+ms;line.textContent=text;
  setTimeout(()=>{if(dialog==='party-room'&&gamesNow()>=lobbyHintUntil)paintRoom();},ms+35);
}
function roomPortrait(canvas,seat,p){
  const ctx=canvas.getContext('2d'),team=seatTeam(seat),frog=team===FROG;
  const key=p?.gear[teamNumber(team)]||(frog?'milk':'blue');
  ctx.clearRect(0,0,140,136);
  if(!p){
    ctx.globalAlpha=.42;
    sprite(ctx,team,0,70,140,frog?.335:.34,frog?1:-1,0,1,key);
    ctx.globalAlpha=1;
    box(ctx,86,76,47,47,22,'#fff9de',INK,5);
    label(ctx,'+',109,96,37);
    return;
  }
  shade(ctx,70,124,49,9);
  sprite(ctx,team,p.ready&&p.here?1:0,70,128,frog?.315:.319,frog?1:-1,0,p.here?1:.58,key);
  if(p.ready&&p.here)spark(ctx,frog?114:22,29,14,'#fff7ae',4,.12,3);
}
function invitationTicket(r){
  return '<div class="party-ticket"><button data-party="code" class="lobby-code" title="复制房间码"><span>房间码</span><strong>'+prettyCode(r.code)+'</strong></button>'+
    '<button data-party="copy" class="share-link">复制邀请</button>'+
    '<button class="qr-button" data-party="qr" aria-label="显示邀请二维码" aria-expanded="false"><svg aria-hidden="true" viewBox="0 0 27 27" fill="currentColor"><path fill-rule="evenodd" d="M1 1h11v11H1ZM4 4v5h5V4ZM15 1h11v11H15Zm3 3v5h5V4ZM1 15h11v11H1Zm3 3v5h5v-5ZM15 15h4v5h-4ZM22 15h4v4h-4ZM20 21h6v5h-3v-2h-3ZM15 23h3v3h-3Z"/></svg></button></div>'+
    '<div class="qr-drawer" hidden><canvas id="invite-qr" aria-label="好友房邀请二维码"></canvas><div><strong>朋友用手机扫一扫</strong><p>在浏览器打开，点「加入房间」。</p><button data-party="qr">收起二维码</button></div></div>'+
    '<div class="copy-fallback" hidden><input id="code-fallback" aria-label="邀请内容" readonly></div>';
}
function roomDialog(){
  const r=friends;
  if(!r||!r.mine||r.active)return;
  if(r.duet){duetRoom(r);return;}
  const host=r.host;
  const seatCard=n=>'<button class="roster-seat" data-party="seat" data-seat="'+n+'">'+
    '<canvas width="140" height="136" aria-hidden="true"></canvas><span><strong></strong><small></small></span></button>';
  const team=(side,n)=>'<section class="party-team '+side+'"><h3>'+roomLabel(side)+'</h3>'+seatCard(n)+seatCard(n+1)+'</section>';
  const maps=VENUE_IDS.map(id=>'<button data-party="map" data-venue="'+id+'" style="--v:'+venueOf(id).color+'"><canvas width="64" height="64" data-art="'+venueOf(id).icon+'"></canvas>'+venueOf(id).name+'</button>').join('');
  showDialog('party-room','好友房 <small id="head-count"></small>',
    '<button class="leave-room" data-party="leave">'+(host?'解散房间':'退出房间')+'</button>'+
    invitationTicket(r)+
    '<div class="room-map"><canvas width="86" height="86" id="chosen-icon"></canvas><div><strong id="chosen-venue"></strong><small id="chosen-win"></small></div>'+
    (host?'<button class="small" data-party="maps" aria-expanded="false">换地图</button>':'<em>房主选图</em>')+'</div>'+
    (host?'<div class="room-maps" hidden>'+maps+'</div>':'')+
    '<div class="roster">'+team(FROG,0)+team(OTTER,2)+'<b class="versus">VS</b></div>'+
    '<div class="party-tools"><span id="gear-view"></span>'+(host?'<button class="small switch-teams" data-party="swap">全员换边</button>':'<span>空位由电脑补上</span>')+'</div>'+
    '<div class="party-bottom"><strong id="party-status" role="status" aria-live="polite"></strong>'+
    '<button class="primary" data-party="'+(host?'begin':'ready')+'"></button></div>');
  lobbyHintUntil=0;lobbyFace='';
  paintRoom();
}
function paintRoom(){
  const r=friends;
  if(!r||!r.mine||dialog!=='party-room')return;
  if(r.duet){paintDuetRoom(r);return;}
  const mine=onlineSeat(r),venue=venueOf(r.mode);
  const key=JSON.stringify(r.list());
  if(lobbyFace!==key){
    lobbyFace=key;
    byId('head-count').textContent=r.people.filter(p=>p.here).length+' / 4 人';
    byId('chosen-icon').dataset.art=venue.icon;
    byId('chosen-venue').textContent=venue.name;
    byId('chosen-win').textContent=venue.intro;
    ui.dialog.style.setProperty('--paper',venue.paper);
    for(const b of ui.dialog.querySelectorAll('[data-venue]'))b.setAttribute('aria-pressed',String(b.dataset.venue===r.mode));
    fillIcons(ui.dialog);
    for(const b of ui.dialog.querySelectorAll('[data-seat]')){
      const i=Number(b.dataset.seat),p=r.seats[i],me=i===mine;
      b.setAttribute('aria-pressed',String(me));b.disabled=!!p||!r.online;
      b.querySelector('strong').textContent=p?partyId(p.num)+(me?' · 我':p.num===0?' · 房主':''):'空位';
      const line=p?!p.here?'等重连':p.post?'看战报中':p.num===0?'房主':p.ready?'已准备':'未准备':'坐这里';
      b.querySelector('small').textContent=line;
      b.dataset.active=p?.ready&&p.here&&!p.post?'on':'off';
      b.setAttribute('aria-label',roomLabel(seatTeam(i))+' '+(i%2+1)+'号位 '+(p?partyId(p.num)+(me?' 我 ':' '):'空位 ')+line);
      roomPortrait(b.querySelector('canvas'),i,p);
    }
    const team=seatTeam(mine),gear=r.mine.gear;
    byId('gear-view').textContent='我 · '+SKINS[gear[teamNumber(team)]].name+(r.mode==='classic'?'':' · '+MOVES[gear[2]].names[teamNumber(team)]+' '+gear[3]+'阶')+(gear[5]?' · '+RECIPES[gear[5]].name:'');
  }
  const btn=ui.dialog.querySelector('[data-party="begin"],[data-party="ready"]');
  btn.textContent=r.host?'开始对局':r.mine.ready?'取消准备':'准备好了';
  btn.disabled=!r.online||(r.host?!r.canBegin:r.mine.post);
  if(!r.host)btn.setAttribute('aria-pressed',String(!!r.mine.ready));
  btn.classList.toggle('readied',!r.host&&r.mine.ready);
  if(gamesNow()<lobbyHintUntil&&r.online)return;
  const text = !r.online?'网络断开，正在重连…':r.people.length===1?'复制邀请发给朋友。房主请保持页面打开。':
    r.people.some(p=>!p.here)?'等朋友重连，空位保留 25 秒。':r.people.some(p=>p.post)?'等朋友看完战报回房。':
    r.host?r.canBegin?'都到齐了，开局吧！':'等朋友准备。点空位可以换队。':
    r.mine.ready?'准备好了，等房主开局。':'点空位换队，选好后点准备。';
  byId('party-status').textContent=text;
}
function toggleQR(){
  const area = ui.dialog.querySelector('.qr-drawer');
  area.hidden=!area.hidden;
  ui.dialog.querySelector('.qr-button').setAttribute('aria-expanded',String(!area.hidden));
  if(area.hidden)return;
  const matrix=qrcode(0,'M');
  matrix.addData(inviteURL(friends.code,friends.duet));matrix.make();
  const edge=matrix.getModuleCount(),c=byId('invite-qr');
  const step=8;c.width=c.height=(edge+8)*step;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle=INK;
  for(let row=0;row<edge;row++)for(let col=0;col<edge;col++)if(matrix.isDark(row,col))ctx.fillRect((col+4)*step,(row+4)*step,step,step);
  area.scrollIntoView({block:'nearest'});
}
async function copyInvite(link){
  const r=friends;
  const text=link?inviteURL(r.code,r.duet):prettyCode(r.code);
  try{
    await navigator.clipboard.writeText(text);
    if(r===friends&&dialog==='party-room'){
      ui.dialog.querySelector('.copy-fallback').hidden=true;
      lobbyHint(link?'已复制邀请链接，发给朋友就能加入。':'房间码已复制。');
    }
  }catch{
    if(r!==friends||dialog!=='party-room')return;
    const input=byId('code-fallback');
    input.parentElement.hidden=false;
    input.value=text;input.focus();input.select();
    lobbyHint('请复制选中的内容，或让朋友扫码。');
  }
}

function setPartyButtons(inParty){
  ui.again.textContent=inParty?'回到房间':'再战 ↻';
  ui['switch-side'].textContent=inParty||result?.crew?'全员合影':'换边 ⇄';
  byId('next-map').hidden=inParty;
  ui['end-home'].textContent=inParty?'离开':'‹ 开场';
  ui.pause.title=inParty?'好友房 · 暂停或退出':'暂停 Esc';
  ui.pause.setAttribute('aria-label',ui.pause.title);
  byId('start-count').hidden=true;
  byId('net-notice').hidden=true;
  ui.game.classList.toggle('friend-match',inParty);
}
function netAlert(text){
  clearTimeout(netMessageTimer);
  const n=byId('net-notice');
  n.textContent=text;n.hidden=false;
  netMessageTimer=setTimeout(()=>{n.hidden=true;},2400);
}
function partyEvent(room,kind,data){
  if(friends!==room)return;
  if(room.duet&&duetEvent(room,kind,data))return;
  if(kind==='error'){
    const code=room.host?'':room.code;
    friends=null;
    const keep=(screen==='ending'||screen==='encore')&&!!result;
    closeDialog();resetInput();setPartyButtons(false);
    if(keep){
      ui['save-note'].textContent=data+' 留影仍可保存。';
    }else{
      stopDisco();openScreen('home');
      showInvitation(code,data);
    }
  }else if(kind==='message'){
    if(screen==='game')netAlert(data);
  }else if(kind==='offline'){
    if(screen==='game')resetInput();
    if(dialog==='party-room')paintRoom();
  }else if(kind==='lobby'){
    if(!room.host&&room.online&&(fromInvite(location.hash)!==room.code||room.duet!==duetLink())){
      // A typed code should support the same refresh-and-rejoin flow as a link.
      try{history.replaceState(null,'','#room='+prettyCode(room.code)+(room.duet?'&duet':''));}catch{}
    }
    if(dialog==='party-link'&&!room.waitingForOwner)roomDialog();
    else if(dialog==='party-room')paintRoom();
  }else if(kind==='back'){
    stopDisco();resetInput();closeDialog();setPartyButtons(false);
    openScreen('home');roomDialog();
  }else if(kind==='launch'){
    partyDisco=-1;lastNetStage='';lastShoe=room.round.game.player.skates;
    const g=room.round.game;
    start(g.side,g.mode,g);
    ui['actor-title'].textContent=partyId(room.num)+' '+(g.side===FROG?'奶蛙':'阿拖');
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }
}
function exitParty(notify=true){
  const old=friends;
  friends=null;
  old?.close(notify);
  if(dialog)closeDialog();
  cleanFragment();stopDisco();resetInput();setPartyButtons(false);
  if(old?.duet){backToDate();return;}
  openScreen('home');
}
function askToLeave(){
  if(!friends)return;
  if(friends.host&&friends.people.length===1&&!friends.active){exitParty();return;}
  if(friends.duet){duetQuit();return;}
  showDialog('party-quit',friends.host?'解散好友房？':'要离开房间吗？',
    '<p>'+(friends.host?'所有朋友都会离开。想换图再战，可以继续留在房间。':
      friends.active?'电脑会接替你打完这局，你不会获得这场的奖励。':'朋友可以继续留在房间。')+'</p>'+
    '<div class="dialog-actions"><button class="primary" data-party="stay">留下来</button>'+
    '<button class="small" data-party="confirm">'+(friends.host?'解散房间':'退出房间')+'</button></div>');
}
function stayInParty(){
  closeDialog();
  if(friends?.duet){
    if(tea.state==='intro')roomDialog();
    else if(tea.state==='play'&&friends.round?.hold!==-1)duetPauseMenu();
    return;
  }
  if(screen==='home')roomDialog();
  else if(screen==='game'&&friends?.round?.hold!==-1)partyPauseMenu();
}
function partyPause(background){
  const r=friends,s=r?.round;
  if(!s||s.finished)return;
  if(background){
    if(s.canAct){s.command(NET.reset);s.flush(true);}
    s.clearStick();resetInput();
    if(document.hidden&&r.host&&!s.game.winner)r.pause(true);
    return;
  }
  if(!r.online||s.gap){askToLeave();return;}
  if(s.hold===-1){
    if(!r.host)netAlert('正在通知大家暂停…');
    r.pause(true);
  }else partyPauseMenu();
}
function partyPauseMenu(){
  const r=friends,s=r.round,g=s.game;
  const who=s.hold===r.num?'你':partyTitle(s.hold);
  showDialog('party-hold','好友房暂停中',
    '<p>'+who+'暂停了比赛。继续后，所有人同时回场。</p>'+
    '<div class="dialog-actions"><button class="primary" data-party="resume">继续对局</button>'+
    (r.host?'<button class="small" data-party="abort">本局作废回房</button>':'')+
    '<button class="small" data-party="leave">'+(r.host?'解散房间':'退出房间')+'</button></div>'+
    '<p>'+venueOf(g.mode).guide+'</p>'+
    '<p>移动用 WASD 或左摇杆。点按或长按出招。'+(g.route?'F 技能，R 绝招，':'')+'E 道具。'+(g.puck?'C 可穿脱冰鞋。':'')+'</p>'+
    (g.mode==='beat'?'<button class="small sound-toggle" data-do="audio">'+soundText()+'</button>':''));
}
function partyEscape(){
  if(dialog==='party-entry'){cleanFragment();closeDialog();return true;}
  if(dialog==='party-link'){exitParty();return true;}
  if(!friends)return false;
  if(dialog==='party-room'){
    if(!ui.dialog.querySelector('.qr-drawer').hidden){toggleQR();return true;}
    const maps=ui.dialog.querySelector('.room-maps');
    if(maps&&!maps.hidden){toggleMaps(false);return true;}
    askToLeave();return true;
  }
  if(dialog==='party-quit'||dialog==='party-abort'){stayInParty();return true;}
  if(dialog==='party-hold'){if(!friends.duet||duetCanResume())friends.pause(false);return true;}
  return false;
}
function toggleMaps(show){
  ui.dialog.querySelector('.room-maps').hidden=!show;
  ui.dialog.querySelector('[data-party="maps"]').setAttribute('aria-expanded',String(show));
  if(show)ui.dialog.querySelector('.room-maps').scrollIntoView({block:'nearest'});
}
function updatePartyCurtain(r,s,now){
  const cover=byId('start-count');
  const left=Math.max(1,Math.ceil((s.waitFrame-s.clock(now))/RATE));
  const stage=!r.online?'断线重连中':s.gap?'同步对局中':s.finished?'':s.game.winner?'核对比分中':
    s.ready||s.hold!==-1?'':String(left);
  if(stage===lastNetStage)return;
  lastNetStage=stage;
  cover.hidden=!stage;
  if(!stage)return;
  const n=Number(stage);
  cover.classList.toggle('short',!n);
  cover.querySelector('b').textContent=stage;
  cover.querySelector('span').textContent=n?partyId(r.num)+' · '+roomLabel(s.game.side)+'　'+venueOf(r.mode).name:
    s.game.winner?'全员确认同一结果':'请保持页面打开';
}
function animateParty(timestamp){
  const r=friends,s=r?.round;
  if(!s||s.game!==game)return;
  const now=gamesNow();
  const before=!!(game.dance||game.turning);
  if(active())playerInput();
  s.run(now);
  if(friends!==r||screen!=='game')return;
  const inBreak=!!(game.dance||game.turning);
  if(inBreak!==before){
    s.clearStick();resetInput();lastHud='';
    if(!inBreak){stopDisco();partyDisco=-1;}
  }
  if(s.hold!==-1&&!s.finished){
    if(!dialog){
      resetInput();s.clearStick();stopDisco();partyDisco=-1;
      partyPauseMenu();
    }
  }else if(dialog==='party-hold'||dialog==='party-abort'){
    closeDialog();s.clearStick();resetInput();
  }
  if(attack?.started&&s.sim.frame>=attack.started&&!game.player.charge)finishAttack(true);
  if(game.dance&&s.canAct){
    // A rollback may rebuild the dance object. Never restart the same recording.
    game.dance.played=partyDisco===game.tick;
    playDisco(game.dance);
    if(game.dance.played)partyDisco=game.tick;
  }
  if(game.mode==='rink'&&lastShoe!==game.player.skates){
    lastShoe=game.player.skates;
    try{localStorage.setItem(FIELD_SKATE,lastShoe?'on':'off');}catch{}
  }
  updatePartyCurtain(r,s,now);
  updateHud();
  view.render(game,getAim,attack?.cancel);
  if(s.finished){
    if(!endFrame)endFrame=timestamp;
    if(timestamp-endFrame>=360){
      closeDialog();finishMatch();
    }
  }
}
function savePartyResult(){
  const r=friends;
  if(!r)return;
  result.people=r.round.config.seats.filter(Boolean).length;
  result.seat=r.num+1;
  result.crew=game.actors.map(a=>({
    num:r.round.config.seats[a.id]?.num??-1,skin:a.skin,sub:!a.human,stats:{...a.stats}
  }));
  try{sessionStorage.setItem('mop/last-friend-game',r.round.config.id);}catch{}
}
ui.dialog.addEventListener('keydown',e=>{
  if(e.target.id==='party-code'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();openParty(false);}
});
ui.dialog.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-party]');
  if(!btn||btn.disabled)return;
  const type=btn.dataset.party;
  if(type==='group-save'||type==='group-pin'){
    const card={...result,teamShot:true,take:-1,sequence:[]};
    const pin=type==='group-pin';
    const ok=pin?pinPhoto(card):downloadPhoto(card);
    byId('card-info').textContent=pin?(ok?'全员合影已钉到主页。':'已在本页保留合影。'):(ok?'已生成合影 PNG。':'下载失败，请重试。');
    if(pin){ui.pin.textContent='改钉本局留影';ui.pin.disabled=false;}
    return;
  }
  if(type==='close'){cleanFragment();closeDialog();return;}
  if(type==='duet'){cleanFragment();showInvitation('','',true);return;}
  if(type==='new'){cleanFragment();showInvitation('','',!!byId('duet-banner'));return;}
  if(type==='create'){cleanFragment();openParty(true);return;}
  if(type==='join'){openParty(false);return;}
  if(type==='cancel'){
    const code=friends?.host?'':friends?.code;
    const duet=friends?.duet;exitParty();showInvitation(code,'',duet);return;
  }
  const r=friends;
  if(!r)return;
  if(type==='leave'){askToLeave();return;}
  if(type==='confirm'){exitParty();return;}
  if(type==='stay'){stayInParty();return;}
  if(type==='resume'){if(r.duet){if(!duetCanResume())return;teaUnlock();}else warmSound();r.pause(false);return;}
  if(type==='abort'){
    showDialog('party-abort','结束这局，回到房间？','<p>所有人一起回房间。这局不计成绩，也不发奖励。</p>'+
      '<div class="dialog-actions"><button class="primary" data-party="stay">继续留在本局</button>'+
      '<button class="small" data-party="abort-ok">结束回房</button></div>');
    return;
  }
  if(type==='abort-ok'){r.abort();return;}
  if(type==='code'||type==='copy'){copyInvite(type==='copy');return;}
  if(type==='qr'){toggleQR();return;}
  if(type==='maps'){toggleMaps(ui.dialog.querySelector('.room-maps').hidden);return;}
  if(type==='map'){
    toggleMaps(false);r.action('venue',btn.dataset.venue);return;
  }
  if(type==='seat')r.action('seat',Number(btn.dataset.seat));
  if(type==='swap')r.action('swap');
  if(type==='ready'){if(r.duet)teaUnlock();else warmSound();r.action('ready',!r.mine.ready);}
  if(type==='begin'){if(r.duet)teaUnlock();else warmSound();r.begin();}
});
byId('open-party').addEventListener('click',()=>showInvitation());
window.addEventListener('pagehide',e=>{if(!e.persisted)friends?.close(false);});

function partyStat(r,p,team){
  const s=p.stats||{};
  if(r.mode==='rink')return '射门 '+(s.slaps||0)+'   进球 '+(s.goals||0);
  if(r.mode==='express')return '抢卷 '+(s.pickups||0)+'   送达 '+(s.deliveries||0);
  if(r.mode==='beat')return '踩中 '+(s.grooves||0)+' 拍   全中 '+(s.combos||0);
  if(r.mode==='laundry')return '转筒 '+(s.spins||0)+' 次   出招 '+(s.shots||s.swings||0);
  return team===FROG?'喷色 '+(s.paint||0)+' 格   蓄喷 '+(s.charged||0):
    '拦截 '+(s.interrupts||0)+' 次   挥击 '+(s.swings||0);
}
// A souvenir is local and contains no room code, link or connection identifiers.
function drawPartyCard(canvas,r){
  const ctx=canvas.getContext('2d'),v=venueOf(r.mode);
  const paper='#fff8d9',lemon='#ffe45f',sky='#8cddff',rose='#ff88ab';
  ctx.fillStyle='#92e2c9';ctx.fillRect(0,0,1080,1280);
  for(let i=0;i<23;i++){
    ctx.fillStyle='#ffffff52';ctx.fillRect(i*61,0,3,1280);ctx.fillRect(0,i*61,1080,3);
  }
  box(ctx,41,47,1010,1209,28,INK);
  box(ctx,29,31,1010,1209,28,paper,INK,9);
  label(ctx,'我刚拖的！',74,112,71,INK,'left');
  box(ctx,674,69,314,75,36,v.color,INK,5);
  label(ctx,v.name,831,107,35);
  const color=r.winner===FROG?lemon:sky;
  ctx.save();
  ctx.beginPath();ctx.roundRect(69,177,930,642,17);ctx.clip();
  ctx.drawImage(studio(r.mode),0,90,950,745,69,177,930,642);
  for(let i=0;i<75;i++){
    const x=(i*257)%922+76,y=(i*73)%527+172;
    ctx.save();ctx.translate(x,y);ctx.rotate(i*.93);
    box(ctx,-6,-12,12,25,2,[rose,lemon,'#fffaec',sky][i%4],INK,1.5);
    ctx.restore();
  }
  ctx.save();ctx.translate(536,277);ctx.rotate(-.045);
  box(ctx,-320,-60,642,135,23,INK);
  box(ctx,-320,-70,642,135,23,color,INK,8);
  for(let i=-6;i<=6;i++)for(const y of [-54,49])oval(ctx,i*48,y,6,6,i%2?'#fffdf5':rose,INK,1.5);
  label(ctx,r.winner===FROG?'奶蛙队赢啦！':'阿拖队赢啦！',0,-5,59);
  ctx.restore();
  for(let i=0;i<4;i++){
    const p=r.crew[i],team=seatTeam(i),frog=team===FROG,win=r.winner===team;
    const x=[192,400,653,867][i],y=[712,675,682,714][i];
    const pose=frog?(win?(i?3:7):0):(win?(i===2?3:1):0);
    const scale=frog?.72:.635;
    const suit=validSkin(p.skin,team)?p.skin:frog?'milk':'blue';
    shade(ctx,x,691+(i===0||i===3?32:0),109,23);
    splat(ctx,x,706+(i===0||i===3?25:-10),71,SKINS[suit].ink,3,.75*i);
    sprite(ctx,team,pose,x,y-(win?17:0),scale,frog?1:-1,(i%2?-.05:.07),1,suit);
    if(win)graphic(ctx,'crown',x+(frog?-20:17),405+(i%3?0:29),82,i%2?-.17:.15);
    box(ctx,x-70,737,140,59,15,frog?lemon:sky,INK,5);
    label(ctx,p.num<0?'电脑':partyId(p.num),x,767,35);
  }
  ctx.restore();
  box(ctx,69,177,930,642,17,null,INK,7);
  label(ctx,'奶蛙队',239,895,47);
  label(ctx,'阿拖队',830,895,47);
  box(ctx,399,845,270,94,18,INK);
  label(ctx,r.score.frog+' : '+r.score.otter,534,894,65,paper);
  if(r.tiebreak)label(ctx,'平分加判',535,957,22);
  for(let i=0;i<4;i++){
    const p=r.crew[i],team=seatTeam(i),x=i<2?67:548,y=979+(i%2)*85;
    box(ctx,x,y,452,69,12,i<2?'#ffeca3':'#c3eaff',INK,4);
    label(ctx,p.num<0?'电脑':partyId(p.num)+(p.sub?'*':''),x+59,y+35,30);
    label(ctx,partyStat(r,p,team),x+120,y+35,27,INK,'left');
  }
  label(ctx,'深夜保洁社  ·  '+r.people+' 人好友局'+(r.crew.some(p=>p.num>=0&&p.sub)?'   * 电脑代班':''),75,1182,27,INK,'left');
  label(ctx,'奶蛙非官方二创 · 原设计 李想',989,1182,23,INK,'right');
  ctx.fillStyle=ctx.createPattern(view.texture,'repeat');ctx.fillRect(0,0,1080,1280);
  return canvas;
}
function groupPortrait(){
  if(!result?.crew)return;
  showDialog('party-photo','全员合影',
    '<div id="party-print"></div><div class="dialog-actions"><button class="primary" data-party="group-save">下载合影</button>'+
    '<button class="small" data-party="group-pin">钉到主页</button><button class="small" data-do="close">返回</button></div>'+
    '<p id="card-info" role="status">只保留本局表现，合影里不含房间码。</p>');
  const c=photo({...result,teamShot:true});
  c.setAttribute('aria-label','四位选手的合影和当局战绩');
  byId('party-print').appendChild(c);
}
