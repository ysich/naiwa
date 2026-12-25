// A 45-second date played by two people. Only accepted commands can launch a dish.
// Slots 0 and 2 stay opposite, even when the host swaps roles.
const DUET='duet', MILK_SEAT=0, CHEF_SEAT=2;
const menuCards=[
  {label:'布丁',fly:25,refill:162},
  {label:'酸奶',fly:36,refill:252},
  {label:'饭团',fly:47,refill:336},
  {label:'泡面',fly:60,refill:462}
];
const TRAY_DELAY=75;
function isDuetTable(seats,full=false){
  return validSeats(seats)&&!seats[1]&&!seats[3]&&seats.filter(Boolean).every(p=>p.num<2)&&
    (!full||!!(seats[MILK_SEAT]&&seats[CHEF_SEAT]));
}
function dateDice(seed){
  let state=seed>>>0;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}
class TeaDuel extends TeaDate {
  constructor(seed,seats=[]){
    super(false,dateDice(seed));
    this.duet=true;
    this.lunch=[seats[MILK_SEAT]?.gear[5]||'',null,seats[CHEF_SEAT]?.gear[5]||''];
    this.bonus=0;this.servings=0;this.extra=0;this.lastLoad=0;this.wardUntil=0;
    this.arrival=Infinity;
    this.thrown=-300;
    this.tray=0;
    this.restock=[0,0,0,0];
    this.served=[0,0,0,0];
  }
  get food(){
    const dish=DATE_FOOD[this.menu];
    return {...dish,load:this.wardUntil>this.arrival?0:dish.load+this.extra};
  }
  canEat(seat){
    const id=this.lunch[seat];
    if(!id||this.ended)return false;
    if(seat===MILK_SEAT)return !this.spraying;
    return id!=='greens'||!this.flying&&this.restock.some(t=>t>this.frame);
  }
  eat(seat){
    if(!this.canEat(seat))return false;
    const id=this.lunch[seat],frog=seat===MILK_SEAT;
    this.lunch[seat]='';
    if(frog){
      if(id==='greens')this.wardUntil=this.frame+180;
      else if(id==='rice'&&this.hearts<3)this.hearts++;
      else this.pressure=Math.max(0,this.pressure-(id==='rice'?16:24));
    }else if(id==='greens'){
      this.tray=this.frame;this.restock.fill(this.frame);
    }else{
      this.bonus=id==='rings'?20:8;this.servings=id==='rings'?1:2;
    }
    this.pop((frog?'奶蛙':'小浣熊')+'吃了'+RECIPES[id].name+'！','lucky');this.signal('perfect');
    return true;
  }
  get winner(){return this.ended?(this.ended==='win'?'frog':'chef'):'';}
  get flight(){return Number.isFinite(this.arrival)?(this.frame-this.thrown)/menuCards[this.menu].fly:-1;}
  get flying(){return Number.isFinite(this.arrival);}
  cooldown(i){return Math.max(this.tray,this.restock[i])-this.frame;}
  canToss(i){
    return Number.isInteger(i)&&i>=0&&i<4&&!this.ended&&!this.flying&&
      this.cooldown(i)<=0&&this.frame+menuCards[i].fly<DATE_LIMIT;
  }
  toss(i){
    if(!this.canToss(i))return false;
    this.menu=i;
    this.extra=this.servings?this.bonus:0;
    if(this.servings)this.servings--;
    this.thrown=this.frame;this.arrival=this.frame+menuCards[i].fly;
    this.tray=this.frame+TRAY_DELAY;
    this.restock[i]=this.frame+menuCards[i].refill;
    this.served[i]++;
    this.signal('throw');
    return true;
  }
  feed(){
    this.biteCount++;this.biteAt=this.frame;this.lastFood=this.menu;
    this.lastLoad=this.food.load;this.pressure+=this.lastLoad;
    this.arrival=Infinity;
    this.signal('bite');
  }
  // Keep the guest and host on exactly the same sequence of turns, independent of menu choices.
  signal(name){this.events.push([this.frame,name]);}
  result(){
    return [this.ended,this.frame,this.hearts,Math.round(this.pressure*1000),this.biteCount,
      this.escapes,this.mistakes,this.perfects,this.stars,...this.served,this.servings,this.extra,
      this.wardUntil,this.lunch[0],this.lunch[2]];
  }
}
function validTeaCommand(cmd,server=false){
  if(!validCommand(cmd,server)||cmd[0]>DATE_LIMIT)return false;
  const [,seat,seq,op,x]=cmd;
  if(seq>60000)return server&&op===NET.reset&&seat===MILK_SEAT&&x===-1;
  if(op===NET.skill)return (seat===MILK_SEAT||seat===CHEF_SEAT)&&x===-1;
  if(seat===MILK_SEAT)return [NET.down,NET.up,NET.cancel,NET.reset].includes(op)&&x===-1;
  return seat===CHEF_SEAT&&op===NET.item&&x>=0&&x<4;
}
function applyTeaCommand(g,cmd){
  switch(cmd[3]){
    case NET.down:g.press();break;
    case NET.up:g.release();break;
    case NET.reset:case NET.cancel:g.release(true);break;
    case NET.skill:g.eat(cmd[1]);break;
    case NET.item:g.toss(cmd[4]);break;
  }
}
// Reuse the room event log and per-seat serials. For this tiny 2,700-tick simulation
// replaying inputs from its seed also reconstructs every travelling dish on rejoin.
class TeaMatch extends FriendMatch{
  constructor(local,config){
    super(local,DUET,config.seed,config.seats,new TeaDuel(config.seed,config.seats));
    this.seed=config.seed;this.seats=config.seats;
  }
  seek(target){
    target=clamp(Math.round(target),0,DATE_LIMIT);
    const g=this.g;
    if(this.dirty<=this.frame||target<this.frame){
      Object.assign(g,new TeaDuel(this.seed,this.seats));this.frame=0;this.replays++;
    }
    this.dirty=Infinity;
    while(this.frame<target&&!g.ended){
      const inputs=this.byFrame.get(++this.frame);
      if(inputs)for(const c of inputs)applyTeaCommand(g,c);
      g.step();
    }
    return this.frame;
  }
}
