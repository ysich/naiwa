// The printable photo stores the selected stage snapshot, never a screenshot of the UI.
function caption(r) {
  if(r.take>=0&&r.sequence?.[r.take]){
    const a=r.sequence[r.take];
    if(r.winner===FROG)return a.hits>=12?'这身工装，限量版！':a.type==='heart'?'爱心，洗不掉了':'今天改行开染坊';
    return a.hits>=3?'天花板也擦了！':a.type==='foam'?'泡泡里还有一只':'冲走了，又回来了';
  }
  return r.winner===OTTER?'已冲走，又回来了':'我刚洗的！';
}
function drawTaken(ctx,w,h,r){
  const shot=r.sequence?.[r.take];
  if(shot){
    ctx.save();ctx.scale(w/950,h/887);
    paintShow(ctx,shot,r);
    ctx.restore();
  } else drawEnding(ctx,w,h,r.winner,'default');
  if(findBadge(r.badge))badgeArt(ctx,r.badge,w*.102,h*.11,w*.078,-.19);
}
function updatePay(){
  if(!result)return;
  const r=result;
  const awards=r.newBadges.map(id=>findBadge(id)?.[1]).filter(Boolean);
  const earned=awards.length>2?
    '<span class="full-awards">'+awards.join('、')+'</span><span class="brief-awards">'+awards[0]+' 等 '+awards.length+' 枚</span>':awards.join('、');
  byId('salary').innerHTML='<canvas width="72" height="72" data-art="roll"></canvas><div><strong>卷纸章 +'+r.reward+'　·　现有 '+profile.rolls+'</strong>'+
    '<small>'+(awards.length?'新贴纸　'+earned:(r.newMap?'首次打卡 · ':'')+(profile.rolls>=3?'可以去衣柜换装了':'再攒 '+(3-profile.rolls)+' 枚就能换装'))+'</small></div>';
  const b=profile.training,lv=levelOf(b),pts=pointsIn(b),g=r.growth;
  byId('end-train').textContent='训练馆'+(pts?' +'+pts:'');
  if(g){
    const row=document.createElement('small');
    row.className='xp-pay';
    row.textContent=(g.level>g.old?'升级！':'')+'Lv.'+lv+'　'+(g.xp?'经验 +'+g.xp:'满级')+(g.treats?'  布丁 +1':'')+(g.job?'　挑战达成':'');
    if(r.unlockedDuo)row.textContent='★ 解锁双人限定配色，去衣柜试穿！';
    byId('salary').querySelector('div').appendChild(row);
  }
  fillIcons(byId('salary'));
}
function renderResult(){
  if(screen!=='ending'||!result)return;
  stopCheer();updateReelSound();
  const r=result;
  const otter=r.winner===OTTER;
  ui['result-kicker'].textContent=(r.people?r.people+'人好友局 · ':'')+venueOf(r.mode).name+' · '+(r.side===r.winner?'我方获胜':'对方获胜');
  ui['result-title'].textContent=otter?'阿拖赢了！':'奶蛙赢了！';
  ui['result-score'].textContent='奶蛙 '+r.score.frog+' : '+r.score.otter+' 阿拖'+(r.tiebreak?(r.mode==='rink'?' · 加判胜负':' · 彩砖决胜 '+r.finalPaint+' 格'):'');
  ui['check-list'].replaceChildren(...r.marks.map(mark=>{
    const li=document.createElement('li');
    li.textContent=scoreText(r.mode,mark);
    if(['express','rink','laundry'].includes(r.mode)){
      li.setAttribute('aria-label',li.textContent);
      li.dataset.short=Math.floor(mark.at)+'″ '+(mark.team===FROG?'黄':'蓝');
    }
    li.style.background=mark.team===FROG?'#ffeba5':'#def2ff';
    return li;
  }));
  updatePay();
  const cv=ui['ending-art'];
  drawTaken(cv.getContext('2d'),cv.width,cv.height,r);
  ui.stamp.textContent=caption(r);
  ui['gag-line'].textContent=r.sequence.length?'换个瞬间，或再演一遍。':(otter?'按住冲水，看奶蛙飞多高！':'拖着喷头，给阿拖换身工装！')+'　8 秒加演';
  const choices=otter?[['jet','高压冲水'],['foam','泡泡弹床']]:[['paint','彩漆连喷'],['heart','爱心散弹']];
  ui['gag-actions'].replaceChildren(...choices.map(([name,word])=>{
    const button=document.createElement('button');
    button.textContent=word;button.dataset.show=name;
    button.addEventListener('click',()=>beginShow(name));
    return button;
  }));
  const picker=byId('take-picker');
  picker.hidden=!r.sequence.length;
  picker.replaceChildren();
  if(!picker.hidden){
    const labels=['漫画照','起手','正中','收尾'];
    for(let i=-1;i<r.sequence.length;i++){
      const btn=document.createElement('button');
      btn.textContent=labels[i+1];btn.setAttribute('aria-pressed',r.take===i);
      btn.dataset.take=i;
      btn.addEventListener('click',()=>{r.take=i;enablePin();renderResult();});
      picker.append(btn);
    }
  }
  byId('choose-badge').textContent=findBadge(r.badge)?.[1]?'贴纸 · '+findBadge(r.badge)[1]:'选张贴纸';
}
function photo(record) {
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1280;
  if(record.dateCard===1&&isTeaPhoto(record))return drawTeaPhoto(canvas,record);
  if(record.teamShot&&record.crew?.length===4)return drawPartyCard(canvas,record);
  const ctx=canvas.getContext('2d'),v=venueOf(record.mode);
  box(ctx,0,0,1080,1280,0,'#fff5d4');
  ctx.fillStyle=ctx.createPattern(view.texture,'repeat');ctx.fillRect(0,0,1080,1280);
  box(ctx,38,35,1004,1210,23,v.paper,INK,8);
  label(ctx,'我刚拖的！',72,90,62,INK,'left');
  label(ctx,v.name,1009,92,36,INK,'right');
  ctx.save();ctx.translate(66,139);drawTaken(ctx,948,885,record);ctx.restore();
  box(ctx,66,139,948,885,10,null,INK,7);
  box(ctx,563,944,442,58,11,'#ae255b',INK,4);
  label(ctx,caption(record),784,975,35,'#fff9e6');
  const name=record.winner===FROG?'奶蛙赢了':'阿拖赢了';
  label(ctx,name+'   奶蛙 '+record.score.frog+' : '+record.score.otter+' 阿拖',74,1069,43,INK,'left');
  const marks=record.mode==='rink'?'我射门 '+record.stats.slaps+' 次 · 进球 '+record.stats.goals+' 次'+(record.tiebreak?' · 平分决胜':''):
    record.mode==='laundry'?'出口彩砖　'+record.marks.map(m=>m.metric+' 格').join(' / '):
    record.mode==='express'?'我方送达 '+record.score[record.side]+' 卷 · 终场彩砖 '+record.finalPaint+' 格'+(record.tiebreak?' · 平分决胜':''):
    record.marks.map(m=>scoreText(record.mode,m)).join('   /   ');
  label(ctx,marks,74,1130,29,INK,'left');
  const personal=record.mode==='beat'&&record.stats.grooves?'我踩中了 '+record.stats.grooves+' 拍 · 四拍全中 '+record.stats.combos+' 次':
    record.side===FROG?'我喷了 '+record.stats.paint+' 格 · 大喷 '+record.stats.charged+' 次'
    :'我拦截 '+record.stats.interrupts+' 次 · 洗净 '+(record.stats.erased||0)+' 格';
  label(ctx,personal,74,1184,28,INK,'left');
  const badge=findBadge(record.badge);
  if(badge)label(ctx,'★ '+badge[1],1000,1184,29,INK,'right');
  return canvas;
}

