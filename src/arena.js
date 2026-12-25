const RATE = 60;
const REFILL = 2.25;
const CHARGE_TIME = .8;
const MARKS = [30, 60, 90];
const FROG = 'frog';
const OTTER = 'otter';
// In a friend match every occupied seat gets the same timing and item rules.
const humanActor = (g,a) => g.online ? !!a.human : a===g.player;
const NAMES = {frog: '奶蛙喷射队', otter: '阿拖清扫队'};
const DIRECTIONS = [[1,0],[0,1],[-1,0],[0,-1]];
const PORTALS = [{x:-.25,y:.55},{x:10.22,y:9.44}];
const ROUTE = Array.from({length:50}, (_, step) => {
  const band = Math.floor(step / 10);
  const column = step % 10;
  return {x: band % 2 ? 9-column : column, y: band*2};
});
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
const direction = (x,y) => Math.abs(x) >= Math.abs(y) ? (x>=0?0:2) : (y>=0?1:3);
const gridIndex = (x,y) => x>=0 && y>=0 && x<10 && y<10 ? y*10+x : -1;
const point = index => ({x:index%10+.5,y:Math.floor(index/10)+.5});

const SWINGS = {
  light:{range:3.05,halfAngle:Math.atan(1/.65),cooldown:4,duration:.32},
  heavy:{range:3.35,halfAngle:Math.atan(1/.25),cooldown:5.4,duration:.42}
};
const swingSpec = strong => strong ? SWINGS.heavy : SWINGS.light;

function withinSwing(source, target, dir, strong) {
  const [dx,dy] = DIRECTIONS[dir];
  const x=target.x-source.x, y=target.y-source.y;
  const {range,halfAngle} = swingSpec(strong);
  const radius=Math.hypot(x,y);
  return radius<=range && x*dx+y*dy>=radius*Math.cos(halfAngle)-1e-7;
}

function sprayCells(x, y, dir, big) {
  const [dx,dy] = DIRECTIONS[dir];
  const cells = [];
  for (let step=0; step<(big?4:3); step++) {
    for (let row=0; row<(big?2:1); row++) {
      const index = gridIndex(x+dx*step-dy*row,y+dy*step+dx*row);
      if (index>=0) cells.push(index);
    }
  }
  return cells;
}

class Arena {
  constructor(side, random = Math.random) {
    this.side = side;
    this.random = random;
    this.t = 0;
    this.tick = 0;
    this.painted = 0;
    this.board = Array.from({length:100}, () => ({color:0, ink:-10, wash:-10}));
    this.score = {frog:0,otter:0};
    this.marks = [];
    this.events = [];
    this.actions = [];
    this.beat = 0;
    this.sweepHistory = [];
    this.speedUntil = 0;
    this.splatters = [];
    this.traps = [];
    this.racks = [
      {x:-.28,y:3.32,item:'battery',ready:{frog:0,otter:0}},
      {x:10.27,y:6.64,item:'seal',ready:{frog:0,otter:0}}
    ];
    const spawn = [[2.5,6.15,FROG,'奶蛙'],[7.05,7.5,FROG,'莓莓'],[1.22,2.55,OTTER,'阿拖'],[8.5,2.4,OTTER,'阿刷']];
    this.actors = spawn.map(([x,y,team,name],id) => ({
      x,y,team,name,id,dir:id%2?2:0,face:id%2?-1:1,moving:false,walk:0,
      gas:2, refill:0, charge:null, jump:null, ban:0, immune:0, guard:0, strike:0, strongStrike:false,
      reaction:0, surprise:0, cooldown:0, warp:null, warpReady:0, item:null,
      nextThink:0, nextShot:.3+random()*.8, plan:null,
      stats:{shots:0,charged:0,paint:0,swings:0,strongSwings:0,interrupts:0,batteries:0,seals:0,blocks:0,warps:0}
    }));
    this.player = this.actors[side===FROG?0:2];
    this.winner = '';
    this.input = {x:0,y:0};
  }

