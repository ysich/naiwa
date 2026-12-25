// Deterministic timing for the pier, including a release after a stalled frame.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const Round=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/breeze.js'),'utf8')+'\nBreezeRound');
const puff=(r,duration=.08)=>{assert.ok(r.press());r.advance(duration);r.release();};
for(const gap of [.6,.74,1.4,45]){
  const r=new Round();
  for(let i=1;i<=10;i++){
    r.advance(gap);puff(r);
    assert.equal(r.power,i/10);assert.equal(r.phase,i===10?'suspense':'ready');
  }
  assert.equal(r.skin,null);assert.ok(!r.press());r.reveal('milk');assert.ok(!r.press());
}
for(const fps of [1,12,24,30,60,90,120,144]){
  const r=new Round();r.press();
  for(let t=0;t<fps;t++)r.advance(1/fps);
  r.release();assert.equal(r.fault,'topple');assert.equal(r.taps,0);assert.ok(!r.press());
}
for(const idx of [0,5,9]){
  const r=new Round();
  for(let n=0;n<idx;n++){puff(r);r.advance(.92);}
  r.press();r.advance(.5);assert.ok(!r.press());assert.equal(r.held,.5);
  r.advance(.32);r.release();assert.equal(r.phase,'caught');assert.equal(r.fault,'topple');
  assert.equal(r.taps,idx);assert.equal(r.skin,null);
  r.advance(3);assert.equal(r.phase,'failed');assert.ok(!r.press());
}
const quick=new Round();
for(let i=0;i<4;i++)puff(quick,.05);
assert.equal(quick.fault,'heat');assert.equal(quick.taps,3);assert.equal(quick.heat,1);
assert.equal(quick.skin,null);
const cool=new Round();puff(cool);puff(cool);puff(cool);
cool.advance(10);assert.equal(cool.heat,0);assert.equal(cool.taps,3);
cool.press();cool.advance(.3);cool.cancel();cool.release();assert.equal(cool.taps,3);
puff(cool,.819);assert.equal(cool.taps,4);
console.log('PASS spaced puffs, heat, cooling, cancelled press, holds at 0/50/90%, 1–144 Hz');
