// Deterministic checks for the training ledger, intermissions and special surfaces.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const lib=['arena','fields','modes','skills','kitchen','profile'].map(name=>fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8')).join('\n');
const init=vm.runInThisContext('(localStorage)=>{'+lib+';return {Arena,NightArena,SKINS,PROFILE_KEY,profile,saveProfile,loadProfile,rewardMatch,levelOf,pointsIn,feed,develop,equip,performTechnique,techniqueStop,setTechnique,takeBeat,SWAY_BEATS,SWAY_DURATION,LAUNDRY_GOAL,DRUM_LANES,laundryTarget,POOLS,RATE,actorCell,stepPuck,iceMove,toggleSkates,stickReady,PORTALS,techniqueName,trainMatch,gradeBook,VENUE_IDS,TRAIN_JOBS}}');
const cache=new Map();
const api=init({setItem:(k,v)=>cache.set(k,v),getItem:k=>cache.get(k)});
const {NightArena,Arena,PROFILE_KEY,profile,saveProfile,loadProfile,rewardMatch,levelOf,pointsIn,feed,develop,equip,performTechnique,techniqueStop,setTechnique,takeBeat,SWAY_BEATS,SWAY_DURATION,LAUNDRY_GOAL,DRUM_LANES,laundryTarget,POOLS,RATE,actorCell,stepPuck,iceMove,toggleSkates,stickReady,PORTALS,techniqueName,trainMatch,gradeBook,VENUE_IDS,TRAIN_JOBS}=api;
const frog='frog',otter='otter';
const all=Array.from({length:100},(_,i)=>i);
function game(mode,side=frog){
  let seed=413;
  const g=new NightArena(side,mode,()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296);
  g.frogAI=g.otterAI=()=>{};
  return g;
}
function setTime(g,t){g.t=t;g.tick=Math.round(t*RATE);}
function step(g,n){for(let i=0;i<n;i++)g.step();}
function mark(r){return {side:frog,mode:'rink',winner:otter,stats:{slaps:0},...r};}
assert.equal(VENUE_IDS.length,6);
assert.equal(profile.matches,0);
assert.equal(profile.training.puddings,1);
assert.equal(develop('dash'),false);
assert.equal(equip('ward'),false);
const record=mark();
rewardMatch(record);rewardMatch(record);
assert.equal(profile.training.xp,6);
assert.equal(profile.training.puddings,2);
assert.equal(feed(),true);assert.equal(levelOf(profile.training),2);assert.equal(pointsIn(profile.training),1);
assert.ok(develop('dash'));assert.equal(profile.training.active,'dash');
assert.equal(develop('dive'),false);assert.ok(equip('dive'));
assert.equal(pointsIn(profile.training),0);
const reload=loadProfile();
assert.deepEqual(reload.training.grades,{dive:1,dash:1,ward:0});
assert.equal(reload.training.active,'dive');
assert.ok(feed());assert.equal(feed(),false);
for(let i=0;i<28;i++)rewardMatch(mark({winner:frog,stats:{slaps:1}}));
assert.equal(profile.training.xp,132);assert.equal(levelOf(profile.training),9);
assert.equal(feed(),false);
assert.equal(profile.training.jobs.rink,28);
for(const id of ['dive','dash','ward']){
  while(develop(id)){}
  assert.equal(profile.training.grades[id],3);
}
assert.equal(develop('__proto__'),false);assert.equal(equip('toString'),false);
assert.equal(pointsIn(profile.training),0);
cache.set(PROFILE_KEY,JSON.stringify({rolls:23,matches:3,wins:2,plays:{baths:3},map:'baths',badges:['newbie','dance'],owned:['blue','taro'],wearing:{frog:'taro'}}));
const old=loadProfile();
assert.equal(old.training.xp,22);assert.equal(old.training.puddings,4);assert.equal(old.wearing.frog,'taro');
assert.equal(old.rolls,23);assert.equal(old.map,'baths');assert.deepEqual(old.badges,['newbie','dance']);
cache.set(PROFILE_KEY,JSON.stringify({training:{active:'ward',grades:{dive:99,dash:9,ward:4},xp:8,puddings:-100}}));
const corrupt=loadProfile();
assert.deepEqual(corrupt.training.grades,{dive:2,dash:0,ward:0});assert.equal(corrupt.training.active,'dive');
assert.equal(corrupt.training.puddings,0);
for(const mode of VENUE_IDS){
  for(const team of [frog,otter]){
    const p={training:gradeBook()};
    const r=mark({mode,side:team,winner:team,stats:{slaps:1,grooves:2,spins:1,springs:1,pickups:1,charged:1,strongSwings:1}});
    trainMatch(r,p);assert.equal(r.growth.xp,10,mode);assert.equal(p.training.jobs[mode],1);
  }
}
console.log('首次落败、奖品去重、喂布丁、九级成长、技能点上限、六场挑战和旧存档迁移通过。');
for(const team of [frog,otter]){
  const g=game('beat',team),a=g.player;
  g.applyCells(all,team===frog?otter:frog);
  assert.equal(performTechnique(g,a),false);
  g.applyCells(all,team);assert.equal(performTechnique(g,a),true);
  assert.equal(a.diving,true);assert.ok(g.moveFactor(a)>1.7);
  assert.equal(g.interrupt(a),false);
  a.item='boots';a.power=100;assert.equal(g.useItem(a),false);assert.equal(g.superMove(a),false);
  assert.equal(performTechnique(g,a),true);assert.equal(a.diving,false);
  assert.equal(performTechnique(g,a),false);
  a.techReady=0;assert.ok(performTechnique(g,a));g.applyCells(all,team===frog?otter:frog);
  step(g,6);assert.ok(a.diving);step(g,7);assert.ok(!a.diving);
  g.applyCells(all,team);a.techReady=0;a.grade=3;assert.ok(performTechnique(g,a));
  assert.ok(Math.abs(a.skillEnd-g.t-2.95)<.001);
  assert.ok(g.startCharge(a));assert.equal(a.diving,false);g.cancel(a);
  const d=game('express',team),b=d.player;
  b.x=b.y=4.5;d.parcel.holder=b.id;
  assert.match(techniqueStop(d,b),/持卷/);assert.equal(performTechnique(d,b),false);
  d.parcel.holder=null;d.applyCells(all,team===frog?otter:frog);
  b.technique='dash';b.grade=2;b.ban=3;b.dir=0;assert.ok(performTechnique(d,b));
  assert.equal(b.ban,0);assert.ok(b.jump);assert.ok(!d.startCharge(b));step(d,23);
  assert.ok(Math.abs(b.x-7.7)<.01);assert.equal(b.jump,null);
  for(let x=4;x<=7;x++)assert.equal(!!d.board[40+x].color,team===frog);
  const shield=game('laundry',team),c=shield.player,ally=shield.actors[c.id^1];
  c.x=c.y=5.5;ally.x=7.7;ally.y=c.y;
  shield.applyCells(all,team===frog?otter:frog);
  c.technique='ward';c.grade=2;
  assert.ok(performTechnique(shield,c));
  assert.ok(c.guard>0&&ally.guard>0);assert.equal(c.stats.links,1);
  assert.equal(shield.painted,team===frog?5:95);
  assert.equal(shield.interrupt(c),false);assert.equal(c.guard,0);
  assert.equal(c.stats.blocks,1);
  const original=new Arena(team);
  setTechnique(original,profile.training);assert.equal(original.player.technique,undefined);
}
console.log('两队潜行、现身、禁止带卷潜行、冲刺解控与沿路喷洗、组队护盾及经典场隔离通过。');
for(const seconds of [0,.9]){
  const g=game('beat'),a=g.player;
  g.actions.push(()=>g.startCharge(a));
  step(g,Math.round(seconds*RATE)+1);
  g.actions.push(()=>g.release(a,0));g.step();
  assert.ok(a.jump?.recoil);assert.ok(performTechnique(g,a));
  assert.ok(a.queueDive&&!a.diving);
  step(g,24);assert.equal(a.queueDive,null);assert.ok(a.diving);
  assert.equal(a.stats.dives,1);
}
function frozenState(g){return JSON.stringify([g.tick,g.t,g.beat,g.painted,g.score,g.board,g.actors,g.casts,g.powerPulses,g.racks,g.roundBeats,g.episode]);}
for(const n of [0,2,4]){
  const g=game('beat');
  g.player.power=3;g.player.item='boots';
  step(g,7*RATE-1);g.startCharge(g.player);g.step();
  assert.equal(g.t,7);assert.ok(g.dance);assert.equal(g.player.charge,null);
  const before=frozenState(g);
  const power=g.player.power;
  let tapped=0;
  while(g.dance){
    assert.ok(!g.startCharge(g.player));assert.ok(!g.useItem(g.player));
    assert.equal(frozenState(g),before);
    if(tapped<n&&g.dance.clock>=SWAY_BEATS[tapped]){
      assert.equal(takeBeat(g),true);assert.equal(takeBeat(g),false);
      tapped++;
    }
    g.actions.push(()=>{throw Error('Action leaked through dance');});
    g.step();
  }
  assert.equal(g.t,7);assert.equal(g.player.stats.grooves,n);assert.equal(g.player.power,power+(n===4?20:n*4));
  g.step();assert.ok(g.t>7);assert.equal(g.actions.length,0);
  step(g,15*RATE-1);assert.ok(g.dance);assert.equal(g.t,22);
}
console.log('舞厅全员停手，角色、计分、飞行物、事件、洗地和冷却同步暂停，空拍、半数和全中、下一轮复触发通过。');

