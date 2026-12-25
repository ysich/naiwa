// Fresh browser profiles, real keyboard / mouse / touch gestures and an unmodified game clock.
// Uses only UI actions. Reads back state to compare what the player saw with what was saved.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {webkit,chromium}=require('playwright-core');
const folder=path.resolve(__dirname,'..','.local-evidence');
fs.mkdirSync(folder,{recursive:true});
const mode=process.argv[2]||'date';
const url=process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'..','index.html')).href;
const mobile=['touch','webkit','edges'].includes(mode),isWebKit=mode==='webkit';
const live=new URL(url).hostname==='ysich.github.io';
const label=(live?'live-':url.startsWith('file:')?'file-':'')+'tea-'+mode;
const history={},errors=[],sockets=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let b,p,cdp;
const wait=(fn,ms=9000)=>p.waitForFunction(fn,null,{timeout:ms});
const hit=selector=>p.locator(selector)[mobile?'tap':'click']();
const shot=async name=>{await sleep(70);await p.screenshot({path:path.join(folder,label+'-'+name+'.png')});};
async function go(entry=false){
  await p.goto(url+(entry?'#date':''),{waitUntil:'load',timeout:125000});
  await wait(()=>document.querySelector('#boot').hidden&&typeof tea!=='undefined');
  assert.ok((await p.title()).includes('V0.8'));
  assert.deepEqual(await p.evaluate(()=>[TEA_ART.date.naturalWidth,TEA_ART.lake.naturalWidth]),[1536,1774]);
  if(entry)await wait(()=>screen==='date'&&tea.state==='intro');
  else{
    await wait(()=>screen==='home');await shot('home');
    await hit('#open-date');await wait(()=>screen==='date'&&tea.state==='intro');
  }
}
async function photo(){
  await hit('#tea-photo');await wait(()=>dialog==='tea-photo');
  await shot('photo');
  const dl=p.waitForEvent('download',{timeout:12000});
  await hit('[data-tea=save]');
  const file=path.join(folder,label+'-card.png');
  await (await dl).saveAs(file);
  const raw=fs.readFileSync(file);
  assert.deepEqual([raw.readUInt32BE(16),raw.readUInt32BE(20)],[1080,1280]);
  await hit('[data-tea=pin]');await hit('[data-tea=pin]');
  await wait(()=>getAlbum().length===1&&getAlbum()[0].dateCard===1);
  history.png=true;history.singlePin=true;
  await hit('[data-do=close]');
}
async function begin(){
  await hit('#tea-start');await wait(()=>tea.state==='play'&&tea.round.frame>0);
  assert.equal(await p.evaluate(()=>tea.round.looking),true);
}
async function physicalTouch(down){
  cdp=cdp||await p.context().newCDPSession(p);
  const r=await p.locator('#tea-press').boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[{x:r.x+r.width*.5,y:r.y+r.height*.5,id:9}]:[]});
}
async function win(){
  await go(mobile);
  await shot('intro');
  await hit('#tea-help');await wait(()=>dialog==='tea-help');await shot('guide');await hit('#dialog [data-do=close]');
  await hit('#tea-sound');assert.equal(await p.locator('#tea-sound').getAttribute('aria-pressed'),'false');
  await hit('#tea-sound');await begin();
  await shot('watch');
  await wait(()=>tea.round.frame>44);await shot('throw');
  await wait(()=>tea.round.biteCount===1);await shot('bite');
  await hit('#tea-pause');await wait(()=>dialog==='tea-hold');
  const paused=await p.evaluate(()=>tea.round.frame);
  await sleep(650);assert.equal(await p.evaluate(()=>tea.round.frame),paused);history.freeze=paused;
  await hit('[data-tea=resume]');
  const cycles=[];
  while(await p.evaluate(()=>!tea.round.ended)){
    await wait(()=>tea.round.ended||tea.round.phase==='away',10500);
    if(await p.evaluate(()=>!!tea.round.ended))break;
    await sleep(138);
    if(mode==='touch')await physicalTouch(true);else await p.keyboard.down('Space');
    await wait(()=>tea.round.digesting);
    if(!cycles.length)await shot('digest');
    await wait(()=>tea.round.ended||tea.round.phase==='warn');
    if(await p.evaluate(()=>!!tea.round.ended))break;
    await sleep(105);
    if(mode==='touch')await physicalTouch(false);else await p.keyboard.up('Space');
    await wait(()=>!tea.round.held);
    const cycle=await p.evaluate(()=>[tea.round.course,tea.round.phase,Math.round(tea.round.pressure),tea.round.perfects,tea.round.hearts]);
    cycles.push(cycle);console.log('Stopped at',cycle);
    if(cycles.length===1)await shot('release');
  }
  await wait(()=>tea.state==='done');
  history.stats=await p.evaluate(()=>({ended:tea.round.ended,at:tea.round.time,stars:tea.round.stars,hearts:tea.round.hearts,
    food:tea.round.biteCount,timing:tea.round.perfects,miss:tea.round.mistakes,hidden:tea.round.escapes,
    rolls:profile.rolls,played:profile.matches,date:profile.date,badges:profile.badges,sound:tea.voice?.state}));
  history.cycles=cycles;
  const stats=history.stats;
  assert.equal(stats.ended,'win');assert.equal(stats.at,45);assert.equal(stats.stars,3);
  assert.equal(stats.rolls,3);assert.equal(stats.played,0);assert.equal(stats.date.wins,1);
  assert.ok(stats.timing>=4&&stats.badges.includes('lotus'));
  assert.equal(stats.miss+stats.hidden,0);
  await shot('win');
  if(mobile){
    history.winLayouts=[];
    for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
      await p.setViewportSize({width,height});
      await shot('win-'+width+'x'+height);
      const check=await p.evaluate(()=>{
        const clipped=[te('receipt'),te('score'),te('lesson'),te('outcome'),te('retry'),te('photo'),te('switch')].filter(el=>{
          const bounds=el.getBoundingClientRect();
          return !el.offsetWidth||bounds.left< -2||bounds.right>innerWidth+2||bounds.bottom>innerHeight+2||
            el.scrollHeight>el.clientHeight+4||el.scrollWidth>el.clientWidth+4;
        });
        return {height:te('scene').clientHeight,bad:clipped.map(el=>el.id)};
      });
      assert.deepEqual(check.bad,[],width+'×'+height+' result is clipped');
      assert.ok(check.height>=106);
      history.winLayouts.push([width,height,check.height]);
    }
  }
  await photo();
  await hit('#tea-switch');await wait(()=>tea.round.endless&&tea.round.frame>1);
  await shot('endless');
  for(let i=0;i<3;i++)await hit('#tea-press');
  await wait(()=>tea.state==='done');
  assert.equal(await p.evaluate(()=>tea.round.ended),'caught');
  await shot('caught');
  await hit('#tea-home');await wait(()=>screen==='home');
  assert.equal(new URL(p.url()).hash,'');
  await p.reload({timeout:110000});await wait(()=>document.querySelector('#boot').hidden);
  const saved=await p.evaluate(()=>({book:profile.date,rolls:profile.rolls,stored:getAlbum()[0]?.reason,arena:profile.matches}));
  assert.equal(saved.book.plays,2);assert.ok(saved.book.longest>0);
  assert.equal(saved.rolls,3);assert.equal(saved.arena,0);assert.equal(saved.stored,'win');
  history.afterReload=saved;
  await hit('#home .gallery-open');await wait(()=>dialog==='gallery'&&byId('album-slot').querySelector('canvas')?.width===1080);
  await shot('album');await hit('[data-do=close]');
  await hit('#open-date');assert.equal(await p.locator('#tea-more').isVisible(),true);
  await hit('#tea-home');await hit('#home [data-side="otter"]');await wait(()=>active()&&game.side==='otter');
  await hit('#action');await wait(()=>game.player.stats.swings>0);
  history.solo=true;
}
async function run(){
  try{
    b=isWebKit?await webkit.launch({headless:true}):await chromium.launch({headless:true,
      executablePath:process.env.CHROMIUM_BIN||'chromium',args:['--disable-background-timer-throttling','--disable-background-networking']});
    p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
    p.setDefaultTimeout(10500);
    p.on('pageerror',e=>errors.push(e.message.slice(0,154)));
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,160));});
    p.on('websocket',ws=>sockets.push(new URL(ws.url()).hostname));
    if(mode==='date'||mode==='touch')await win();
    else if(mode==='edges'||mode==='webkit')await mistakes();
    else if(mode==='layouts')await layouts();
    else if(mode==='profile')await persist();
    else throw Error('Unknown case');
    assert.deepEqual(errors,[]);assert.deepEqual(sockets,[]);
    fs.writeFileSync(path.join(folder,label+'.json'),JSON.stringify({checks:history,errors,sockets},null,2)+'\n');
    console.log(label,'passed');
  }catch(e){
    console.error(e.message.slice(0,260),e.stack?.split('\n').slice(-4),errors.slice(0,3));
    if(p&&!p.isClosed()){
      try{console.error(await p.evaluate(()=>({screen,dialog,state:tea.state,frame:tea.round?.frame,phase:tea.round?.phase,why:tea.round?.ended,press:tea.source,book:profile.date})));await shot('fail');}catch{}
    }
    process.exitCode=1;
  }finally{if(b)await b.close();}
}
run();

