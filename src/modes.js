// Each venue keeps the same gestures, but samples a different objective.
const VENUES = {
  rink: {
    name:'极光溜冰场',tag:'打冰球',icon:'skate',color:'#7ddcff',paper:'#d5f6ff',
    walls:['#85bff8','#b1fcfb','#6694db'],tile:['#dcf7ff','#edfbff'],
    intro:'靠近冰球，点按出招射门。穿上冰鞋更好转弯，先入 3 球赢。',
    tips:['把球打进右边蓝门。按冰鞋键换鞋。','把球打进左边黄门。按冰鞋键换鞋。'],
    guide:'靠近冰球，点按出招射向对方球门，蓄力可以打得更远。空手滑行有惯性，穿冰鞋后更快、更容易刹住。先入 3 球获胜。75 秒时比分相同，球在谁的半场谁输，正中按 51 格彩砖判断。'
  },
  baths: {
    name:'三池温泉', tag:'抢地盘', icon:'baths', color:'#ffad83', paper:'#ffe6c0',
    walls:['#ffa888','#ffdcac','#efa289'], tile:['#fff5d9','#ffefd1'],
    intro:'每池喷满 5 格就占领。踩中冒泡泉眼，会被弹到隔壁池！',
    tips:['占领两座汤池，每池喷满 5 格。','把两座汤池洗到 4 格以下。'],
    guide:'三座汤池各有 9 格，彩砖至少 5 格就归奶蛙。每 30 秒检查，控制至少两池的一方得 1 分，先拿 2 分获胜。泉眼喷发时，会把池里的人弹到箭头指向的汤池。'
  },
  beat: {
    name:'泡泡舞厅', tag:'踩节拍', icon:'beat', color:'#d6adff', paper:'#eee2ff',
    walls:['#7f76ce','#c6a1ef','#878ddf'],tile:['#f4eeff','#e4e3ff'],
    intro:'灯下喷满 8 格攒拍。音乐灯一亮，全员停手摇摆，跟着踩拍！',
    tips:['灯下喷满 8 格，攒够 13 拍。','让灯下少于 8 格，阻止奶蛙攒拍。'],
    guide:'光圈每 10 秒换位。全员摇摆时战斗计时冻结，跟着四次亮灯轻点出招就能给绝招充能。圈内彩砖达到 8 格，每秒给奶蛙积 1 拍。每 30 秒结算，攒到 13 拍奶蛙得分，否则阿拖得分，先拿 2 分获胜。'
  },
  express: {
    name:'卷纸快递站', tag:'抢卷纸', icon:'roll', color:'#7be1df', paper:'#dcf8ef',
    walls:['#78cfec','#a6e3ed','#66bcd2'],tile:['#fffae2','#e3f4f5'],
    intro:'抢卷纸送回自家筐，先送 3 卷赢。看传送带方向，搭个顺风车。',
    tips:['抢卷纸送到左边黄筐，喷中蓝队能抢回。','抢卷纸送到右边蓝筐，拦截黄队能抢回。'],
    guide:'靠近卷纸自动捡起。奶蛙送到左边黄筐，阿拖送到右边蓝筐。场上两条传送带每 8 秒换向。持卷时不能钻马桶，踩己方地面跑得快。命中送货员能打落卷纸。先送 3 卷获胜，75 秒时领先者胜。平局按 51 格判给奶蛙，否则阿拖胜。'
  },
  laundry: {
    name:'滚筒洗衣房',tag:'转转洗',icon:'washer',color:'#fe9abe',paper:'#ffe1f0',
    walls:['#ffadbf','#ffe5c3','#d390b1'],tile:['#fff3f9','#fffcef'],
    intro:'滚筒每 6 秒转 90°。每 12 秒，出口有 7 格彩砖就归奶蛙。',
    tips:['看虚线框，提前喷满 7 格。','盯紧虚线区，别让 7 格彩砖转出去。'],
    guide:'中间滚筒每 6 秒顺时针转 90°，连人和砖一起转。每 12 秒转完检查顶部出口的 12 格。至少 7 格彩砖归奶蛙，否则阿拖得分。先得 3 分获胜。'
  },
  classic: {
    name:'最后一班岗', tag:'经典', icon:'mop', color:'#ffe272', paper:'#fff7cc',
    walls:['#83d8bc','#c6efce','#9ddcca'],tile:['#fffaf0','#f5f7e9'],
    intro:'100 块地砖，奶蛙喷满 51 格就得分。原版规则，没有突发事件。',
    tips:['每 30 秒检查，喷满 51 格得分。','守住至少 50 格净砖。'],
    guide:'每 30 秒检查一次，彩砖满 51 格奶蛙得分，否则阿拖得分。先得 2 分获胜。经典场保留原版规则，没有绝招和突发事件。'
  }
};
const VENUE_IDS=['rink','beat','laundry','baths','express','classic'];
const venueOf=id=>VENUES[id]||VENUES.classic;
const RACKS={
  battery:['电池','回一格气','洗地机加速'],
  seal:['止喷贴','挡一次禁喷','布置止喷贴'],
  boots:['弹簧鞋','冲刺脱困，短暂无敌','冲刺救场，短暂无敌'],
  pail:['翻色桶','瞄准喷出九格彩漆','瞄准泼水洗净九格']
};
const SURPRISE={
  pipe:['水管要爆啦','离开蓝色水道！','水柱冲走彩砖和卷纸'],
  bubbles:['泡泡派对','抢护盾泡泡','碰泡泡，挡一次攻击'],
  encore:['全场续杯','准备连续出招','回气、冷却都加快'],
  twins:['洗地双胞胎','小心第二台机器','两台洗地机一起扫'],
  rush:['地板打蜡','准备往前滑','跑速提升，抢点！'],
  star:['星星空投','冲去抢星星','碰星星，绝招立刻充满']
};
function square(x,y,n) {
  const a=[];
  for(let v=y;v<y+n;v++) for(let u=x;u<x+n;u++){
    const index=gridIndex(u,v);
    if(index>=0) a.push(index);
  }
  return {x,y,n,cells:a,cx:x+n/2,cy:y+n/2};
}
const POOLS=[square(1,1,3),square(6,1,3),square(3,6,3)];
const LIGHTS=[square(0,1,4),square(5,6,4),square(6,0,4),square(1,6,4),square(3,3,4)];
const BASKETS={frog:{x:.32,y:5},otter:{x:9.68,y:5}};
const ROLL_SPOTS=[{x:5,y:5},{x:5,y:2.3},{x:5,y:7.7},{x:5,y:3.6},{x:5,y:6.4}];
const teamNumber=team=>team===FROG?0:1;
const actorCell=a=>gridIndex(clamp(Math.floor(a.x),0,9),clamp(Math.floor(a.y),0,9));
const originAt=(x,y)=>({x:clamp(Math.floor(x),0,9),y:clamp(Math.floor(y),0,9)});
const distToBox=(p,b)=>Math.hypot(p.x-b.cx,p.y-b.cy);

