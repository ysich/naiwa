// 女神，别回头！  Simulation ticks, independent of rendering, sound and saved progress.
const DATE_TICKS=60, DATE_SECONDS=45, DATE_LIMIT=DATE_TICKS*DATE_SECONDS;
const DATE_FOOD=[
  {name:'过期布丁',icon:'pudding',load:21,color:'#ffde65'},
  {name:'酸掉的奶',icon:'milk',load:25,color:'#96e7ef'},
  {name:'隔夜饭团',icon:'rice',load:28,color:'#9ae8b7'},
  {name:'过期泡面',icon:'noodle',load:32,color:'#ff9c85'}
];
const DATE_FLY=43;
const dateClamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
class TeaDate {
  constructor(endless=false,rng=Math.random){
    this.endless=endless;
    this.random=rng;
    this.frame=0;this.pressure=18;this.hearts=3;
    this.held=false;this.lock=false;this.grace=0;this.since=0;this.nextSip=0;
    this.phase='watch';this.phaseStart=0;this.change=166;
    this.course=0;this.biteCount=0;this.menu=0;this.arrival=71;
    this.biteAt=-200;this.lastFood=0;this.caughtAt=-200;
    this.blastAt=-200;this.perfectAt=-200;this.lastCheer=false;
    this.escapes=0;this.mistakes=0;this.perfects=0;this.streak=0;
    this.used=0;this.relief=0;this.ended='';this.saved=false;
    this.notice='';this.noticeAt=-200;this.theme='good';
    this.events=[];
  }
  get time(){return this.frame/DATE_TICKS;}
  get chapter(){return this.time<15?0:this.time<30?1:2;}
  get heat(){return this.endless?dateClamp((this.time-20)/85,0,1):0;}
  get looking(){return this.phase==='watch';}
  get spraying(){return this.frame-this.blastAt<54;}
  get digesting(){return this.held&&!this.lock&&!this.looking&&!this.spraying&&!this.ended;}
  get stars(){
    if(this.ended!=='win')return 0;
    if(this.escapes||this.mistakes)return 1;
    return this.perfects>=4?3:2;
  }
  get food(){return DATE_FOOD[this.menu];}
  get flight(){return (this.frame-this.arrival+DATE_FLY)/DATE_FLY;}
  get remaining(){return Math.max(0,(this.change-this.frame)/(this.change-this.phaseStart));}
  get left(){return Math.max(0,DATE_SECONDS-this.time);}
  get resultTime(){return Math.floor(this.frame*10/DATE_TICKS);}
  signal(name){this.events.push(name);}
  pop(text,theme='good'){
    this.notice=text;this.noticeAt=this.frame;this.theme=theme;
  }
  press(){
    if(this.ended||this.held||this.spraying)return;
    this.held=true;this.since=this.frame;
    if(this.looking)this.caught();
    else if(this.frame>=this.nextSip){
      // A quick tap gets the first sip immediately. Holding uses the same rate.
      this.sip(8);
      this.nextSip=this.frame+12;
    }
  }
  sip(units){
    const spent=Math.min(this.pressure,units);
    this.pressure-=spent;
    this.used+=spent;this.relief+=spent;
    if(spent>0&&(units>1||(this.frame-this.since)%19===1))this.signal('digest');
  }
  release(cancel=false){
    if(!cancel&&this.digesting&&this.phase==='warn'&&this.used>=9&&this.frame-this.since>=12&&!this.claimed){
      this.claimed=true;this.streak++;this.perfects++;this.perfectAt=this.frame;
      this.pressure=Math.max(0,this.pressure-10);
      this.lastCheer=this.streak%3===0&&this.hearts<3;
      if(this.lastCheer)this.hearts++;
      this.pop(this.lastCheer?'连中 3 次！好感 +1':'完美收手 ×'+this.streak,'love');
      this.signal('perfect');
    }
    this.grace=0;
    this.held=false;this.lock=false;
  }
  caught(){
    if(this.lock||this.ended)return;
    this.hearts--;this.mistakes++;this.grace=0;
    this.caughtAt=this.frame;this.lock=true;this.streak=0;
    this.pop('咕噜声被听见了！','bad');this.signal('caught');
    if(this.hearts<=0)this.finish('caught');
  }
  finish(why){
    if(this.ended)return;
    this.ended=why;
    this.release(true);
    this.signal(why==='win'?'win':'over');
  }
  // A turn has three readable stages. The last one is still safe until her eyes open.
  turn(){
    this.phaseStart=this.frame;
    const late=this.chapter,heat=this.heat;
    if(this.looking){
      this.phase='away';
      this.change=this.frame+Math.round(163-late*16-heat*40+this.random()*25);
      this.claimed=false;this.used=0;
      this.signal('away');
    }else if(this.phase==='away'){
      this.phase='warn';this.change=this.frame+Math.round(56-late*5-heat*11);
      this.signal('warn');
    }else{
      this.phase='watch';this.course++;
      this.change=this.frame+Math.round(175+late*8+heat*32+this.random()*41);
      if(!this.claimed)this.streak=0;
      // A short release grace covers the last input and screen refresh.
      if(this.held&&!this.lock)this.grace=this.frame+7;
      this.signal('watch');
    }
  }
  feed(){
    const i=this.biteCount++;
    this.lastFood=this.menu;this.biteAt=this.frame;
    this.pressure+=this.food.load;
    this.signal('bite');
    const chapter=this.chapter;
    if(i<3)this.menu=[1,0,2][i];
    else{
      const choice=Math.floor(this.random()*(chapter===0?3:4));
      this.menu=(choice===this.menu)?(choice+1)%4:choice;
    }
    const gap=(chapter===0?149:chapter===1?132:118)-this.heat*27;
    this.arrival=this.frame+Math.round(gap+(i<3?0:this.random()*13-6));
    // Don't show another flying snack just as a timed date is ending.
    if(!this.endless&&this.arrival>=DATE_LIMIT)this.arrival=Infinity;
  }
  spray(){
    this.pressure=100;this.blastAt=this.frame;this.streak=0;
    this.release(true);
    this.signal('blast');
    if(this.looking){
      this.finish('spray');
    }else{
      // A lucky escape buys time for the next sip, not another full stomach.
      this.escapes++;this.pressure=50;
      this.pop('还好她没看见！','lucky');
    }
  }
  step(){
    if(this.ended)return;
    this.frame++;
    if(!this.endless&&this.frame>=DATE_LIMIT){this.finish('win');return;}
    if(this.frame===this.change)this.turn();
    if(this.grace&&this.frame>=this.grace)this.caught();
    if(this.ended)return;
    if(this.digesting){
      if(this.frame>=this.nextSip)this.sip(40/DATE_TICKS);
    }else if(!this.spraying&&!(this.wardUntil>this.frame))this.pressure+=.8/DATE_TICKS;
    if(!this.duet&&this.frame===this.arrival-DATE_FLY)this.signal('throw');
    if(this.frame===this.arrival)this.feed();
    if(this.pressure>=100)this.spray();
  }
}
function finishDateProgress(g,p){
  if(!g.ended||g.saved)return null;
  g.saved=true;
  const d=p.date,earned=[],won=g.ended==='win',before=d.longest;
  d.plays++;
  if(won){d.wins++;d.stars=Math.max(d.stars,g.stars);}
  if(g.endless)d.longest=Math.max(d.longest,g.resultTime);
  const badge=(id,condition)=>{
    if(condition&&!p.badges.includes(id)){p.badges.push(id);earned.push(id);}
  };
  badge('lotus',won);
  badge('secret',g.escapes>0);
  const rolls=won?(g.stars===3?3:2):g.endless&&g.time>=45?1:0;
  p.rolls+=rolls;
  return {earned,rolls,first:won&&d.wins===1,best:g.endless&&d.longest>before};
}
