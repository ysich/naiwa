// Reliable event log, optimistic local input and short rollback. The host sends
// accepted controls, not a continuous stream of canvases or complete game states.
const gamesNow=()=>performance.now();
const validStep=n=>Number.isInteger(n)&&n>=-210&&n<=MAX_TICKS;
const validMatch=m=>m&&typeof m.id==='string'&&/^[A-Z2-9]{10}$/.test(m.id)&&
  Number.isSafeInteger(m.seed)&&m.seed>=0&&m.seed<2**32&&
  (m.mode===DUET?isDuetTable(m.seats,true):
    VENUE_IDS.includes(m.mode)&&validSeats(m.seats)&&m.seats.filter(Boolean).length>=2);
const outcomeOf=g=>g.duet?g.result():[g.winner,g.score.frog,g.score.otter,!!g.tiebreak,g.painted,
  g.marks.map(m=>[m.team,m.at,m.metric??null,m.painted,m.carrier??null]),g.actors.map(a=>({...a.stats}))];

function applyOutcome(g,r){
  if(g.duet){
    const local=g.result();
    return !!g.ended&&Array.isArray(r)&&local.length===r.length&&local.every((n,i)=>r[i]===n);
  }
  const team=t=>t===FROG||t===OTTER;
  const n=(x,max)=>Number.isFinite(x)&&x>=0&&x<=max;
  if(!Array.isArray(r)||r.length!==7||!team(r[0])||!n(r[1],3)||!n(r[2],3)||typeof r[3]!=='boolean'||!n(r[4],100))return false;
  if(!Array.isArray(r[5])||r[5].length>6||!r[5].every(a=>Array.isArray(a)&&a.length===5&&
    team(a[0])&&n(a[1],91)&&(a[2]===null||n(a[2],100))&&n(a[3],100)&&(a[4]===null||isSeat(a[4]))))return false;
  if(!Array.isArray(r[6])||r[6].length!==4||r[6].some(x=>!x||typeof x!=='object'))return false;
  for(const a of g.actors)for(const k of Object.keys(a.stats))if(!n(r[6][a.id][k],1e6))return false;
  g.winner=r[0];g.score={frog:r[1],otter:r[2]};g.tiebreak=r[3];g.painted=r[4];
  g.marks=r[5].map(([team,at,metric,painted,carrier])=>({team,at,metric,painted,carrier}));
  for(const a of g.actors)for(const k of Object.keys(a.stats))a.stats[k]=r[6][a.id][k];
  return true;
}