async function mistakes(){
  await go(true);await shot('arrival');await begin();
  await wait(()=>tea.round.phase==='away');
  await shot('green');
  await wait(()=>tea.state==='finish');
  await sleep(215);await shot('splash');
  await wait(()=>tea.state==='done');
  history.auto=await p.evaluate(()=>({reason:tea.round.ended,bites:tea.round.biteCount,pressure:tea.round.pressure,time:tea.round.time,hearts:tea.round.hearts}));
  assert.deepEqual([history.auto.reason,history.auto.bites,history.auto.pressure,history.auto.hearts],['spray',4,100,3]);
  await shot('spray');await photo();
  await hit('#tea-retry');await wait(()=>tea.round.phase==='away');
  for(let i=0;i<4;i++){await hit('#tea-press');await sleep(234);}
  const relief=await p.evaluate(()=>tea.round.relief);
  assert.ok(relief>=31&&relief<40,'each short tap should digest once, total was '+relief);
  await wait(()=>tea.round.escapes===1,12000);
  assert.equal(await p.evaluate(()=>tea.round.ended),'');
  await sleep(265);await shot('hidden');
  history.behindBack=await p.evaluate(()=>({relief:tea.round.relief,bite:tea.round.biteCount,hearts:tea.round.hearts,phase:tea.round.phase,pressure:tea.round.pressure}));
  assert.deepEqual([history.behindBack.bite,history.behindBack.hearts,history.behindBack.pressure],[5,3,50]);
  await wait(()=>tea.round.phase==='watch'&&!tea.round.spraying);
  for(let i=0;i<3;i++)await hit('#tea-press');
  await wait(()=>tea.state==='done');
  assert.equal(await p.evaluate(()=>tea.round.ended),'caught');
  assert.equal(await p.evaluate(()=>profile.badges.includes('secret')),true);
  assert.equal(await p.evaluate(()=>profile.date.plays),2);
  await shot('suspicion');
  await hit('#tea-retry');await hit('#tea-home');await wait(()=>dialog==='tea-hold');
  await hit('[data-tea=restart]');await wait(()=>!dialog&&tea.state==='play');
  await hit('#tea-pause');await hit('[data-tea=exit]');await wait(()=>screen==='home');
  await p.reload({timeout:110000});
  await wait(()=>document.querySelector('#boot').hidden&&typeof tea!=='undefined');
  const saved=await p.evaluate(()=>[profile.date.plays,profile.matches,profile.date.wins,profile.rolls,profile.badges.join(),getAlbum()[0]?.reason]);
  assert.deepEqual(saved,[2,0,0,0,'secret','spray']);
  history.saved=saved;
  await hit('#home .gallery-open');await wait(()=>dialog==='gallery'&&byId('album-slot').querySelector('canvas')?.width===1080);
  await shot('album');
}

