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
    assert.equal(await ev(()=>document.title.includes('V0.8.1')),true);
    await snap('open');
    const before=await ev(()=>{
      profile.pantry.stock.rings=3;profile.pantry.packed='rings';saveProfile();
      window.rest=()=>JSON.stringify({...profile,breeze:null});
      return rest();
    });
    await down('#bz-stage',true);
    await wait(()=>breeze.round.power>.115);
    const partial=await ev(()=>breeze.round.power);
    if(mode==='keys')await p.mouse.move(3,2);
    await up(true);
    await p.waitForTimeout(660);
    assert.ok(await ev(()=>!breeze.source&&!breeze.fan&&breeze.round.skin===null&&profile.breeze.seen.length===0));
    assert.ok((await ev(()=>breeze.round.power))<partial);
    await wait(()=>breeze.round.power===0);
    if(mode==='touch'){
      await down('#bz-hold');
      await wait(()=>breeze.round.power>.06);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      await wait(()=>breeze.round.power===0&&!breeze.source);
    }
    await down('#bz-hold');const started=Date.now();
    await wait(()=>breeze.round.power>.45&&breeze.fan&&outputLevel()>.001);
    assert.equal(await ev(()=>breeze.round.skin),null);
    report.wind=await ev(()=>outputLevel());await snap('wind');
    await wait(()=>breeze.round.phase==='reveal');report.held=Date.now()-started;
    await up();
    assert.ok(report.held>3300&&report.held<7400,report.held);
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
    await wait(()=>breeze.round.phase==='end');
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
        await hit('#bz-again');await down(n%2?'#bz-stage':'#bz-hold',true);
        await wait(()=>breeze.round.phase==='reveal');await up(true);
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
    await down('#bz-hold',true);await wait(()=>breeze.round.power>.05);
    await ev(()=>window.dispatchEvent(new Event('blur')));
    assert.ok(await ev(()=>!breeze.fan&&!breeze.source));await up(true);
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
