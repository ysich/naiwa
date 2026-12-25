// Room lifecycle is independent of the solo game. At the relay only the socket
// uid identifies a sender. The host binds that uid to one seat and validates
// each request before updating the lobby or accepting a command.
function localGear(){
  const gear=[profile.wearing.frog,profile.wearing.otter,
    profile.training.active,profile.training.grades[profile.training.active],readSkates()];
  const dish=packedMeal(profile);
  if(dish)gear.push(dish);
  return gear;
}
const roomErrors={
  full:'四个座位都有人了，请等朋友腾出空位。',
  pairFull:'奶蛙和小浣熊都有人扮演了。双人约会只能坐两个人。',
  update:'请大家刷新到最新版本再组队。',
  playing:'这局已经开始了。请等朋友打完这局再加入。',
  closed:'房主已经解散房间。',
  lost:'暂时联系不上房主。请确认房间码，或请朋友重新发邀请。',
  offline:'连接中转服务超时。请检查网络，或换个网络重试。',
  blocked:'当前浏览器不支持安全联机。请在系统浏览器里打开游戏网址。',
  conflict:'这份邀请已经在另一页打开了，请回到原来的页面继续。'
};
const memberView=p=>p?{num:p.num,gear:p.gear.slice(),ready:!!p.ready,here:!!p.here,post:!!p.post}:null;
const onlineSeat=room=>room.seats.findIndex(p=>p?.num===room.num);
function cleanRoster(input){
  return input.map(p=>p?memberView(p):null);
}

