// Field rules use the same fixed clock as Arena. Performances advance their own clock.
const SWAY_BEATS=[.60,1.05,1.50,1.95];
const SWAY_DURATION=2.58;
const rotatePoint=(x,y)=>({x:10-y,y:x});
const DRUM_LANES=[[2,2,6,2],[2,2,2,6],[2,6,6,2],[6,2,2,6]].map(([x,y,w,h])=>{
  const cells=[];
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)cells.push(gridIndex(u,v));
  return {x,y,w,h,cx:x+w/2,cy:y+h/2,cells};
});
const GOAL_MIN=3.56,GOAL_MAX=6.44;
const LAUNDRY_GOAL=7;
const FIELD_SKATE='just-mopped-v04/boots';

function initField(g){
  g.dance=null;g.turning=null;g.fountain=null;
  g.footprints=[];g.trace=[];g.tiebreak=false;
  for(const a of g.actors){
    Object.assign(a,{vx:0,vy:0,skates:false,stickUntil:0,diving:false,
      technique:'dive',grade:1,techReady:0,skillEnd:0,queueDive:null});
    Object.assign(a.stats,{tech:0,dives:0,links:0,grooves:0,combos:0,springs:0,belts:0,goals:0,
      slaps:0,spins:0,skated:0});
  }
  if(g.mode==='rink'){
    g.puck={x:5,y:5,vx:0,vy:0,ready:1.35,last:null,locked:0};
    g.actors.forEach((a,i)=>{
      a.skates=false;
      a.think=.1*i;a.saveUntil=0;
    });
    lineUp(g);
  }
}
function stepBreak(g){
  const active=g.dance||g.turning;
  if(!active)return false;
  g.actions.length=0;
  active.clock=++active.frames/RATE;
  if(g.dance&&active.clock>=SWAY_DURATION){
    for(const a of g.actors){
      if(!humanActor(g,a))continue;
      const taps=g.online?a.rhythm.taps:active.taps;
      if(!taps.length)continue;
      const all=taps.length===4;
      a.stats.grooves+=taps.length;
      if(all)a.stats.combos++;
      const n=taps.length*4+(all?4:0);
      g.gain(a,n);
      g.emit((all?'全中！':'踏中 '+taps.length+' 拍')+' +'+n,a.x,a.y,'yellow');
    }
    g.dance=null;
  }else if(g.turning&&active.clock>=.48)g.turning=null;
  return true;
}
function takeBeat(g,a=g.player){
  const d=g.dance;
  if(!d)return false;
  const track=g.online?a.rhythm:d;
  if(!track||d.clock-track.attempt<.17)return false;
  track.attempt=d.clock;
  const idx=SWAY_BEATS.findIndex(t=>Math.abs(d.clock-t)<=.215);
  track.good=idx>=0&&!track.taps.includes(idx);
  if(track.good)track.taps.push(idx);
  if(g.online&&a===g.player)Object.assign(d,track);
  return track.good;
}
function nextDance(g){return 7+15*Math.max(0,Math.floor((g.t-7)/15)+1);}
function nextVent(g){return 9+10*Math.max(0,Math.floor((g.t-9)/10)+1);}
function ventInfo(g){
  const next=nextVent(g),pool=((next-9)/10)%3;
  return {next,pool,to:(pool+1)%3};
}
function prepareFieldStep(g){
  if(g.mode==='baths'&&g.tick>=9*RATE&&(g.tick-9*RATE)%(10*RATE)===0){
    const from=((g.t-9)/10)%3,to=(from+1)%3;
    const p=POOLS[from],q=POOLS[to];
    g.fountain={from,to,start:g.t};
    for(const a of g.actors){
      if(a.warp||a.jump||!p.cells.includes(actorCell(a)))continue;
      if(a.diving)surface(g,a);
      g.cancel(a);
      a.jump={x:a.x,y:a.y,endX:q.cx+(a.x-p.cx)*.48,endY:q.cy+(a.y-p.cy)*.48,start:g.t,duration:.66,fountain:true};
      a.immune=Math.max(a.immune||0,g.t+.76);a.stats.springs++;g.gain(a,14);
      g.emit('换个池！',a.x,a.y,'mint');
    }
  }
  if(g.fountain&&g.t-g.fountain.start>1)g.fountain=null;
  if(g.mode==='rink')g.trace=g.trace.filter(p=>g.t-p.t<.46);
  for(const a of g.actors){
    if(a.diving&&a.skillEnd<=g.t)surface(g,a);
  }
}
function finishFieldStep(g){
  for(const a of g.actors){
    if(a.queueDive&&!a.jump){
      if(g.t<=a.queueDive.until&&!g.turning&&!g.winner)performTechnique(g,a);
      a.queueDive=null;
    }
    if(a.diving){
      if(!friendlyFloor(g,a)){
        if(!a.offTrack)a.offTrack=g.t;
        if(g.t-a.offTrack>.18)surface(g,a,true);
      }else a.offTrack=0;
      if(a.diving&&a.moving&&g.tick%4===0)g.footprints.push({t:g.t,x:a.x,y:a.y,id:a.id});
    }
  }
  g.footprints=g.footprints.filter(p=>g.t-p.t<.5);
  if(g.winner)return;
  if(g.mode==='beat'&&g.tick>=7*RATE&&(g.tick-7*RATE)%(15*RATE)===0){
    // No combat, pickups or robot ticks until the fourth beat has ended.
    for(const a of g.actors){g.cancel(a);a.moving=false;}
    g.dance={clock:0,frames:0,taps:[],attempt:-2,good:false};
    if(g.online)for(const a of g.actors)a.rhythm={taps:[],attempt:-2,good:false};
  }
}
function beltDirection(time,top){
  return (Math.floor(time/8)%2===0?1:-1)*(top?1:-1);
}
function rideBelt(g,a){
  if(a.jump||a.warp||a.diving||a.x<1||a.x>9)return;
  const top=a.y>=2&&a.y<3;
  if(!top&&(a.y<7||a.y>=8))return;
  const drift=beltDirection(g.t,top)*1.85/RATE;
  a.x+=drift;
  a.stats.belts+=Math.abs(drift);
}
function laundryTarget(g,delay=0){
  const t=Math.min(g.nextMark-.0001,g.t+delay);
  const turns=Math.max(0,Math.ceil((g.nextMark-t)/6-1e-6));
  return DRUM_LANES[turns%4];
}
function inDrum(a){return a.x>=2&&a.x<8&&a.y>=2&&a.y<8;}
function laundryGoal(g){
  if(!g.tick||g.tick%(6*RATE)!==0)return;
  const fresh=g.board.slice();
  for(let y=2;y<8;y++)for(let x=2;x<8;x++){
    fresh[gridIndex(9-y,x)]=g.board[gridIndex(x,y)];
  }
  g.board=fresh;
  for(const a of g.actors){
    if(a.warp||!inDrum(a))continue;
    const dest=rotatePoint(a.x,a.y);
    a.x=clamp(dest.x,2.001,7.999);a.y=clamp(dest.y,2.001,7.999);
    if(a.jump)a.jump=null;
    a.plan=null;a.nextThink=0;g.aim(a,(a.dir+1)%4);g.cancel(a);
    a.stats.spins++;
  }
  g.turning={clock:0,frames:0};
  if(g.tick!==g.nextMark*RATE)return;
  const metric=g.count(DRUM_LANES[0]);
  const team=metric>=LAUNDRY_GOAL?FROG:OTTER;
  g.score[team]++;
  g.marks.push({at:g.t,team,metric,painted:g.painted});
  if(g.score[team]===3){g.winner=team;g.turning=null;}
}