  emit(text, x, y, tone='mint') {
    this.events.push({text,x,y,tone,t:this.t});
  }

  aim(actor, dir) {
    actor.dir = dir;
    const [dx] = DIRECTIONS[dir];
    if (dx) actor.face = dx;
  }

  get nextMark() { return MARKS[this.marks.length] ?? 90; }
  get boosted() { return this.t<this.speedUntil-1e-7; }

  routePosition(offset=0) {
    const wave = (this.beat/30+offset)%50;
    const current = ROUTE[Math.floor(wave)];
    const next = ROUTE[(Math.floor(wave)+1)%50];
    const blend = wave%1;
    if (current.y===8 && next.y===0) {
      return blend<.5 ? {x:9.5+blend,y:9} : {x:blend-.5,y:1};
    }
    return {x:.5+current.x+(next.x-current.x)*blend,y:1+current.y+(next.y-current.y)*blend};
  }

  futureSteps(count=4) {
    const first = Math.floor(this.beat/30);
    return Array.from({length:count}, (_,i) => ROUTE[(first+i)%50]);
  }

  sweepValue(index, delay=0) {
    const y = Math.floor(index/10);
    const x = index%10;
    const band = Math.floor(y/2);
    const order = band*10+(band%2?9-x:x)+1;
    const boost = Math.max(0,this.speedUntil-this.t);
    const progress = this.beat/30+delay*2+Math.min(delay,boost)*2;
    const remaining = ((order-progress)%50+50)%50;
    const fast = Math.min(remaining/4,Math.max(0,boost-delay));
    return fast + (remaining-fast*4)/2;
  }

  shotValue(cells, delay=0) {
    const timeToCheck = this.nextMark-this.t-delay;
    return cells.reduce((value,index) => {
      const lifetime = this.sweepValue(index,delay);
      if (this.board[index].color && this.sweepValue(index)>delay || lifetime<.48) return value;
      const survives = timeToCheck<=lifetime && timeToCheck>=-.08;
      return value + .27 + 1.06*Math.min(1,lifetime/22) + (survives ? (timeToCheck<7?1.6:.36) : 0);
    }, 0);
  }

  smartAim(actor, big=false) {
    const x = clamp(Math.floor(actor.x),0,9);
    const y = clamp(Math.floor(actor.y),0,9);
    if (actor.team===OTTER) {
      return DIRECTIONS.map((_,dir)=>({
        dir,value:this.swingTargets(actor,dir,big).slice(0,big?2:1).reduce(
          (sum,target)=>sum+3+Number(!!target.charge)*2-distance(actor,target)*.4,dir===actor.dir?.2:0)
      })).sort((a,b)=>b.value-a.value)[0].dir;
    }
    return DIRECTIONS.map((_,dir) => ({
      dir,value:this.shotValue(sprayCells(x,y,dir,big))+(dir===actor.dir?.28:0)
    })).sort((a,b)=>b.value-a.value)[0].dir;
  }

  canCharge(actor) {
    if (actor.charge || actor.warp || actor.jump) return false;
    return actor.team===FROG ? actor.gas>0 && this.t>=actor.ban : this.t>=actor.cooldown;
  }

  startCharge(actor) {
    if (!this.canCharge(actor)) return false;
    actor.charge = {start:this.t};
    return true;
  }

  cancel(actor) { actor.charge = null; }

  chargeLevel(actor) {
    return actor.charge ? clamp((this.t-actor.charge.start+1e-7)/CHARGE_TIME,0,1) : 0;
  }

  strongReady(actor) {
    return this.chargeLevel(actor)===1 && (actor.team===OTTER || actor.gas===2);
  }

  spend(actor, amount) {
    if (actor.gas===2) actor.refill = this.t+this.refillTime(actor);
    actor.gas -= amount;
  }

  refillTime(actor) { return humanActor(this,actor) ? 2.05 : REFILL; }