function createRoute(mode) {
  // Every path visits all 100 tiles in 50 passes, two adjacent tiles at a time.
  const steps=[];
  for(const {x,y} of ROUTE) {
    let a,b;
    if (mode==='baths') { a=gridIndex(y,x); b=a+1; }
    else if(mode==='beat') {
      const band=[2,1,3,0,4][y/2];
      a=gridIndex(9-x,band*2);b=a+10;
    } else {a=gridIndex(9-x,8-y);b=a+10;}
    const p=point(a),q=point(b);
    steps.push({x:a%10,y:Math.floor(a/10),cx:(p.x+q.x)/2,cy:(p.y+q.y)/2,indices:[a,b],horizontal:b===a+1});
  }
  return steps;
}

function shuffled(source,random) {
  const out=source.slice();
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}

class NightArena extends Arena {
  constructor(side,mode,random=Math.random) {
    super(side,random);
    this.mode=mode;
    initField(this);
    this.route=createRoute(mode);
    this.order=[];
    this.route.forEach((step,i)=>step.indices.forEach(tile=>this.order[tile]=i+1));
    this.powerPulses=[];
    this.waves=[];
    this.casts=[];
    this.drops=[];
    this.roundBeats=0;
    this.beatTime=-5;
    this.lightOrder=shuffled([0,1,2,3,4],random);
    this.episode=null;
    this.deck=shuffled(Object.keys(SURPRISE),random);
    this.racks.push({x:10.25,y:2.2,item:'boots',label:'弹簧鞋',ready:{frog:0,otter:0}},
                    {x:-.25,y:7.85,item:'pail',label:'翻色桶',ready:{frog:0,otter:0}});
    if (mode==='express') {
      this.parcel={...ROLL_SPOTS[0],x:4.25+random()*1.5,holder:null,ready:1.8,lock:null,lockUntil:0,shield:0,heldSince:0};
      this.actors.forEach((actor,i)=>{
        actor.x=i<2?1.6:8.4;
        actor.y=i%2?6.65:3.35;
        actor.dir=i<2?0:2;
        actor.face=i<2?1:-1;
      });
    }
    for(const a of this.actors) {
      a.power=humanActor(this,a)?50:20;
      a.flashUntil=0;
      a.dashUntil=0;
      a.fastUntil=0;
      a.nextCast=0;
      Object.assign(a.stats,{special:0,perfect:0,erased:0,items:0,deliveries:0,steals:0,pickups:0});
    }
  }

