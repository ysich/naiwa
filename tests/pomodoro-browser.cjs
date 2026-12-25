// Same-origin timer and UI round trip. Two tabs, settings, pause, rest and reset.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
const wk=process.argv.includes('webkit'),tag=(wk?'webkit':'edge')+'-study-test';
const html=fs.readFileSync(path.join(root,'index.html')),errors=[];
const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);});
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=wk?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'chromium'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/naiwa/';
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const p=await ctx.newPage(),q=await ctx.newPage();
 for(const page of [p,q]){
   page.setDefaultTimeout(6300);page.on('pageerror',e=>errors.push(e.message));
 }
 const open=async(page,hash='')=>{await page.goto(url+hash);await page.waitForFunction(()=>boot.hidden);};
 const tap=id=>p.tap('#'+id),read=()=>p.evaluate(()=>JSON.parse(JSON.stringify(studyClock)));
 const snap=name=>p.screenshot({path:path.join(out,tag+'-'+name+'.png')});
 try{
  await open(p,'#focus');await p.waitForFunction(()=>screen==='focus');await open(q);
  assert.equal((await read()).minutes.focus,25);
  await tap('focus-options');await p.fill('#minutes-focus','0');await tap('study-apply');
  assert.ok(await p.evaluate(()=>studySheet.open));await snap('invalid');
  await p.fill('#minutes-focus','17');await p.fill('#minutes-short','3');await p.fill('#minutes-long','7');
  await tap('study-apply');await q.waitForFunction(()=>studyNode('home-time').textContent==='17:00');
  await tap('focus-go');await q.waitForFunction(()=>studyClock.status==='running');
  const when=(await read()).deadline;assert.equal(when,await q.evaluate(()=>studyClock.deadline));
  await q.tap('#open-focus');await q.tap('#focus-go');await p.waitForFunction(()=>studyClock.status==='paused');
  const left=(await read()).remaining;
  await tap('focus-reset');await tap('study-cancel');assert.equal((await read()).remaining,left);
  await tap('focus-options');await p.fill('#minutes-focus','21');await tap('study-apply');
  assert.equal((await read()).total,17*60000);
  await p.reload();await p.waitForFunction(()=>screen==='focus');assert.equal((await read()).remaining,left);
  await tap('focus-reset');await tap('study-apply');
  assert.equal((await read()).remaining,21*60000);
  await p.tap('[data-period="long"]');assert.equal((await read()).remaining,7*60000);
  await tap('focus-audio');await q.waitForFunction(()=>!studyClock.sound);
  await tap('focus-go');await p.tap('[data-period="short"]');await tap('study-apply');
  assert.equal((await read()).remaining,3*60000);assert.equal((await read()).count,0);
  await p.tap('[data-period="focus"]');
  for(let n=1;n<=4;n++){
    await p.evaluate(()=>{studyClock.toggle(Date.now());studyClock.deadline=Date.now()-10;tickStudy();});
    await q.waitForFunction(n=>studyClock.status==='done'&&studyClock.count===n,n);
    await tap('focus-go');assert.equal((await read()).period,n===4?'long':'short');
    await p.evaluate(()=>{studyClock.deadline=Date.now()-10;tickStudy();});
    await p.tap('[data-period="focus"]');
  }
  assert.equal((await read()).count,4);await snap('four');
  await tap('focus-home');assert.equal(await p.evaluate(()=>location.hash),'');
  await q.reload();await q.waitForFunction(()=>screen==='focus'&&studyClock.count===4);
  await ctx.close();
  const pp=await b.newPage();pp.on('pageerror',e=>errors.push(e.message));
  await pp.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
  await open(pp,'#focus');await pp.locator('#focus-go').click();
  assert.ok(await pp.evaluate(()=>!studyPersistent&&studyClock.status==='running'));
  assert.deepEqual(errors,[]);console.log('PASS',tag,'two tabs, paused reload, settings, cancellation, cross-tab count, long rest, storage blocked');
 }catch(e){await snap('fail').catch(()=>{});console.error(errors);throw e;}
 finally{server.close();await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
