const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const WebSocket = globalThis.WebSocket ?? require('ws');

const root = path.resolve(__dirname, '..');
const evidence = path.join(root, '.local-evidence');
fs.mkdirSync(evidence, {recursive:true});
const profile = fs.mkdtempSync(path.join(evidence,'.browser-'));
const downloads = path.join(profile, 'downloads');
fs.mkdirSync(downloads);
const published=process.argv.includes('--published');
const migration=process.argv.includes('--migration');
const serving=migration||process.argv.includes('--site');
const pagesURL='https://ysich.github.io/naiwa/';
let server=null;
let url=published?pagesURL:process.env.GAME_URL??pathToFileURL(path.join(root,'index.html')).href;
const browser = spawn(process.env.CHROMIUM_BIN ?? 'chromium', [
  '--headless=new','--no-first-run','--disable-background-networking','--disable-default-apps',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding',
  '--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'+(published?', EXCLUDE ysich.github.io':''),'--remote-debugging-port=0',
  '--user-data-dir='+profile,'about:blank'
], {stdio:'ignore'});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const checks={};
const errors=[];
const requests=[];
const pending=new Map();
let sequence=0, socket, spawnError;
browser.on('error',error=>{spawnError=error;});

function cdp(method,params={}) {
  const id=++sequence;
  return new Promise((resolve,reject)=>{
    pending.set(id,{resolve,reject});
    socket.send(JSON.stringify({id,method,params}));
  });
}

async function evaluate(expression) {
  const result=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}

async function until(expression,timeout=5000) {
  const deadline=Date.now()+timeout;
  while(Date.now()<deadline) {
    const result=await evaluate(expression);
    if (result) return result;
    await sleep(45);
  }
  throw Error('Timed out: '+expression+' '+JSON.stringify(await evaluate(
    'typeof paused==="undefined" ? {url:location.href,title:document.title,state:document.readyState} : ({screen,paused,t:game?.t,actor:game?.player,attack:attack?.kind,mark:game?.marks})')));
}

async function screenshot(name) {
  const image=await cdp('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(path.join(evidence,name+'.png'),Buffer.from(image.data,'base64'));
}

async function viewport(width,height,mobile) {
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:mobile&&!['--layouts','--festival','--stress','--club','--transfer'].some(option=>process.argv.includes(option))?2:1,mobile});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
  await until('innerWidth==='+width+' && innerHeight==='+height);
}

const center=selector=>evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
  return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
const aimPoint=(dx,dy)=>evaluate(`(()=>{const r=ui.field.getBoundingClientRect();
  return {x:r.x+view.x(game.player.x+${dx})/view.width*r.width,
    y:r.y+view.y(game.player.y+${dy})/view.height*r.height};})()`);
const mouse=(type,point,button='left',buttons=type==='mousePressed'?1:0)=>
  cdp('Input.dispatchMouseEvent',{type,...point,button,buttons,clickCount:type==='mouseMoved'?0:1});
const touch=(type,points=[])=>cdp('Input.dispatchTouchEvent',{type,touchPoints:points});
const keys={KeyC:['c',67],KeyF:['f',70],KeyM:['m',77],KeyA:['a',65],KeyR:['r',82],Space:[' ',32],KeyQ:['q',81],KeyD:['d',68],KeyE:['e',69],Escape:['Escape',27]};
const key=(type,code)=>cdp('Input.dispatchKeyEvent',{
  type,key:keys[code][0],code,windowsVirtualKeyCode:keys[code][1]
});
async function press(code) {
  await key('rawKeyDown',code);
  await key('keyUp',code);
}
async function click(selector,mobile) {
  const point=await center(selector);
  if (mobile) {
    await touch('touchStart',[{...point,id:1}]);
    await touch('touchEnd');
  } else {
    await mouse('mousePressed',point);
    await mouse('mouseReleased',point);
  }
}

async function fresh(side) {
  // Isolate gestures from opponent timing; the complete-match case uses live AI.
  await evaluate(`start('${side}','baths'); game.frogAI=()=>{}; game.otterAI=()=>{};
    game.player.x=4.5; game.player.y=5.15; true`);
  await until('game.t>.04');
}

async function attackCount(side,strong) {
  const total=side==='frog'?'shots':'swings';
  const heavy=side==='frog'?'charged':'strongSwings';
  await until('game.player.stats.'+total+'===1');
  assert.equal(await evaluate('game.player.stats.'+heavy),Number(strong));
}