  get nextMark(){
    if(this.mode==='express'||this.mode==='rink')return 75;
    return this.mode==='laundry'?(this.marks.length+1)*12:super.nextMark;
  }
  get lightIndex(){return Math.floor(Math.max(this.tick-1,0)/(10*RATE));}
  spot(ahead=0){return LIGHTS[this.lightOrder[(this.lightIndex+ahead)%this.lightOrder.length]];}
  count(zone){return zone.cells.reduce((sum,i)=>sum+Number(!!this.board[i].color),0);}
  get pools(){return POOLS.map(z=>this.count(z));}
  get bathCount(){return this.pools.filter(n=>n>=5).length;}
  get activeEffect(){return this.episode?.started?this.episode.id:null;}
  get clockBoost(){return this.activeEffect==='encore';}
  get rollActor(){return this.parcel?.holder==null?null:this.actors[this.parcel.holder];}

  futureSteps(count=4) {
    return Array.from({length:count},(_,i)=>this.route[(Math.floor(this.beat/30)+i)%50]);
  }
  routePosition(offset=0) {
    const phase=(this.beat/30+offset)%50;
    const a=this.route[Math.floor(phase)],b=this.route[(Math.floor(phase)+1)%50];
    const f=phase%1;
    const s=Math.hypot(b.cx-a.cx,b.cy-a.cy)>2.1?(f>.5?1:0):f;
    return {x:a.cx+(b.cx-a.cx)*s,y:a.cy+(b.cy-a.cy)*s};
  }
  sweepValue(index,delay=0) {
    const boost=Math.max(0,this.speedUntil-this.t);
    const remaining=((this.order[index]-this.beat/30-delay*2-Math.min(delay,boost)*2)%50+50)%50;
    const fast=Math.min(remaining/4,Math.max(0,boost-delay));
    return fast+(remaining-fast*4)/2;
  }
  moveFactor(a) {
    const carry=this.rollActor===a;
    const friendly=!!this.board[actorCell(a)].color===(a.team===FROG);
    const boost=(this.activeEffect==='rush'?1.36:1)*(a.fastUntil>this.t?1.25:1)*(a.diving?1.87:1);
    if(this.parcel){
      const normalized=3.7/(a.team===FROG?3.28:3.67);
      return normalized*boost*(carry?(friendly?.58:.43):1);
    }
    return boost;
  }
  gain(a,n){a.power=clamp(a.power+n,0,100);}
  wave(x,y,team,size=1,kind='pulse'){
    this.waves.push({x,y,team,size,kind,t:this.t});
  }

  effectCells(a,dir=a.dir,dist=2){
    const [dx,dy]=DIRECTIONS[dir];
    return square(clamp(Math.floor(a.x+dx*dist)-1,0,7),clamp(Math.floor(a.y+dy*dist)-1,0,7),3);
  }

  applyCells(cells,team,a) {
    const add=team===FROG;
    let changed=0;
    for(const index of cells) {
      const tile=this.board[index];
      if(!tile) continue;
      if (!!tile.color!==add) changed++;
      tile.color=add?(a?.id===1?2:1):0;
      tile[add?'ink':'wash']=this.t;
    }
    this.painted+=add?changed:-changed;
    if(a) a.stats[add?'paint':'erased']+=changed;
    return changed;
  }