for(const team of [frog,otter]){
  const g=game('rink',team),a=g.player;
  const glide=skates=>{
    a.x=3;a.y=4.5;a.vx=3.8;a.vy=0;
    if(a.skates!==skates)assert.ok(toggleSkates(g,a));
    for(let i=0;i<28;i++)iceMove(g,a,0,0);
    return a.x-3;
  };
  a.jump={recoil:true};assert.ok(toggleSkates(g,a));a.jump=null;
  const normal=glide(false),blades=glide(true);
  assert.ok(normal>1.2&&blades<.5&&normal>blades*2.4);
  a.x=10.256;a.vx=3;iceMove(g,a,1,0);assert.ok(a.vx<0&&a.x<=10.26);
  const dir=team===frog?0:2,side=team===frog?1:-1;
  a.x=5-side*.55;a.y=5;a.vx=a.vy=0;
  setTime(g,2);assert.ok(stickReady(g,a));
  assert.ok(g.startCharge(a));assert.ok(g.release(a,dir));assert.ok(g.puck.vx*side>8);
  assert.ok(!stickReady(g,a));assert.equal(a.stats.slaps,1);
  const goalie=g.actors[team===frog?3:1];goalie.y=5;goalie.x=5+side*3.5;
  for(let i=0;i<40&&g.puck.last===a.id;i++){setTime(g,g.t+1/RATE);stepPuck(g);}
  assert.equal(g.puck.last,goalie.id);assert.ok(g.puck.vx*side<0);
  Object.assign(g.puck,{x:5,y:5,vx:0,vy:0,locked:0});
  setTime(g,7);assert.ok(g.startCharge(a));setTime(g,7.9);
  assert.ok(g.release(a,dir));assert.equal(a.stats.perfect,1);assert.ok(g.puck.vx*side>12);
  step(g,32);assert.equal(g.score[team],1);assert.equal(a.stats.goals,1);assert.deepEqual([g.puck.x,g.puck.y],[5,5]);
  for(let i=1;i<3;i++){
    setTime(g,10+i*6);Object.assign(g.puck,{x:5+side*4.79,y:5,vx:7*side,vy:0,last:a.id});
    stepPuck(g);
  }
  assert.equal(g.winner,team);assert.equal(g.score[team],3);
  const tied=game('rink',team);
  setTime(tied,75);tied.puck.x=5+side*.21;stepPuck(tied);
  assert.equal(tied.winner,team);assert.equal(tied.tiebreak,true);
}
for(const n of [50,51]){
  const g=game('rink');setTime(g,75);g.painted=n;stepPuck(g);
  assert.equal(g.winner,n===51?frog:otter);
}
console.log('冰面滑行、换鞋刹车、边线反弹、双方轻击被扑、蓄力破门、三球胜利与超时平分决胜通过。');
for(const n of [LAUNDRY_GOAL-1,LAUNDRY_GOAL,12]){
  const g=game('laundry'),a=g.player;
  assert.equal(laundryTarget(g),DRUM_LANES[2]);
  g.applyCells([...laundryTarget(g).cells.slice(0,n),0],frog);
  a.x=4.5;a.y=6.5;const still=g.actors[2];still.x=.5;still.y=9.5;
  setTime(g,6);g.evaluateGoal();
  assert.equal(g.marks.length,0);assert.ok(g.turning);assert.equal(laundryTarget(g),DRUM_LANES[1]);
  assert.equal(g.count(laundryTarget(g)),n);assert.equal(g.painted,n+1);
  assert.deepEqual([a.x,a.y,still.x,still.y],[3.5,4.5,.5,9.5]);assert.equal(a.stats.spins,1);
  step(g,29);assert.equal(g.turning,null);assert.equal(g.t,6);
  setTime(g,12);g.evaluateGoal();assert.equal(g.marks[0].metric,n);
  assert.equal(g.marks[0].team,n<7?otter:frog);assert.equal(g.board[0].color,1);
  setTime(g,18);g.evaluateGoal();setTime(g,24);g.evaluateGoal();
  assert.deepEqual([a.x,a.y],[4.5,6.5]);
  assert.equal(g.count(DRUM_LANES[2]),n);
}
for(const team of [frog,otter]){
  const g=game('baths',team),a=g.player;
  a.x=POOLS[0].cx;a.y=POOLS[0].cy;a.power=0;
  setTime(g,9-1/RATE);g.step();
  assert.ok(a.jump?.fountain);assert.equal(a.power,14+2.55/RATE);assert.equal(a.stats.springs,1);
  step(g,41);assert.equal(a.jump,null);assert.ok(POOLS[1].cells.includes(actorCell(a)));
  const e=game('express',team),p=e.player;
  p.x=5;p.y=2.5;e.terrain(p);assert.ok(p.x>5);
  p.x=5;p.y=7.5;e.terrain(p);assert.ok(p.x<5);
  setTime(e,8);p.x=5;e.terrain(p);assert.ok(p.x>5);
  p.x=5;p.y=2.5;e.terrain(p);assert.ok(p.x<5);
}
console.log('洗衣房四次转回、出口 6/7/12 格边界、喷泉飞跃加能量和上下传送带反向换速通过。');
for(const mode of VENUE_IDS)for(const side of [frog,otter]){
  let seed=623;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const g=mode==='classic'?new Arena(side,rand):new NightArena(side,mode,rand);
  const a=g.player;
  for(let frame=0;!g.winner&&frame<110*RATE;frame++){
    if(g.dance){if(frame%19===0)takeBeat(g);}
    else if(!g.turning){
      g.input={x:Math.sin(g.t*2),y:Math.cos(g.t*1.9)};
      if(frame%53===0)g.actions.push(()=>{if(g.startCharge(a))g.release(a,g.smartAim(a));});
      if(g.route&&frame%103===0)g.actions.push(()=>{
        if(a.item)g.useItem(a);
        if(g.canPower(a))g.superMove(a);
        if(a.techReady<=g.t){
          a.technique=['dive','dash','ward'][Math.floor(rand()*3)];a.grade=3;
          performTechnique(g,a);
        }
      });
    }
    g.step();
    if(frame%11===0){
      assert.ok(g.actors.every(a=>Number.isFinite(a.x+a.y)));
      assert.equal(g.painted,g.board.filter(cell=>cell.color).length);
      assert.ok(g.actors.every(a=>!a.diving||!a.charge));
      if(g.puck)assert.ok(Number.isFinite(g.puck.x+g.puck.y));
    }
  }
  assert.ok([frog,otter].includes(g.winner),mode+' '+side);
}
console.log('六场双阵营完整运行，含行动、技能、道具和场地行为交叉检查，无非法坐标或地砖计数偏差。');
