// Exercise real Web Audio output, including late mute/resume and repeated clicks.
// Each browser runs with a fresh local profile, without external media or game rooms.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright-core');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.local-evidence');
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const touch=process.argv.includes('webkit');
const label=(url.startsWith('file:')?'file-':url.includes('ysich.github.io')?'public-':'')+'reels-'+(touch?'touch':'keys');
const checks={clips:[],endings:[]},errors=[],network=[];
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=touch?await webkit.launch():await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||'chromium'});
  const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch});
  const ev=(fn,...args)=>p.evaluate(fn,...args),wait=fn=>p.waitForFunction(fn);
  const hit=s=>p.locator(s).first()[touch?'tap':'click']();
  const snap=name=>p.screenshot({path:path.join(dir,label+'-'+name+'.png')});
  p.setDefaultTimeout(13000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url().split('#')[0]);});
  p.on('websocket',ws=>errors.push('Unexpected connection '+new URL(ws.url()).hostname));
  try{
    await p.addInitScript(()=>{
      window.soundLog=[];window.audioTaps=[];
      const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
      AudioBufferSourceNode.prototype.start=function(...args){
        const track={duration:this.buffer.duration,offset:args[1]||0,stopped:false,done:false};
        this.__track=track;window.soundLog.push(track);
        this.addEventListener('ended',()=>{track.done=true;});
        return start.apply(this,args);
      };
      AudioBufferSourceNode.prototype.stop=function(...args){
        if(this.__track)this.__track.stopped=true;
        return stop.apply(this,args);
      };
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(target,...rest){
        if(target===this.context.destination){
          const meter=this.context.createAnalyser();meter.fftSize=4096;
          connect.call(this,meter);window.audioTaps.push(meter);
        }
        return connect.call(this,target,...rest);
      };
      window.level=()=>{
        const buf=new Float32Array(4096);
        audioTaps.at(-1)?.getFloatTimeDomainData(buf);
        return Math.max(...buf);
      };
    });
    await p.goto(url+'#cheer',{waitUntil:'load',timeout:155000});
    await wait(()=>screen==='cheer'&&boot.hidden);
    const before=await ev(()=>JSON.stringify(profile));
    assert.equal(await ev(()=>soundLog.length),0);
    await snap('poster');
    for(const id of ['relay','clean','rings']){
      await hit('[data-reel="'+id+'"]');
      await wait(()=>cheer?.source&&level()>.04);
      const take=await ev(()=>[cheer.id,cheer.source.buffer.duration,level(),tea.voice.state]);
      assert.equal(take[0],id);assert.equal(take[3],'running');
      assert.ok(Math.abs(take[1]-(id==='rings'?3.96:7.12))<.13);
      const cue={relay:.92,clean:3.2,rings:1.22}[id];
      await p.waitForFunction(t=>cheer?.time>=t,cue);
      await snap(id);checks.clips.push(take);
      await wait(()=>cheer===null);
      assert.equal(await ev(()=>byId('reel-skip').hidden),true);
    }
    assert.equal(await ev(()=>soundLog.length),3);
    await hit('[data-reel="relay"]');await wait(()=>cheer?.source&&cheer.time>.42);
    await hit('#reel-volume');
    assert.ok(await ev(()=>!reelSound&&soundLog.at(-1).stopped&&!cheer.source));
    await hit('#reel-volume');await wait(()=>cheer?.source);
    assert.ok(await ev(()=>soundLog.at(-1).offset>.4));
    await hit('[data-reel="clean"]');await hit('[data-reel="rings"]');
    await hit('#reel-skip');await hit('#reel-home');
    await wait(()=>!cheer&&screen==='home');
    assert.equal(await ev(()=>JSON.stringify(profile)),before);
    assert.ok(await ev(()=>soundLog.every(s=>s.done||s.stopped)));
    await hit('#open-reel');await wait(()=>screen==='cheer');await hit('#reel-home');

    // Feed the actual nine successful tosses into the kitchen UI, testing its
    // real scoring and .78 s plating delay independently of human key timing.
    await hit('#open-kitchen');await hit('[data-meal="rings"]');await hit('#k-start');
    await ev(()=>{
      const g=wok.g;
      g.start();g.step(.01);g.flip();afterFlip();g.step(.6);
      while(!g.done){
        g.start();g.step(g.recipe.heat*(g.target+8)/100);g.flip();afterFlip();
        if(!g.done)g.step(.6);
      }
    });
    assert.ok(await ev(()=>wok.g.done&&wok.g.misses===1&&wok.g.perfect===0&&!cheer));
    await wait(()=>wok.phase==='result'&&cheer?.source&&level()>.035);
    const pantry=await ev(()=>JSON.stringify(profile.pantry));
    assert.equal(JSON.parse(pantry).stock.rings,1);
    await wait(()=>cheer?.time>=1.32);await snap('served');
    await hit('#k-sound');assert.equal(await ev(()=>!!cheer.source),false);
    await hit('#k-laugh');await hit('#k-laugh');
    await wait(()=>cheer?.time>.38);
    assert.ok(await ev(()=>!cheer.source&&!tea.sound));
    await hit('#k-sound');await wait(()=>cheer?.source);
    await hit('#k-again');assert.ok(await ev(()=>!cheer&&wok.phase==='play'));
    assert.equal(await ev(()=>JSON.stringify(profile.pantry)),pantry);
    await hit('#k-pause');await hit('[data-k="menu"]');await hit('#k-back');

    const maps=await ev(()=>VENUE_IDS);
    for(const map of maps)for(const winner of ['otter','frog']){
      // Fixture scores exercise both branches without overriding the actual play tests.
      await ev(({map,winner})=>{
        start(winner===FROG?OTTER:FROG,map);
        game.winner=winner;game.score[winner]=map==='rink'||map==='express'?3:2;
        game.marks=[{team:winner,metric:3,painted:55,at:30},{team:winner,metric:2,painted:61,at:60}];
        finishMatch();
      },{map,winner});
      await wait(()=>cheer?.source&&screen==='ending'&&ui.stamp.hidden);
      const state=await ev(()=>[cheer.id,cheer.cast,game.actors.filter(a=>a.team===game.winner).map(a=>a.skin),JSON.stringify(profile)]);
      assert.equal(state[0],winner==='frog'?'relay':'clean');assert.deepEqual(state[1],state[2]);
      if(map===maps[0]){
        await wait(()=>cheer.time>(result.winner==='frog'?.84:3.38));await snap(winner+'-win');
        if(touch)await hit('#end-volume');else await p.keyboard.press('m');
        assert.ok(await ev(()=>!soundOn&&!cheer.source));
        await hit('#end-volume');await wait(()=>cheer?.source);
        if(winner==='frog')await wait(()=>!cheer);else await hit('#end-replay');
      }else await hit('#end-replay');
      assert.ok(await ev(()=>!cheer&&!ui.stamp.hidden));
      await hit('#end-replay');await wait(()=>cheer?.source);
      assert.equal(await ev(()=>JSON.stringify(profile)),state[3]);
      await hit('#end-home');await wait(()=>screen==='home'&&!cheer);
      checks.endings.push([map,winner,state[0]]);
    }
    if(touch)await hit('#home-audio');else await p.keyboard.press('m');
    assert.equal(await ev(()=>soundOn),false);
    await hit('#open-reel');await hit('[data-reel="relay"]');
    await wait(()=>cheer?.time>.4);
    assert.ok(await ev(()=>!reelSound&&!cheer.source));
    await hit('#reel-home');await hit('#home-audio');
    await p.emulateMedia({reducedMotion:'reduce'});
    await hit('#open-reel');await hit('[data-reel="clean"]');await wait(()=>cheer?.source&&teaMotion.matches);
    await hit('#reel-home');await wait(()=>screen==='home'&&!cheer);
    checks.count=await ev(()=>soundLog.length);
    assert.ok(await ev(()=>soundLog.every(s=>s.done||s.stopped)));
    assert.ok(network.every(u=>u===url));
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(dir,label+'.json'),JSON.stringify({url,checks,errors,network},null,2));
    console.log('PASS',label,checks.clips,'12 endings, single payout, mute, resume, skip, exit and reduced motion.');
  }catch(e){
    console.error(e.message.slice(0,500),errors.slice(0,4),e.stack?.split('\n').slice(-3));
    console.error(await ev(()=>[screen,dialog,cheer?.id,cheer?.time,tea.voice?.state,soundLog.slice(-2)]).catch(()=>[]));
    await snap('error');process.exitCode=1;
  }finally{await browser.close();}
})();