  release(actor, dir) {
    if (!actor.charge) return false;
    const big=this.strongReady(actor);
    this.cancel(actor);
    if (!this.canCharge(actor)) return false;
    if (actor.team===OTTER) return this.strike(actor,dir,big);
    this.aim(actor,dir);
    this.spend(actor,big?2:1);
    const x = clamp(Math.floor(actor.x),0,9);
    const y = clamp(Math.floor(actor.y),0,9);
    const [dx,dy] = DIRECTIONS[dir];
    const recoil = big?2:1;
    actor.jump = {
      x:actor.x,y:actor.y,endX:clamp(actor.x-dx*recoil,.04,9.96),
      endY:clamp(actor.y-dy*recoil,.04,9.96),start:this.t,duration:big?.39:.26,recoil:true
    };
    actor.stats.shots++;
    actor.stats.charged += Number(big);
    const cells=sprayCells(x,y,dir,big);
    if(actor.feast)cells.push(...feastLane(this,actor,dir,big));
    this.paintQueue.push({actor,cells,big});
    this.splatters.push({x:actor.x,y:actor.y,dx,dy,t:this.t,color:actor.id+1,big});
    return true;
  }

  interrupt(frog) {
    if (this.t<frog.immune || frog.warp) return false;
    if (this.t<frog.guard) {
      frog.guard=0;
      frog.immune=this.t+.6;
      frog.stats.blocks++;
      this.emit('贴纸挡住了！',frog.x,frog.y,'mint');
      return false;
    }
    const wasCharging = !!frog.charge;
    this.cancel(frog);
    frog.ban = this.t+1;
    frog.immune = this.t+3;
    frog.reaction = this.t+.42;
    this.emit(wasCharging?'拉不出来！':'禁喷！',frog.x,frog.y,'white');
    return true;
  }

  swingTargets(actor, dir, strong) {
    return this.actors.filter(other=>other.team===FROG && !other.diving && !other.warp && this.t>=other.immune
      && withinSwing(actor,other,dir,strong))
      .sort((a,b)=>Number(!!b.charge)-Number(!!a.charge)||distance(actor,a)-distance(actor,b));
  }

  strike(actor, dir, strong=false) {
    if (actor.warp || this.t<actor.cooldown || actor.team!==OTTER) return false;
    const {cooldown,duration}=swingSpec(strong);
    actor.strike = this.t+duration;
    actor.strongStrike=strong;
    actor.swingOrigin={x:actor.x,y:actor.y,dir};
    actor.cooldown = this.t+cooldown;
    actor.stats.swings++;
    actor.stats.strongSwings+=Number(strong);
    this.aim(actor,dir);
    for(const target of this.swingTargets(actor,dir,strong).slice(0,strong?2:1)) {
      actor.stats.interrupts+=Number(this.interrupt(target));
    }
    if(actor.feast){
      const cells=feastLane(this,actor,dir,strong);
      if(this.casts)this.casts.push({cells,owner:actor.id,at:this.t,team:actor.team,kind:'stroke'});
      else for(const i of cells){
        if(this.board[i].color)this.painted--;
        this.board[i].color=0;this.board[i].wash=this.t;
      }
    }
    this.emit(strong?'强拦截！':'拦截！',actor.x,actor.y,'blue');
    return true;
  }

  trapCells(actor) {
    return {x:clamp(Math.floor(actor.x)-Number(actor.dir===2),0,8),
      y:clamp(Math.floor(actor.y)-Number(actor.dir===3),0,8)};
  }

