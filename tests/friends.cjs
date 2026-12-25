// Real web relay smoke / endurance checks. Each player is a separate browser
// process with isolated storage. No mocked socket, gameplay state or clock.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright-core');
const mixed=process.env.WEBKIT_PHONE==='1';
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.local-evidence');
const test=process.argv[2]||'duo';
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
  page.state=async()=>page.evaluate(()=>({screen,dialog,t:game?.tick,match:friends?.round?.sim.frame,
    hold:friends?.round?.hold,ready:friends?.round?.ready,online:friends?.online,roster:friends?.people.map(p=>[p.num,p.ready,p.post,p.here]),change:byId('party-status')?.textContent,error:byId('entry-tip')?.textContent,notice:byId('start-count')?.textContent,mode:game?.mode,view:game?.player.id,seat:friends?.num}));
  return page;
}
const everyone=(pages,fn)=>Promise.all(pages.map(fn));
async function create(p,map){
  await p.go(url+'#friends');
  await p.wait(()=>dialog==='party-entry');
  assert.equal(seen.length,0);
  await p.hit('close');assert.equal(new URL(p.url()).hash,'');
  checks.directEntry=true;
  await p.hit('[data-map="'+map+'"]');await p.hit('#open-party');
  await p.shot('entry');
  await p.hit('create');await p.wait(()=>friends?.online&&dialog==='party-room');
  await p.hit('copy');
  const link=await p.evaluate(()=>window.copiedText);
  assert.match(link,/#room=[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  await p.hit('code');const code=await p.evaluate(()=>window.copiedText);
  assert.equal(link.split('#room=')[1],code);
  await p.hit('.qr-button');
  assert.ok(await p.evaluate(()=>byId('invite-qr').width>200));
  await p.shot('qr');
  const image=Buffer.from(await p.evaluate(()=>byId('invite-qr').toDataURL().split(',')[1]),'base64');
  fs.writeFileSync(path.join(dir,label+'-qr-raw.png'),image);
  const {data,width,height}=require('pngjs').PNG.sync.read(image);
  const scanned=require('jsqr')(new Uint8ClampedArray(data),width,height);
  assert.equal(scanned?.data,link,'QR must decode to the same invitation as Copy');
  checks.qr=true;
  await p.hit('.qr-button');
  return {link,code};
}
async function join(p,invite,kind='url',rejected=false){
  const before=seen.length;
  if(kind==='url'){
    await p.go(url.startsWith('file:')?url+'#room='+invite.code:invite.link);
    await p.wait(()=>dialog==='party-entry');
    assert.equal(await p.locator('#party-code').inputValue(),invite.code);
    await p.shot('invite');
  }else{
    await p.go();await p.hit('#open-party');
    await p.locator('#party-code').fill(kind==='code'?invite.code.toLowerCase().replaceAll('-',''):invite.link);
  }
  assert.equal(seen.length,before,'opening an invite should not connect yet');
  await p.hit('join');
  if(rejected){await p.wait(()=>dialog==='party-entry'&&!byId('entry-tip').hidden);return;}
  await p.wait(()=>friends?.online&&dialog==='party-room');
}
async function prepare(pages){
  const a=pages[0];
  await everyone(pages.slice(1),p=>p.hit('ready'));
  await a.wait(()=>friends.canBegin);
  await a.shot('ready');
  await pages[1].shot('phone');
  await a.hit('begin');
  await everyone(pages,p=>p.wait(()=>screen==='game'&&game?.online&&!!friends?.round));
  await pages[1].shot('countdown');
  await everyone(pages,p=>p.wait(()=>active()&&game.t>.05));
}
async function pauseAndCompare(pages,by,label){
  await pages[by].hit('#pause');
  await everyone(pages,p=>p.wait(()=>dialog==='party-hold'));
  await sleep(400);
  const states=await everyone(pages,p=>p.evaluate(()=>({
    frame:friends.round.sim.frame,at:game.tick,actors:game.actors.map(a=>[a.id,a.x,a.y,a.stats,a.drive,a.human]),
    tiles:game.board.map(t=>t.color),points:game.score,log:friends.round.log.length,beats:game.beat,
    puck:game.puck,parcel:game.parcel,dance:game.dance?.frames
  })));
  for(const s of states.slice(1))assert.deepEqual(s,states[0],'paused boards diverged');
  checks[label]={frame:states[0].frame,commands:states[0].log,points:states[0].points};
  console.log('Shared pause across',pages.length,'browsers',label,JSON.stringify(checks[label]));
}
async function finish(pages){
  await everyone(pages,p=>p.wait(()=>screen==='ending',128000));
  const finals=await everyone(pages,p=>p.evaluate(()=>({
    celebration:cheer?.id,cast:cheer?.cast,players:game.actors.filter(a=>a.team===result.winner).map(a=>a.skin),
    winner:result.winner,score:result.score,marks:result.marks.map(m=>[m.at,m.team,m.painted]),
    painted:result.finalPaint,mode:result.mode,myTeam:result.side,shots:result.stats.shots,swings:result.stats.swings,
    beats:result.stats.grooves,shoe:result.stats.skated,people:result.people,plays:profile.matches,
    won:profile.wins,xp:profile.training.xp,id:friends.round.config.id,roundTrips:friends.host?null:Math.round(friends.rtt),
    tx:friends.wire.sent,rx:friends.wire.received,rollbacks:friends.round.sim.replays
  })));
  assert.match(finals[0].id,/^[A-Z2-9]{10}$/);
  for(const s of finals){
    for(const k of ['winner','score','marks','painted','mode','id','plays','people'])assert.deepEqual(s[k],finals[0][k],k);
    assert.ok(s.xp>=6);assert.equal(s.people,pages.length);
    assert.equal(s.celebration,s.winner==='frog'?'relay':'clean');
    assert.deepEqual(s.cast,s.players);assert.deepEqual(s.cast,finals[0].cast);
  }
  checks.finals=finals;
  await pages[0].shot('result');await pages[1].shot('result-mobile');
  if(test!=='tour'){
    const p=pages[1];
    await p.hit('#switch-side');await p.wait(()=>dialog==='party-photo');await p.shot('portrait');
    const dl=p.waitForEvent('download');await p.hit('group-save');
    const pic=await dl;const name=path.join(dir,label+'-group.png');await pic.saveAs(name);
    const data=fs.readFileSync(name);assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[1080,1280]);
    await p.hit('group-pin');await p.wait(()=>getAlbum()[0].teamShot&&getAlbum()[0].crew.length===4);
    await p.hit('[data-do="close"]');await p.hit('#ending .gallery-open');
    await p.wait(()=>dialog==='gallery'&&byId('album-slot').querySelector('canvas')?.width===1080);
    await p.shot('pinned');await p.hit('[data-do="close"]');
    checks.groupPhoto=true;
  }
  console.log('Real-time match finished',JSON.stringify(finals.map(f=>[f.myTeam,f.winner,f.score,f.xp,f.beats,f.plays])));
  return finals;
}
// Drive one human skater with ordinary keyboard input. This exercises both
// clients' end screens without changing a score, frame or network packet.
async function curtain(){
  const [a,b]=await everyone([[1280,800,false],[390,844,true]],t=>player(...t));
  const invite=await create(a,'rink');
  await join(b,invite);
  if(!await a.evaluate(()=>friends.seats[2]?.num===1))await b.hit('[data-seat="2"]');
  await a.wait(()=>friends.seats[2]?.num===1);
  await prepare([a,b]);
  const down=new Set();
  const steer=async(code,want)=>{
    if(want===down.has(code))return;
    if(want){down.add(code);await a.keyboard.down(code);}
    else{down.delete(code);await a.keyboard.up(code);}
  };
  let hitAt=0;
  const deadline=Date.now()+98000;
  while(Date.now()<deadline){
    const frame=await a.evaluate(()=>{
      if(screen!=='game'||game.winner)return null;
      const puck=game.puck,me=game.player;
      return [puck.x-me.x,puck.y-me.y,stickReady(game,me),game.t,me.charge?.start??-1,game.strongReady(me)];
    });
    if(!frame)break;
    const [x,y,canHit,t,charge,hard]=frame;
    for(const [code,go] of [['d',x>.31],['a',x<-.31],['s',y>.31],['w',y<-.31]])await steer(code,go);
    if(down.has('Space')){
      if(hard||t>hitAt+1.1||charge>=0&&!canHit)await steer('Space',false);
    }else if(canHit){await steer('Space',true);hitAt=t;}
    await sleep(70);
  }
  for(const code of [...down])await steer(code,false);
  const finals=await finish([a,b]);
  assert.ok(finals.some(s=>s.myTeam!==s.winner));
  await a.hit('#end-replay');
  await a.wait(()=>cheer===null);await a.hit('#end-replay');
  await a.wait(()=>cheer?.source&&cheer.time>.83);
  await a.shot('replay');
  assert.equal(await a.evaluate(()=>profile.matches),1);
  assert.equal(await b.evaluate(()=>profile.matches),1);
}
async function duo(){
  const [a,b]=await everyone([[1280,800,false],[390,844,true]],t=>player(...t));
  const link=await create(a,'beat');
  await join(b,link);
  await b.hit('[data-seat="1"]');await a.wait(()=>friends.seats[1]?.num===1);
  await a.shot('coop');
  await b.hit('[data-seat="2"]');await a.wait(()=>friends.seats[2]?.num===1);
  await prepare([a,b]);console.log('Real invitation link, co-op, opposition and ready OK');
  await a.keyboard.down('d');await b.hit('#action');await a.keyboard.press('Space');
  await sleep(450);await a.keyboard.up('d');await b.hit('#tech');
  await b.wait(()=>game.player.stats.swings===1&&game.actors[0].stats.shots===1);
  await a.wait(()=>game.actors[2].stats.dives===1);
  await a.shot('field');await b.shot('field-mobile');
  await pauseAndCompare([a,b],1,'first');
  await b.shot('pause');
  await a.hit('resume');
  await everyone([a,b],p=>p.wait(()=>active()&&game.t>2));
  await everyone([a,b],async p=>{
    for(let i=0;i<4;i++){
      await p.waitForFunction(i=>game.dance?.clock>(.535+.45*i),i);
      if(p===a)await p.keyboard.press('Space');else await p.hit('#action');
    }
  });
  await a.shot('dance');
  await everyone([a,b],p=>p.wait(()=>!game.dance&&game.actors[0].stats.grooves>=3&&game.actors[2].stats.grooves>=3));
  console.log('Both teams tapped through the dance break');
  await b.evaluate(()=>friends.wire.socket.close());
  await a.wait(()=>!friends.seats[2].here);
  await a.wait(()=>!game.actors[2].human);
  await b.shot('reconnect');
  await everyone([a,b],p=>p.wait(()=>active()&&game.actors[2].human&&friends.seats[2].here,24000));
  await sleep(1000);await b.hit('#action');await a.wait(()=>game.actors[2].stats.swings>=2);
  await pauseAndCompare([a,b],0,'reconnect');
  await b.hit('resume');await b.wait(()=>active());
  // The other browser can finish the resume countdown a few frames earlier.
  checks.hostAtGuestResume=await a.evaluate(()=>({active:active(),ticksLeft:friends.round.waitFrame-friends.round.clock(),
    canCharge:game.canCharge(game.player),gas:game.player.gas}));
  console.log('At guest resume',JSON.stringify(checks.hostAtGuestResume));
  for(let attempt=0;attempt<3;attempt++){
    await a.wait(()=>active()&&game.canCharge(game.player)&&game.player.gas===2);
    await a.keyboard.down('Space');await sleep(960);await a.keyboard.up('Space');
    await sleep(250);
    if(await a.evaluate(()=>game.player.stats.charged>=1))break;
    // An AI otter can legally interrupt a charge. Record the reason and try again.
    console.log('Interrupted',await a.evaluate(()=>({ban:game.player.ban,now:game.t,shots:game.player.stats.shots,
      events:friends.round.log.filter(e=>e[1]===0).slice(-4)})));
  }
  await b.wait(()=>game.actors[0].stats.charged>=1);
  const finals=await finish([a,b]);
  assert.equal(finals[0].won+finals[1].won,1);
  assert.ok(finals[0].shots>=2&&finals[1].swings>=2);
  await a.hit('#again');await a.wait(()=>dialog==='party-room');
  await a.wait(()=>friends.seats[2].post&&!friends.canBegin);
  await b.hit('#pin');await b.hit('#again');
  await a.wait(()=>!friends.seats[2].post);
  await a.hit('maps');await a.hit('[data-venue="rink"]');
  await b.wait(()=>friends.mode==='rink');
  await b.hit('[data-seat="1"]');await a.wait(()=>friends.seats[1]?.num===1);
  await prepare([a,b]);
  await a.keyboard.press('c');await b.hit('#skates');await b.hit('#action');
  await a.wait(()=>game.actors[0].skates&&game.actors[1].skates&&game.actors[1].stats.shots>0);
  await b.shot('ice-team');
  await pauseAndCompare([a,b],0,'rematch');
  await a.hit('abort');await a.hit('abort-ok');await b.wait(()=>dialog==='party-room');
  await a.hit('swap');await b.wait(()=>friends.seats[3]?.num===1);
  await a.shot('swap');
  await b.hit('leave');await b.hit('confirm');await a.wait(()=>friends.people.length===1);
  await a.hit('leave');await a.wait(()=>!friends&&!dialog);
  for(const p of [a,b]){
    await p.hit('#home [data-side=frog]');await p.wait(()=>active()&&!game.online);
    assert.equal(await p.evaluate(()=>profile.matches),1);
  }
  checks.leftToSolo=true;
}
async function run(){
  try{
    if(test==='curtain')await curtain();else if(test==='duo')await duo();else if(test==='trio')await trio();else if(test==='squad')await squad();else if(test==='layouts')await layouts();else if(test==='tour')await tour();else if(test==='recovery')await recovery();else throw Error('unknown test');
    assert.ok(seen.length>=2);assert.ok(seen.every(name=>name==='itty.ws'));
    assert.deepEqual(issues,[]);
    fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify({checks,errors:issues,connections:seen},null,2)+'\n');
    console.log(label,'passed');
  }catch(e){
    console.error(e.message.slice(0,500),e.stack?.split('\n').slice(-4),issues.slice(0,3));
    for(const {page} of clients){
      if(page.isClosed())continue;
      try{console.error(await page.state());await page.shot('fail-'+clients.findIndex(c=>c.page===page));}catch{}
    }
    process.exitCode=1;
  }finally{
    await everyone(clients,async({browser,page})=>{try{await page.evaluate(()=>friends?.close());}catch{}await browser.close();});
  }
}
run();