  canCharge(a) {
    if(this.dance||this.turning||a.dashUntil>this.t)return false;
    if(this.mode==='rink'&&stickReady(this,a))return !a.charge&&!a.warp&&!a.jump&&a.ban<=this.t;
    return super.canCharge(a);
  }
  startCharge(a) {
    if(a.diving)surface(this,a);
    if(a.dashUntil>this.t)return false;
    return super.startCharge(a);
  }
  strongReady(a){
    if(this.mode==='rink'&&stickReady(this,a))return this.chargeLevel(a)===1;
    return super.strongReady(a);
  }
  isPerfect(a){
    if(!a.charge || !this.strongReady(a))return false;
    return this.t-a.charge.start<=1.12+1e-7;
  }
  release(a,dir){
    if(this.mode==='rink'&&a.charge&&stickReady(this,a))return slapShot(this,a,dir);
    const perfect=this.isPerfect(a);
    const released=super.release(a,dir);
    if(!released)return false;
    if(perfect) {
      a.stats.perfect++;
      this.gain(a,7);
      if(a.team===FROG)a.refill-=.58;
      else a.cooldown-=1.2;
      if(humanActor(this,a))this.emit('完美！',a.x,a.y-.56,'pink');
    }
    return true;
  }
  afterSpray(a,cells,big,painted) {
    this.gain(a,4+Math.min(6,painted));
    this.hitCourier(a,cells);
  }
  interrupt(frog) {
    if(frog.diving||frog.dashUntil>this.t || (frog===this.rollActor&&this.parcel.shield>this.t))return false;
    const landed=super.interrupt(frog);
    if(landed && frog===this.rollActor)this.dropRoll(frog);
    return landed;
  }
  strike(a,dir,big=false){
    const hit=a.stats.interrupts;
    if(!super.strike(a,dir,big))return false;
    a.cooldown=this.t+(big?4.25:2.95);
    const p=originAt(a.x,a.y);
    // A short stroke also scrubs underfoot. A charged one washes a broad lane.
    const lane=sprayCells(p.x,p.y,dir,big).slice(0,big?6:3);
    this.casts.push({cells:lane,owner:a.id,team:a.team,at:this.t,kind:'stroke'});
    this.gain(a,7+Math.min(12,6*(a.stats.interrupts-hit)));
    return true;
  }
  smartAim(a,big=false) {
    if(this.mode==='rink'&&nearPuck(this,a))return a.team===FROG?0:2;
    if(a.team===FROG){
      const target=this.rollActor;
      if(target?.team===OTTER){
        const toward=direction(target.x-a.x,target.y-a.y);
        const origin=originAt(a.x,a.y);
        const angles=[toward,...[0,1,2,3].filter(d=>d!==toward)];
        const direct=angles.find(d=>sprayCells(origin.x,origin.y,d,big).includes(actorCell(target)));
        if(direct!==undefined)return direct;
      }
      return super.smartAim(a,big);
    }
    if(this.mode==='express' && this.rollActor?.team===FROG) {
      const p=this.rollActor;
      return direction(p.x-a.x,p.y-a.y);
    }
    const origin=originAt(a.x,a.y);
    return DIRECTIONS.map((_,dir)=>{
      const hits=this.swingTargets(a,dir,big);
      const clean=sprayCells(origin.x,origin.y,dir,big).slice(0,big?6:3).reduce(
        (sum,i)=>sum+(this.board[i].color?this.priority(i):0),0);
      return {dir,value:clean+hits.slice(0,big?2:1).reduce((v,h)=>v+(h.charge?10:4),0)+(dir===a.dir?.15:0)};
    }).sort((a,b)=>b.value-a.value)[0].dir;
  }
  canPower(a){return !this.dance&&!this.turning&&!a.diving&&a.power>=100&&!a.warp&&!a.jump&&!a.charge&&!this.winner&&a.ban<=this.t&&a.dashUntil<=this.t;}
  superMove(a) {
    if(!this.canPower(a))return false;
    a.power=0;
    a.stats.special++;
    a.flashUntil=this.t+2.12;
    for(const delay of [.25,1,1.75]){
      this.powerPulses.push({owner:a.id,at:this.t+delay});
    }
    this.emit(a.team===FROG?'彩虹喷泉！':'龙卷拖把！',a.x,a.y,a.team===FROG?'pink':'blue');
    return true;
  }
  useItem(a) {
    if(this.dance||this.turning||a.diving||!a.item || a.warp)return false;
    if(a.item==='boots') {
      if(a.jump)return false;
      this.cancel(a);
      const [dx,dy]=DIRECTIONS[a.dir];
      a.jump={x:a.x,y:a.y,endX:clamp(a.x+dx*3,.15,9.85),endY:clamp(a.y+dy*3,.15,9.85),start:this.t,duration:.28};
      a.ban=0;a.immune=Math.max(a.immune,this.t+1.1);
      a.dashUntil=this.t+.65;
      a.fastUntil=this.t+2;
      this.wave(a.x,a.y,a.team,.72,'boost');
      this.emit('弹走！',a.x,a.y,'mint');
    } else if(a.item==='pail') {
      const z=this.effectCells(a);
      this.casts.push({team:a.team,owner:a.id,at:this.t+.62,kind:'bucket',cells:z.cells,zone:z});
      this.emit('接好！',a.x,a.y,'yellow');
    } else {
      const battery=a.item==='battery';
      if(!super.useItem(a))return false;
      if(battery&&a.team===OTTER&&this.boosted)a.cooldown=Math.max(this.t,a.cooldown-.7);
    }
    a.item=null;
    a.stats.items++;
    this.gain(a,9);
    return true;
  }
  doCasts() {
    const run=this.powerPulses.filter(p=>p.at<=this.t+1e-7);
    this.powerPulses=this.powerPulses.filter(p=>p.at>this.t+1e-7);
    for(const pulse of run) {
      const a=this.actors[pulse.owner];
      if(a.warp||a.ban>this.t)continue;
      const z=this.effectCells(a,0,0);
      this.casts.push({owner:a.id,team:a.team,cells:z.cells,at:this.t,kind:'super',zone:z});
    }
    for(const cast of this.casts) {
      if(cast.at>this.t+1e-7)continue;
      const a=this.actors[cast.owner];
      const changed=this.applyCells(cast.cells,cast.team,a);
      if(cast.kind!=='super')this.gain(a,Math.min(5,changed));
      if(cast.zone) {
        this.wave(cast.zone.cx,cast.zone.cy,a.team,1.6,cast.kind);
        this.hitCourier(a,cast.cells);
        if(a.team===OTTER)for(const f of this.actors.slice(0,2)) {
          if(cast.cells.includes(actorCell(f))&&this.interrupt(f))a.stats.interrupts++;
        }
      }
    }
    this.casts=this.casts.filter(c=>c.at>this.t+1e-7);
  }
  hitCourier(source,cells){
    const a=this.rollActor;
    if(!a||a.diving||a.team===source.team||a.warp||a.dashUntil>this.t||this.parcel.shield>this.t)return;
    if(!cells.includes(actorCell(a))||a.immune>this.t)return;
    if(a.team===FROG)return; // The otter's interrupt resolves the shield exactly once.
    if(a.guard>this.t) {a.guard=0;a.stats.blocks++;a.immune=this.t+.6;this.emit('挡住啦！',a.x,a.y);return;}
    this.dropRoll(a);
    // Leave a short interception window before the next delivery.
    a.immune=this.t+2.8;
    source.stats.steals++;
  }
  dropRoll(a){
    if(this.rollActor!==a||this.parcel.shield>this.t)return;
    Object.assign(this.parcel,{x:clamp(a.x,.8,9.2),y:clamp(a.y,.8,9.2),holder:null,ready:this.t+.28,lock:a.id,lockUntil:this.t+1.55});
    this.wave(a.x,a.y,a.team,.85,'drop');
    this.emit('掉卷了！',a.x,a.y,'pink');
    a.reaction=this.t+.26;
  }
  takeOrDeliver(){
    const roll=this.parcel;
    if(this.t<roll.ready)return;
    const a=this.rollActor;
    if(!a){
      const candidates=this.actors.filter(p=>!p.warp && !p.diving && !p.jump && !(roll.lock===p.id&&this.t<roll.lockUntil)
        && distance(p,roll)<.72);
      const next=candidates.sort((u,v)=>distance(u,roll)-distance(v,roll))[0];
      if(!next)return;
      Object.assign(roll,{holder:next.id,heldSince:this.t,shield:this.t+.36});
      next.stats.pickups++;this.gain(next,8);
      this.emit('快送回去！',next.x,next.y-.65,'yellow');return;
    }
    if(distance(a,BASKETS[a.team])>1.05)return;
    a.stats.deliveries++;this.gain(a,18);
    this.score[a.team]++;
    this.marks.push({at:this.t,team:a.team,painted:this.painted,carrier:a.id});
    this.wave(a.x,a.y,a.team,1.5,'score');
    const x=4.15+this.random()*1.7+(this.score.frog-this.score.otter)*.6;
    Object.assign(roll,ROLL_SPOTS[this.marks.length%ROLL_SPOTS.length],{x,holder:null,ready:this.t+3.8,shield:0,lock:null});
    if(this.score[a.team]>=3)this.winner=a.team;
  }


