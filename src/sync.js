// Deterministic simulation for invited players. No DOM, wall clock, or storage here.
// Commands are [frame, seat, per-seat serial, action, x or aim, y]. Players never
// submit positions, points, rewards or a serialized game object.
const NET={move:0,aim:1,down:2,up:3,cancel:4,skill:5,item:6,power:7,boots:8,tap:9,
  reset:10,auto:11,back:12};
const REWIND=72, MAX_TICKS=6600;
const seatTeam=seat=>seat<2?FROG:OTTER;
const isSeat=n=>Number.isInteger(n)&&n>=0&&n<4;

function validCommand(c,server=false){
  return Array.isArray(c)&&c.length===6&&c.every(Number.isSafeInteger)&&
    c[0]>0&&c[0]<=MAX_TICKS&&isSeat(c[1])&&c[2]>0&&c[2]<100000&&
    c[3]>=0&&c[3]<=(server?NET.back:NET.reset)&&
    (c[3]===NET.move?Math.abs(c[4])<=100&&Math.abs(c[5])<=100:c[4]>=-1&&c[4]<=3&&c[5]===0);
}
function checkUniform(loadout){
  return Array.isArray(loadout)&&(loadout.length===5||loadout.length===6&&isDish(loadout[5]))&&
    typeof loadout[0]==='string'&&validSkin(loadout[0],FROG)&&
    typeof loadout[1]==='string'&&validSkin(loadout[1],OTTER)&&
    typeof loadout[2]==='string'&&Object.hasOwn(MOVES,loadout[2])&&
    Number.isInteger(loadout[3])&&loadout[3]>=1&&loadout[3]<=3&&typeof loadout[4]==='boolean';
}
function validSeats(seats){
  if(!Array.isArray(seats)||seats.length!==4)return false;
  const seen=new Set();
  for(const p of seats){
    if(p===null)continue;
    if(!p||!isSeat(p.num)||seen.has(p.num)||!checkUniform(p.gear))return false;
    seen.add(p.num);
  }
  return seen.has(0);
}
function createOnlineArena(local,mode,seed,seats){
  if(!isSeat(local)||!validSeats(seats)||!seats[local]||!VENUE_IDS.includes(mode)||!Number.isSafeInteger(seed))
    throw Error('无效的开局信息');
  let state=seed>>>0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  random.get=()=>state;
  random.set=n=>{state=n;};
  const side=seatTeam(local),classic=mode==='classic';
  const g=classic?new Arena(side,random):new NightArena(side,mode,random);
  g.online=true;
  g.mode=mode;
  g.player=g.actors[local];
  for(const a of g.actors){
    const p=seats[a.id];
    a.human=!!p;
    a.drive={x:0,y:0};
    a.screenName=p?(p.num+1)+'P':'电脑';
    a.name=a.screenName;
    a.skin=a.id===1?'berry':a.id===0?'milk':'blue';
    if(p){
      a.skin=p.gear[teamNumber(a.team)];
      if(p.gear[5])a.item=p.gear[5];
    }
    if(!classic){
      a.power=p?50:20;
      if(p){
        a.technique=p.gear[2];a.grade=p.gear[3];
        a.skates=mode==='rink'&&p.gear[4];
      }
    }
  }
  for(const i of [0,1])if(!seats[i]&&g.actors[i].skin===g.actors[1-i].skin)
    g.actors[i].skin=g.actors[i].skin==='berry'?'milk':'berry';
  g.colors=g.actors.map(a=>SKINS[a.skin].ink);
  g.wearing={frog:g.actors[local<2?local:seats[0]?0:1].skin,
    otter:g.actors[local>=2?local:seats[2]?2:3].skin};
  return g;
}

function resetDrive(g,a){
  g.cancel(a);
  a.drive={x:0,y:0};a.queueDive=null;
}
function playCommand(g,e){
  const [,seat,,op,x,y]=e,a=g.actors[seat];
  if(op===NET.auto||op===NET.back){
    resetDrive(g,a);a.human=op===NET.back;
    a.name=a.human?a.screenName:'电脑';a.nextThink=0;a.plan=null;
    return;
  }
  if(!a.human)return;
  if(op===NET.reset){resetDrive(g,a);return;}
  if(op===NET.tap){if(g.dance)takeBeat(g,a);return;}
  if(g.dance||g.turning||g.winner)return;
  if(op===NET.move){a.drive={x:x/100,y:y/100};return;}
  if(op===NET.aim){if(a.charge&&x>=0)g.aim(a,x);return;}
  g.actions.push(()=>{
    if(!a.human)return;
    switch(op){
      case NET.down:
        if(g.startCharge(a))g.aim(a,x<0?g.smartAim(a):x);
        break;
      case NET.up:
        if(a.charge)g.release(a,x<0?g.smartAim(a,g.strongReady(a)):x);
        break;
      case NET.cancel:g.cancel(a);a.queueDive=null;break;
      case NET.skill:
        if(g.route){
          if(a.technique==='dash'&&!a.charge&&x>=0)g.aim(a,x);
          performTechnique(g,a);
        }
        break;
      case NET.item:
        if(x>=0&&(a.item==='pail'||a.item==='boots'))g.aim(a,x);
        g.useItem(a);
        break;
      case NET.power:g.superMove?.(a);break;
      case NET.boots:toggleSkates(g,a);break;
    }
  });
}