async function squad(){
  const seats=[[1366,768,false],[390,844,true],[844,390,true],[1024,768,false]];
  const pages=await everyone(seats,t=>player(...t)),[a,b,c,d]=pages;
  const link=await create(a,'rink');
  await join(b,link,'code');
  await join(c,link,'paste');
  await join(d,link);
  await a.wait(()=>friends.people.length===4);
  await everyone(pages,p=>p.wait(()=>friends.people.length===4));
  await d.hit('ready');await a.wait(()=>friends.seats[3].ready);
  await a.hit('maps');await a.hit('[data-venue="laundry"]');
  await everyone(pages,p=>p.wait(()=>friends.mode==='laundry'&&!friends.seats[3].ready));
  console.log('Four players connected through link, full paste, code. Map change reset ready state.');
  const tail=await player(360,640,true);
  await join(tail,link,'code',true);
  assert.match(await tail.locator('#entry-tip').textContent(),/座位/);
  await tail.shot('full');
  await c.shot('wide-phone');
  await prepare(pages);
  const ids=await everyone(pages,p=>p.evaluate(()=>game.player.id));
  assert.deepEqual(ids,[0,2,1,3]);
  await everyone(pages,p=>p.hit('#action'));
  await everyone(pages,p=>p.wait(()=>game.actors.every(a=>a.stats.swings+a.stats.shots===1)));
  await a.keyboard.down('d');await d.keyboard.down('a');
  await sleep(450);await a.keyboard.up('d');await d.keyboard.up('a');
  await a.keyboard.down('Space');await sleep(180);await a.keyboard.press('q');await a.keyboard.up('Space');
  await b.wait(()=>!game.actors[0].charge&&game.actors[0].stats.shots===1);
  await c.shot('landscape');
  await a.wait(()=>game.turning?.frames>5);
  await a.shot('spin');
  await pauseAndCompare(pages,2,'roster');
  await d.hit('resume');
  await a.wait(()=>active()&&game.t>8);
  await join(tail,link,'paste',true);
  assert.match(await tail.locator('#entry-tip').textContent(),/开始/);
  await d.keyboard.press('Space');await a.wait(()=>game.actors[3].stats.swings>=2);
  await a.wait(()=>game.t>13);
  await b.hit('#action');await c.hit('#action');
  await a.wait(()=>game.actors[1].stats.shots>=2&&game.actors[2].stats.swings>=2);
  const finals=await finish(pages);
  assert.equal(finals.reduce((n,f)=>n+f.won,0),2);
  await everyone(pages,p=>p.hit('#again'));
  await a.wait(()=>friends.people.every(p=>!p.post));
  await a.hit('swap');
  await d.wait(()=>friends.seats[1]?.num===3);
  await a.hit('leave');await a.hit('confirm');
  await everyone([b,c,d],p=>p.wait(()=>dialog==='party-entry'&&byId('entry-tip').textContent.includes('解散')));
  checks.fullRefused=true;checks.inPlayRefused=true;checks.seats=ids;checks.closed=true;
}