// Momentum is integrated in world coordinates so that an idle skater coasts and banks off a rail.
function lineUp(g){
  g.actors.forEach((a,i)=>{
    const left=a.team===FROG;
    a.x=left?(i%2?1.46:2.34):(i%2?8.54:7.66);
    a.y=i%2?6.76:4.34;
    a.vx=0;a.vy=0;a.jump=null;a.warp=null;a.diving=false;a.moving=false;
    a.stickUntil=0;a.charge=null;a.queueDive=null;a.reactAt=0;
    a.dir=left?0:2;a.face=left?1:-1;
    a.ban=0;
  });
}
function toggleSkates(g,a){
  // Shoes can change during recoil. Grip takes effect on the next ice step.
  if(g.mode!=='rink'||g.winner||a.warp||a.diving)return false;
  a.skates=!a.skates;
  g.emit(a.skates?'冰刀上脚！':'滑起来！',a.x,a.y,'blue');
  return true;
}
function iceMove(g,a,dx,dy){
  if(a.jump||a.warp){
    a.vx=a.vy=0;
    Arena.prototype.move.call(g,a,0,0);
    return;
  }
  const len=Math.hypot(dx,dy);
  const input=len>.04;
  const top=(a.skates?5.24:4.53)*(a.charge?.67:1)*g.moveFactor(a)*(friendlyFloor(g,a)?1.01:1);
  const pull=input?(a.skates?8.6:3.13):(a.skates?8.2:1.35);
  const grip=1-Math.exp(-pull/RATE);
  a.vx+=(dx/Math.max(1,len)*top-a.vx)*grip;
  a.vy+=(dy/Math.max(1,len)*top-a.vy)*grip;
  if(Math.hypot(a.vx,a.vy)<.055&&!input)a.vx=a.vy=0;
  const speed=Math.hypot(a.vx,a.vy);
  if(speed<.01){a.moving=false;return;}
  const nx=a.x+a.vx/RATE,ny=a.y+a.vy/RATE;
  if(nx<-.26||nx>10.26)a.vx*=-.47;
  if(ny<.22||ny>9.78)a.vy*=-.47;
  a.x=clamp(nx,-.26,10.26);a.y=clamp(ny,.22,9.78);
  a.moving=true;a.walk+=speed/RATE;
  if(a.skates)a.stats.skated+=speed/RATE;
  if(speed>1.6&&g.tick%3===0)g.trace.push({x:a.x,y:a.y,t:g.t,id:a.id,dx:a.vx/speed,dy:a.vy/speed,blade:a.skates});
  if(!a.charge&&a.strike<=g.t)g.aim(a,direction(input?dx:a.vx,input?dy:a.vy));
  const entry=PORTALS.findIndex(p=>distance(p,a)<.43);
  if(entry>=0&&a.warpReady<=g.t&&!a.diving){
    a.warp={exit:1-entry,until:g.t+.8};a.warpReady=g.t+8;g.cancel(a);
    a.vx=a.vy=0;g.emit('咕噜噜',a.x,a.y,'blue');
  }
}
function nearPuck(g,a){return g.puck.ready<=g.t&&distance(a,g.puck)<(humanActor(g,a)?1.93:1.53);}
function stickReady(g,a){return nearPuck(g,a)&&a.stickUntil<=g.t&&g.puck.locked<=g.t;}
function kickPuck(g,a,dir,hard){
  const p=g.puck,sign=a.team===FROG?1:-1;
  const toward=sign===1?0:2;
  const straight=dir===toward;
  const power=hard?12.6:8.55;
  const noise=humanActor(g,a)?0:(g.random()-.5)*(hard?1.1:2.45);
  let dx=straight?sign*Math.max(.8,Math.abs((sign>0?10:0)-p.x)):DIRECTIONS[dir][0];
  let dy=straight?5+noise-p.y:DIRECTIONS[dir][1];
  if(!dx)dx=sign*.35;
  const len=Math.hypot(dx,dy);
  p.vx=dx/len*power;p.vy=dy/len*power;
  p.last=a.id;p.locked=g.t+(hard?.42:.23);
  a.stickUntil=g.t+(hard?1.68:1.2);a.stats.slaps++;g.gain(a,hard?15:9);
  g.aim(a,dir);a.strike=g.t+.29;a.strongStrike=false;
  g.wave(p.x,p.y,a.team,1,'hit');
  g.emit(hard?'大力射门！':'啪！',a.x,a.y,'yellow');
}
function slapShot(g,a,dir){
  const hard=g.strongReady(a);
  if(g.isPerfect(a)){a.stats.perfect++;g.gain(a,7);}
  g.cancel(a);
  if(a.warp||a.jump||a.ban>g.t||!stickReady(g,a))return false;
  kickPuck(g,a,dir,hard);
  return true;
}
function stepPuck(g){
  const p=g.puck;
  if(g.t>=p.ready){
    p.x+=p.vx/RATE;p.y+=p.vy/RATE;
    const friction=Math.exp(-.45/RATE);
    p.vx*=friction;p.vy*=friction;
    if(p.y<.2||p.y>9.8){p.y=clamp(p.y,.2,9.8);p.vy*=-.875;}
    // A keeper that physically meets a slow shot can bank it off to one side.
    const defender=g.actors[p.vx>0?3:1];
    if(Math.abs(p.vx)>2.2&&Math.hypot(p.vx,p.vy)<9.35&&g.t>p.locked&&
       g.t>=defender.saveUntil&&!defender.jump&&!defender.warp&&defender.ban<=g.t&&
       distance(defender,p)<.69&&p.last!==defender.id){
      p.vx*=-.69;p.vy=(p.y>5?1:-1)*4.6;
      p.locked=g.t+.28;p.last=defender.id;defender.saveUntil=g.t+3.5;
      g.wave(p.x,p.y,defender.team,.85);g.emit('挡住了！',p.x,p.y,'mint');
    }
    if(p.x<.15||p.x>9.85){
      if(p.y>=GOAL_MIN&&p.y<=GOAL_MAX){
        const team=p.x>5?FROG:OTTER;
        const striker=g.actors[p.last];
        if(striker?.team===team){striker.stats.goals++;g.gain(striker,18);}
        g.score[team]++;
        g.marks.push({at:g.t,team,painted:g.painted,carrier:p.last});
        g.wave(p.x,p.y,team,1.6,'score');
        if(g.score[team]>=3){g.winner=team;return;}
        Object.assign(p,{x:5,y:5,vx:0,vy:0,last:null,locked:0,ready:g.t+2.45});
        lineUp(g);
      }else{
        p.x=clamp(p.x,.15,9.85);p.vx*=-.76;
      }
    }
  }
  if(g.tick>=75*RATE&&!g.winner){
    g.tiebreak=g.score.frog===g.score.otter;
    if(g.tiebreak)g.winner=p.x===5?(g.painted>=51?FROG:OTTER):p.x>5?FROG:OTTER;
    else g.winner=g.score.frog>g.score.otter?FROG:OTTER;
  }
}
function hockeyAI(g,a){
  if(a.jump||a.warp){g.move(a,0,0);return;}
  const p=g.puck,sign=a.team===FROG?1:-1;
  const keeper=a.id%2===1;
  const threat=sign*(p.x-5)<-.54;
  const distanceTo=distance(a,p);
  let target;
  if(keeper&&(!threat||Math.abs(p.vx)>3.25)){
    target={x:5-sign*3.88,y:clamp(5+(p.y-5)*.68+Math.sin(g.t*3.5)*.81,3.2,6.8)};
  }else {
    const lead=keeper?.2:.145;
    target={x:clamp(p.x+p.vx*lead-sign*.5,.2,9.8),y:clamp(p.y+p.vy*lead,.3,9.7)};
  }
  if(a.think<=g.t&&a.ban<=g.t&&stickReady(g,a)){
    if(!a.reactAt)a.reactAt=g.t+.165+g.random()*.29;
    if(a.reactAt<=g.t&&(!keeper||distanceTo<1.3)){
      kickPuck(g,a,sign>0?0:2,false);
      a.reactAt=0;a.think=g.t+.6;
    }
  }else a.reactAt=0;
  if(a.item&&!a.charge&&g.random()<.025)g.aiTools(a);
  if(!keeper && a.think<=g.t && !nearPuck(g,a) && g.t>p.ready && g.canCharge(a)){
    const rival=g.actors.find(other=>other.team!==a.team&&distance(other,a)<1.9);
    if(rival&&g.random()<.008){
      g.startCharge(a);g.release(a,direction(rival.x-a.x,rival.y-a.y));
      a.think=g.t+.25;
    }
  }
  if(g.canPower(a)&&distanceTo<2)g.superMove(a);
  g.approach(a,target);
}
