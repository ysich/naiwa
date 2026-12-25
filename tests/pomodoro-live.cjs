// Unaccelerated focus -> rest, including a game detour and a real page reload.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const tag=(url.includes('github.io')?'public-':'')+'clock-real';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'chromium'});
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const tap=s=>p.tap(s),ev=fn=>p.evaluate(fn),snap=n=>p.screenshot({path:path.join(out,tag+'-'+n+'.png')});
 const wait=(fn,timeout=8000)=>p.waitForFunction(fn,null,{timeout});
 const errors=[],info={url};
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.goto(url,{timeout:120000});await wait(()=>boot.hidden);
  await tap('#open-focus');await snap('initial');
  await tap('#focus-options');await p.fill('#minutes-focus','1');await p.fill('#minutes-short','1');await tap('#study-apply');
  await tap('#focus-go');const started=Date.now();
  const until=await ev(()=>studyClock.deadline);
  await p.waitForTimeout(2200);await snap('running');
  await tap('#focus-go');const paused=await ev(()=>studyClock.remaining);
  await p.waitForTimeout(1260);assert.equal(await ev(()=>studyClock.remaining),paused);
  await tap('#focus-go');
  const deadline=await ev(()=>studyClock.deadline);assert.ok(deadline-until>=1200);
  await tap('#focus-home');await snap('lobby');
  await tap('#open-breeze');await tap('#bz-stage');await p.waitForTimeout(1060);
  assert.equal(await ev(()=>studyClock.deadline),deadline);
  await tap('#bz-back');await tap('#open-focus');
  await p.reload({timeout:120000});await wait(()=>screen==='focus');
  assert.equal(await ev(()=>studyClock.deadline),deadline);
  await ev(()=>{
    window.bells=[];const play=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){bells.push(this.frequency.value);return play.apply(this,args);};
  });
  await tap('#focus-audio');await tap('#focus-audio');
  await wait(()=>studyClock.status==='done',70000);info.elapsed=Date.now()-started;
  info.late=Date.now()-deadline;info.bells=await ev(()=>bells);
  assert.equal(await ev(()=>studyClock.count),1);assert.equal(await ev(()=>studyNode('time').textContent),'00:00');
  assert.ok(info.elapsed>=61150&&info.late>=-50&&info.late<2800,JSON.stringify(info));
  assert.equal(info.bells.length,4);await snap('complete');
  await tap('#focus-go');assert.equal(await ev(()=>studyClock.period),'short');await snap('rest');
  await tap('#focus-home');await wait(()=>studyClock.status==='done',65000);
  assert.equal(await ev(()=>studyClock.count),1);await snap('rest-done');await tap('#open-focus');
  assert.equal(await ev(()=>studyNode('go').textContent),'开始专注');
  assert.deepEqual(errors,[]);info.count=await ev(()=>studyClock.count);info.errors=errors;
  console.log('PASS',info);fs.writeFileSync(path.join(out,tag+'.json'),JSON.stringify(info));
 }catch(e){await snap('fail').catch(()=>{});console.error(errors,await ev(()=>[screen,studyClock]).catch(()=>null));throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