async function layouts(){
  const a=await player(1280,800),b=await player(375,667,true);
  const link=await create(a,'beat');await join(b,link);
  const sizes=[[1536,864],[1280,720],[1024,768],[844,390],[740,360],[667,375],[568,320],
    [820,1180],[430,932],[390,844],[375,667],[360,640],[320,568]];
  const details=[];
  for(const [width,height] of sizes){
    for(const [k,p] of [a,b].entries()){
      await p.setViewportSize({width,height});await sleep(130);
      const info=await p.evaluate(()=>{
        const root=ui.dialog,rect=root.getBoundingClientRect();
        const elements=Array.from(root.querySelectorAll('button,small,strong,canvas,.party-ticket,.roster,.party-team')).filter(el=>el.offsetWidth&&el.offsetHeight);
        const bad=[];
        for(const el of elements){
          const q=el.getBoundingClientRect();
          if(q.x<rect.x-1||q.right>rect.right+1||el.scrollWidth>el.clientWidth+2&&el.clientWidth>0)
            bad.push([el.className||el.dataset?.party||el.id||el.tagName,Math.round(q.x),Math.round(q.right),el.scrollWidth-el.clientWidth]);
        }
        return {bad,dx:root.scrollWidth-root.clientWidth,dy:root.scrollHeight-root.clientHeight};
      });
      console.log(width,height,k,JSON.stringify(info));
      details.push({width,height,k,...info});
      if([1280,844,568,390,320].includes(width))await p.shot('room-'+k+'-'+width);
    }
  }
  checks.sizes=details;
  assert.ok(details.every(t=>t.dx<3&&!t.bad.length));
  await a.hit('leave');await a.hit('confirm');await b.wait(()=>dialog==='party-entry');
  await b.hit('close');await b.hit('#open-party');await b.locator('#party-code').fill('abc');await b.hit('join');
  await b.wait(()=>!byId('entry-tip').hidden&&!friends);
}