async function gear(side,mobile) {
  for(const slot of [0,1]) {
    const item=slot?'seal':'battery';
    await evaluate(`game.player.x=game.racks[${slot}].x;game.player.y=game.racks[${slot}].y;
      game.player.gas=1;game.player.refill=game.t+20;true`);
    await until('game.player.item==="'+item+'"');
    if (mobile) await click('#item',true);
    else await press('KeyE');
    await until('!game.player.item');
    if (side==='frog') {
      assert.ok(await evaluate(slot?'game.player.guard>game.t':'game.player.gas===2'));
    } else {
      assert.ok(await evaluate(slot?'game.traps.length===1':'game.boosted'));
    }
  }
}

async function pauseFlow(side,mobile) {
  if (mobile) await click('#pause',true);
  else await press('Escape');
  await until('paused');
  const before=await evaluate('game.t');
  await sleep(225);
  assert.equal(await evaluate('game.t'),before);
  await click('[data-do=resume]',mobile);
  await until('!paused && game.t>'+before);
  await click('#pause',mobile);
  await click('[data-do=restart]',mobile);
  assert.ok(await evaluate('game.t<1 && game.side==="'+side+'" && !attack && !stick && held.size===0'));
  await click('#pause',mobile);
  await click('[data-do=switch]',mobile);
  assert.ok(await evaluate('game.t<1 && game.side!=="'+side+'" && !attack && !stick && held.size===0'));
  assert.equal(await evaluate('location.href'),url);
}

async function desktop(side) {
  await fresh(side);
  const point=await aimPoint(1,0);
  await mouse('mousePressed',point);
  await mouse('mouseReleased',point);
  await attackCount(side,false);
  await fresh(side);
  await press('Space');
  await attackCount(side,false);
  await fresh(side);
  await key('rawKeyDown','Space');
  await until('game.strongReady(game.player)');
  await key('keyUp','Space');
  await attackCount(side,true);

  await fresh(side);
  const origin=await aimPoint(1,0);
  await mouse('mousePressed',origin);
  await key('rawKeyDown','KeyD');
  await until('game.player.charge && game.player.x>4.78');
  const aim=await aimPoint(0,-2);
  await mouse('mouseMoved',aim,'left',1);
  await until('game.strongReady(game.player) && game.player.dir===3');
  await screenshot('desktop-'+side);
  await key('keyUp','KeyD');
  await mouse('mouseReleased',aim);
  await attackCount(side,true);

  await fresh(side);
  for(const cancel of ['q','right','blur']) {
    const aim=await aimPoint(1,0);
    await mouse('mousePressed',aim);
    await until('game.chargeLevel(game.player)>.25');
    if (cancel==='q') await press('KeyQ');
    if (cancel==='right') {
      await mouse('mousePressed',aim,'right',3);
      await mouse('mouseReleased',aim,'right',1);
    }
    if (cancel==='blur') await evaluate('window.dispatchEvent(new Event("blur"))');
    await mouse('mouseReleased',aim);
    await until('!attack && !game.player.charge && held.size===0');
    assert.ok(await evaluate('game.player.stats.shots+game.player.stats.swings===0'));
    if (cancel==='blur') {
      assert.ok(await evaluate('paused'));
      await click('[data-do=resume]',false);
    }
  }
  await gear(side,false);
  await pauseFlow(side,false);
  checks['desktop-'+side]='鼠标及空格轻点/强招，边移动边瞄准，右键/Q/失焦取消，两件道具，暂停/重开/换边';
}

async function mobile(side) {
  await fresh(side);
  await click('#action',true);
  await attackCount(side,false);
  await fresh(side);
  const joystick={...await center('#joystick'),id:1};
  const action={...await center('#action'),id:2};
  const right={...joystick,x:joystick.x+22};
  await touch('touchStart',[joystick]);
  await touch('touchMove',[right]);
  await touch('touchStart',[right,action]);
  await touch('touchMove',[right,{...action,y:action.y-39}]);
  await until('game.strongReady(game.player) && game.player.dir===3 && game.player.x>4.78');
  await screenshot('mobile-'+side);
  await touch('touchEnd');
  await attackCount(side,true);
  await until('!attack && !stick');
  await fresh(side);
  for(const cancel of ['slide','lost']) {
    const action={...await center('#action'),id:1};
    await touch('touchStart',[action]);
    await until('game.chargeLevel(game.player)>.25');
    if (cancel==='slide') {
      await touch('touchMove',[{...action,x:innerCancelX}]);
      await until('attack?.cancel');
      await touch('touchEnd');
    } else {
      await touch('touchCancel');
    }
    await until('!attack && !game.player.charge');
    assert.ok(await evaluate('game.player.stats.shots+game.player.stats.swings===0'));
  }
  await gear(side,true);
  await pauseFlow(side,true);
  checks['mobile-'+side]='触摸轻点/强招，双指移动瞄准，向左滑出和丢失触摸取消，两件道具，暂停/重开/换边';
}
const innerCancelX=72;