class FriendSession {
  constructor(room,config){
    this.room=room;
    this.config=config;
    this.host=room.host;
    this.seat=config.seats.findIndex(p=>p?.num===room.num);
    this.duet=config.mode===DUET;
    this.valid=this.duet?validTeaCommand:validCommand;
    this.sim=this.duet?new TeaMatch(this.seat,config):new FriendMatch(this.seat,config.mode,config.seed,config.seats);
    this.game=this.sim.g;
    this.log=[];this.sent=0;
    this.unsent=[];this.pending=new Map();
    this.serial=0;this.seen=[0,0,0,0];this.lastAt=[0,0,0,0];
    this.special=60000;
    this.lastFlush=0;this.lastPull=0;this.lastDrive=0;this.drive=[0,0];this.aim=-1;
    this.begin=gamesNow()+3000;
    this.hold=-1;this.frozen=0;
    this.settling=0;this.finished=false;this.outcome=null;
    this.gap=!room.host;this.waitFrame=0;this.ready=false;
    this.lastRetry=gamesNow();this.resetAt=0;
  }
  clock(now=gamesNow()){
    if(this.finished)return this.sim.frame;
    return this.hold!==-1?this.frozen:clamp(Math.floor((now-this.begin)*RATE/1000),-180,MAX_TICKS);
  }
  get canAct(){
    return this.ready&&!this.finished&&this.hold===-1&&!this.gap&&!this.game.winner&&this.room.online;
  }
  command(op,x=-1,y=0){
    if(!this.canAct||this.unsent.length>=48)return;
    const cmd=[this.sim.frame+1,this.seat,++this.serial,op,x,y];
    if(!this.valid(cmd))return;
    if(this.host)this.accept(cmd,this.seat);
    else{
      this.unsent.push(cmd);this.pending.set(cmd[2],cmd);this.sim.put(cmd);
    }
  }
  driveTo(x,y,dir){
    if(!this.canAct||this.game.dance||this.game.turning)return;
    // Sample stick movement at 20 Hz and send changes only. Reject client speed.
    const now=gamesNow(),l=Math.max(1,Math.hypot(x,y));
    const dx=Math.round(50*x/l)*2,dy=Math.round(50*y/l)*2;
    if((!dx&&!dy)||(!this.drive[0]&&!this.drive[1])||now-this.lastDrive>=50){
      if(this.drive[0]!==dx||this.drive[1]!==dy){
        this.command(NET.move,dx,dy);
        this.drive=[dx,dy];this.lastDrive=now;
      }
    }
    if(dir!==this.aim&&dir>=0){this.command(NET.aim,dir);}
    this.aim=dir;
  }
  clearStick(){
    this.drive=[0,0];this.aim=-1;this.lastDrive=0;
  }
  accept(raw,seat){
    if(!this.host||this.finished||!this.valid(raw)||raw[1]!==seat||raw[2]>=60000||raw[2]<=this.seen[seat])return;
    if(this.duet&&(this.hold!==-1||this.clock()<this.waitFrame||this.log.length>=10000))return;
    const c=raw.slice(),n=this.sim.frame;
    // A sender can control only its own seat, never rewind an entire match.
    const first=Math.max(1,this.lastAt[seat],n-REWIND+1,this.resetAt);
    c[0]=clamp(c[0],first,Math.max(first,n+6));
    if(this.duet&&c[0]>DATE_LIMIT)return;
    this.seen[seat]=c[2];this.lastAt[seat]=c[0];
    this.log.push(c);this.sim.put(c);
  }
  system(seat,op){
    if(!this.host||this.finished)return;
    const cmd=[Math.max(this.sim.frame+1,this.lastAt[seat]),seat,++this.special,op,-1,0];
    this.lastAt[seat]=cmd[0];
    this.log.push(cmd);this.sim.put(cmd);
  }
  pauseBy(num,on){
    if(!this.host||this.finished||this.game.winner||on===(this.hold!==-1))return;
    if(on){
      this.frozen=this.sim.frame;this.waitFrame=this.frozen;
      this.hold=num;
      this.resetAt=this.frozen+1;
      if(this.duet)this.system(MILK_SEAT,NET.reset);
      else for(const a of this.game.actors)if(a.human)this.system(a.id,NET.reset);
    }else{
      if(this.duet&&this.room.seats.some(p=>p&&!p.here))return;
      this.hold=-1;
      this.begin=gamesNow()+950-this.frozen*1000/RATE;
    }
    this.clearStick();
    this.ready=false;
    this.flush(true);
  }
  snapshot(from,to=''){
    const events=this.log.slice(from,from+360);
    this.room.send('sync',{
      id:this.config.id,at:this.clock(),hold:this.hold,offset:from,
      total:this.log.length,events,ack:this.seen,final:this.outcome
    },to);
    if(!to)this.sent=from+events.length;
  }
  announce(to=''){
    this.room.send('launch',{config:this.config},to);
    this.snapshot(0,to);
  }
  pull(){
    if(this.host||gamesNow()-this.lastPull<170)return;
    this.lastPull=gamesNow();
    this.room.send('pull',{id:this.config.id,from:this.log.length},this.room.owner);
  }
  readSync(m){
    if(this.host||this.finished||m.id!==this.config.id||!validStep(m.at)||
      !Number.isInteger(m.total)||m.total<0||m.total>30000||!Number.isInteger(m.offset)||m.offset<0||
      !Array.isArray(m.events)||m.events.length>360||m.offset+m.events.length>m.total||
      (m.hold!==-1&&!isSeat(m.hold)))return;
    if(m.offset>this.log.length){this.gap=true;this.pull();return;}
    if(m.total<this.log.length)return;
    for(let i=this.log.length-m.offset;i<m.events.length;i++){
      const c=m.events[i];
      if(!this.valid(c,true))return this.room.fail('这局的操作记录无法读取，请重新进房。');
      this.log.push(c);
      if(c[1]===this.seat&&c[2]<60000){
        this.pending.delete(c[2]);
        this.serial=Math.max(this.serial,c[2]);
      }
      this.sim.put(c);
    }
    if(this.log.length!==m.total){this.gap=true;this.pull();return;}
    if(Array.isArray(m.ack)&&Number.isSafeInteger(m.ack[this.seat])){
      // A missed control must not live on as an unconfirmed prediction.
      for(const [seq,cmd] of this.pending)if(seq<=m.ack[this.seat]){
        this.sim.drop(cmd);this.pending.delete(seq);this.clearStick();
      }
    }
    const now=gamesNow();
    const base=now-(m.at*1000/RATE+Math.min(this.room.rtt/2,550));
    const gap=this.gap;
    const resumed=this.hold!==-1&&m.hold===-1;
    this.gap=false;
    if(gap||resumed||Math.abs(this.begin-base)>145)this.begin=base;
    else this.begin+=(base-this.begin)*.13;
    this.frozen=Math.max(0,m.at);
    if(m.hold!==-1)this.waitFrame=this.frozen;
    if(this.hold!==m.hold){
      this.ready=false;this.clearStick();
      if(this.duet){
        this.unsent=[];
        for(const e of this.pending.values())this.sim.drop(e);
        this.pending.clear();
      }
    }
    this.hold=m.hold;
    if(m.final){
      // A final acknowledgement always wins over speculative local actions.
      for(const c of this.pending.values())this.sim.drop(c);
      this.pending.clear();this.unsent=[];
      this.sim.seek(this.frozen);
      if(!applyOutcome(this.game,m.final))return this.room.fail('结算传输中断，请回房重试。');
      this.finished=true;this.ready=false;this.outcome=m.final;
      this.room.send('received',{id:m.id},this.room.owner);
    }
  }
  flush(force=false){
    const now=gamesNow();
    if(!this.room.online||this.finished)return;
    if(this.host){
      const changed=this.log.length>this.sent;
      if(!force&&now-this.lastFlush<(changed?60:370))return;
      this.lastFlush=now;
      this.snapshot(this.sent);
    }else{
      if(this.gap&&now-this.lastPull>600)this.pull();
      if(!this.unsent.length&&this.pending.size&&now-this.lastRetry>1400){
        this.lastRetry=now;
        this.unsent=Array.from(this.pending.values()).slice(-24);
      }
      if(!this.unsent.length||(!force&&now-this.lastFlush<55))return;
      this.lastFlush=now;
      const events=this.unsent.splice(0,24);
      this.room.send('keys',{id:this.config.id,events},this.room.owner);
    }
  }
  run(now){
    if(this.finished)return;
    if(!this.room.online||this.gap){this.ready=false;this.flush();return;}
    const pos=this.clock(now);
    this.ready=this.hold===-1&&pos>=this.waitFrame;
    if(this.ready||this.hold!==-1){
      const target=this.hold!==-1?this.frozen:Math.max(pos,this.sim.frame);
      this.sim.seek(target);
      if(this.host&&this.game.winner){
        if(!this.settling)this.settling=now;
        // Keep a short grace window for remote commands made before the last tick.
        if(now-this.settling>1050){
          this.outcome=outcomeOf(this.game);
          this.finished=true;this.ready=false;
          this.snapshot(this.sent);
          this.room.complete();
        }
      }else this.settling=0;
    }
    this.flush();
  }
}