async function tour(){
  const [a,b]=await everyone([[1280,800,false],[844,390,true]],t=>player(...t));
  const link=await create(a,'rink');await join(b,link,'code');
  checks.tour=[];
  for(const [idx,mode] of ['rink','express','baths','classic'].entries()){
    if(idx){
      await a.hit('maps');await a.hit('[data-venue="'+mode+'"]');
      await b.waitForFunction(m=>friends.mode===m,mode);
      if(idx===1||idx===2){
        await a.hit('swap');
        await b.waitForFunction(n=>onlineSeat(friends)===n,idx===1?0:2);
      }
    }
    await prepare([a,b]);
    if(mode==='rink'){await a.keyboard.press('c');await b.hit('#skates');}
    const client=await b.context().newCDPSession(b);
    const touch=async(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
    const joy=await b.locator('#joystick').boundingBox(),btn=await b.locator('#action').boundingBox();
    const base={x:joy.x+joy.width*.5,y:joy.y+joy.height*.5,id:1};
    // Keep the two players apart for the input test, so an otter interrupt
    // cannot legitimately cancel the frog's hold before it fires.
    const go={x:base.x+joy.width*.38,y:base.y,id:1};
    const hit={x:btn.x+btn.width*.5,y:btn.y+btn.height*.5,id:2};
    await touch('touchStart',[base]);await touch('touchMove',[go]);await touch('touchStart',[go,hit]);
    await a.keyboard.down('d');await a.keyboard.down('Space');
    await sleep(935);
    await touch('touchEnd',[]);await a.keyboard.up('Space');await a.keyboard.up('d');
    await sleep(960);
    await a.wait(()=>[0,2].every(seat=>{
      const list=friends.round.log.filter(e=>e[1]===seat);
      const down=list.find(e=>e[3]===NET.down),up=list.find(e=>e[3]===NET.up);
      return down&&up&&up[0]-down[0]>=40&&list.some(e=>e[3]===NET.move&&e[4]!==0);
    }));
    await a.wait(()=>game.actors.filter(a=>a.human).every(a=>a.stats.shots+a.stats.swings+(a.stats.slaps||0)>=1));
    if(mode==='rink')await b.wait(()=>game.actors[0].skates&&game.actors[2].skates);
    if(mode!=='classic')await b.hit('#tech');
    await a.shot(mode);await b.shot(mode+'-mobile');
    await pauseAndCompare([a,b],idx%2,mode);
    await (idx%2?a:b).hit('resume');await a.wait(()=>active());
    const final=await finish([a,b]);
    assert.ok(final.every(q=>q.mode===mode&&q.plays===idx+1));
    checks.tour.push(final);
    await everyone([a,b],p=>p.hit('#again'));
    await a.wait(()=>friends.people.every(p=>!p.post));
  }
  await b.hit('leave');await b.hit('confirm');await a.wait(()=>friends.people.length===1);
  await a.hit('leave');
}
async function recovery(){
  const [a,b]=await everyone([[1280,800,false],[390,844,true]],t=>player(...t));
  const invite=await create(a,'baths');await join(b,invite);
  await prepare([a,b]);
  await a.keyboard.press('Space');await b.hit('#action');
  await sleep(1200);
  await a.evaluate(()=>friends.wire.socket.close());
  await b.wait(()=>!friends.online);
  await b.shot('lost-host');
  await everyone([a,b],p=>p.wait(()=>friends.online&&dialog==='party-hold'&&friends.round.hold===0,21000));
  await a.hit('resume');await everyone([a,b],p=>p.wait(()=>active()));
  console.log('Host transport lost and restored. Two players resumed.');
  // Exercise a full guest reload, using the real fragment and per-tab return token.
  await b.reload({timeout:95000});
  await b.wait(()=>dialog==='party-entry');await b.hit('join');
  await a.wait(()=>friends.seats[2].here);
  await b.wait(()=>active()&&game.actors[2].human);
  await sleep(1500);await b.hit('#action');
  await a.wait(()=>game.actors[2].stats.swings>=2);
  await pauseAndCompare([a,b],1,'reloaded');
  await a.hit('resume');await b.wait(()=>active());
  await b.hit('#pause');await b.wait(()=>dialog==='party-hold');
  await b.hit('leave');await b.hit('confirm');
  await a.wait(()=>!friends.seats[2]&&active()&&!game.actors[2].human);
  await a.shot('ai');
  await a.hit('#pause');await a.hit('abort');await a.hit('abort-ok');
  await a.wait(()=>dialog==='party-room'&&!friends.active&&friends.people.length===1);
  await join(b,invite,'paste');await prepare([a,b]);
  const finals=await finish([a,b]);assert.equal(finals[0].plays,1);
  await b.reload({timeout:95000});
  await b.wait(()=>dialog==='party-entry');await b.hit('join');
  await b.wait(()=>dialog==='party-room'&&friends.online);
  assert.equal(await b.evaluate(()=>profile.matches),1);
  await a.hit('#again');await a.wait(()=>friends.people.length===2&&friends.people.every(p=>!p.post));
  await a.hit('leave');await a.hit('confirm');
  await b.wait(()=>dialog==='party-entry'&&!friends);
  checks.oneReward=true;
}

async function trio(){
  // Phone hosts, two desktop players move continuously. Reload a guest once
  // there is more history than can be synchronized in one 360-command packet.
  const pages=await everyone([[390,844,true],[1152,760,false],[1200,800,false]],t=>player(...t));
  const [a,b,c]=pages;
  const link=await create(a,'classic');
  await join(b,link,'paste');
  await join(c,link,'code');
  await a.wait(()=>friends.people.length===3);
  await prepare(pages);
  await everyone(pages,p=>p.wait(()=>game.actors.filter(q=>q.human).length===3));
  await everyone(pages,p=>p.hit('#action'));
  await everyone([b,c],async p=>{
    const keys=p===b?['a','w','d','s']:['s','a','w','d'];
    for(let i=0;i<116;i++){
      const key=keys[i%4];
      await p.keyboard.down(key);await sleep(104);
      await p.keyboard.up(key);await sleep(76);
      if(i%12===0)await p.keyboard.press('Space');
    }
  });
  await a.wait(()=>friends.round.log.length>370);
  checks.atReload=await a.evaluate(()=>friends.round.log.length);
  console.log('Rejoining after',checks.atReload,'inputs');
  await b.reload({timeout:95000});
  await b.wait(()=>dialog==='party-entry');await b.hit('join');
  await b.wait(()=>active()&&game.player.id===2&&game.actors[2].human,23000);
  await b.keyboard.down('a');await sleep(270);await b.keyboard.up('a');
  await a.wait(()=>friends.round.log.slice(-5).some(e=>e[1]===2&&e[3]===NET.move&&e[4]<0));
  await sleep(800);
  await pauseAndCompare(pages,0,'afterReload');
  await a.hit('resume');await everyone(pages,p=>p.wait(()=>active()));
  await b.keyboard.press('Space');
  await c.keyboard.press('Space');
  await a.shot('trio');
  await finish(pages);
  await everyone(pages,p=>p.hit('#again'));
  await a.wait(()=>friends.people.every(p=>!p.post));
  await a.hit('leave');await a.hit('confirm');
  await everyone([b,c],p=>p.wait(()=>dialog==='party-entry'&&!friends));
}
