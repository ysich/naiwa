// Real web relay smoke / endurance checks. Each player is a separate browser
// process with isolated storage. No mocked socket, gameplay state or clock.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright-core');
const mixed=process.env.WEBKIT_PHONE==='1';
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.local-evidence');
const test=process.argv[2]||'duet';
const url=process.env.GAME_URL||pathToFileURL(path.resolve(root,'index.html')).href;
const label=(new URL(url).hostname==='ysich.github.io'?'public-':'')+(mixed?'mixed-':'')+test;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const clients=[],issues=[],checks={},seen=[];
const launchOpts={executablePath:process.env.CHROMIUM_BIN||'chromium',headless:true,
  args:['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-networking']};
fs.mkdirSync(dir,{recursive:true});
async function player(w,h,touch=false){
  const browser=touch&&mixed?await webkit.launch({headless:true}):await chromium.launch(launchOpts);
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  clients.push({browser,page});
  page.setDefaultTimeout(14500);
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('WebSocket'))issues.push(e.text().slice(0,170));});
  page.on('websocket',ws=>seen.push(new URL(ws.url()).hostname));
  // Intercept only the clipboard to avoid changing the test operator's clipboard.
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async str=>{window.copiedText=str;}}}));
  page.go=async target=>{
    await page.goto(target||url,{waitUntil:'load',timeout:95000});
    await page.waitForFunction(()=>document.querySelector('#boot')?.hidden);
    assert.ok((await page.title()).includes('V0.7'));
  };
  page.hit=async s=>{
    const el=page.locator(s.startsWith('[')||s.startsWith('#')||s.startsWith('.')?s:'[data-party="'+s+'"]');
    await el.first()[touch?'tap':'click']();
  };
  page.wait=async (fn,timeout=13000)=>page.waitForFunction(fn,null,{timeout});
  page.shot=async name=>{await sleep(70);await page.screenshot({path:path.join(dir,label+'-'+name+'.png'),animations:'disabled'});};
  page.state=()=>page.evaluate(()=>({screen,dialog,error:byId('entry-tip')?.textContent,live:friends?.online,active:friends?.active,people:friends?.people.map(p=>[p.num,p.ready,p.post,p.here]),duet:friends?.duet,role:ui.date.dataset.role,round:tea.state,hold:tea.match?.hold,frame:tea.round?.frame,result:tea.round?.ended,order:tea.round?.biteCount,ready:tea.match?.ready,gap:tea.match?.gap,visible:!te('tray').hidden}));
  return page;
}
const everyone=(pages,fn)=>Promise.all(pages.map(fn));
const inRoom=()=>dialog==='party-room'&&friends?.online&&friends.people.length===2;
async function launch(a,b){
  await everyone([a,b],p=>p.wait(inRoom));
  await b.hit('ready');await a.wait(()=>friends.canBegin);
  await a.hit('begin');await everyone([a,b],p=>p.wait(()=>tea.match?.canAct));
  assert.notEqual((await a.state()).role,(await b.state()).role);
  assert.equal((await b.state()).order,0);
}
async function checkResult(a,b,role){
  await everyone([a,b],p=>p.wait(()=>tea.state==='done',54500));
  const summaries=await everyone([a,b],p=>p.evaluate(()=>[tea.round.result(),tea.report.win,tea.round.winner,profile.duet.plays,profile.date.plays]));
  assert.deepEqual(summaries[0][0],summaries[1][0]);assert.notEqual(summaries[0][1],summaries[1][1]);assert.equal(summaries[0][2],role);
  assert.equal(summaries[0][4],0);
  await everyone([a,b],p=>p.shot('receipt-'+role+'-'+(p===a?'host':'guest')));
  checks[role]=summaries[0][0];
  console.log('Settled',role,summaries[0][0]);
}
async function prepareLunch(p){
  await p.go(url+'#kitchen');
  await p.wait(()=>screen==='kitchen');
  await p.hit('#k-start');
  for(let i=0;i<16;i++){
    if(await p.evaluate(()=>wok.g.done))break;
    await p.wait(()=>wok.g.canStart);
    await p.keyboard.down('Space');
    await p.wait(()=>wok.g.fire&&wok.g.heat>=wok.g.target-2||wok.g.just==='burnt'&&wok.g.age<.15);
    await p.keyboard.up('Space');
  }
  await p.wait(()=>wok.phase==='result');await p.hit('#k-bring');
  const n=await p.evaluate(()=>profile.pantry.stock.rings);
  assert.ok(n>0);assert.equal(await p.evaluate(()=>packedMeal(profile)),'rings');
  return n;
}
async function packedRoom(){
  const a=await player(1216,785),b=await player(390,844,true);
  const portions=await everyone([a,b],prepareLunch);
  console.log('Prepared with real input',portions);
  const duel=test==='dinner';
  if(duel){
    await a.hit('#open-date');await a.hit('#tea-duet');await a.hit('#duet-as-chef');
  }else{
    await a.hit('[data-map="baths"]');await a.hit('#open-party');
  }
  await a.hit('create');await a.wait(()=>friends?.online&&dialog==='party-room',23000);
  await a.hit('code');const code=await a.evaluate(()=>window.copiedText);
  await b.hit('#open-party');await b.locator('#party-code').fill(code);
  await b.hit('join');await everyone([a,b],p=>p.wait(inRoom,24000));
  if(duel){
    await launch(a,b);assert.ok(await a.evaluate(()=>chefPlaying()));
    await a.keyboard.press('KeyE');
    await b.wait(()=>tea.round.servings===1);
    await a.keyboard.press('Digit4');await b.wait(()=>tea.round.biteCount===1);
    assert.equal(await b.evaluate(()=>tea.round.lastLoad),52);
    await b.shot('phone-item');
    await b.hit('#tea-lunch');
    await everyone([a,b],p=>p.wait(()=>tea.round.lunch[0]===''&&tea.round.pressure<54));
    await a.shot('racoon-item');
    await b.wait(()=>tea.round.phase==='watch');
    for(let i=0;i<3;i++){await b.hit('#tea-press');await sleep(175);}
    await checkResult(a,b,'chef');assert.equal(checks.chef[0],'caught');
  }else{
    await b.hit('ready');await a.wait(()=>friends.canBegin);await a.hit('begin');
    await everyone([a,b],p=>p.wait(()=>friends.round?.canAct&&game.player.item==='rings'));
    await a.keyboard.press('KeyE');await b.hit('#item');
    await everyone([a,b],p=>p.wait(()=>game.actors.filter(a=>a.feast===3).length===2));
    await a.keyboard.down('Space');await b.hit('#action');await sleep(870);await a.shot('preview');await a.keyboard.up('Space');
    await everyone([a,b],p=>p.wait(()=>game.actors.filter(a=>a.feast===2).length===2));
    await a.hit('#pause');await everyone([a,b],p=>p.wait(()=>dialog==='party-hold'));
  }
  const final=await everyone([a,b],p=>p.evaluate(()=>[profile.pantry.stock.rings,profile.pantry.packed]));
  for(const [i,[n,id]] of final.entries()){assert.equal(n,portions[i]-1);assert.equal(id,'');}
  checks.portions={initial:portions,final};
}
async function play(){
  if(test==='dinner'||test==='lunch')return packedRoom();
  const a=await player(1260,835),b=await player(390,844,true);
  await everyone([a,b],p=>p.go(url+(p===a?'#duet':'#date')));
  await a.wait(()=>dialog==='party-entry');
  await a.shot('entry');
  await b.wait(()=>screen==='date');await b.shot('solo');await b.hit('#tea-duet');await b.shot('mobile-entry');
  assert.equal(seen.length,0);await b.hit('close');
  await a.hit('#duet-as-chef');await a.hit('#duet-as-frog');
  await a.hit('create');await a.wait(()=>friends?.online&&dialog==='party-room');
  await a.hit('copy');const link=await a.evaluate(()=>window.copiedText);
  assert.match(link,/#room=[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}&duet$/);
  await a.hit('code');const code=await a.evaluate(()=>window.copiedText);
  assert.equal(link.split('#room=')[1].split('&')[0],code);
  await a.hit('.qr-button');
  const qr=Buffer.from(await a.evaluate(()=>byId('invite-qr').toDataURL().split(',')[1]),'base64');
  const {data,width,height}=require('pngjs').PNG.sync.read(qr);
  assert.equal(require('jsqr')(new Uint8ClampedArray(data),width,height)?.data,link);
  checks.qr=true;await a.hit('.qr-button');
  await b.goto('about:blank');
  await b.go(url.startsWith('file:')?url+new URL(link).hash:link);
  await b.wait(()=>dialog==='party-entry');assert.equal(await b.locator('#party-code').inputValue(),code);
  await b.hit('join');await everyone([a,b],p=>p.wait(inRoom,24000));
  console.log('Room joined');
  await everyone([a,b],p=>p.locator('.lobby-code strong').evaluate(e=>e.style.visibility='hidden'));
  await everyone([a,b],p=>p.shot(p===a?'room':'room-mobile'));
  if(test!=='smoke'){
    const c=await player(844,390,true);
    await c.go(url+'#friends');await c.locator('#party-code').fill(code);await c.hit('join');
    await c.wait(()=>byId('entry-tip')?.textContent.includes('两个人'),20000);
    checks.thirdRefused=true;
  }
  await launch(a,b);console.log('Launched');
  assert.equal((await a.state()).role,'frog');
  await b.hit('[data-food="2"]');await a.wait(()=>tea.round.biteCount===1);
  await a.wait(()=>tea.round.phase==='away');await a.keyboard.down('Space');
  await b.wait(()=>tea.round.held);await sleep(380);
  await everyone([a,b],p=>p.shot(p===a?'frog':'tray'));
  await a.keyboard.up('Space');
  await a.wait(()=>tea.round.pressure<42);
  await b.hit('#tea-pause');await everyone([a,b],p=>p.wait(()=>dialog==='party-hold'));
  const paused=await a.state();await sleep(720);assert.equal((await b.state()).frame,paused.frame);
  await a.hit('resume');await everyone([a,b],p=>p.wait(()=>tea.match.canAct&&!dialog));
  checks.pairedPause=true;
  if(test!=='smoke'){
    await b.evaluate(()=>friends.wire.socket.close());
    await a.wait(()=>dialog==='party-hold');
    await everyone([a,b],p=>p.wait(()=>dialog==='party-hold'&&duetCanResume(),25000));
    await a.shot('resume');
    await b.hit('resume');await everyone([a,b],p=>p.wait(()=>tea.match.canAct&&!dialog));
    checks.reconnected=true;
    await b.setViewportSize({width:740,height:360});await b.shot('tray-landscape');await b.setViewportSize({width:390,height:844});
  }
  for(const i of [3,2,1,0,2,3,1,0,2,3,1,0]){
    const active=await b.evaluate(()=>!!tea.match?.canAct);
    if(!active)break;
    await b.waitForFunction(i=>tea.round.ended||tea.round.canToss(i),i,{timeout:9000});
    if(await b.evaluate(()=>tea.round.ended))break;
    // The previous dish may have ended the round while the next button is coming back.
    const box=await b.locator('[data-food="'+i+'"]').boundingBox();
    if(!box)break;
    await b.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await sleep(160);
  }
  await checkResult(a,b,'chef');await a.hit('#tea-photo');
  assert.equal(await a.locator('#tea-print canvas').count(),1);await a.shot('photo');
  await a.hit('[data-tea="pin"]');await a.hit('[data-do="close"]');
  await everyone([a,b],p=>p.hit('#tea-retry'));
  await a.wait(()=>friends.people.every(p=>!p.post));
  await a.hit('swap');await b.wait(()=>onlineSeat(friends)===0);
  await launch(a,b);assert.equal((await a.state()).role,'chef');console.log('Swapped');
  await a.keyboard.press('Digit1');await b.wait(()=>tea.round.biteCount===1);
  await b.wait(()=>tea.round.phase==='away');await b.hit('#tea-press');
  await everyone([a,b],p=>p.shot(p===a?'tray-big':'frog-touch'));
  if(test==='smoke')return;
  await b.reload({timeout:135000,waitUntil:'load'});
  await b.wait(()=>dialog==='party-entry');
  await b.hit('join');await everyone([a,b],p=>p.wait(()=>dialog==='party-hold'&&duetCanResume(),22000));
  await a.hit('resume');await everyone([a,b],p=>p.wait(()=>tea.match.canAct&&!dialog));
  checks.refresh=true;
  for(let i=0;i<4;i++){
    await a.wait(()=>tea.round.phase==='watch'&&tea.round.frame>245,12000);
    await a.keyboard.press('Digit'+(i+1));
    await b.wait(()=>tea.round.phase==='away',9000);
    const box=await b.locator('#tea-press').boundingBox();
    await b.mouse.move(box.x+box.width/2,box.y+box.height/2);await b.mouse.down();
    await b.wait(()=>tea.round.phase==='warn',9000);await b.mouse.up();
  }
  await checkResult(a,b,'frog');
  assert.equal(await a.evaluate(()=>profile.duet.plays),2);
  await a.hit('#tea-retry');await b.hit('#tea-retry');await a.wait(()=>!friends.people.some(p=>p.post));
  await launch(a,b);await a.hit('#tea-pause');await a.wait(()=>dialog==='party-hold');
  await a.hit('abort');await a.hit('abort-ok');await everyone([a,b],p=>p.wait(inRoom));
  await b.hit('leave');await b.hit('confirm');await a.wait(()=>friends.people.length===1);
  await a.hit('leave');await a.wait(()=>!friends&&!dialog);await a.hit('#tea-start');await a.wait(()=>!friends&&tea.state==='play'&&!tea.match);
  checks.abort=true;
}
(async()=>{
 try{await play();assert.deepEqual(issues,[]);console.log('PASS',checks,seen);fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify({checks,seen,issues},null,2));}
 catch(e){console.error(e.message.slice(0,440),e.stack?.split('\n').filter(s=>s.includes('.cjs')).slice(-3),issues.slice(0,4));for(const [i,{page:p}] of clients.entries())try{console.log(i,await p.state());await p.shot('error-'+i);}catch{}process.exitCode=1;}
 finally{await everyone(clients,async({browser,page})=>{try{await page.evaluate(()=>friends?.close());}catch{}await browser.close();});}
})();