  step(){
    if(this.winner)return;
    if(stepBreak(this))return;
    super.step();
    finishFieldStep(this);
  }
  move(a,x,y){
    if(this.mode==='rink')return iceMove(this,a,x,y);
    return super.move(a,x,y);
  }
  beforeMoves(){
    prepareFieldStep(this);
    this.waves=this.waves.filter(w=>this.t-w.t<.62);
    const k=this.tick;
    // Each check has two time slots. The deck has no repeats for a whole match.
    const band=Math.floor(k/(30*RATE));
    const seconds=(k%(30*RATE))/RATE;
    const slot=seconds===5?band*2:seconds===18?band*2+1:-1;
    if(slot>=0&&slot<this.deck.length) {
      const id=this.deck[slot],row=Math.floor(this.random()*8)+1;
      const horizontal=this.random()<.5;
      const cells=this.board.flatMap((_,i)=>{
        const axis=horizontal?Math.floor(i/10):i%10;
        return axis===row||axis===row+1?[i]:[];
      });
      this.episode={id,start:this.t+2.5,until:this.t+(id==='pipe'?3.9:8.5),started:false,cells,row,horizontal};
    }
    const ev=this.episode;
    if(ev && this.t>=ev.start && !ev.started){
      ev.started=true;
      if(ev.id==='bubbles'||ev.id==='star') {
        this.drops=(ev.id==='bubbles'?[[2.25,2.25],[7.75,2.25],[5,5],[2.25,7.75],[7.75,7.75]]:[[5,5]])
          .map(([x,y])=>({x,y,id:ev.id}));
      }
      if(ev.id==='pipe') {
        this.applyCells(ev.cells,OTTER);
        for(const a of this.actors) {
          if(a.warp||!ev.cells.includes(actorCell(a)))continue;
          if(a.dashUntil>this.t)continue;
          if(a.diving)surface(this,a);
          if(a.guard>this.t){a.guard=0;a.stats.blocks++;continue;}
          if(a===this.rollActor)this.dropRoll(a);
          this.cancel(a);
          const side=ev.horizontal?'y':'x',d=a[side]<ev.row+1?-1:1;
          const target=clamp(a[side]+d*1.8,.2,9.8);
          a.jump={x:a.x,y:a.y,endX:side==='x'?target:a.x,endY:side==='y'?target:a.y,start:this.t,duration:.33};
          this.emit('水压超标！',a.x,a.y,'blue');
        }
      }
    }
    if(ev && this.t>=ev.until) {this.episode=null;this.drops=[];}
    for(const a of this.actors) {
      this.gain(a,(humanActor(this,a)?2.55:1.7)/RATE);
      if(this.clockBoost) {
        if(a.gas<2)a.refill-=1.4/RATE;
        if(a.cooldown>this.t)a.cooldown-=1.4/RATE;
      }
    }
  }
  beforeSweep(){
    this.doCasts();
    if(this.activeEffect==='twins' && Math.floor(this.beat/30)<Math.floor((this.beat+(this.boosted?2:1))/30)){
      this.applyCells(this.route[(Math.floor(this.beat/30)+25)%50].indices,OTTER);
    }
  }
  terrain(a){
    if(this.mode==='express')rideBelt(this,a);
    if(a.diving)return;
    const ownTrap=this.traps.length;
    super.terrain(a);
    if(a.warp)return;
    if(ownTrap!==this.traps.length)this.wave(a.x,a.y,OTTER,.6,'drop');
    const i=this.drops.findIndex(d=>distance(d,a)<.68);
    if(i<0)return;
    const [d]=this.drops.splice(i,1);
    if(d.id==='star') {
      a.power=100;this.emit('绝招满啦！',a.x,a.y,'yellow');
    } else {
      a.guard=this.t+5;
      a.fastUntil=this.t+3;
      this.emit('泡泡护体！',a.x,a.y,'mint');
    }
    this.wave(a.x,a.y,a.team,.8,'boost');
    if(!this.drops.length)this.episode=null;
  }
  evaluateGoal(){
    if(this.mode==='rink'){stepPuck(this);return;}
    if(this.mode==='laundry'){laundryGoal(this);return;}
    if(this.mode==='express'){
      this.takeOrDeliver();
      if(this.tick>=75*RATE && !this.winner) {
        this.tiebreak=this.score.frog===this.score.otter;
        this.winner=this.tiebreak?(this.painted>=51?FROG:OTTER):(this.score.frog>this.score.otter?FROG:OTTER);
      }
      return;
    }
    if(this.mode==='beat' && this.tick%RATE===0 && this.count(this.spot())>=8) {
      this.roundBeats++;
      this.beatTime=this.t;
    }
    if(this.tick!==this.nextMark*RATE)return;
    const metric=this.mode==='baths'?this.bathCount:this.roundBeats;
    const team=metric>=(this.mode==='baths'?2:13)?FROG:OTTER;
    this.score[team]++;
    this.marks.push({at:this.t,metric,painted:this.painted,team});
    this.roundBeats=0;
    if(this.score[team]===2)this.winner=team;
  }


