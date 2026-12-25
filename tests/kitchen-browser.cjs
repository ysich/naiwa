// Real fire meter, real key/pointer input and gameplay. Storage is isolated per browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
fs.mkdirSync(out,{recursive:true});
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const mode=process.argv[2]||'keys',mobile=mode!=='keys',wk=mode==='webkit';
const tag=(url.includes('ysich.github.io')?'public-':url.startsWith('file:')?'file-':'')+'cook-'+mode;
const meal=mode==='touch'?'greens':mode==='webkit'?'rice':'rings';
const side=mode==='touch'?'otter':'frog';
const pause=t=>new Promise(r=>setTimeout(r,t));
const errors=[],sockets=[],result={};
(async()=>{
  const browser=wk?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||'chromium'});
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1260,height:820},hasTouch:mobile,isMobile:mobile});
  p.on('pageerror',e=>errors.push(e.message));p.on('websocket',s=>sockets.push(new URL(s.url()).hostname));
  const cdp=wk?null:await p.context().newCDPSession(p);
  p.setDefaultTimeout(11500);
  const hit=s=>p.locator(s).first()[mobile?'tap':'click'](), ev=fn=>p.evaluate(fn);
  const wait=fn=>p.waitForFunction(fn);
  const shot=name=>p.screenshot({path:path.join(out,tag+'-'+name+'.png')});
  let xy;
  async function down(){
    const box=await p.locator('#k-press').boundingBox();
    xy={x:box.x+box.width*.5,y:box.y+box.height*.52};
    if(!mobile)await p.keyboard.down('Space');
    else if(wk){await p.mouse.move(xy.x,xy.y);await p.mouse.down();}
    else await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]});
  }
  async function up(){
    if(!mobile)await p.keyboard.up('Space');
    else if(wk)await p.mouse.up();
    else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  try{
    await p.goto(url+(mobile?'#kitchen':''),{waitUntil:'load',timeout:145000});
    await wait(()=>boot.hidden&&ART.kitchen?.naturalWidth>0);
    if(!mobile){await shot('home');await hit('#open-kitchen');}
    await wait(()=>screen==='kitchen'&&wok.phase==='menu');await shot('menu');
    await hit('[data-meal="'+meal+'"]');
    await hit('#k-help');await hit('[data-do="close"]');
    await hit('#k-start');await wait(()=>wok.phase==='play');
    await down();await pause(70);await up();
    assert.equal(await ev(()=>wok.g.misses),1);
    await hit('#k-pause');await wait(()=>dialog==='wok-hold');
    await hit('[data-k="resume"]');await wait(()=>wok.g.canStart);
    await down();await wait(()=>wok.g.heat>=99);await up();
    assert.equal(await ev(()=>wok.g.misses),2);
    const total=await ev(()=>wok.g.total);
    for(let i=0;i<total+4;i++){
      if(await ev(()=>wok.g.done))break;
      await wait(()=>wok.g.canStart);
      await down();await wait(()=>wok.g.fire);
      await wait(()=>wok.g.heat>=wok.g.target-1.4||!wok.g.fire);
      await up();
      if(i===0){await pause(110);await shot('toss');}
    }
    await wait(()=>wok.phase==='result');await pause(480);await shot('result');
    result.reaction=await ev(()=>[cheer?.id||'',kt('laugh').hidden,!!cheer?.source]);
    assert.deepEqual(result.reaction,meal==='rings'?['rings',false,true]:['',true,false]);
    result.cook=await ev(()=>[wok.g.turn,wok.g.perfect,wok.g.misses,wok.added,profile.pantry.made,profile.pantry.stock[wok.id]]);
    assert.equal(result.cook[0],total);assert.equal(result.cook[4],1);assert.equal(result.cook[3],result.cook[5]);assert.ok(result.cook[3]>=1);
    if(mode==='touch'){
      await hit('#k-pair');await wait(()=>screen==='date'&&dialog==='party-entry'&&byId('duet-lunch-note'));
      assert.equal(sockets.length,0);
      await hit('[data-party="close"]');await hit('#tea-home');
    }else await hit('#k-bring');
    await wait(()=>screen==='home');
    assert.equal(await ev(()=>profile.pantry.packed),meal);
    await p.reload({timeout:150000});await wait(()=>boot.hidden&&screen==='home');
    assert.equal(await ev(()=>packedMeal(profile)),meal);
    await hit('#open-date');await hit('#tea-start');await hit('#tea-pause');await hit('[data-tea="exit"]');
    assert.equal(await ev(()=>packedMeal(profile)),meal);
    await hit('[data-map="baths"]');await hit('[data-side="'+side+'"]');
    await wait(()=>screen==='game'&&isDish(game.player.item));
    const stock=await p.evaluate(id=>profile.pantry.stock[id],meal);
    assert.equal(stock,result.cook[3]-1);assert.equal(await ev(()=>profile.pantry.packed),'');
    await shot('carry');
    assert.ok(await ev(()=>ui.item.textContent===RECIPES[game.player.item].name));
    if(meal==='greens'){
      await hit('#action');await wait(()=>game.player.cooldown>game.t);
    }
    if(mobile)await hit('#item');else await p.keyboard.press('KeyE');
    await wait(()=>game.player.item===null&&game.player.stats.items===1);
    if(meal==='rings'){
      assert.equal(await ev(()=>game.player.feast),3);
      await p.keyboard.press('Space');await wait(()=>game.player.feast===2);
      result.spray=await ev(()=>[game.player.stats.shots,game.player.stats.paint,game.player.feast]);
      assert.equal(result.spray[0],1);assert.ok(result.spray[1]>3);await shot('wide');
    }
    if(meal==='greens')assert.ok(await ev(()=>game.player.cooldown<=game.t));
    if(meal==='rice')assert.ok(await ev(()=>game.player.immune>=game.t+6));
    await hit('#pause');await hit('[data-do="home"]');
    await wait(()=>screen==='home');await hit('#open-kitchen');
    assert.equal(await p.evaluate(id=>profile.pantry.stock[id],meal),stock);
    if(stock){
      await hit('[data-meal="'+meal+'"]');await hit('#k-pack');await hit('#open-kitchen');
      await hit('#k-unpack');assert.equal(await ev(()=>profile.pantry.packed),'');
    }
    assert.equal(await ev(()=>profile.pantry.made),1);
    assert.deepEqual(errors,[]);assert.deepEqual(sockets,[]);
    console.log('PASS',tag,result);fs.writeFileSync(path.join(out,tag+'.json'),JSON.stringify({result,errors,sockets}));
  }catch(err){
    console.log('FAIL',tag,err.message.slice(0,330),errors.slice(0,4),err.stack?.split('\n').filter(s=>s.includes('.cjs')).slice(-2),result);
    console.log(await ev(()=>[screen,dialog,wok.phase,wok.g?.turn,wok.source,game?.player.item,game?.player.feast,game?.player.stats.shots,game?.player.cooldown,game?.t]));
    await shot('error');process.exitCode=1;
  }finally{await browser.close();}
})();