// Only local copies can become rollback checkpoints. Keep immutable geometry,
// graphics, inputs and the render player's pointer out of them.
const FIXED_FIELDS=new Set(['random','route','order','actions','player','input','paintQueue','sweepHistory','colors','wearing']);
function checkpoint(g){
  const data={};
  for(const k of Object.keys(g))if(!FIXED_FIELDS.has(k))data[k]=g[k];
  return {state:g.random.get(),data:typeof structuredClone==='function'?structuredClone(data):JSON.parse(JSON.stringify(data))};
}
function restoreFrame(g,snap){
  const seat=g.player.id;
  for(const k of Object.keys(g))if(!FIXED_FIELDS.has(k)&&!Object.hasOwn(snap.data,k))delete g[k];
  Object.assign(g,typeof structuredClone==='function'?structuredClone(snap.data):JSON.parse(JSON.stringify(snap.data)));
  g.player=g.actors[seat];
  g.random.set(snap.state);
  g.sweepHistory=[];g.actions=[];g.paintQueue=[];
}

class FriendMatch {
  constructor(local,mode,seed,seats,game=null){
    this.local=local;
    this.g=game||createOnlineArena(local,mode,seed,seats);
    this.frame=0;
    this.byFrame=new Map();
    this.inputs=new Map();
    this.saves=new Map();
    this.dirty=Infinity;
    this.replays=0;
  }
  // Insert a prediction or replace its time with the frame accepted by the host.
  put(cmd){
    const [at,seat,seq]=cmd,key=seat*100000+seq;
    const prev=this.inputs.get(key);
    if(prev){
      if(prev.every((n,i)=>n===cmd[i]))return;
      this.drop(prev);
    }
    if(!this.byFrame.has(at))this.byFrame.set(at,[]);
    const bucket=this.byFrame.get(at);
    bucket.push(cmd);
    bucket.sort((a,b)=>a[1]-b[1]||a[2]-b[2]);
    this.inputs.set(key,cmd);
    if(at<=this.frame)this.dirty=Math.min(at,this.dirty);
  }
  drop(e){
    const key=e[1]*100000+e[2],old=this.inputs.get(key);
    if(!old)return;
    this.inputs.delete(key);
    this.byFrame.set(old[0],this.byFrame.get(old[0]).filter(c=>c!==old));
    if(old[0]<=this.frame)this.dirty=Math.min(old[0],this.dirty);
  }
  seek(target){
    target=clamp(Math.round(target),0,MAX_TICKS);
    const g=this.g;
    if(this.dirty<=this.frame||target<this.frame){
      const from=Math.min(this.dirty-1,target);
      let anchor=0;
      for(const n of this.saves.keys()){
        if(n>from)this.saves.delete(n);
        else anchor=Math.max(n,anchor);
      }
      const snapshot=this.saves.get(anchor);
      if(snapshot)restoreFrame(g,snapshot);
      this.frame=anchor;
      this.replays++;
    }
    this.dirty=Infinity;
    while(this.frame<target&&!g.winner){
      if(this.frame%8===0){
        this.saves.set(this.frame,checkpoint(g));
        // Keep a rolling window plus a restart point for genuine reconnections.
        if(this.frame>144)this.saves.delete(this.frame-144);
      }
      const batch=this.byFrame.get(++this.frame);
      if(batch)for(const cmd of batch)playCommand(g,cmd);
      const before=!!(g.dance||g.turning);
      g.step();
      if(!before&&(g.dance||g.turning)){
        for(const a of g.actors)if(a.human)resetDrive(g,a);
      }
      // Match fractional movement across JS engines without rounding the game clock.
      for(const a of g.actors){
        a.x=Math.round(a.x*1e7)/1e7;a.y=Math.round(a.y*1e7)/1e7;
      }
      if(g.puck)for(const k of ['x','y','vx','vy'])g.puck[k]=Math.round(g.puck[k]*1e7)/1e7;
      if(g.sweepHistory.length>2)g.sweepHistory.shift();
    }
    return this.frame;
  }
}