const SHOWS={
  paint:['彩漆连喷','拖动瞄准阿拖，按住连喷','按住连喷'],
  heart:['爱心散弹','瞄准晃动的工装，爱心会散开','发射爱心'],
  jet:['高压冲水','按住升，松手降，用肚子接星星','按住冲水'],
  foam:['泡泡弹床','点按弹起来，接住飘来的泡泡','点按弹起']
};
let show=null;
const stageCanvas=byId('show-canvas');
const showTrigger=byId('perform');
function beginShow(type){
  if(!Object.hasOwn(SHOWS,type)||screen!=='ending')return;
  const spray=type==='paint'||type==='heart';
  if((result.winner===FROG)!==spray)return;
  openScreen('encore');
  show={
    type,spray,t:0,running:false,down:false,aim:null,hits:0,pointer:null,
    angle:-.35,velocity:.5,tx:0,ty:0,fy:666,fv:0,jet:0,lastShot:-1,lastHit:-3,lastTap:-3,
    drops:[],spots:[],flying:[],sparks:[],takes:[],nextStar:.05
  };
  byId('show-name').textContent=SHOWS[type][0];
  byId('show-tip').textContent=SHOWS[type][1];
  showTrigger.textContent=SHOWS[type][2];
  byId('show-time').textContent='8.0';
  byId('show-hits').textContent='命中 0';
  frameTime=performance.now();
  showPose(show);
  paintShow(stageCanvas.getContext('2d'),show,result,true);
}
function showPose(s){
  s.tx=590+340*Math.sin(s.angle);
  s.ty=58+353*Math.cos(s.angle);
}
function setShowAim(e) {
  const rect=stageCanvas.getBoundingClientRect();
  show.aim={x:clamp((e.clientX-rect.left)*950/rect.width,0,950),y:clamp((e.clientY-rect.top)*887/rect.height,0,887)};
}
function showPress(id){
  if(screen!=='encore'||!show||show.down)return;
  show.pointer=id;show.down=true;show.running=true;
  if(show.type==='foam' && show.t-show.lastTap>.13){
    show.fv=-Math.min(900,520+Math.max(0,-show.fv)*.55);
    show.lastTap=show.t;
  }
  showTrigger.classList.add('playing');
}
function showRelease(id){
  if(!show||id!=null&&id!==show.pointer)return;
  show.down=false;show.pointer=null;show.aim=null;showTrigger.classList.remove('playing');
}
for(const node of [stageCanvas,showTrigger]){
  node.addEventListener('pointerdown',e=>{
    if(screen!=='encore'||e.button!==0||show.down)return;
    e.preventDefault();
    node.setPointerCapture(e.pointerId);
    if(node===stageCanvas)setShowAim(e);
    showPress(e.pointerId);
  });
  node.addEventListener('pointermove',e=>{
    if(screen==='encore'&&show?.pointer===e.pointerId&&node===stageCanvas)setShowAim(e);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(type,e=>showRelease(e.pointerId));
}
showTrigger.addEventListener('click',e=>{
  if(e.detail===0 && screen==='encore'){showPress('assist');setTimeout(()=>showRelease('assist'),220);}
});
window.addEventListener('keydown',e=>{
  if(screen!=='encore')return;
  if(e.code==='Escape'){e.preventDefault();finishShow(true);}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)showPress('key');}
});
window.addEventListener('keyup',e=>{if(e.code==='Space')showRelease('key');});
window.addEventListener('blur',()=>{if(show){showRelease();show.running=false;byId('show-tip').textContent='按住画面，继续加演';}});
byId('skip-show').addEventListener('click',()=>finishShow(true));

