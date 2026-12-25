// Deterministic checks of new rules. Browser input and photos are covered separately.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const lib=['arena','fields','modes','skills','kitchen','profile'].map(name=>fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8')).join('\n');
let cache=new Map(),storageFault=false;
const store={
  getItem(key){if(storageFault)throw Error('storage disabled');return cache.get(key)||null;},
  setItem(key,value){if(storageFault)throw Error('no space');cache.set(key,value);}
};
const factory=vm.runInThisContext('(localStorage)=>{'+lib+';return {Arena,NightArena,VENUES,SURPRISE,POOLS,BASKETS,RATE,PORTALS,profile,loadProfile,rewardMatch,chooseSkin,saveProfile,PROFILE_KEY,BADGES,SKINS,giveSticker};}');
const {NightArena,VENUES,SURPRISE,POOLS,BASKETS,RATE,PORTALS,profile,loadProfile,rewardMatch,chooseSkin,saveProfile,PROFILE_KEY,BADGES,SKINS,giveSticker}=factory(store);
const frog='frog',otter='otter';
const all=Array.from({length:100},(_,i)=>i);
function fixture(mode='baths',side=frog){
  let seed=353;
  const g=new NightArena(side,mode,()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296);
  g.otterAI=g.frogAI=()=>{};
  return g;
}
function at(g,time){
  g.tick=Math.round(RATE*time);
  g.t=g.tick/RATE;
}
function advance(g,n){
  const end=g.tick+Math.round(n*RATE);
  while(!g.winner&&g.tick<end){
    g.step();
    assert.equal(g.painted,g.board.filter(c=>!!c.color).length);
  }
}
function lay(g,zone,n){g.applyCells(zone.cells.slice(0,n),frog);}
function clear(g){g.applyCells(all,otter);}
function place(a,x,y){a.x=x;a.y=y;}
for(const mode of ['baths','beat','express']){
  const g=fixture(mode);
  assert.equal(g.route.length,50);
  assert.deepEqual(g.route.flatMap(s=>s.indices).sort((a,b)=>a-b),all);
  assert.ok(g.route.every(s=>s.indices.every(k=>Number.isInteger(k))));
  assert.equal(new Set(g.deck).size,6);
  assert.deepEqual(g.deck.slice().sort(),Object.keys(SURPRISE).sort());
  for(const t of [5,18,35,48,65,78]){
    at(g,t);g.beforeMoves();
    assert.equal(g.activeEffect,null);
    const e=g.episode;
    assert.equal(e.start,t+2.5);
    at(g,t+2.5);g.beforeMoves();
    assert.equal(g.activeEffect,e.id);
    at(g,t+9);g.beforeMoves();
    assert.equal(g.episode,null);
  }
}
console.log('三条清扫路线覆盖全部 100 格。六种突发事件不重复，预警、开始和结束顺序正确。');
{
  const g=fixture();
  lay(g,POOLS[0],5);lay(g,POOLS[1],4);lay(g,POOLS[2],4);
  assert.deepEqual(g.pools,[5,4,4]);
  at(g,30);g.evaluateGoal();
  assert.equal(g.score.otter,1);
  lay(g,POOLS[1],5);
  at(g,60);g.evaluateGoal();
  assert.equal(g.score.frog,1);
  assert.equal(g.winner,'');
  at(g,90);g.evaluateGoal();
  assert.equal(g.winner,frog);
  assert.equal(g.marks.length,3);
  g.step();assert.equal(g.marks.length,3);
}
for(const n of [12,13]){
  const g=fixture('beat');
  const prev=g.spot();
  for(let sec=1;sec<=30;sec++){
    at(g,sec);
    if(sec===10)assert.equal(g.spot(),prev);
    if(sec===11)assert.notEqual(g.spot(),prev);
    clear(g);lay(g,g.spot(),sec<=n?8:7);g.evaluateGoal();
  }
  assert.equal(g.marks[0].metric,n);
  assert.equal(g.roundBeats,0);
  assert.equal(g.marks[0].team,n===13?frog:otter);
}
console.log('温泉 4/5 格与 1/2 池边界、舞厅 7/8 格与 12/13 拍边界、换灯、决胜轮和停止计分通过。');
for(const team of [frog,otter]){
  const g=fixture('express',team),a=g.player,p=g.parcel;
  place(a,p.x,p.y);at(g,1.7);g.evaluateGoal();assert.equal(g.rollActor,null);
  at(g,1.8);g.evaluateGoal();assert.equal(g.rollActor,a);
  const slow=g.moveFactor(a);
  g.applyCells(all,frog);
  assert.equal(g.moveFactor(a)>slow,team===frog);
  place(a,PORTALS[0].x,PORTALS[0].y);
  g.move(a,.02,0);assert.equal(a.warp,null);
  for(let k=0;k<3;k++){
    Object.assign(p,{holder:a.id,ready:0});
    Object.assign(a,BASKETS[team]);
    g.evaluateGoal();
    assert.equal(g.score[team],k+1);
    assert.equal(a.stats.deliveries,k+1);
    assert.equal(g.rollActor,null);
    if(k<2)assert.equal(g.winner,'');
    at(g,6+k*5);
  }
  assert.equal(g.winner,team);
}
for(const n of [50,51]){
  const g=fixture('express');
  at(g,75);g.applyCells(all.slice(0,n),frog);g.evaluateGoal();
  assert.ok(g.tiebreak);
  assert.equal(g.winner,n===51?frog:otter);
}
{
  const g=fixture('express'),a=g.player,enemy=g.actors[2];
  const cell=44;
  place(a,4.5,4.5);place(enemy,4.5,3.5);
  at(g,3);g.parcel.holder=enemy.id;
  assert.equal(g.smartAim(a),3);
  g.hitCourier(a,[cell]);assert.equal(g.rollActor,enemy);
  enemy.guard=9;g.hitCourier(a,[34]);assert.equal(g.rollActor,enemy);
  assert.equal(enemy.stats.blocks,1);
  at(g,4);g.hitCourier(a,[34]);
  assert.equal(g.rollActor,null);
  assert.equal(a.stats.steals,1);
  at(g,4.5);g.takeOrDeliver();assert.equal(g.rollActor,null);
  g.parcel.holder=a.id;g.parcel.shield=5;
  assert.equal(g.interrupt(a),false);
  at(g,5.3);a.guard=10;
  g.casts.push({owner:enemy.id,kind:'bucket',at:g.t,cells:[cell],zone:{cx:4.5,cy:4.5},team:otter});
  g.doCasts();assert.equal(g.rollActor,a);assert.equal(a.stats.blocks,1);
  assert.equal(a.ban,0);
  at(g,6);assert.ok(g.interrupt(a));assert.equal(g.rollActor,null);
}
console.log('快递取送、双方持卷速度、禁用传送、命中掉卷、短保护、盾挡整次桶击、三卷获胜与 75 秒平局决胜通过。');
for(const side of [frog,otter]){
  const g=fixture('baths',side),a=g.player;
  place(a,4.5,4.5);
  if(side===otter)g.applyCells(all,frog);
  for(const [dt,ready] of [[.78,false],[.8,true],[1.1,true],[1.13,false]]){
    at(g,dt);a.charge={start:0};
    assert.equal(g.isPerfect(a),ready);
  }
  at(g,1);g.paintQueue=[];
  assert.ok(g.release(a,0));g.doCasts();
  assert.equal(a.stats.perfect,1);
  assert.ok(side===frog?a.refill-g.t<1.5:a.cooldown-g.t<3.1);
  a.jump=null;a.ban=0;a.power=100;
  assert.ok(g.superMove(a));assert.equal(g.superMove(a),false);
  assert.equal(g.powerPulses.length,3);
  for(const [i,t] of [1.25,2,2.75].entries()){
    place(a,1.5+i*3,4.5);at(g,t);g.doCasts();
    assert.equal(!!g.board[41+i*3].color,side===frog);
  }
  assert.equal(g.powerPulses.length,0);
  assert.equal(a.stats.special,1);
  a.item='boots';a.ban=99;a.dir=0;
  assert.ok(g.useItem(a));assert.equal(a.ban,0);
  advance(g,.34);assert.equal(a.jump,null);assert.ok(a.x>9);
  a.item='pail';a.dir=2;assert.ok(g.useItem(a));
  const z=g.casts[0].zone;
  g.applyCells(z.cells,side===frog?otter:frog);
  advance(g,.5);assert.equal(g.count(z),side===frog?0:9);
  advance(g,.15);assert.equal(g.count(z),side===frog?9:0);
  assert.equal(a.stats.items,2);
}
for(const id of Object.keys(SURPRISE)){
  const g=fixture(),a=g.player;g.deck[0]=id;
  g.applyCells(all,frog);
  at(g,5);g.beforeMoves();
  const ev=g.episode;
  if(id==='pipe')place(a,ev.horizontal?4:ev.row+.5,ev.horizontal?ev.row+.5:4);
  at(g,7.5);g.beforeMoves();
  if(id==='pipe'){assert.equal(g.painted,80);assert.ok(a.jump);}
  if(id==='twins'){g.beat=29;g.beforeSweep();assert.equal(g.painted,98);}
  if(id==='rush')assert.ok(g.moveFactor(a)>1.3);
  if(id==='encore'){
    a.gas=0;a.refill=9;a.cooldown=10;g.beforeMoves();
    assert.ok(a.refill<9&&a.cooldown<10);
  }
  if(id==='star'||id==='bubbles'){
    place(a,g.drops[0].x,g.drops[0].y);g.terrain(a);
    if(id==='star')assert.equal(a.power,100);
    else assert.ok(a.guard>g.t&&a.fastUntil>g.t);
  }
}
console.log('双阵营完美蓄力、移动中的三段绝招、弹簧鞋解控、翻色桶预警及六种事件效果通过。');
{
  const record=(side,mode,win=true)=>({side,mode,winner:win?side:(side===frog?otter:frog),stats:{special:2,items:2,deliveries:mode==='express'?1:0,perfect:3,goals:1,spins:3,combos:1,slaps:2,springs:1,grooves:4,pickups:1,strongSwings:1}});
  assert.equal(chooseSkin('berry'),false);
  assert.equal(chooseSkin('peach'),false);
  const first=record(frog,'baths');
  rewardMatch(first);rewardMatch(first);
  assert.equal(profile.matches,1);assert.equal(profile.rolls,3);
  assert.ok(chooseSkin('taro'));assert.equal(profile.rolls,0);
  assert.ok(chooseSkin('milk'));assert.ok(chooseSkin('taro'));
  assert.equal(profile.rolls,0);assert.equal(chooseSkin('bad'),false);
  rewardMatch(record(otter,'baths',false));assert.equal(profile.rolls,1);
  for(const mode of Object.keys(VENUES))rewardMatch(record(otter,mode));
  giveSticker('show',first);giveSticker('lotus',first);giveSticker('secret',first);saveProfile();
  assert.equal(new Set(profile.badges).size,BADGES.length);
  while(profile.rolls<18)rewardMatch(record(frog,'express'));
  for(const id of Object.keys(SKINS))assert.ok(chooseSkin(id));
  const saved=loadProfile();
  assert.equal(saved.owned.length,10);assert.equal(saved.badges.length,18);
  assert.deepEqual(saved.wearing,profile.wearing);
  cache.set(PROFILE_KEY,'{bad');
  assert.equal(loadProfile().matches,0);
  cache.set(PROFILE_KEY,JSON.stringify({owned:['bad'],wearing:{frog:'plum'},rolls:-100,matches:'!',badges:['no']}));
  assert.deepEqual(loadProfile().owned,['milk','blue']);assert.equal(loadProfile().wearing.frog,'milk');
  storageFault=true;assert.equal(saveProfile(),false);
  assert.equal(loadProfile().matches,0);storageFault=false;assert.ok(saveProfile());
}
console.log('每局只发一次章，首玩、胜利、落败、重复换装、10 套配色、18 枚贴纸、读档、损坏或禁用存储通过。');
