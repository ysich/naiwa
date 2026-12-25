const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/pomodoro.js'),'utf8');
const {TomatoClock,studyTime}=vm.runInNewContext(source+'\n;({TomatoClock,studyTime})');
let now=new Date(2026,4,3,9).getTime();
let g=new TomatoClock(null,now);
assert.equal(studyTime(g.total),'25:00');
assert.equal(studyTime(1),'00:01');
assert.equal(studyTime(120*60000),'120:00');
const copy=()=>JSON.parse(JSON.stringify(g));
assert.equal(g.configure({focus:0,short:1,long:1}),false);
assert.equal(g.configure({focus:1.4,short:1,long:1}),false);
assert.equal(g.configure({focus:120,short:61,long:1}),false);
g.toggle(now);now+=19020;g.toggle(now);
const left=g.left(now);
now+=3600000;g=new TomatoClock(copy(),now);
assert.equal(g.left(now),left);assert.equal(g.status,'paused');
g.configure({focus:7,short:3,long:12});assert.equal(g.total,1500000);
g.toggle(now);g=new TomatoClock(copy(),now);
assert.equal(g.deadline-now,left);
for(let i=1;i<=8;i++){
  if(i>1){g.toggle(now);assert.equal(g.total,7*60000);}
  now=g.deadline;assert.ok(!g.tick(now-1));assert.ok(g.tick(now));
  assert.equal(g.count,i);assert.equal(g.status,'done');assert.equal(g.left(now),0);
  assert.equal(g.next(),i%4===0?'long':'short');
  now+=120000;g=new TomatoClock(copy(),now);assert.ok(!g.tick(now));assert.equal(g.count,i);
  g.toggle(now);assert.equal(g.total,(i%4===0?12:3)*60000);
  now=g.deadline+500;assert.ok(g.tick(now));assert.equal(g.count,i);assert.equal(g.next(),'focus');
}
g.toggle(now);g.reset('short');assert.equal(g.count,8);assert.equal(g.deadline,0);
now+=24*3600*1000;g.tick(now);assert.equal(g.count,0);
g=new TomatoClock({},new Date(2026,4,3,23,50).getTime());
g.toggle(new Date(2026,4,3,23,50).getTime());
assert.ok(g.tick(new Date(2026,4,4,0,25).getTime()));assert.equal(g.count,1);
g=new TomatoClock({period:'xx',total:Infinity,status:'running',deadline:-1,minutes:{focus:-3,short:0,long:'4'}},now);
assert.equal(g.period,'focus');assert.equal(g.status,'idle');assert.equal(g.total,1500000);
console.log('PASS defaults, invalid saves, pause, reload, 8 harvests, 2 long breaks, skipped periods, midnight');
