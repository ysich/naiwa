// End-to-end with the shipped bundle. No time acceleration or external assets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright-core');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
fs.mkdirSync(out,{recursive:true});
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const mode=process.argv[2]||'keys',wk=mode==='webkit',mobile=wk||mode==='touch';
const tag=(url.includes('ysich.github.io')?'public-':url.startsWith('file:')?'file-':'')+'pier-'+mode;
const report={mode,url,errors:[],network:[]};
(async()=>{
  const browser=wk?await webkit.launch():await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||'chromium'});
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile,acceptDownloads:true});
  p.setDefaultTimeout(15500);
  p.on('pageerror',e=>report.errors.push(e.message));
  p.on('websocket',s=>report.errors.push('Unexpected socket '+s.url()));
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url().split('#')[0]);});
  const cdp=wk?null:await p.context().newCDPSession(p);
  const wait=fn=>p.waitForFunction(fn),ev=fn=>p.evaluate(fn);
  const snap=name=>p.screenshot({path:path.join(out,tag+'-'+name+'.png')});
  const hit=s=>p.locator(s)[mobile?'tap':'click']();
  async function down(selector,forcePointer=false){
    if(mode==='keys'&&!forcePointer)return p.keyboard.down('Space');
    const r=await p.locator(selector).boundingBox();
    const point={x:r.x+r.width*.51,y:r.y+r.height*.52};
    if(mode==='touch')return cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await p.mouse.move(point.x,point.y);await p.mouse.down();
  }
  async function up(forcePointer=false){
    if(mode==='keys'&&!forcePointer)return p.keyboard.up('Space');
    if(mode==='touch')return cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.mouse.up();
  }
  try{
    await p.addInitScript(()=>{
      window.records=[];window.metres=[];
      const start=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect;
      AudioBufferSourceNode.prototype.start=function(...args){
        records.push([this.buffer.duration,args[1]||0,performance.now()]);
        return start.apply(this,args);
      };
      AudioNode.prototype.connect=function(target,...args){
        if(target===this.context.destination){
          const tap=this.context.createAnalyser();tap.fftSize=4096;
          connect.call(this,tap);metres.push(tap);
        }
        return connect.call(this,target,...args);
      };
      window.outputLevel=()=>{
        const buf=new Float32Array(4096);metres.at(-1)?.getFloatTimeDomainData(buf);
        return Math.max(...buf);
      };
    });
    await p.goto(url+'#breeze',{timeout:160000});
    await wait(()=>screen==='breeze'&&breeze.round?.phase==='ready');
    assert.equal(await ev(()=>records.length),0);
    assert.equal(await ev(()=>document.title.includes('V0.8.2')),true);
    await snap('open');
    const before=await ev(()=>{
      profile.pantry.stock.rings=3;profile.pantry.packed='rings';saveProfile();
      window.rest=()=>JSON.stringify({...profile,breeze:null});
      return rest();
    });
    async function puff(force=false,selector='#bz-hold'){
      await down(selector,force);await p.waitForTimeout(71);await up(force);
    }
    async function again(){
      await hit('#bz-retry');await wait(()=>breeze.round.phase==='ready');
      assert.ok(await ev(()=>!breeze.round.power&&!breeze.round.heat&&!breeze.source&&!breeze.fan));
    }
    assert.equal(await ev(()=>bz('photo').hidden),true);
    await down('#bz-stage',true);
    await wait(()=>breeze.round.held>.35&&breeze.fan&&outputLevel()>.001);
    assert.equal(await ev(()=>breeze.round.power),0);
    report.wind=await ev(()=>outputLevel());await snap('warning');
    await wait(()=>breeze.round.phase==='caught'&&breeze.round.time>.43);
    assert.equal(await ev(()=>breeze.round.fault),'topple');await snap('tip');
    await wait(()=>breeze.round.phase==='failed');await up(true);await snap('caught');
    assert.ok(await ev(()=>!breeze.fan&&!breeze.source&&breeze.round.skin===null&&!profile.breeze.seen.length&&bz('photo').hidden));
    await again();
    if(mode==='touch'){
      await down('#bz-hold');await wait(()=>breeze.round.held>.09);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      await wait(()=>breeze.round.power===0&&!breeze.source);
    }
    if(mode==='keys'){
      await p.locator('#bz-hold').focus();await p.keyboard.down('Enter');await p.keyboard.down('Enter');
      await wait(()=>breeze.round.phase==='caught');await p.keyboard.up('Enter');
      await wait(()=>breeze.round.phase==='failed');await again();
      await p.locator('#bz-hold').focus();await p.keyboard.press('Enter');
      assert.equal(await ev(()=>breeze.round.taps),1);
      await p.waitForTimeout(920);
    }
    for(let i=0;i<8&&await ev(()=>breeze.round.phase==='ready');i++)await puff(false);
    await wait(()=>breeze.round.phase==='caught'&&breeze.round.time>.35);await snap('smoke');
    assert.equal(await ev(()=>breeze.round.fault),'heat');
    await wait(()=>breeze.round.phase==='failed');await snap('off');
    assert.ok(await ev(()=>!breeze.fan&&!breeze.clip&&!breeze.source&&breeze.round.skin===null&&profile.breeze.seen.length===0));
    await again();
    const started=Date.now();
    for(let n=1;n<=10;n++){
      if(mode==='keys'&&n===1){
        await down('#bz-stage',true);await p.mouse.move(3,2);await up(true);
      }else await puff();
      assert.equal(await ev(()=>breeze.round.taps),n);
      assert.equal(await ev(()=>breeze.round.skin),null);
      if(n===1){
        await p.waitForTimeout(1030);
        assert.equal(await ev(()=>breeze.round.heat),0);
        assert.equal(await ev(()=>breeze.round.power),.1);
      }
      if(n===9)await snap('wind');
      if(n<10)await p.waitForTimeout(580);
    }
    await wait(()=>breeze.round.phase==='reveal');report.spaced=Date.now()-started;
    assert.equal(await ev(()=>breeze.round.skin),'milk');
    assert.equal(await ev(()=>byId('bz-meter').getAttribute('aria-valuenow')),'100');
    assert.deepEqual(await ev(()=>profile.breeze.seen),['milk']);
    await wait(()=>breeze.round.time>1.42);
    assert.ok(await ev(()=>!breeze.fan&&!breeze.clip&&records.every(([d])=>d<2)&&outputLevel()<.0001));
    await snap('silence');
    await wait(()=>breeze.clip?.source&&outputLevel()>.028);
    report.laughter=await ev(()=>({at:breeze.round.time,level:outputLevel(),sources:records.filter(([d])=>d>2)}));
    assert.ok(report.laughter.at>=2.72&&report.laughter.at<4);
    assert.equal(report.laughter.sources.length,1);
    await wait(()=>breeze.round.time>4.05);await snap('roll');
    await wait(()=>breeze.round.phase==='deadpan');
    assert.ok(await ev(()=>!bz('photo').hidden&&bz('photo').naturalWidth===942&&bz('photo').naturalHeight===1597&&
      !breeze.clip&&!breeze.fan&&getComputedStyle(document.querySelector('.bz-page')).visibility==='hidden'));
    await snap('stare');const silenceAt=Date.now();
    await wait(()=>breeze.round.phase==='end');
    assert.ok(Date.now()-silenceAt>1420);
    assert.ok(await ev(()=>!breeze.clip&&!breeze.fan&&!breeze.source&&bz('album').children.length===5));
    assert.equal(await ev(()=>rest()),before);
    await snap('end');
    if(!wk){
      const [file]=await Promise.all([p.waitForEvent('download'),hit('#bz-save')]);
      const card=path.join(out,tag+'-card.png');await file.saveAs(card);
      const bytes=fs.readFileSync(card);
      report.photo=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
      assert.deepEqual(report.photo,[2160,1440]);
    }
    await hit('#bz-replay');await wait(()=>breeze.round.phase==='reveal');
    await wait(()=>breeze.clip?.source&&outputLevel()>.022);
    await hit('#bz-sound');
    assert.ok(await ev(()=>!breeze.clip&&!breeze.sound));
    await p.waitForTimeout(180);await hit('#bz-sound');
    await wait(()=>breeze.clip?.source);
    const offset=await ev(()=>records.at(-1)[1]);
    assert.ok(offset>.14&&offset<3.9,offset);
    await hit('#bz-skip');await wait(()=>breeze.round.phase==='end'&&!breeze.clip);
    assert.deepEqual(await ev(()=>profile.breeze.seen),['milk']);
    if(mode==='keys'||mode==='touch'){
      report.draws=['milk'];
      for(let n=2;n<=6;n++){
        await hit('#bz-again');
        for(let i=0;i<10;i++){
          await puff(true,n%2?'#bz-stage':'#bz-hold');
          if(i<9)await p.waitForTimeout(574);
        }
        await wait(()=>breeze.round.phase==='reveal');
        await wait(()=>breeze.round.time>.86);await snap('reveal-'+n);
        const who=await ev(()=>breeze.round.skin);
        if(n<=5)assert.ok(!report.draws.includes(who));else assert.notEqual(who,report.draws.at(-1));
        report.draws.push(who);await hit('#bz-skip');
        await wait(()=>breeze.round.phase==='end');await snap(who);
        assert.equal(await ev(()=>profile.breeze.seen.length),Math.min(5,n));
      }
      const previous=await ev(()=>JSON.stringify(profile.breeze));
      await hit('#bz-album [data-skin="mint"]');await wait(()=>breeze.round.time>.94);
      assert.equal(await ev(()=>breeze.round.skin),'mint');
      await hit('#bz-skip');assert.equal(await ev(()=>JSON.stringify(profile.breeze)),previous);
      assert.equal(await ev(()=>rest()),before);
      assert.equal(await ev(()=>JSON.stringify(parseProgress(exportPayload(profile)).breeze)),previous);
      await p.reload({timeout:160000});await wait(()=>screen==='breeze');
      assert.equal(await ev(()=>JSON.stringify(profile.breeze)),previous);
    }
    await hit('#bz-back');await wait(()=>screen==='home');
    assert.equal(await ev(()=>location.hash),'');
    await hit('#open-breeze');await wait(()=>breeze.round?.phase==='ready');
    await down('#bz-hold',true);await wait(()=>breeze.round.held>.05);
    await ev(()=>window.dispatchEvent(new Event('blur')));
    assert.ok(await ev(()=>!breeze.fan&&!breeze.source&&breeze.round.taps===0));await up(true);
    await hit('#bz-back');assert.ok(await ev(()=>!breeze.clip&&!breeze.round));
    assert.deepEqual(report.errors,[]);
    assert.ok(report.network.every(s=>s===url));
    console.log('PASS',JSON.stringify(report));
  }catch(e){
    await snap('fail').catch(()=>{});console.error(report.errors);
    console.error(await ev(()=>[screen,dialog,breeze.round,records,tea.voice?.state,breeze.source?.id]).catch(()=>''));throw e;
  }finally{
    fs.writeFileSync(path.join(out,tag+'.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