  useItem(actor) {
    if (!actor.item || actor.warp) return false;
    if(actor.item!=='seal'&&actor.item!=='battery')return eatLunch(this,actor);
    if (actor.team===FROG) {
      if (actor.item==='battery') {
        if (actor.gas===2) {
          this.emit('气已满',actor.x,actor.y,'white');
          return false;
        }
        actor.gas++;
        actor.stats.batteries++;
        this.emit('气 +1',actor.x,actor.y,'yellow');
      } else {
        if (this.t<actor.guard) return false;
        actor.guard=this.t+5;
        actor.stats.seals++;
        this.emit('贴纸护身！',actor.x,actor.y,'mint');
      }
      actor.item=null;
      return true;
    }
    if (actor.item==='battery') {
      this.speedUntil = Math.max(this.speedUntil,this.t+3);
      actor.stats.batteries++;
      this.emit('洗地机加速！',actor.x,actor.y,'blue');
    } else {
      this.traps.push({...this.trapCells(actor),until:this.t+4});
      actor.stats.seals++;
      this.emit('止喷贴！',actor.x,actor.y,'pink');
    }
    actor.item = null;
    return true;
  }

  move(actor,x,y) {
    actor.moving = false;
    if (actor.warp) {
      if (this.t>=actor.warp.until) {
        const exit=PORTALS[actor.warp.exit];
        actor.x=exit.x<0?.95:9.05;
        actor.y=exit.y;
        actor.warp=null;
        actor.reaction=this.t+.24;
        actor.stats.warps++;
      }
      return;
    }
    if (actor.jump) {
      const j=actor.jump;
      const fraction=clamp((this.t-j.start)/j.duration,0,1);
      const eased=1-(1-fraction)**1.5;
      actor.x=j.x+(j.endX-j.x)*eased;
      actor.y=j.y+(j.endY-j.y)*eased;
      if (fraction>=1) actor.jump=null;
      return;
    }
    const length = Math.hypot(x,y);
    if (!length) return;
    const speed = (actor.team===FROG ? 3.28 : 3.67)*(actor.charge ? .47 : 1)*(this.moveFactor?.(actor)??1);
    actor.x=clamp(actor.x+x/Math.max(1,length)*speed/RATE,-.36,10.36);
    actor.y=clamp(actor.y+y/Math.max(1,length)*speed/RATE,.2,9.8);
    actor.moving=true;
    actor.walk+=speed/RATE;
    if (!actor.charge && this.t>=actor.strike) this.aim(actor,direction(x,y));
    const entry=PORTALS.findIndex(portal=>distance(actor,portal)<.43);
    if (actor.warpReady<=this.t && entry>=0 && !actor.diving && this.parcel?.holder!==actor.id) {
      this.cancel(actor);
      actor.warp={exit:1-entry,until:this.t+.8};
      actor.warpReady=this.t+8;
      this.emit('咕噜噜',actor.x,actor.y,'blue');
    }
  }

  approach(actor,target) {
    const x=target.x-actor.x, y=target.y-actor.y;
    const scale=Math.max(.3,Math.hypot(x,y));
    this.move(actor,x/scale,y/scale);
  }

  planFrog(actor) {
    const wait = actor.gas===2 ? 0 : Math.max(0,actor.refill-this.t)+(actor.gas===0?this.refillTime(actor):0);
    const urgent = this.nextMark-this.t<1.25;
    const big = actor.gas===2 || !urgent;
    const other = this.actors[1-actor.id];
    const reserved=other.plan ? sprayCells(Math.floor(other.plan.x),Math.floor(other.plan.y),other.plan.dir,other.plan.big) : [];
    const enemies = this.actors.slice(2);
    let best = {value:-Infinity,x:actor.x,y:actor.y,dir:actor.dir,big};
    for (let y=0;y<10;y++) {
      for (let x=0;x<10;x++) {
        const pos = {x:x+.5,y:y+.5};
        const travel = distance(actor,pos);
        if (travel>5.9) continue;
        const approached = travel/3.28;
        const delay = Math.max(approached,big?wait:0)+(big?.84:.12);
        const risk = enemies.reduce((sum,enemy) => sum + (enemy.cooldown<this.t+delay ? Math.max(0,2.5-distance(enemy,pos)) : 0),0);
        for (let dir=0;dir<4;dir++) {
          const cells = sprayCells(x,y,dir,big);
          const overlap = cells.reduce((sum,index)=>sum+Number(reserved.includes(index)),0);
          const value = this.shotValue(cells,delay)-travel*.32-risk*.95-overlap*.72+this.random()*.24;
          if (value>best.value) best={...pos,value,dir,big};
        }
      }
    }
    return best;
  }

