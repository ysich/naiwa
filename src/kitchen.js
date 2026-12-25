// A hold and release heats one wok. Cooked portions live in the local lunch box.
// Cooking and the battle effects use no browser APIs and can be replayed in tests.
const RECIPES={
  rings:{name:'九转大肠',short:'大肠',color:'#ff965f',dish:'#b83925',flips:[57,71,48,66,39,76,52,64,80],
    heat:1.14,half:13,perfect:5,caption:'九次颠锅，保留一点原味。',
    arena:['接下来 3 喷多一排','接下来 3 拖多洗一排'],date:['压力 −24','下份食物压力 +20']},
  greens:{name:'蒜蓉青菜',short:'青菜',color:'#95e3a0',dish:'#2f9a55',flips:[56,43,67,47,63],
    heat:1.22,half:18,perfect:7,caption:'大火快炒，趁绿出锅。',
    arena:['立即回满气，解除禁喷','立刻重置皮搋子冷却'],date:['接下来 3 秒压力不涨','所有食物立即补货']},
  rice:{name:'黄金蛋炒饭',short:'炒饭',color:'#ffda67',dish:'#efa223',flips:[56,69,53,37,63,74,49],
    heat:1.05,half:15,perfect:6,caption:'粒粒分明，多留一手。',
    arena:['免疫拦截 8 秒','洗地机加速 8 秒'],date:['补一颗心，满心时压力 −16','下两份各多 8 点压力']}
};
const recipeKeys=Object.keys(RECIPES);
const isDish=id=>typeof id==='string'&&Object.hasOwn(RECIPES,id);
const dishCount=box=>recipeKeys.reduce((n,id)=>n+box.stock[id],0);
class WokRound{
  constructor(id){
    this.id=id;this.recipe=RECIPES[id];
    this.turn=0;this.misses=0;this.perfect=0;this.heat=0;
    this.time=0;this.fire=false;this.toss=-10;this.just='';this.scored=false;
  }
  get target(){return this.recipe.flips[this.turn]??0;}
  get total(){return this.recipe.flips.length;}
  get done(){return this.turn===this.total;}
  get age(){return this.time-this.toss;}
  get flipping(){return this.age<.46;}
  get canStart(){return !this.fire&&!this.done&&this.age>=.37;}
  get grade(){
    const d=Math.abs(this.heat-this.target);
    return d<=this.recipe.perfect?'perfect':d<=this.recipe.half?'good':this.heat<this.target?'cold':'burnt';
  }
  get portions(){return this.done?(this.perfect===this.total&&!this.misses?3:this.perfect*2>=this.total?2:1):0;}
  start(){
    if(!this.canStart)return false;
    this.fire=true;this.heat=0;this.just='';return true;
  }
  step(dt){
    this.time+=dt;
    if(!this.fire)return;
    this.heat=Math.min(100,this.heat+dt*100/this.recipe.heat);
    if(this.heat>=100)this.flip();
  }
  flip(cancel=false){
    if(!this.fire)return false;
    this.fire=false;
    if(cancel){this.heat=0;return false;}
    this.just=this.grade;this.toss=this.time;
    if(this.just==='perfect'||this.just==='good'){
      this.turn++;if(this.just==='perfect')this.perfect++;
    }else this.misses++;
    return true;
  }
  serve(box){
    if(!this.done||this.scored)return 0;
    this.scored=true;
    const n=Math.min(999-box.stock[this.id],this.portions);
    box.stock[this.id]+=n;box.best[this.id]=Math.max(box.best[this.id],this.perfect);
    box.made++;
    return n;
  }
}
function packedMeal(p){
  const box=p.pantry;
  return isDish(box.packed)&&box.stock[box.packed]>0?box.packed:'';
}
function spendPortion(p,id){
  if(!id||packedMeal(p)!==id)return false;
  p.pantry.stock[id]--;p.pantry.packed='';return true;
}
// Only the owning browser consumes a packed portion. This never runs inside a rollback.
function takeLunch(id){
  if(spendPortion(profile,id))saveProfile();
}
function eatLunch(g,a){
  const id=a.item,frog=a.team===FROG;
  if(!isDish(id)||a.warp||g.winner||g.dance||g.turning||a.diving)return false;
  let line;
  if(id==='rings'){
    a.feast=3;line=frog?'加宽喷射 ×3':'加宽清扫 ×3';
  }else if(id==='greens'){
    if(frog){a.ban=0;a.gas=2;a.refill=g.t+g.refillTime(a);line='回气全满！';}
    else{a.cooldown=g.t;line='皮搋子就绪！';}
  }else if(frog){
    a.immune=Math.max(a.immune||0,g.t+8);a.ban=0;line='护身 8 秒！';
  }else{
    g.speedUntil=Math.max(g.speedUntil,g.t+8);line='洗地加速 8 秒！';
  }
  g.wave?.(a.x,a.y,a.team,.75,'boost');
  g.emit(RECIPES[id].short+' · '+line,a.x,a.y,frog?'yellow':'blue');
  a.item=null;return true;
}
// A meal adds one line on the other side of the stroke, including in the original bathroom.
function feastCells(a,dir,big){
  const [dx,dy]=DIRECTIONS[dir];
  const x=clamp(Math.floor(a.x),0,9),y=clamp(Math.floor(a.y),0,9);
  const row=side=>Array.from({length:big?4:3},(_,j)=>gridIndex(x+dx*j-dy*side,y+dy*j+dx*side)).filter(i=>i>=0);
  let cells=row(-1);
  if(!cells.length)cells=row(big?2:1);
  return cells;
}
function feastLane(g,a,dir,big){
  if(!a.feast)return [];
  a.feast--;
  const cells=feastCells(a,dir,big);
  g.emit('九转！'+(a.feast?' ×'+a.feast:' 收锅'),a.x,a.y-.64,'yellow');
  return cells;
}