function burst(s,x,y,color) {
  for(let i=0;i<6;i++) {
    const a=i*.785+s.t*3,r=100+((i*61)%109);
    s.sparks.push({t:s.t,x,y,vx:r*Math.cos(a),vy:r*Math.sin(a)-68,c:color});
  }
  s.sparks=s.sparks.slice(-24);
}
function launchDrops(s) {
  const heart=s.type==='heart',aim=s.aim||{x:s.tx+s.velocity*51+68*Math.sin(s.t*7.1),y:s.ty+48+42*Math.sin(s.t*5.2)};
  const palette=[SKINS[result.wearing.frog].ink,'#ff739b','#56e5c9','#ffce47','#ae94ff'];
  for(let k=0;k<(heart?3:1);k++){
    const angle=k*2.095+s.t;
    const spread=heart?70:Math.random()*18;
    const x=aim.x+Math.sin(angle)*spread,y=aim.y+Math.cos(angle)*spread;
    s.drops.push({t:s.t,x,y,c:heart?'#ff6994':palette[Math.floor(s.t*9)%palette.length],heart});
  }
  s.lastShot=s.t;
}
function stepPaint(s,dt){
  s.velocity+=(-6*Math.sin(s.angle)-.37*s.velocity+.85*Math.sin(s.t*2.47))*dt;
  s.angle=clamp(s.angle+s.velocity*dt,-.5,.5);
  if(Math.abs(s.angle)>=.499)s.velocity*=-.77;
  showPose(s);
  if(s.down&&s.t-s.lastShot>=(s.type==='heart'?.245:.109))launchDrops(s);
  const air=[];
  for(const d of s.drops){
    if(s.t-d.t<.155){air.push(d);continue;}
    const u=d.x-s.tx,v=d.y-s.ty;
    const hit=(u/141)**2+((v-12)/148)**2<1;
    if(hit){
      s.hits++;s.lastHit=s.t;
      s.velocity+=.027+u*.00042;
      burst(s,d.x,d.y,d.c);
    }
    // Hits travel with the work clothes while stray paint stays on the wall.
    if(hit&&(v<-13||v>139||Math.abs(u)>106))continue;
    const x=hit?u:d.x,y=hit?v:d.y;
    s.spots=s.spots.filter(p=>p.h!==hit||Math.hypot(p.x-x,p.y-y)>32);
    s.spots.push({x,y,c:d.c,r:14+Math.random()*16,h:hit,a:s.t,heart:d.heart});
    if(s.spots.length>18)s.spots.shift();
  }
  s.drops=air;
}
function stepFlush(s,dt){
  const foam=s.type==='foam';
  const push=s.down&&!foam;
  if(foam&&s.down&&s.t-s.lastTap>.68&&s.fy>480){s.fv=-650;s.lastTap=s.t;}
  s.fv=clamp(s.fv+((push?-1930:1460)-s.fv*(foam?.43:1.55))*dt,-845,815);
  s.fy+=s.fv*dt;
  if(s.fy<318){s.fy=318;s.fv=Math.abs(s.fv)*.25;}
  if(s.fy>666){s.fy=666;s.fv=-Math.abs(s.fv)*(foam?.29:.07);}
  s.jet=clamp(s.jet+(s.down?3:-1.9)*dt,0,1);
  if(s.t>=s.nextStar){
    const i=Math.floor(s.t/.83);
    s.flying.push({x:989,y:[269,471,359,183,503,225,480,337,402,269][i%10],phase:s.t*3});
    s.nextStar+=.83;
  }
  for(const bolt of s.flying) {
    bolt.x-=dt*(foam?351:391);
    const y=bolt.y+Math.sin(s.t*4+bolt.phase)*16;
    if(!bolt.gone&&Math.hypot(bolt.x-334,y-(s.fy-121))<105){
      bolt.gone=true;s.hits++;s.lastHit=s.t;
      burst(s,bolt.x,y,foam?'#6beaff':'#fff179');
    }
  }
  s.flying=s.flying.filter(p=>p.x>-39&&!p.gone);
}
function takeFrame(s) {
  const {t,type,spray,hits,angle,tx,ty,fy,jet,down,spots,drops,flying,sparks,lastHit}=s;
  return JSON.parse(JSON.stringify({t,type,spray,hits,angle,tx,ty,fy,jet,down,spots,drops,flying,sparks,lastHit}));
}
function runShow(delta){
  const s=show;
  if(!s||!s.running)return;
  let remain=Math.min(delta,.16);
  while(remain>0&&s.t<8) {
    const dt=Math.min(1/60,remain);
    remain-=dt;s.t+=dt;
    if(s.spray)stepPaint(s,dt);else stepFlush(s,dt);
    s.sparks=s.sparks.filter(p=>s.t-p.t<.51);
    if(s.t>=[1.15,4.18,7.76][s.takes.length])s.takes.push(takeFrame(s));
  }
  byId('show-time').textContent=Math.max(0,8-s.t).toFixed(1);
  byId('show-hits').textContent=(s.spray?'命中 ':'接住 ')+s.hits;
  byId('show-tip').textContent=SHOWS[s.type][1];
  paintShow(stageCanvas.getContext('2d'),s,result,true);
  if(s.t>=8)finishShow(false);
}
function finishShow(skip){
  if(!show)return;
  showRelease();
  if(!skip) {
    result.sequence=show.takes;
    result.take=2;
    if(giveSticker('show',result)&&!result.choseBadge&&!profile.equipped)result.badge='show';
    saveProfile();enablePin();
    ui['save-note'].textContent=SHOWS[show.type][0]+' · '+(show.spray?'命中 ':'接住 ')+show.hits+' 次，已抓拍 3 张。';
  }
  show=null;
  openScreen('ending');renderResult();
}