async function landscape() {
  const samples=[];
  for(const [width,height] of [[844,390],[740,360],[667,375]]) {
    await viewport(width,height,true);
    for(const side of ['frog','otter']) {
      await fresh(side);
      const bounds=await evaluate(`(()=>{
        const rect=selector=>document.querySelector(selector).getBoundingClientRect();
        const floor=rect('.floor-hud'), meter=rect('.floor-meter'), stick=rect('#joystick');
        const pad=rect('.action-pad'), item=rect('#item'), action=rect('#action');
        return {left:floor.left-stick.right,right:pad.left-floor.right,meter:meter.width,
          item:item.width,action:action.width,board:rect('#field').height,scroll:[document.body.scrollWidth,document.body.scrollHeight]};
      })()`);
      assert.ok(bounds.left>=8 && bounds.right>=8 && bounds.meter>48,bounds);
      assert.ok(bounds.item>=44 && bounds.action>=50 && bounds.board>240,bounds);
      assert.deepEqual(bounds.scroll,[width,height]);
      samples.push({side,width,height,...bounds});
      await screenshot('landscape-'+width+'-'+side);
    }
  }
  await viewport(390,844,true);
  assert.ok(await evaluate('ui.joystick.getBoundingClientRect().bottom<=innerHeight'));
  checks.landscape=samples;
}

async function realMatch() {
  await evaluate(`(()=>{
    let seed=3*229; const normal=Math.random;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    start(OTTER,'baths');
    Math.random=normal;
    const match=game;
    const started=performance.now();
    let keys=new Set();
    const send=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
    const eventLoop=setInterval(()=>{
      if (screen!=='game') {
        for(const code of keys) send('keyup',code);
        clearInterval(eventLoop);
        window.fullMatch={elapsedMs:Math.round(performance.now()-started),checks:match.marks,stats:match.player.stats,winner:match.winner};
        return;
      }
      if (!active()) return;
      const me=match.player;
      const until=match.nextMark-match.t;
      if (!me.warp && (me.item==='seal' || me.item==='battery' && until<3)) send('keydown','KeyE');
      const enemies=match.actors.slice(0,2).filter(frog=>!frog.warp);
      if (match.t>=me.cooldown && enemies.some(frog=>frog.charge && match.t>=frog.immune && distance(me,frog)<2.8)) {
        send('keydown','Space');send('keyup','Space');
      }
      const rack=!me.item && match.racks.find(r=>r.ready[OTTER]<=match.t && r.item===(until>9?'battery':'seal'));
      const foe=enemies.sort((a,b)=>distance(a,me)-distance(b,me))[0];
      const target=rack || foe || {x:4.5,y:4.5};
      const predicted=new Set();
      if (Math.abs(target.x-me.x)>.1) predicted.add(target.x>me.x?'KeyD':'KeyA');
      if (Math.abs(target.y-me.y)>.1) predicted.add(target.y>me.y?'KeyS':'KeyW');
      for(const code of keys) if (!predicted.has(code)) send('keyup',code);
      for(const code of predicted) if (!keys.has(code)) send('keydown',code);
      keys=predicted;
    },65);
    return true;
  })()`);
  checks.realMatch=await until('window.fullMatch',103000);
  assert.ok(checks.realMatch.elapsedMs>=59500);
  assert.ok([2,3].includes(checks.realMatch.checks.length));
  await screenshot('ending-real');
}

