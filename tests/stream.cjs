// Hold back the arena half of the actual file. The date must work before DOMContentLoaded.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const wk=process.argv.includes('webkit');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
const name=wk?'stream-webkit':'stream';
fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(root,'index.html'));
const split=html.indexOf('<script>receiveArt("otter"');
assert.ok(split>0&&split<html.length*.65);
const waiting=new Map();
const server=http.createServer((req,res)=>{
  if(!['/date/','/lobby/','/friends/'].includes(req.url)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':html.length});
  waiting.set(req.url,()=>res.end(html.subarray(split)));
  res.write(html.subarray(0,split));
});
async function run(){
  server.listen(0,'127.0.0.1');await once(server,'listening');
  let browser;
  const errors=[],sockets=[],report={split,length:html.length};
  try{
    browser=wk?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'chromium'});
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(10000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('websocket',s=>sockets.push(s.url()));
    const wait=fn=>p.waitForFunction(fn);
    // WebKit waits for the end of the document before resolving the fonts used by screenshot().
    const shot=s=>wk&&waiting.size?undefined:p.screenshot({path:path.join(out,name+'-'+s+'.png')});
    const hit=s=>p.locator(s).tap();
    const go=async (where,hash='')=>{
      await p.goto('http://127.0.0.1:'+server.address().port+where+hash,{waitUntil:'commit'});
      await wait(()=>typeof dateReady!=='undefined'&&dateReady);
      assert.deepEqual(await p.evaluate(()=>[document.readyState,ui.home.inert,bundledArt.size]),['loading',true,3]);
    };
    const finish=async where=>{
      waiting.get(where)();waiting.delete(where);
      await wait(()=>boot.hidden&&bundledArt.size===16&&BREEZE_ART.pier?.naturalWidth>0&&BREEZE_ART.pumps?.naturalWidth>0&&CHEER_ART.podium?.naturalWidth>0&&Object.keys(ART).length===5&&Object.keys(WOK_ART).length===3);
    };
    await go('/date/','#date');await wait(()=>screen==='date');
    await hit('#tea-start');await wait(()=>tea.round.phase==='away');
    await hit('#tea-press');await wait(()=>tea.round.relief>=8);
    await shot('before');const frame=await p.evaluate(()=>tea.round.frame);
    await finish('/date/');
    await wait(()=>tea.round.frame>0&&tea.round.looking);
    const after=await p.evaluate(()=>[screen,tea.state,tea.round.frame,tea.round.relief]);
    assert.ok(after[0]==='date'&&after[1]==='play'&&after[2]>frame&&after[3]>=8);
    report.earlyPlay={frame,after};
    await shot('after');
    await go('/lobby/');await wait(()=>!byId('boot-date').hidden);await shot('pending');
    await hit('#boot-date');await wait(()=>screen==='date');
    await hit('#tea-home');await wait(()=>screen==='home'&&!boot.hidden&&ui.home.inert);
    await finish('/lobby/');await hit('[data-side=otter]');await wait(()=>active()&&game.side==='otter');
    report.home=true;
    await go('/friends/','#friends');
    assert.deepEqual(await p.evaluate(()=>[boot.hidden,byId('boot-date').hidden,dialog]),[false,true,'']);
    await finish('/friends/');await wait(()=>dialog==='party-entry'&&screen==='home');await shot('friends');
    report.invite=await p.evaluate(()=>dialog);
    assert.deepEqual(sockets,[]);assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({report,errors,sockets},null,2)+'\n');
    console.log(JSON.stringify(report));
  }finally{
    for(const finish of waiting.values())finish();
    if(browser)await browser.close();
    server.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
