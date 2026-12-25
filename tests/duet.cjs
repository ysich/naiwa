// A match consists of one seed, two single-use packed lunches and the ordered inputs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['arena','fields','modes','skills','kitchen','profile','sync','date','duet','round'];
const source=files.map(id=>fs.readFileSync(path.resolve(__dirname,'../src/'+id+'.js'),'utf8')).join('\n');
const api='TeaMatch,TeaDuel,NET,validTeaCommand,isDuetTable,applyOutcome,menuCards,TRAY_DELAY,DATE_LIMIT,FriendSession,validMatch';
const {TeaMatch,TeaDuel,NET,validTeaCommand,isDuetTable,applyOutcome,menuCards,TRAY_DELAY,DATE_LIMIT,FriendSession,validMatch}=
  vm.runInThisContext('(()=>{const performance={now:()=>5000};'+source+';return {'+api+'}})()');
const seat=(num,dish)=>({num,gear:['milk','blue','dive',1,false,...(dish?[dish]:[])],ready:true,here:true});
const seats=[seat(0),null,seat(1),null],config={mode:'duet',seed:1424,seats,id:'QWERTYAB23'};
assert.ok(validMatch(config));assert.ok(isDuetTable(seats,true));assert.ok(!isDuetTable([seat(0),seat(1),null,null]));
assert.ok(!isDuetTable([seat(0),null,null,null],true));
assert.ok(!isDuetTable([seat(0),null,seat(1,'unknown'),null],true));
for(const c of [[0,NET.item,0],[2,NET.down,-1],[2,NET.up,-1],[1,NET.item,1],[0,NET.down,1],[3,NET.item,3],[2,NET.item,4],[2,NET.auto,-1],[0,NET.power,-1],[2,NET.reset,-1]])
  assert.ok(!validTeaCommand([3,c[0],5,c[1],c[2],0]));
for(const c of [[0,NET.down,-1],[0,NET.up,-1],[0,NET.cancel,-1],[2,NET.item,0],[0,NET.skill,-1],[2,NET.skill,-1]])
  assert.ok(validTeaCommand([3,c[0],5,c[1],c[2],0]));
const idle=new TeaMatch(0,config);idle.seek(2900);
assert.equal(idle.g.winner,'frog');assert.equal(idle.g.biteCount,0);assert.equal(idle.g.frame,DATE_LIMIT);
for(const [i,m] of menuCards.entries()){
  const g=new TeaDuel(731);
  assert.ok(g.toss(i));assert.ok(!g.toss(3-i));
  while(g.frame+1<m.fly)g.step();
  assert.equal(g.biteCount,0);assert.ok(g.flying);g.step();
  assert.equal(g.biteCount,1);assert.equal(g.lastLoad,[21,25,28,32][i]);
  assert.ok(!g.toss(i));assert.ok(!g.flying);assert.ok(!g.canToss((i+1)%4));
  while(g.frame<TRAY_DELAY)g.step();
  assert.ok(g.canToss((i+1)%4));assert.ok(!g.canToss(i));
  while(g.frame<m.refill)g.step();
  assert.ok(g.canToss(i));g.frame=DATE_LIMIT-m.fly;assert.ok(!g.canToss(i));
}
const red=new TeaMatch(0,config);
for(let i=0;i<3;i++){red.put([1+2*i,0,i*2+1,NET.down,-1,0]);red.put([2+2*i,0,i*2+2,NET.up,-1,0]);}
red.seek(240);assert.equal(red.g.ended,'caught');assert.equal(red.g.winner,'chef');
red.drop([5,0,5]);red.seek(240);assert.equal(red.g.ended,'');assert.equal(red.g.hearts,1);
const danger=new TeaDuel(8);danger.pressure=88;danger.toss(0);
for(let n=0;n<42;n++)danger.step();assert.equal(danger.ended,'spray');
const quiet=new TeaDuel(8);quiet.pressure=88;quiet.frame=168;quiet.phase='away';quiet.change=270;quiet.toss(0);
for(let n=0;n<42;n++)quiet.step();
assert.equal(quiet.escapes,1);assert.equal(quiet.ended,'');
for(const id of ['rings','greens','rice']){
  const g=new TeaDuel(14,[seat(0,id),null,seat(1,id),null]);
  g.hearts=2;g.pressure=55;
  assert.ok(g.eat(0));assert.ok(!g.eat(0));
  if(id==='greens'){
    assert.ok(!g.canEat(2));g.toss(1);for(let n=0;n<36;n++)g.step();
    assert.equal(g.pressure,55);assert.ok(g.eat(2));assert.ok(g.canToss(1));
  }else{
    if(id==='rings')assert.equal(g.pressure,31);else assert.equal(g.hearts,3);
    assert.ok(g.eat(2));assert.ok(g.toss(3));assert.equal(g.food.load,id==='rings'?52:40);
  }
  assert.ok(!g.eat(2));
}
// Verify 400 first-pass, late, duplicate, mobile rejoin and reverse-order replays.
const record={win:0,caught:0,spray:0};
for(let n=1;n<=400;n++){
  const food=['','greens','rice','rings'];
  const c={...config,seed:n*97317,seats:[seat(n%2,food[n%4]),null,seat(1-n%2,food[(n>>2)%4]),null]};
  const a=new TeaMatch(0,c),b=new TeaMatch(2,c);
  const commands=[[4,2,1,NET.skill,-1,0],[57,0,1,NET.skill,-1,0]];
  for(let i=0;i<32;i++)commands.push([2+82*i,2,i+2,NET.item,(i+n)%4,0]);
  let serial=2,last=0;
  for(let f=1;f<DATE_LIMIT;f+=4){
    while(last<commands.length&&commands[last][0]<=f+82)a.put(commands[last++]);
    a.seek(f);const g=a.g;
    if(g.ended)break;
    const press=n%7===0?f%40===1:n%3!==0&&g.phase==='away'&&g.frame-g.phaseStart>=10+n%29;
    if(press!==g.held){
      const op=[f+1,0,serial++,press?NET.down:NET.up,-1,0];
      a.put(op);commands.splice(last++,0,op);
    }
  }
  a.seek(DATE_LIMIT);b.seek(1460);
  for(const e of commands.slice().reverse()){b.put(e);b.put(e);}
  b.seek(DATE_LIMIT);
  assert.ok(applyOutcome(b.g,a.g.result()));assert.deepEqual(b.g.result(),a.g.result());
  const mismatch=a.g.result();mismatch[2]++;
  assert.ok(!applyOutcome(b.g,mismatch));record[a.g.ended]++;
}
assert.ok(Object.values(record).every(x=>x>0));
const messages=[],room={host:true,num:0,online:true,seats,send:(...args)=>messages.push(args),complete(){}};
const r=new FriendSession(room,config);
r.accept([1,2,1,NET.item,0,0],2);assert.equal(r.log.length,0);
r.begin=4900;r.run(5000);
r.accept([7,2,1,NET.item,0,0],0);assert.equal(r.log.length,0);
r.accept([7,2,1,NET.item,0,0],2);r.accept([7,2,1,NET.item,0,0],2);assert.equal(r.log.length,1);
r.pauseBy(1,true);const n=r.log.length;r.accept([9,2,2,NET.item,1,0],2);assert.equal(r.log.length,n);
room.seats[2].here=false;r.pauseBy(0,false);assert.equal(r.hold,1);
room.seats[2].here=true;r.pauseBy(0,false);assert.equal(r.hold,-1);
console.log('PASS two roles, no auto-feed, cooldowns, all meals, late replay, hold and rejoin',record);
