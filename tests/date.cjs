// Engine and scoring checks. No renderer, browser storage or network needed.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const sources=['arena','fields','modes','skills','kitchen','profile','date','progress'].map(name=>{
  let s=fs.readFileSync(path.resolve(__dirname,'../src/'+name+'.js'),'utf8');
  if(name==='progress')s=s.split('function previousProgress')[0]; // pure validation and export
  return s;
}).join('\n');
const {TeaDate,newProfile,loadProfile,finishDateProgress,parseProgress,exportPayload}=
  vm.runInThisContext('(()=>{'+sources+';return {TeaDate,newProfile,loadProfile,finishDateProgress,parseProgress,exportPayload};})()');
function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
function at(g,frame){
  while(!g.ended&&g.frame<frame)g.step();
  return g;
}
const full=new TeaDate(false,seed(7));
at(full,70);assert.equal(full.biteCount,0);at(full,71);assert.equal(full.biteCount,1);
at(full,518);assert.equal(full.ended,'spray');assert.equal(full.biteCount,4);
assert.equal(full.pressure,100);assert.equal(full.hearts,3);
const stale=full.frame;full.step();assert.equal(full.frame,stale);
const exposed=new TeaDate();
exposed.press();exposed.press();at(exposed,50);
assert.equal(exposed.hearts,2);assert.equal(exposed.relief,0);
exposed.release();exposed.press();exposed.release();exposed.press();
assert.equal(exposed.ended,'caught');assert.equal(exposed.hearts,0);
const locked=new TeaDate();locked.press();at(locked,1000);
assert.equal(locked.ended,'spray');assert.equal(locked.mistakes,1);
const burst=new TeaDate(false,seed(19));
for(const t of [180,200,220,240]){at(burst,t);burst.press();burst.release();}
assert.equal(burst.relief,32);
at(burst,667);assert.equal(burst.escapes,1);assert.equal(burst.hearts,3);
assert.equal(burst.pressure,50);assert.equal(burst.looking,false);assert.equal(burst.ended,'');
at(burst,3000);assert.equal(burst.ended,'spray');
const buffer=new TeaDate();
at(buffer,166);buffer.press();at(buffer,buffer.change);assert.equal(buffer.phase,'warn');
at(buffer,buffer.change+4);buffer.release();at(buffer,buffer.frame+10);
assert.equal(buffer.hearts,3);assert.equal(buffer.perfects,0);
const late=new TeaDate();at(late,166);late.press();at(late,late.change);
at(late,late.change+9);assert.equal(late.hearts,2);
const bonus=new TeaDate();
at(bonus,166);bonus.press();at(bonus,bonus.change);
bonus.release();assert.equal(bonus.perfects,1);assert.equal(bonus.streak,1);
bonus.press();at(bonus,bonus.frame+18);bonus.release();assert.equal(bonus.perfects,1);
const makeup=new TeaDate();makeup.press();makeup.release();
assert.equal(makeup.hearts,2);
function play(g,lag=10,exit=12){
  while(!g.ended&&g.time<200){
    const dt=g.frame-g.phaseStart;
    if(g.phase==='away'&&dt===lag)g.press();
    if(g.phase==='warn'&&dt===exit)g.release();
    g.step();
    if(g.pressure<0||g.pressure>100||g.hearts<0||g.hearts>3)throw Error('invalid meter');
  }
  return g;
}
play(makeup);assert.equal(makeup.hearts,3);assert.equal(makeup.ended,'win');assert.equal(makeup.stars,1);
const q=loadProfile(newProfile());
const first=play(new TeaDate(false,seed(2)));
const medal=finishDateProgress(first,q);
assert.equal(first.stars,3);assert.equal(medal.first,true);
assert.equal(q.rolls,3);assert.equal(q.date.wins,1);assert.ok(q.badges.includes('lotus'));
assert.equal(finishDateProgress(first,q),null);assert.equal(q.rolls,3);
finishDateProgress(burst,q);assert.ok(q.badges.includes('secret'));
const long=play(new TeaDate(true,seed(5)));
assert.ok(long.time>45&&long.time<200);assert.notEqual(long.ended,'win');
finishDateProgress(long,q);
assert.equal(q.date.longest,long.resultTime);assert.equal(q.rolls,4);assert.equal(q.matches+q.wins,0);
assert.deepEqual(parseProgress(exportPayload(q)),q);
const old=JSON.parse(exportPayload(newProfile()));delete old.player.date;
assert.deepEqual(parseProgress(JSON.stringify(old)).date,newProfile().date);
const bad=JSON.parse(exportPayload(q));bad.player.date.wins=9999;assert.equal(parseProgress(JSON.stringify(bad)),null);
assert.equal(loadProfile({date:{plays:-1,stars:23}}).date.stars,0);
let perfect=0,won=0,escapes=0,idleWins=0,recovered=0;
for(let i=1;i<=1000;i++){
  // Four taps can delay a spill until her back is turned. Then the player must act.
  for(const resume of [false,true]){
    const b=new TeaDate(false,seed(i*8881));
    for(const t of [180,200,220,240]){at(b,t);b.press();b.release();}
    while(b.biteCount<5&&!b.ended)b.step();
    assert.equal(b.escapes,1);assert.equal(b.pressure,50);
    if(!resume){
      at(b,3000);idleWins+=Number(b.ended==='win');
    }else{
      while(!b.ended){
        if(b.phase==='away'&&!b.spraying&&!b.held)b.press();
        if(b.phase==='warn'&&b.frame-b.phaseStart===12)b.release();
        b.step();
      }
      recovered+=Number(b.stars===1);
    }
  }
  const g=play(new TeaDate(false,seed(i*8881)),14,15);
  won+=Number(g.ended==='win');perfect+=Number(g.stars===3);escapes+=g.escapes;
}
assert.equal(won,1000,'reliable timely inputs must pass');
assert.equal(perfect,1000);assert.equal(idleWins,0);assert.equal(recovered,1000);
console.log('Watch, digestion, accidental jets, grace, combo, endless, profile and single payout passed.');
console.log({won,perfect,escapes,idleWins,recovered,firstEndlessFinish:long.time});