async function ending(side) {
  await evaluate(`(()=>{
    start('${side}','classic');
    for(let sample=1;sample<9;sample++) {
      let seed=sample*229;
      const match=new Arena('${side}',()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296);
      while(!match.winner) {
        match.actions.push(()=>sideForTest(match));
        match.step();
      }
      if (match.winner===match.side) { game=match; return true; }
    }
    function sideForTest(match) {
      if (match.side===FROG) match.frogAI(match.player);
      else match.otterAI(match.player);
    }
    throw Error('No winning seed');
  })()`);
  await until('screen==="ending" && result.winner==="'+side+'"');
  await click('#gag-actions button',false);
  await until('screen==="encore" && !show.running');
  await screenshot('show-start-'+side);
  await key('rawKeyDown','Space');
  await until('show.t>2');
  await screenshot('show-live-'+side);
  if(side==='otter') {
    await key('keyUp','Space');
    await until('show.t>3');
    await key('rawKeyDown','Space');
  }
  await until('screen==="ending" && result.sequence.length===3',11000);
  await key('keyUp','Space');
  await click('[data-take="1"]',false);
  await until('result.take===1');
  await screenshot('ending-'+side);
  checks['ending-'+side]=await evaluate('({checks:result.marks,score:result.score,captures:result.sequence.length,hits:result.sequence.at(-1).hits})');
}