  frogAI(actor) {
    if (actor.warp || actor.jump) {
      this.move(actor,0,0);
      return;
    }
    if (actor.charge) {
      this.move(actor,0,0);
      if (this.t-actor.charge.start>=actor.plan.hold) {
        this.release(actor,actor.plan.dir);
        actor.plan=null;
        actor.nextThink=this.t+.25;
        actor.nextShot=this.t+.22+this.random()*.24;
      }
      return;
    }
    if (!actor.plan || this.t>=actor.nextThink) {
      actor.plan=this.planFrog(actor);
      actor.nextThink=this.t+.48+this.random()*.25;
    }
    const plan=actor.plan;
    const canShoot=this.t>=actor.nextShot && this.t>=actor.ban;
    if (distance(actor,plan)<.27 && canShoot && actor.gas>=(plan.big?2:1)) {
      this.aim(actor,plan.dir);
      if (this.startCharge(actor)) plan.hold=plan.big?.82+this.random()*.13:.1;
      this.move(actor,0,0);
    } else {
      this.approach(actor,plan);
    }
  }

  otterAI(actor) {
    if (actor.warp) {
      this.move(actor,0,0);
      return;
    }
    const frogs=this.actors.slice(0,2).filter(frog=>!frog.warp);
    const scout=actor.id===3;
    const vsFrogs=this.online?!this.actors.slice(2).some(p=>p.human):this.side===FROG;
    const assigned=vsFrogs ? frogs.filter(frog=>frog.id===Number(!scout)) : frogs;
    const nearest=assigned.sort((a,b)=>distance(actor,a)-distance(actor,b))[0];
    const reactionDelay=vsFrogs?(scout?.76:.69):(scout?.76:.56);
    const threat=assigned.find(frog=>frog.charge && this.t-frog.charge.start>reactionDelay && this.t>=frog.immune);
    const ready=this.t>=actor.cooldown;
    if (threat && ready && distance(actor,threat)<(vsFrogs?1.93:2.45)) {
      this.strike(actor,direction(threat.x-actor.x,threat.y-actor.y));
    }
    const batteryPath=this.futureSteps(10).slice(4).reduce((count,step)=>count+(step.indices||[step.y*10+step.x,(step.y+1)*10+step.x]).filter(i=>this.board[i].color).length,0);
    const nearCheck=this.nextMark-this.t<2.85;
    if (actor.item==='battery' && !this.boosted && this.painted>=52 && batteryPath>=5 && nearCheck) this.useItem(actor);
    if (actor.item==='seal' && nearest && distance(actor,nearest)<1.45) {
      this.aim(actor,direction(nearest.x-actor.x,nearest.y-actor.y));
      this.useItem(actor);
    }
    const rack=this.racks[scout?0:1];
    let target={x:scout?7:2.5,y:scout?6.9:3.5};
    if (!actor.item && this.t>=rack.ready[OTTER] && !threat && (scout || vsFrogs && this.t%12>8)) {
      target=rack;
    } else if (scout && vsFrogs && !threat && actor.item!=='seal') {
      const tail=this.futureSteps(1)[0];
      target={x:clamp(tail.x+(tail.y%4?2.2:-1.2),.45,9.55),y:tail.y+1};
    } else if (nearest) {
      const prey=ready && threat ? threat : nearest;
      const drift=Math.sin(this.t*1.1+actor.id)*.85;
      target={x:clamp(prey.x+(scout?1.45:-1.15),.42,9.58),y:clamp(prey.y+drift,.72,9.25)};
      if (ready && threat && distance(actor,threat)<3.4) {
        target={x:clamp(prey.x,.4,9.6),y:clamp(prey.y,.7,9.28)};
      }
    }
    this.approach(actor,target);
  }

