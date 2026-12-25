// The two characters share one training board. Levels change one equipped move at a time.
const LEVEL_GATES=[0,8,18,32,48,66,86,108,132];
const LEVEL_TITLES=['跟班','见习生','值班员','熟练工','小队长','带教师傅','领班','金牌搭档','夜班传说'];
const MOVES={
  dive:{name:'潜行',names:['屎遁','水遁'],icon:'dive',color:'#ffe56b',recovery:7,
    sizes:[1.65,2.25,2.95],explain:'奶蛙钻进彩砖，阿拖潜入净砖。加速并躲开拦截，离开己方砖会现身。',stat:'潜行时间',unit:' 秒'},
  dash:{name:'飞驰',names:['喷射冲刺','滑铲清扫'],icon:'sprint',color:'#8ddffa',recovery:8,
    sizes:[2.4,3.2,4],explain:'朝面向的方向冲刺，沿路喷色或洗地，能解除禁喷。',stat:'冲刺距离',unit:' 格'},
  ward:{name:'守护',names:['奶盖盾','泡沫盾'],icon:'ward',color:'#ffb1d1',recovery:10,
    sizes:[1.8,2.5,3.3],explain:'张开泡泡给自己和附近队友挡一次攻击，同时处理脚下十字形的地砖。',stat:'护盾半径',unit:' 格'}
};
const TRAIN_JOBS={
  rink:['亲手打中冰球','亲手打中冰球',s=>s.slaps>0],
  beat:['摇摆时踩中 2 拍','摇摆时踩中 2 拍',s=>s.grooves>=2],
  laundry:['乘滚筒转一次','乘滚筒转一次',s=>s.spins>0],
  baths:['搭乘一次喷泉','搭乘一次喷泉',s=>s.springs>0],
  express:['亲手拿到卷纸','亲手拿到卷纸',s=>s.pickups>0],
  classic:['完成一次蓄喷','完成一次强拦',(s,team)=>team===FROG?s.charged>0:s.strongSwings>0]
};
function gradeBook(){
  return {xp:0,puddings:1,active:'dive',grades:{dive:1,dash:0,ward:0},jobs:{}};
}
function levelOf(book){return LEVEL_GATES.filter(x=>book.xp>=x).length;}
function pointsIn(book){return levelOf(book)-Object.values(book.grades).reduce((a,b)=>a+b,0);}
function restoreBook(p,saved){
  const b=p.training;
  if(!saved||typeof saved!=='object'){
    b.xp=Math.min(LEVEL_GATES.at(-1),p.matches*6+p.wins*2);
    b.puddings=1+Math.min(12,p.matches);
    return;
  }
  b.xp=Math.min(LEVEL_GATES.at(-1),safeCount(saved.xp));
  b.puddings=Math.min(999,safeCount(saved.puddings));
  for(const id of Object.keys(MOVES)){
    const grow=clamp(safeCount(saved.grades?.[id])-b.grades[id],0,Math.min(3-b.grades[id],pointsIn(b)));
    b.grades[id]+=grow;
  }
  if(typeof saved.active==='string'&&Object.hasOwn(MOVES,saved.active)&&b.grades[saved.active]>0)b.active=saved.active;
  for(const id of VENUE_IDS)b.jobs[id]=safeCount(saved.jobs?.[id]);
}
function trainMatch(r,p){
  const b=p.training,job=TRAIN_JOBS[r.mode];
  const done=!!job?.[2](r.stats,r.side);
  const start=levelOf(b),old=b.xp;
  const exp=6+2*Number(r.winner===r.side)+2*Number(done);
  b.xp=Math.min(b.xp+exp,LEVEL_GATES.at(-1));
  if(done)b.jobs[r.mode]=(b.jobs[r.mode]||0)+1;
  const treats=start<LEVEL_GATES.length?1:0;
  b.puddings=Math.min(999,b.puddings+treats);
  r.growth={old:start,level:levelOf(b),xp:b.xp-old,job:done,treats};
}
function feed(){
  const book=profile.training;
  if(book.puddings<=0||levelOf(book)===LEVEL_GATES.length)return false;
  book.puddings--;
  book.xp=Math.min(LEVEL_GATES.at(-1),book.xp+4);
  saveProfile();
  return true;
}
function develop(id){
  const b=profile.training;
  if(!Object.hasOwn(MOVES,id)||b.grades[id]>=3||pointsIn(b)<=0)return false;
  b.grades[id]++;b.active=id;
  saveProfile();return true;
}
function equip(id){
  const b=profile.training;
  if(!Object.hasOwn(MOVES,id)||!b.grades[id])return false;
  b.active=id;saveProfile();return true;
}
function friendlyFloor(g,a){return !!g.board[actorCell(a)].color===(a.team===FROG);}
function techniqueName(a){return MOVES[a.technique].names[teamNumber(a.team)];}
function setTechnique(g,b){
  if(!g.route)return;
  g.player.technique=b.active;
  g.player.grade=b.grades[b.active];
}
function findDive(g,a){
  if(friendlyFloor(g,a))return {x:a.x,y:a.y};
  // Immediately after recoil the original tile may be two cells away.
  if(a.queueDive&&g.t<=a.queueDive.until&&friendlyFloor(g,a.queueDive))return point(actorCell(a.queueDive));
  const near=originAt(a.x,a.y);
  let best=null,dist=1.62;
  for(let y=near.y-2;y<=near.y+2;y++)for(let x=near.x-2;x<=near.x+2;x++){
    const k=gridIndex(x,y);
    if(k<0||!!g.board[k].color!==(a.team===FROG))continue;
    const spot=point(k),length=distance(a,spot);
    if(length<dist){best=spot;dist=length;}
  }
  return best;
}
function techniqueStop(g,a){
  if(g.winner||g.dance||g.turning)return '等等';
  if(a.diving)return '';
  if(a.techReady>g.t)return Math.ceil(a.techReady-g.t)+' 秒';
  if(a.jump||a.warp)return '落地再用';
  if(a.technique==='dive'){
    if(g.rollActor===a)return '持卷中，不能潜行';
    if(a.ban>g.t)return '禁喷中';
    if(!findDive(g,a))return a.team===FROG?'先喷色，靠近彩砖':'先靠近干净的地砖';
  }
  return '';
}
function surface(g,a,dry=false){
  if(!a.diving)return;
  a.diving=false;a.offTrack=0;
  a.vx*=.48;a.vy*=.48;
  g.wave(a.x,a.y,a.team,.64);
  if(dry)g.emit('露馅了！',a.x,a.y,'white');
}
function performTechnique(g,a){
  if(a.jump?.recoil&&a.technique==='dive'&&a.techReady<=g.t&&!g.dance&&!g.turning&&!g.winner&&g.rollActor!==a){
    a.queueDive={x:a.jump.x,y:a.jump.y,team:a.team,until:a.jump.start+a.jump.duration+.08};
    return true;
  }
  const reason=techniqueStop(g,a);
  if(reason){
    if(humanActor(g,a)&&a.techReady<=g.t&&!g.dance&&!g.turning)g.emit(reason,a.x,a.y,'white');
    return false;
  }
  if(a.diving){surface(g,a);return true;}
  const m=MOVES[a.technique],size=m.sizes[a.grade-1];
  g.cancel(a);
  if(a.technique==='dive'){
    const spot=findDive(g,a);
    a.x=spot.x;a.y=spot.y;a.diving=true;a.offTrack=0;
    a.skillEnd=g.t+size;a.stats.dives++;
    g.wave(a.x,a.y,a.team,.73);
  }else if(a.technique==='dash'){
    const [dx,dy]=DIRECTIONS[a.dir];
    const j={x:a.x,y:a.y,start:g.t,duration:.32,endX:clamp(a.x+dx*size,.1,9.9),endY:clamp(a.y+dy*size,.1,9.9),dash:true};
    a.jump=j;a.dashUntil=g.t+.42;a.ban=0;a.vx=0;a.vy=0;
    const cells=new Set();
    for(let i=0;i<=12;i++)cells.add(actorCell({x:a.x+(j.endX-a.x)*i/12,y:a.y+(j.endY-a.y)*i/12}));
    g.applyCells([...cells],a.team,a);
    g.wave(a.x,a.y,a.team,.82,'boost');
  }else{
    for(const other of g.actors)if(a.team===other.team&&distance(a,other)<=size&&!other.warp){
      other.guard=Math.max(other.guard,g.t+4);
      other.fastUntil=Math.max(other.fastUntil,g.t+1.5);
      if(other!==a)a.stats.links++;
    }
    const {x,y}=originAt(a.x,a.y);
    g.applyCells([[0,0],...DIRECTIONS].map(([u,v])=>gridIndex(x+u,y+v)).filter(i=>i>=0),a.team,a);
    g.wave(a.x,a.y,a.team,size,'ward');
  }
  a.techReady=g.t+m.recovery;
  a.stats.tech++;
  g.emit(techniqueName(a)+'！',a.x,a.y,a.team===FROG?'yellow':'blue');
  return true;
}