async function run() {
  let serveLatest,finishFirstPage;
  if(serving){
    const latest=fs.readFileSync(path.join(root,'index.html'));
    if(migration&&!process.env.PREVIOUS_HTML)throw Error('Set PREVIOUS_HTML to the original V0.3 to V0.8.1 index.html');
    let content=migration?fs.readFileSync(process.env.PREVIOUS_HTML):latest;
    serveLatest=()=>{content=latest;};
    server=require('node:http').createServer((req,res)=>{
      if(req.url!=='/naiwa/'&&req.url!=='/naiwa/index.html'){res.writeHead(404);res.end();return;}
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':content.length});
      if(!migration&&req.url==='/naiwa/'&&!finishFirstPage){
        const stop=content.indexOf('<audio id="disco-audio"');
        assert.ok(stop>0);
        res.write(content.subarray(0,stop));
        finishFirstPage=()=>res.end(content.subarray(stop));
      }else res.end(content);
    });
    await new Promise((done,fail)=>server.once('error',fail).listen(0,'127.0.0.1',done));
    url='http://127.0.0.1:'+server.address().port+'/naiwa/';
  }
  const deadline=Date.now()+12000;
  const portFile=path.join(profile,'DevToolsActivePort');
  while (!fs.existsSync(portFile)) {
    if (spawnError || Date.now()>deadline) throw spawnError ?? Error('Browser debugging port unavailable');
    await sleep(50);
  }
  const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(targets.find(target=>target.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  socket.addEventListener('message',event=>{
    const response=JSON.parse(event.data);
    if (response.method==='Runtime.exceptionThrown' || (response.method==='Log.entryAdded' && response.params.entry.level==='error')) {
      errors.push(response.params);
    }
    if (response.method==='Network.requestWillBeSent' && /^https?:/.test(response.params.request.url)) requests.push(response.params.request.url);
    const callback=pending.get(response.id);
    if (!callback) return;
    pending.delete(response.id);
    if (response.error) callback.reject(Error(JSON.stringify(response.error))); else callback.resolve(response.result);
  });
  for(const method of ['Runtime.enable','Page.enable','Log.enable','Network.enable']) await cdp(method);
  if (url.startsWith('file:')) await cdp('Network.setBlockedURLs',{urls:['http://*','https://*']});
  await cdp('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
  const nav=await cdp('Page.navigate',{url});
  if(nav.errorText)throw Error(nav.errorText);
  if(serving&&!migration){
    try{
      await until('document.getElementById("boot")?.offsetWidth>0&&document.getElementById("home")?.inert');
      await screenshot('site-loading');
      checks.heldUntilReady=true;
    }finally{finishFirstPage?.();}
  }
  await until('typeof ART!=="undefined" && Object.values(ART).length===(document.title.includes("V0.7")||document.title.includes("V0.8")?5:4) && Object.values(ART).every(img=>img.naturalWidth===1774)&&!document.querySelector("#boot:not([hidden])")',published?90000:12000);
  await viewport(1440,900,false);
  await screenshot('cover');
  if(!migration)assert.equal(await evaluate('ui.home.inert'),false);
  if(migration){
    await require('./migration.cjs')({assert,ev:evaluate,cdp,click,viewport,sleep,errors,checks,until,screenshot,serveLatest});
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(evidence,'migration.json'),JSON.stringify({checks,requests,errors},null,2)+'\n');
    return;
  }
  if(serving||published){
    const label=published?'live':'site';
    await require('./site.cjs')({assert,ev:evaluate,cdp,click,press,viewport,sleep,errors,requests,checks,until,screenshot,downloads,root,url,label});
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(evidence,label+'.json'),JSON.stringify({url,checks,requests,errors},null,2)+'\n');
    return;
  }
  if(process.argv.includes('--transfer')){
    await require('./transfer.cjs')({assert,ev:evaluate,cdp,click,key,viewport,sleep,errors,checks,until,screenshot,downloads});
    assert.deepEqual(errors,[]);
    if (url.startsWith('file:'))assert.deepEqual(requests,[]);
    fs.writeFileSync(path.join(evidence,'transfer.json'),JSON.stringify({checks,requests,errors},null,2)+'\n');
    return;
  }
  if (process.argv.includes('--club')){
    await require('./club.cjs')({assert,ev:evaluate,cdp,mouse,click,press,key,viewport,sleep,errors,checks,until,screenshot,touch,center});
    assert.deepEqual(errors,[]);
    if (url.startsWith('file:'))assert.deepEqual(requests,[]);
    fs.writeFileSync(path.join(evidence,'club.json'),JSON.stringify({checks,requests,errors},null,2)+'\n');
    return;
  }
  if (process.argv.includes('--tour')){
    await require('./tour.cjs')({assert,ev:evaluate,click,viewport,screenshot,sleep,until,checks,errors});
    assert.deepEqual(errors,[]);
    if (url.startsWith('file:'))assert.deepEqual(requests,[]);
    fs.writeFileSync(path.join(evidence,'tour.json'),JSON.stringify({checks,requests,errors},null,2)+'\n');
    return;
  }
  if (['--layouts','--festival','--stress'].some(option=>process.argv.includes(option))) {
    await require('./festival.cjs')({assert,evaluate,cdp,viewport,mouse,touch,center,screenshot,click,press,key,until,errors,requests,checks,sleep});
    assert.deepEqual(errors,[]);
    if (url.startsWith('file:'))assert.deepEqual(requests,[]);
    fs.writeFileSync(path.join(evidence,process.argv.includes('--layouts')?'layouts.json':process.argv.includes('--stress')?'stress.json':'festival.json'),JSON.stringify({checks,requests,errors},null,2)+'\n');
    return;
  }
  if (process.argv.includes('--http-smoke')) {
    for(const side of ['frog','otter']) {
      await click('.start[data-side="'+side+'"]',false);
      await until('screen==="game" && game.side==="'+side+'" && game.t>.1');
      await screenshot('http-'+side);
      await click('#pause',false);
      await click('[data-do=home]',false);
    }
    assert.equal(errors.length,0);
    assert.ok(requests.every(request=>new URL(request).origin===new URL(url).origin));
    fs.writeFileSync(path.join(evidence,'http.json'),JSON.stringify({url,openings:['frog','otter'],requests,errors},null,2)+'\n');
    return;
  }
  for(const side of ['frog','otter']) {
    await evaluate('openScreen("home")');
    await click('.start[data-side="'+side+'"]',false);
    await until('game.side==="'+side+'" && game.t>.05');
    await desktop(side);
  }
  await viewport(390,844,true);
  assert.ok(await evaluate('matchMedia("(pointer:coarse)").matches && navigator.maxTouchPoints===5'));
  for(const side of ['frog','otter']) await mobile(side);
  assert.deepEqual(await evaluate('[document.body.scrollWidth,document.body.scrollHeight]'),[390,844]);
  await landscape();
  await viewport(1440,900,false);
  if (process.argv.includes('--full')) await realMatch();
  for(const side of ['frog','otter']) await ending(side);
  await click('#pin',false);
  await click('#ending .gallery-open',false);
  assert.equal(await evaluate('document.querySelector(".album-canvas")?.width'),1080);
  await click('[data-do=remove-pin]',false);
  await click('[data-do=close]',false);
  await click('#download',false);
  const name='我刚拖的！留影-阿拖.png';
  const download=path.join(downloads,name);
  for(let i=0;i<40 && !fs.existsSync(download);i++) await sleep(75);
  const png=fs.readFileSync(download);
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1080,1280]);
  fs.copyFileSync(download,path.join(evidence,name));
  checks.photo={width:1080,height:1280,pinAndRemove:true};
  assert.deepEqual(requests,[]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(evidence,'browser.json'),JSON.stringify({checks,requests,errors},null,2)+'\n');
  console.log(JSON.stringify(checks,null,2));
}

run().catch(error=>{console.error(error);process.exitCode=1;}).finally(async ()=>{
  server?.close();
  socket?.close();
  const closed=new Promise(resolve=>browser.once('close',resolve));
  browser.kill();
  await Promise.race([closed,sleep(2800)]);
  fs.rmSync(profile,{recursive:true,force:true});
});