  terrain(actor) {
    if (actor.warp) return;
    if ((actor.team===OTTER || humanActor(this,actor)) && !actor.item) {
      const rack=this.racks.find(rack=>this.t>=rack.ready[actor.team] && distance(actor,rack)<.58);
      if (rack) {
        actor.item=rack.item;
        rack.ready[actor.team]=this.t+12;
        this.emit((rack.label|| (rack.item==='battery'?'电池':'止喷贴'))+'入手！',actor.x,actor.y,'blue');
      }
    }
    if (actor.team===FROG && this.t>=actor.immune) {
      const trap=this.traps.find(trap=>actor.x>=trap.x && actor.x<trap.x+2 && actor.y>=trap.y && actor.y<trap.y+2);
      if (trap) {
        this.interrupt(actor);
        this.traps.splice(this.traps.indexOf(trap),1);
      }
    }
  }

  evaluateGoal() {
    if (this.tick!==this.nextMark*RATE) return;
    const team=this.painted>=51?FROG:OTTER;
    this.score[team]++;
    this.marks.push({at:this.t,painted:this.painted,team});
    if (this.score[team]===2) this.winner=team;
  }

  step() {
    if (this.winner) return;
    this.t=++this.tick/RATE;
    this.paintQueue=[];
    this.beforeMoves?.();
    this.events=this.events.filter(event=>event.t>this.t-1.25);
    this.splatters=this.splatters.filter(splatter=>splatter.t>this.t-.49);
    this.traps=this.traps.filter(trap=>trap.until>this.t);
    for (const actor of this.actors) {
      if (actor.gas<2 && this.t+1e-7>=actor.refill) {
        actor.gas++;
        actor.refill+=this.refillTime(actor);
      }
    }
    for (const action of this.actions.splice(0)) action();
    if (this.online) {
      for (const a of this.actors) if (a.human) this.move(a,a.drive.x,a.drive.y);
    } else this.move(this.player,this.input.x,this.input.y);
    for (const actor of this.actors) {
      if (!humanActor(this,actor)) {
        if (actor.team===FROG) this.frogAI(actor);
        else this.otterAI(actor);
      }
      this.terrain(actor);
    }
    // A check samples the changed board after all sprays and all robot steps in this tick.
    for (const {actor,cells,big} of this.paintQueue) {
      let newlyPainted=0;
      for (const index of cells) {
        if (!this.board[index].color) newlyPainted++;
        this.board[index].color=actor.id+1;
        this.board[index].ink=this.t;
      }
      actor.stats.paint+=newlyPainted;
      this.afterSpray?.(actor,cells,big,newlyPainted);
      this.painted+=newlyPainted;
      this.emit(big?'哈哈哈哈！':'噗嗤！',actor.x,actor.y,actor.id?'pink':'yellow');
    }
    this.beforeSweep?.();
    const previous=Math.floor(this.beat/30);
    this.beat+=this.boosted?2:1;
    if (Math.floor(this.beat/30)>previous) {
      const step=(this.route||ROUTE)[previous%50];
      const indices=step.indices||[step.y*10+step.x,(step.y+1)*10+step.x];
      let erased=0;
      for (const index of indices) {
        if (this.board[index].color) erased++;
        this.board[index].color=0;
        this.board[index].wash=this.t;
      }
      this.painted-=erased;
      this.sweepHistory.push({tick:this.tick,indices,erased});
      if (erased && this.tick%120<2) this.emit('我刚拖的！',step.x+.5,step.y+1,'mint');
      if (erased && distance(this.routePosition(),this.actors[2])<2) this.actors[2].surprise=this.t+.21;
    }
    this.evaluateGoal();
  }
}