async function layouts(){
  await go();
  const sizes=[[1536,864],[1440,900],[1280,800],[1280,720],[1150,670],[1100,620],[1024,768],[904,632],[900,690],
    [812,640],[768,700],[1024,1366],[820,1180],[768,1024],[720,900],[540,720],[430,932],[414,896],[390,844],[375,812],[375,667],[360,640],[320,568],
    [930,430],[844,390],[740,360],[667,375],[568,320],[653,280],[450,320]];
  const bad=[],cases=[];
  const inspect=async stage=>{
    for(const [w,h] of sizes){
      await p.setViewportSize({width:w,height:h});await sleep(77);
      const item=await p.evaluate(()=>{
        const stage=byId('tea-scene').getBoundingClientRect();
        const elements=[ui.date,te('title'),te('scene'),...ui.date.querySelectorAll('button,.tea-ticket,.tea-best,.tea-copy,.tea-rail,.tea-readout,.tea-line,.tea-order,#tea-signal,.tea-clock')];
        const issues=[];
        for(const el of elements){
          if(el.closest('[hidden]')||!el.offsetWidth)continue;
          const r=el.getBoundingClientRect();
          if(r.left< -2||r.top< -2||r.right>innerWidth+2||r.bottom>innerHeight+2||el.scrollWidth-el.clientWidth>4||el.scrollHeight-el.clientHeight>4)
            issues.push([el.id||el.className,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),Math.round(el.scrollWidth-el.clientWidth),Math.round(el.scrollHeight-el.clientHeight)]);
        }
        if(!te('signs').hidden){
          const a=document.querySelector('.tea-order').getBoundingClientRect(),c=document.querySelector('.tea-clock').getBoundingClientRect(),r=te('signal').getBoundingClientRect();
          if(a.right>=c.left||c.right>=r.left)issues.push(['signals overlap']);
        }
        if(stage.height<112)issues.push(['no stage',stage.height]);
        return {height:Math.round(stage.height),issues};
      });
      cases.push([stage,w,h,item.height]);
      if(item.issues.length){bad.push([stage,w,h,item]);console.log('check',stage,w,h,JSON.stringify(item.issues));}
      if([1280,844,768,390,320,568,653,450].includes(w)||item.issues.length)await shot(stage+'-'+w+'x'+h);
    }
  };
  await inspect('intro');
  await p.setViewportSize({width:1280,height:800});await begin();await inspect('live');
  await wait(()=>tea.state==='done',13500);
  await inspect('receipt');
  history.layouts=cases;history.bad=bad;
  assert.deepEqual(bad,[]);
}
async function persist(){
  await go();
  await begin();
  await wait(()=>tea.round.phase==='away');
  await p.locator('#tea-press').hover();await p.mouse.down();
  await wait(()=>tea.round.digesting);
  await p.mouse.move(75,45,{steps:4});await sleep(230);
  await p.mouse.up();
  await wait(()=>!tea.round.held&&!tea.source);
  assert.ok(await p.evaluate(()=>tea.round.relief>=9));
  await p.keyboard.down('Space');
  await p.keyboard.press('Escape');await wait(()=>dialog==='tea-hold');
  const old=await p.evaluate(()=>tea.round.frame);
  await sleep(330);await p.keyboard.up('Space');
  assert.equal(await p.evaluate(()=>tea.round.frame),old);
  await p.keyboard.press('Escape');
  await wait(()=>tea.round.frame>0&&!dialog&&!tea.round.held);
  await hit('#tea-pause');await hit('[data-tea=restart]');
  await wait(()=>tea.round.looking&&tea.round.frame>2);
  // Stay down through a turn: only one strike is counted for this hold.
  await wait(()=>tea.round.phase==='away');await p.keyboard.down('Space');
  await wait(()=>tea.round.hearts===2);
  await sleep(300);assert.equal(await p.evaluate(()=>tea.round.hearts),2);
  await p.keyboard.up('Space');await p.keyboard.press('Space');await p.keyboard.press('Space');
  await wait(()=>tea.state==='done');
  assert.equal(await p.evaluate(()=>tea.round.ended),'caught');
  await hit('#tea-home');
  await hit('#home .gallery-open');await hit('#transfer-link');
  const dl=p.waitForEvent('download');await hit('[data-do=export]');
  const data=path.join(folder,label+'-saved.json');
  await (await dl).saveAs(data);
  const profile=JSON.parse(fs.readFileSync(data)).player;
  assert.equal(profile.date.plays,1);assert.equal(profile.matches,0);
  await p.locator('#progress-file').setInputFiles(data);
  await wait(()=>dialog==='progress-accept'||!!document.querySelector('[data-do=accept-save]'));
  await hit('[data-do=accept-save]');
  await wait(()=>dialog==='progress'&&!!previousProgress());
  history.releasedAfterDrag=true;history.neverStuck=true;history.imported=await p.evaluate(()=>loadProfile().date);
  assert.deepEqual(history.imported,profile.date);
}