const sets=new Map();
function studio(mode){
  if(sets.has(mode))return sets.get(mode);
  const bg=document.createElement('canvas');
  bg.width=950;bg.height=887;
  const ctx=bg.getContext('2d'),v=venueOf(mode);
  const wall=ctx.createLinearGradient(0,0,0,720);
  wall.addColorStop(0,v.walls[0]);wall.addColorStop(1,v.walls[1]);
  box(ctx,0,0,950,887,0,wall);
  for(let x=-55;x<960;x+=80)for(let y=-9;y<740;y+=78){
    box(ctx,x+1,y,78,75,4,(x+y)%3?'#fffdc814':'#12649e11','#fcffeb93',3);
    box(ctx,x+5,y+6,64,4,2,'#ffffff44');
  }
  box(ctx,0,562,950,27,0,v.walls[2],INK,5);
  box(ctx,0,583,950,304,0,'#fffbec',INK,5);
  ctx.beginPath();ctx.lineWidth=3;ctx.strokeStyle='#8cbccc';
  for(let x=-1500;x<2600;x+=185){
    ctx.moveTo(475+(x-475)*.41,583);ctx.lineTo(x,887);
  }
  for(const y of [626,683,766,876]){ctx.moveTo(0,y);ctx.lineTo(950,y);}
  ctx.stroke();
  // Mirror, sink, soap dispenser and potted leaves remain behind the stage.
  box(ctx,-77,83,284,274,25,'#b7d6ea',INK,7);
  box(ctx,-70,94,265,251,17,'#8ad9f7',INK,4);
  for(const [x,w] of [[10,19],[48,7],[133,29]]){
    ctx.beginPath();ctx.moveTo(x,98);ctx.lineTo(x+w,98);ctx.lineTo(x+w-146,340);ctx.lineTo(x-146,340);ctx.closePath();ctx.fillStyle='#ffffffab';ctx.fill();
  }
  box(ctx,-16,412,191,177,10,'#51bdb5',INK,6);
  box(ctx,-44,391,236,45,12,'#fffcec',INK,7);
  box(ctx,104,341,43,56,9,'#ffd444',INK,5);
  box(ctx,118,327,15,16,4,'#fffcff',INK,3);
  box(ctx,110,320,39,10,5,'#fffcff',INK,3);
  for(let i=0;i<7;i++){
    ctx.save();ctx.translate(878,478);ctx.rotate((3-i)*.34);
    oval(ctx,0,-68,23,89,i%2?'#70c75a':'#a8db41',INK,4);
    box(ctx,0,-126,3,115,2,'#15815c');ctx.restore();
  }
  box(ctx,811,476,129,87,22,'#ffe9a0',INK,5);box(ctx,802,465,144,22,5,'#fffbe9',INK,5);
  for(let i=0;i<11;i++){
    const x=(41+i*211)%960,y=93+(41+i*123)%390;
    if(x<185||x>800)continue;
    const r=9+(i%3)*6;oval(ctx,x,y,r,r,'#fffbef50','#ffffff77',2);
    oval(ctx,x-r*.32,y-r*.35,r*.23,r*.16,'#fffeea');
  }
  ctx.fillStyle=ctx.createPattern(view.texture,'repeat');ctx.fillRect(0,0,950,887);
  sets.set(mode,bg);return bg;
}
function ribbon(ctx,points,fill,width){
  for(const [color,w] of [[INK,width+7],[fill,width]]){
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
}
function say(ctx,words,x,y,turn=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(turn);
  const w=words.length*29+32;
  box(ctx,-w/2,-27,w,55,18,'#fffcea',INK,5);
  label(ctx,words,0,1,29);ctx.restore();
}
function drawDye(ctx,s,r) {
  const {tx:x,ty:y,angle:a}=s;
  const suits=r.wearing||profile.wearing;
  const pigment=SKINS[suits.frog].ink;
  const hit=s.t-s.lastHit<.3;
  const mark=p=>p.heart?graphic(ctx,'heart',p.x,p.y,p.r*1.8,p.a*.3):splat(ctx,p.x,p.y,p.r,p.c,1.75,p.a);
  for(const p of s.spots)if(!p.h)mark(p);
  for(let j=0;j<4;j++)splat(ctx,396+j*119,772+(j%2)*46,34+j*5,[pigment,'#fa79a6','#a597ff','#52dac7'][j],3,j);
  ribbon(ctx,[-25,10,189,58,448,80,625,80,812,48,980,10],'#ffefd1',10);
  shade(ctx,x,656,174,52,.28);
  for(let i=-1;i<=1;i+=2){
    const endX=x+i*73,endY=y+20;
    ribbon(ctx,[590+i*75,74,endX,endY],i===1?'#3f81dd':'#3286e8',13);
    ctx.save();ctx.translate(590+i*75,77);ctx.rotate(i*.19);
    box(ctx,-19,-58,40,111,8,i===1?'#ff6294':'#ffe248',INK,6);
    oval(ctx,1,0,10,10,'#fff7d9',INK,4);
    box(ctx,-4,-53,9,32,3,INK);
    ctx.restore();
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(-a*.42+(hit?Math.sin(s.t*50)*.04:0));
  sprite(ctx,OTTER,3,0,189,1.02,1,0,1,suits.otter);
  for(const p of s.spots)if(p.h)mark(p);
  ctx.restore();
  shade(ctx,172,813,163,28,.42);
  sprite(ctx,FROG,s.down?7:0,191,818,1,1,-.025,1,suits.frog);
  for(const d of s.drops){
    const t=clamp((s.t-d.t)/.155,0,1);
    const px=252+(d.x-252)*t,py=683+(d.y-683)*t-285*t*(1-t);
    if(d.heart)graphic(ctx,'heart',px,py,65,t-.55);
    else {
      oval(ctx,px,py,24,19,d.c,INK,3);
      oval(ctx,px-9,py-6,7,4,'#fffac8');
    }
  }
  for(let k=0;k<6;k++) {
    const xx=820+k*17,yy=764-(k%3)*12;
    oval(ctx,xx,yy,12,6,k%2?pigment:'#f697c4',INK,1.8);
  }
  say(ctx,s.hits>28?'工伤算谁的？':s.hits>10?'我刚洗的！':hit?'救命！':'轻点喷！',x,Math.max(157,y-220),.04);
  say(ctx,s.down?'噗哈哈哈！':'就一点点。',164,417,-.06);
}
function drawFlush(ctx,s,r){
  const suits=r.wearing||profile.wearing;
  const foam=s.type==='foam',mouth=697,fy=s.fy,up=mouth-fy;
  shade(ctx,365,818,207,41,.45);
  sprite(ctx,OTTER,7,366,846,1.18,1);
  if(up>28||s.down){
    const size=47+Math.min(26,up*.09);
    for(let j=0;j<5;j++){
      const x=330+(j-2)*22;
      const alt=fy-41+Math.abs(j-2)*7;
      const drift=Math.sin(s.t*6+2*j)*13;
      ctx.beginPath();ctx.moveTo(x-22,710);
      ctx.quadraticCurveTo(x-26+drift,(709+alt)/2,x-size,alt);
      ctx.lineTo(x+size,alt);
      ctx.quadraticCurveTo(x+26-drift,(709+alt)/2,x+22,710);
      ctx.closePath();ctx.fillStyle=['#48bcf8','#84eaff','#e6fffa','#b6f4fc','#37afe8'][j];ctx.fill();
    }
    for(let i=0;i<22;i++){
      const h=(s.t*1.7+i*.328)%1;
      const x=327+(i%2?1:-1)*(45+h*(70+i%5*21)),y=701-(up+90)*h+52*h*h;
      if(foam)view.bubble(ctx,x,y,12+(i%5)*4);
      else oval(ctx,x,y,6+i%4,11+i%6,'#65d9fc','#1984ce',2);
    }
    oval(ctx,330,fy+4,110,24,foam?'#edffff':'#adf4ff','#2987b7',3);
  }
  const frame=s.t-s.lastHit<.25?5:up<46?0:3;
  sprite(ctx,FROG,frame,331,fy,.78,1,Math.sin(s.t*4.5)*.075,1,suits.frog);
  if(foam) {
    oval(ctx,333,fy-135,154,158,'#c4f6ff37','#fff',7);
    oval(ctx,280,fy-243,42,12,'#fffdf7a3');
  }
  shade(ctx,745,762,156,46,.37);
  sprite(ctx,OTTER,s.down?2:0,s.down?765:738,762,.87,s.down?-1:1,0,1,suits.otter);
  box(ctx,506,736,233,72,12,'#cad3e7',INK,6);
  for(let j=0;j<5;j++)box(ctx,532+j*39,775,22,19,2,j%2?'#ffe04f':INK,INK,2);
  box(ctx,546,s.down?722:697,145,s.down?35:60,15,'#d4314f',INK,6);
  oval(ctx,618,s.down?724:701,72,20,'#ff4e5d',INK,5);
  oval(ctx,600,s.down?719:696,41,6,'#ffad91');
  for(const p of s.flying){
    const y=p.y+Math.sin(s.t*4+p.phase)*16;
    if(foam)view.bubble(ctx,p.x,y,41);
    spark(ctx,p.x,y,32,'#ffe550',5,s.t*2,4);
  }
  say(ctx,s.hits>4?'这回真干净了！':s.down?'走你！':'试试水压？',714,340,.05);
  say(ctx,s.hits>=3?'我又回来了。':fy<380?'停一下。':'……',332,Math.max(61,fy-343),-.07);
}
function paintShow(ctx,s,r,live=false){
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,950,887);ctx.clip();
  ctx.drawImage(studio(r.mode||'classic'),0,0);
  if(s.spray)drawDye(ctx,s,r);else drawFlush(ctx,s,r);
  for(const p of s.sparks){
    const t=s.t-p.t;ctx.globalAlpha=clamp(1-t/.51,0,1);
    spark(ctx,p.x+t*p.vx,p.y+t*p.vy+298*t*t,9*(1-t)+3,p.c,4,t*5,1.2);
  }
  ctx.globalAlpha=1;
  if(live&&s.spray&&s.aim){
    oval(ctx,s.aim.x,s.aim.y,42,42,null,'#fffdea',6);
    oval(ctx,s.aim.x,s.aim.y,38,38,null,INK,3);
  }
  if(live&&!s.running){
    box(ctx,257,764,436,82,14,'#fffada',INK,6);
    label(ctx,s.t?'按住画面继续':'按住画面开始加演',475,805,38);
  }
  ctx.restore();
}