class FriendRoom {
  constructor(host,code,mode,notify){
    this.host=host;
    this.code=code;
    this.mode=mode;
    this.notify=notify;
    this.num=host?0:-1;
    this.seats=[null,null,null,null];
    this.wire=null;this.owner='';
    this.revision=0;this.round=null;
    this.stop=false;this.online=false;this.retry=0;
    this.rtt=300;this.samples=[];
    this.since=gamesNow();this.lastOwner=gamesNow();this.lastPing=0;this.lastKnock=0;this.lastListing=0;
    this.opened=false;this.active=false;this.returning=false;
    this.lastAct=new Map();this.waitingForOwner=false;
    this.retryTimer=0;this.timer=0;
    this.pass=inviteCode(24);
    if(!host)try{this.pass=sessionStorage.getItem('mop/invite/'+code)||this.pass;}catch{}
  }
  get duet(){return this.mode===DUET;}
  get mine(){return this.seats[onlineSeat(this)];}
  get people(){return this.seats.filter(Boolean);}
  get canBegin(){
    return this.host&&this.online&&!this.active&&(this.duet?isDuetTable(this.seats,true):this.people.length>=2)&&
      this.people.every(p=>p.here&&!p.post&&(p.num===0||p.ready));
  }
  event(type,...data){if(!this.stop)this.notify(this,type,...data);}
  async open(){
    try {
      const box=await openEnvelope(this.code);
      if(this.stop)return;
      this.wire=new RoomRelay(box,this);
      this.wire.connect();this.timer=setInterval(()=>this.pulse(),320);
    }catch{this.fail(roomErrors.blocked);}
  }
  send(type,data,to){if(!this.stop)this.wire?.send(type,data,to);}
  connected(count){
    if(this.stop)return;
    this.retry=0;this.lastOwner=gamesNow();
    if(this.host){
      if(!this.opened&&count>1)return this.fail('房间码碰巧重了，请重新建房。');
      this.owner=this.wire.uid;
      if(!this.opened)this.seats[this.duet&&this.chefFirst?CHEF_SEAT:0]={num:0,gear:localGear(),ready:true,here:true};
      this.seats[onlineSeat(this)].uid=this.owner;
      this.online=true;this.opened=true;
      this.send('host',{duet:this.duet});
      this.publish();
      if(this.active)this.round.flush(true);
    }else this.knock();
  }
  knock(){
    this.lastKnock=gamesNow();
    this.send('find');
  }
  lost(uid){
    if(this.stop)return;
    if(!this.host){
      if(uid===this.owner){
        this.offline();
        this.owner='';this.knock();
      }
      return;
    }
    const seat=this.seats.findIndex(p=>p?.uid===uid);
    if(seat>=0&&this.seats[seat].num!==0)this.remove(seat,false);
  }
  disconnected(){
    if(this.stop)return;
    this.offline();
    this.owner='';
    if(this.retry>=4)return this.fail(roomErrors.offline);
    clearTimeout(this.retryTimer);
    this.retryTimer=setTimeout(()=>{
      if(this.stop)return;
      try{this.wire.connect();}catch{this.disconnected();}
    },Math.min(4300,700*2**this.retry++));
  }
  offline(){
    if(this.online){
      this.since=gamesNow();
      if(this.host&&this.active)this.round.pauseBy(0,true);
      if(!this.host&&this.active){
        this.round.gap=true;
        this.round.ready=false;
      }
      this.online=false;
      this.event('offline');
    }
  }
  list(){
    return {seats:this.seats.map(memberView),mode:this.mode,rev:this.revision,active:this.active};
  }
  publish(to=''){
    if(!this.host||this.stop)return;
    this.send('roster',this.list(),to);
    this.lastListing=gamesNow();
    if(!to)this.event('lobby');
  }
  member(uid){
    return this.seats.findIndex(p=>p&&p.uid===uid&&p.here);
  }
  admit(m,uid){
    if(!checkUniform(m.gear)||typeof m.pass!=='string'||!(/^[A-Z2-9]{24}$/).test(m.pass))return;
    if(!m.canDuet)return this.send('no',{why:'update'},uid);
    let seat=this.seats.findIndex(p=>p?.pass===m.pass);
    let p=this.seats[seat];
    if(p&&p.here&&p.uid!==uid)return this.send('no',{why:'conflict'},uid);
    if(!p){
      if(this.duet&&this.people.length>=2)return this.send('no',{why:'pairFull'},uid);
      if(this.active)return this.send('no',{why:'playing'},uid);
      if(this.people.length>=4)return this.send('no',{why:'full'},uid);
      const num=[1,2,3].find(n=>!this.people.some(player=>player.num===n));
      const offset=onlineSeat(this)<2?0:2;
      const order=[2,0,1,3].map(k=>(k+offset)%4);
      const size=i=>this.seats.reduce((n,q,j)=>n+Number(q!=null&&seatTeam(i)===seatTeam(j)),0);
      seat=this.duet?(this.seats[MILK_SEAT]?CHEF_SEAT:MILK_SEAT):
        order.filter(i=>!this.seats[i]).sort((a,b)=>size(a)-size(b))[0];
      this.seats[seat]=p={num,pass:m.pass,ready:false,gear:m.gear.slice(),post:false};
    }else if(!p.here&&this.active&&!this.duet){
      this.round.system(seat,NET.back);
    }
    if(!this.active&&p.post&&p.received&&m.finished!==this.round?.config.id){
      // A guest that finished, refreshed, then joined again needs a lobby, not a second reward.
      p.post=false;
    }
    Object.assign(p,{uid,here:true,last:gamesNow(),until:0});
    this.send('welcome',{num:p.num,...this.list()},uid);
    this.publish();
    if(this.active||(p.post&&this.round?.finished))this.round.announce(uid);
  }
  remove(seat,quit){
    const p=this.seats[seat];
    if(!p||p.num===0)return;
    if(this.active&&this.duet){
      // Never let a bot win by feeding an absent player. Both people must be back to resume.
      if(quit){
        this.seats[seat]=null;
        this.abort();
        this.event('message','朋友已离开，这局不计成绩。');
        return;
      }
      this.round.pauseBy(p.num,true);
    }else if(this.active){
      if(p.here)this.round.system(seat,NET.auto);
      if(this.round.hold===p.num)this.round.pauseBy(p.num,false);
      this.event('message',(p.num+1)+'P 离线，电脑代班');
    }
    if(quit){
      this.seats[seat]=null;
    }else{
      p.here=false;p.ready=false;p.until=gamesNow()+25000;
    }
    this.publish();
  }
  receive(m,uid){
    if(this.stop||!this.wire?.uid)return;
    if(this.host){
      if(m.t==='find'){this.send('host',{duet:this.duet},uid);return;}
      if(m.t==='join'){this.admit(m,uid);return;}
      const seat=this.member(uid);
      if(seat<0)return;
      const p=this.seats[seat],now=gamesNow();
      p.last=now;
      if(m.t==='leave'){this.remove(seat,true);return;}
      if(m.t==='ping'&&Number.isFinite(m.when)){
        this.send('pong',{when:m.when,playing:this.active,id:this.round?.config.id},uid);
        if(this.round?.finished&&p.post&&!p.received)this.round.snapshot(this.round.log.length,uid);
        return;
      }
      if(m.t==='return'&&!this.active&&checkUniform(m.gear)){
        p.post=false;p.ready=false;p.gear=m.gear;this.publish();return;
      }
      if(m.t==='lobby'&&!this.active&&!p.post){
        if(!['seat','ready'].includes(m.action))return;
        if(p.lastAction===m.action&&now-(p.uiAt||0)<100)return;
        p.lastAction=m.action;p.uiAt=now;
        if(m.rev!==this.revision){this.publish(uid);return;}
        if(m.action==='seat'&&isSeat(m.value))this.takeSeat(seat,m.value);
        else if(m.action==='ready'&&typeof m.value==='boolean'&&checkUniform(m.gear)){
          p.gear=m.gear;p.ready=m.value;this.publish();
        }
        return;
      }
      const r=this.round;
      if(!r||m.id!==r.config.id)return;
      if(m.t==='pull'&&Number.isInteger(m.from)&&m.from>=0&&m.from<=r.log.length&&now-(p.pullAt||0)>115){
        p.pullAt=now;r.snapshot(m.from,uid);
      }
      if(m.t==='received')p.received=true;
      if(!this.active)return;
      if(m.t==='keys'&&Array.isArray(m.events)&&m.events.length<=24){
        for(const c of m.events)r.accept(c,seat);
      }
      if(m.t==='pause'&&typeof m.value==='boolean'&&now-(p.pauseAt||0)>(this.duet?100:550)){
        p.pauseAt=now;r.pauseBy(p.num,m.value);
      }
      return;
    }
    if(m.t==='host'&&(!this.owner||uid===this.owner||!this.online)){
      this.owner=uid;
      this.send('join',{canDuet:true,gear:localGear(),pass:this.pass,
        finished:this.round?.finished&&!this.returning?this.round.config.id:''},uid);
      this.lastKnock=gamesNow();return;
    }
    if(uid!==this.owner)return;
    this.lastOwner=gamesNow();
    if(m.t==='no')return this.fail(Object.hasOwn(roomErrors,m.why)?roomErrors[m.why]:roomErrors.lost);
    if(m.t==='end')return this.fail(roomErrors.closed);
    if(m.t==='welcome'||m.t==='roster'){
      if(!Number.isInteger(m.rev)||!validSeats(m.seats)||
        (m.mode===DUET?!isDuetTable(m.seats):!VENUE_IDS.includes(m.mode)))return;
      if(this.opened&&m.mode!==this.mode&&(m.mode===DUET||this.duet))return;
      const first=m.t==='welcome';
      if(first){
        if(!isSeat(m.num)||m.num===0)return;
        this.num=m.num;
        try{sessionStorage.setItem('mop/invite/'+this.code,this.pass);}catch{}
      }else if(!this.online)return;
      if(!m.seats.some(p=>p?.num===this.num)){
        return this.fail('这个座位已释放，可以重新加入。');
      }
      this.opened=true;this.online=true;this.since=gamesNow();
      this.seats=cleanRoster(m.seats);this.mode=m.mode;this.revision=m.rev;
      if(!m.active&&this.active&&!this.round?.finished&&!this.mine?.post){
        this.active=false;this.round=null;this.event('back');
      }
      if(first){
        this.ping();
        this.waitingForOwner=!!(m.active||this.mine?.post&&!this.round?.finished);
      }
      if(!this.mine?.post)this.returning=false;
      else if(this.returning&&!m.active)this.send('return',{gear:localGear()},this.owner);
      this.event('lobby');return;
    }
    if(!this.online)return;
    if(m.t==='pong'){
      const ms=gamesNow()-m.when;
      if(ms>0&&ms<10000){this.samples.push(ms);if(this.samples.length>6)this.samples.shift();this.rtt=Math.min(...this.samples);}
      if(m.playing&&!this.active&&!this.round?.finished)this.knock();
      if(!m.playing&&!this.mine?.post&&this.active&&!this.round?.finished)this.knock();
      return;
    }
    if(m.t==='launch'){
      const c=m.config;
      if(!validMatch(c)||c.mode!==this.mode||!c.seats.some(p=>p?.num===this.num))return;
      if(this.duet&&(!isDuetTable(this.seats,true)||!c.seats.every((p,i)=>p?.num===this.seats[i]?.num)))return;
      this.waitingForOwner=false;
      if(this.mine?.post&&!this.active&&this.round?.config.id!==c.id){
        let paid=false;
        try{paid=sessionStorage.getItem('mop/last-friend-game')===c.id;}catch{}
        if(paid){this.back();return;}
      }
      if(this.round?.config.id===c.id&&!this.round.finished){
        this.round.gap=true;this.round.clearStick();
        this.round.unsent=[];
        for(const e of this.round.pending.values())this.round.sim.drop(e);
        this.round.pending.clear();
        this.round.pull();
      }else if(this.round?.config.id!==c.id){
        this.active=true;this.round=new FriendSession(this,c);this.event('launch');
      }
      return;
    }
    if(m.t==='sync'&&this.round){
      this.round.readSync(m);
      if(this.round.finished)this.active=false;
    }
  }
  ping(){
    this.lastPing=gamesNow();this.send('ping',{when:this.lastPing},this.owner);
  }
  pulse(){
    const now=gamesNow();
    if(this.stop)return;
    if(!this.online){
      if(now-this.since>(this.opened?23000:14500))return this.fail(!this.wire.uid?roomErrors.offline:roomErrors.lost);
      if(!this.host&&this.wire.uid&&now-this.lastKnock>1650)this.knock();
      return;
    }
    if(this.host){
      for(let i=0;i<4;i++){
        const p=this.seats[i];if(!p||p.num===0)continue;
        if(p.here&&now-p.last>11500)this.remove(i,false);
        else if(!p.here&&now>=p.until)this.remove(i,true);
      }
      if(!this.active&&now-this.lastListing>6200&&this.people.length>1)this.publish();
      if(this.active&&this.round.hold!==-1)this.round.flush();
    }else{
      if(now-this.lastOwner>9500){this.wire.socket?.close();return;}
      if(now-this.lastPing>1800){
        this.ping();
        if(this.returning&&!this.active)this.send('return',{gear:localGear()},this.owner);
      }
      if(this.waitingForOwner&&now-this.lastKnock>2400)this.knock();
    }
  }
  action(action,value){
    if(!this.online||this.active||!this.mine||gamesNow()-(this.lastAct.get(action)??-500)<130)return;
    this.lastAct.set(action,gamesNow());
    if(!this.host){
      this.send('lobby',{action,value,gear:localGear(),rev:this.revision},this.owner);
    }else if(action==='seat')this.takeSeat(onlineSeat(this),value);
    else if(action==='swap'&&(!this.duet||this.people.every(p=>!p.post&&p.here))){
      this.seats=[this.seats[2],this.seats[3],this.seats[0],this.seats[1]];
      this.invalidate();
    }else if(!this.duet&&action==='venue'&&VENUE_IDS.includes(value)&&this.mode!==value){
      this.mode=value;this.invalidate();
    }
  }
  invalidate(){
    for(const p of this.people)p.ready=p.num===0;
    this.revision++;this.publish();
  }
  takeSeat(from,to){
    if(this.duet||!isSeat(to)||!isSeat(from)||this.seats[to]||!this.seats[from])return;
    const p=this.seats[from];
    this.seats[to]=p;this.seats[from]=null;
    p.ready=p.num===0;
    this.publish();
  }
  begin(){
    if(!this.canBegin)return;
    this.mine.gear=localGear();
    for(const p of this.people){p.received=false;p.ready=p.num===0;}
    this.active=true;this.revision++;
    const config={id:inviteCode(10),seed:crypto.getRandomValues(new Uint32Array(1))[0],mode:this.mode,seats:this.seats.map(memberView)};
    this.round=new FriendSession(this,config);
    this.round.announce();this.event('launch');
  }
  pause(value){
    if(!this.active||!this.online||!this.round)return;
    if(this.host)this.round.pauseBy(0,value);
    else this.send('pause',{id:this.round.config.id,value},this.owner);
  }
  complete(){
    this.active=false;
    for(const p of this.people){p.post=true;p.ready=p.num===0;}
    this.publish();
  }
  back(){
    if(this.active||!this.mine)return;
    this.returning=!this.host;
    this.mine.post=false;this.mine.gear=localGear();
    if(this.host)this.publish();
    else this.send('return',{gear:this.mine.gear},this.owner);
    this.event('back');
  }
  abort(){
    if(!this.host||!this.active)return;
    this.active=false;this.round=null;
    // Both carried servings were spent on launch. The next ready action refreshes equipment.
    for(const member of this.people)member.gear=member.gear.slice(0,5);
    this.event('back');this.invalidate();
  }
  fault(error){
    if(this.stop)return;
    console.error('好友房连接异常',error?.name);
    this.fail('连接出现异常，请重新进房。');
  }
  fail(reason){this.event('error',reason);this.close(false);}
  close(notify=true){
    if(this.stop)return;
    if(notify)this.send(this.host?'end':'leave',{},this.host?'':this.owner);
    this.stop=true;
    clearTimeout(this.retryTimer);clearInterval(this.timer);
    this.wire?.close();
    if(!this.host&&notify)try{sessionStorage.removeItem('mop/invite/'+this.code);}catch{}
  }
}