  priority(index,delay=0){
    if(this.mode==='laundry')return laundryTarget(this,delay).cells.includes(index)?4.8:.24;
    if(this.mode==='beat') {
      const ahead=(this.tick+delay*RATE)>(this.lightIndex+1)*10*RATE?1:0;
      return this.spot(ahead).cells.includes(index)?5:.2;
    }
    if(this.mode==='baths') {
      const target=POOLS.find(p=>p.cells.includes(index));
      if(!target)return .15;
      const n=this.count(target);
      return n<=5?3.35:n<=7?2.15:1.05;
    }
    return 1;
  }
  shotValue(cells,delay=0){
    if(this.mode==='express')return super.shotValue(cells,delay);
    let sum=0;
    for(const i of cells) {
      const wait=this.sweepValue(i);
      if(this.board[i].color&&wait>delay)continue;
      const life=this.sweepValue(i,delay);
      sum+=this.priority(i,delay)*(life<.5?.16:life<1.5?.72:1);
    }
    return sum;
  }
  aiTools(a) {
    if(a.charge||a.jump||a.warp)return;
    if(a.item==='battery' && (a.team===FROG?a.gas<2:!this.boosted))this.useItem(a);
    if(a.item==='seal' && (a.team===FROG?a.guard<=this.t:!!this.actors.slice(0,2).find(f=>distance(a,f)<2)))this.useItem(a);
    if(a.item==='boots' && (this.rollActor===a||a.ban>this.t||this.random()<.008))this.useItem(a);
    if(a.item==='pail'&&this.random()<.1)this.useItem(a);
    if(this.canPower(a)){
      const z=this.effectCells(a,0,0);
      if(this.parcel||z.cells.some(i=>this.priority(i)>2&&!!this.board[i].color===(a.team===OTTER)))this.superMove(a);
    }
  }
  courierAI(a){
    if(a.warp||a.jump){this.move(a,0,0);return;}
    const other=this.rollActor,home=BASKETS[a.team];
    const scoreSoon=other===a;
    const roll=this.parcel;
    const opponent=other && other.team!==a.team ? other:null;
    const lead=a.id===0||a.id===2;
    const sign=a.team===FROG?-1:1;
    const waiting=this.t<roll.ready;
    const ally=this.actors[a.id^1];
    const escort=other?.team===a.team;
    let dest;
    if(scoreSoon) {
      dest=home;
      this.aim(a,sign<0?2:0);
    } else if(escort) {
      dest={x:clamp(other.x+sign*.5,1,9),y:clamp(other.y+1.6,1,9)};
    } else if(opponent) {
      dest={x:clamp(other.x-sign*(lead?1.15:.45),.6,9.4),y:other.y};
    } else if (roll.lock===a.id&&this.t<roll.lockUntil) {
      dest={x:roll.x+sign*1.5,y:roll.y};
    } else if((distance(ally,roll)<distance(a,roll)-.4&&!lead)||waiting) {
      dest={x:roll.x+sign*(lead?1.1+.3*Math.sin(this.t+a.id):1.9),y:roll.y+(lead?-.6:1)};
    } else dest=roll;
    this.aiTools(a);
    const foe=opponent||this.actors.filter(f=>a.team!==f.team&&!f.warp).sort((l,r)=>distance(l,a)-distance(r,a))[0];
    if(this.t>=a.nextShot && this.canCharge(a)) {
      const close=foe&&distance(foe,a)<(opponent?2.45:1.65)&&(!opponent||this.t>roll.shield);
      if(close||(a.team===FROG&&!scoreSoon&&!opponent&&waiting&&roll.ready-this.t>1&&this.t%3<.3)) {
        const aim=close?foe:dest;
        const dir=direction(aim.x-a.x,aim.y-a.y);
        if(!scoreSoon&&(opponent||!waiting&&other||waiting&&roll.ready-this.t>1.5)) {
          this.startCharge(a);
          this.release(a,dir);
          a.nextShot=this.t+.66+this.random()*.48;
        }
      }
    }
    this.approach(a,dest);
  }
  frogAI(a){
    if(this.mode==='rink'){hockeyAI(this,a);return;}
    if(this.parcel){this.courierAI(a);return;}
    this.aiTools(a);
    super.frogAI(a);
  }
  otterAI(a){
    if(this.mode==='rink'){hockeyAI(this,a);return;}
    if(this.parcel){this.courierAI(a);return;}
    if(a.warp||a.jump){this.move(a,0,0);return;}
    if(a.charge) {
      this.move(a,0,0);
      if(this.t-a.charge.start>.85) this.release(a,this.smartAim(a,true));
      return;
    }
    this.aiTools(a);
    let zone;
    if(this.mode==='baths'){
      const poolOrder=POOLS.map((z,i)=>{
        const n=this.count(z);
        const peer=this.actors[a.id^1];
        return {z,v:(n>=5?8:n*.85)-distToBox(a,z)*.42-(distToBox(peer,z)<2?5:0)+(i===a.id-2?.5:0)};
      });
      zone=poolOrder.sort((a,b)=>b.v-a.v)[0].z;
    }else if(this.mode==='laundry')zone=laundryTarget(this);
    else zone=this.spot(this.t>((this.lightIndex+1)*10-.42)?1:0);
    const frog=this.actors.slice(0,2).filter(f=>!f.warp).sort((l,r)=>distance(a,l)-distance(a,r))[0];
    const threat=frog?.charge && this.t-frog.charge.start>.738&&distance(a,frog)<2.37;
    const near=distToBox(a,zone)<1.85;
    const count=this.count(zone);
    if(this.canCharge(a)&&this.t>a.nextCast){
      if(threat||near&&count>=2) {
        if(threat) this.strike(a,direction(frog.x-a.x,frog.y-a.y));
        else if((count>=4&&this.t<this.nextMark-.86)&&this.random()<.5)this.startCharge(a);
        else this.strike(a,this.smartAim(a));
        a.nextCast=this.t+.7;
      } else if(frog && distance(a,frog)<1.5&&!!frog.charge&&this.t-frog.charge.start>.69) {
        this.strike(a,direction(frog.x-a.x,frog.y-a.y));
      }
    }
    const chase=frog&&count<2&&distToBox(frog,zone)<3.5;
    const dest=chase?frog:{x:zone.cx+(a.id%2?.57:-.57),y:zone.cy+Math.sin(this.t*2+a.id)*.77};
    this.approach(a,dest);
  }

}
