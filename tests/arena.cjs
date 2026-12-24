const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/arena.js'), 'utf8') + `
function seeded(seed) {
  let state=seed*229;
  return ()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
}
function advance(match, seconds) {
  const end=match.tick+Math.round(seconds*RATE);
  while (match.tick<end && !match.winner) match.step();
}
function fixture(side) {
  const match=new Arena(side,seeded(1));
  match.frogAI=()=>{};
  match.otterAI=()=>{};
  return match;
}
function act(match, action) {
  match.actions.push(action);
  match.step();
}
const frog=fixture(FROG);
const f=frog.player;
f.x=4.5; f.y=4.5;
act(frog,()=>{assert.ok(frog.startCharge(f));assert.ok(frog.release(f,0));});
assert.equal(frog.painted,3);
assert.equal(f.gas,1);
advance(frog,.3);
assert.equal(f.x,3.5);
advance(frog,2.05);
act(frog,()=>assert.ok(frog.startCharge(f)));
advance(frog,.78);
assert.ok(!frog.strongReady(f));
advance(frog,.03);
assert.ok(frog.strongReady(f));
advance(frog,1);
act(frog,()=>assert.ok(frog.release(f,2)));
assert.equal(f.stats.charged,1);
assert.equal(frog.painted,11);
advance(frog,.45);
assert.equal(f.x,5.5);
advance(frog,4.1);
act(frog,()=>frog.startCharge(f));
advance(frog,.5);
act(frog,()=>frog.cancel(f));
act(frog,()=>assert.ok(!frog.release(f,0)));
assert.equal(f.gas,2);
assert.equal(f.stats.shots,2);
console.log('奶蛙点喷、0.8 秒蓄喷、长按保持、反冲和取消');

const otter=fixture(OTTER);
const o=otter.player;
const [near,offAxis]=otter.actors;
o.x=3.5; o.y=4.5;
near.x=5.5; near.y=4.5;
offAxis.x=4.35; offAxis.y=7;
assert.equal(otter.smartAim(o),0);
assert.ok(!withinSwing(o,offAxis,0,false));
assert.ok(withinSwing(o,offAxis,0,true));
act(otter,()=>{otter.startCharge(near);otter.startCharge(offAxis);otter.startCharge(o);otter.release(o,0);});
assert.equal(o.stats.interrupts,1);
assert.equal(o.stats.swings,1);
assert.equal(near.charge,null);
assert.ok(offAxis.charge);
assert.ok(!otter.startCharge(o));
advance(otter,4.1);
act(otter,()=>{otter.startCharge(near);otter.startCharge(o);});
advance(otter,.8);
assert.ok(otter.strongReady(o));
act(otter,()=>assert.ok(otter.release(o,0)));
assert.equal(o.stats.strongSwings,1);
assert.equal(o.stats.interrupts,3);
assert.equal(near.gas,2);
assert.equal(offAxis.gas,2);
assert.ok(!otter.interrupt(near));
advance(otter,1.03);
assert.ok(otter.startCharge(near));
assert.ok(!otter.interrupt(near));
assert.ok(o.cooldown-otter.t>4);
console.log('阿拖点拦、同阈值强拦、强招范围、双目标、冷却和免控');

const tools=fixture(FROG);
const me=tools.player;
const cleaner=tools.actors[2];
const [battery,seal]=tools.racks;
me.x=cleaner.x=battery.x;
me.y=cleaner.y=battery.y;
tools.spend(me,2);
tools.step();
assert.equal(me.item,'battery');
assert.equal(cleaner.item,'battery');
assert.equal(battery.ready[FROG],battery.ready[OTTER]);
act(tools,()=>{assert.ok(tools.useItem(me));assert.ok(tools.useItem(cleaner));});
assert.equal(me.gas,1);
assert.equal(tools.boosted,true);
advance(tools,3.1);
assert.equal(tools.boosted,false);
me.x=cleaner.x=seal.x;
me.y=cleaner.y=seal.y;
tools.step();
act(tools,()=>assert.ok(tools.useItem(me)));
assert.equal(me.stats.seals,1);
act(tools,()=>{assert.ok(tools.startCharge(me));assert.ok(!tools.interrupt(me));});
assert.ok(me.charge);
assert.equal(me.stats.blocks,1);
assert.equal(me.guard,0);
advance(tools,.65);
assert.ok(tools.interrupt(me));
assert.equal(me.charge,null);
console.log('两队独立补货、回气、洗地加速、一次性盾、命中免控');

const bare=fixture(FROG);
advance(bare,25);
assert.equal(bare.sweepHistory.length,50);
assert.equal(new Set(bare.sweepHistory.flatMap(s=>s.indices)).size,100);
const check=fixture(FROG);
advance(check,30-1/RATE);
const sweep=ROUTE[9];
const removed=[sweep.y*10+sweep.x,(sweep.y+1)*10+sweep.x];
const fresh=sprayCells(9,0,1,true);
const old=Array.from({length:100},(_,i)=>i).filter(i=>!fresh.includes(i)&&!removed.includes(i)).slice(0,44);
for(const index of [...old,...removed]) check.board[index].color=1;
check.painted=46;
check.player.x=9.5; check.player.y=.5;
check.player.charge={start:29};
act(check,()=>check.release(check.player,1));
assert.equal(check.marks[0].painted,50);
assert.equal(check.marks[0].team,OTTER);
assert.ok(old.every(index=>check.board[index].color));
console.log('洗地机 25 秒覆盖 100 格，同拍先喷、后扫、再判，保留彩砖');

for(const side of [FROG,OTTER]) {
  let wins=0;
  for(let seed=1;seed<=8;seed++) {
    const match=new Arena(side,seeded(seed));
    while(!match.winner) {
      match.actions.push(()=>side===FROG?match.frogAI(match.player):match.otterAI(match.player));
      match.step();
    }
    assert.equal(match.painted,match.board.filter(tile=>tile.color).length);
    wins+=Number(match.winner===side);
    console.log(side,seed,match.winner,match.marks.map(mark=>mark.painted).join('/'));
  }
  assert.ok(wins>0 && wins<8);
  console.log(side,wins+'/8 自队胜利');
}
`, {assert, console});
