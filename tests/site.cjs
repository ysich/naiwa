// Test the actual site entry point, then disconnect the network and play the downloaded HTML.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
module.exports=async({assert,ev,cdp,click,press,viewport,sleep,errors,requests,checks,until,screenshot,downloads,root,url,label})=>{
  assert.equal(await ev('location.href'),url);
  const info=await ev('({title:document.title,venues:[...document.querySelectorAll("#map-list button")].map(b=>b.dataset.map),link:byId("take-offline").href,local:!byId("local-release").hidden,arts:Object.keys(ART).length})');
  assert.ok(info.title.includes('V0.8.2'));
  assert.deepEqual(info.venues,['rink','beat','laundry','baths','express','classic']);
  assert.equal(info.link,new URL('index.html',url).href);
  assert.equal(info.local,false);
  const offlineName=await ev('byId("take-offline").download');
  assert.equal(offlineName,'我刚拖的！V0.8.2 夏日微风.html');
  assert.equal(info.arts,5);
  assert.equal(await ev('BREEZE_ART.pier.naturalWidth===1536&&BREEZE_ART.pumps.naturalHeight===1536&&BREEZE_ART.deadpan.naturalWidth===942&&BREEZE_ART.keeper.naturalWidth===1254&&byId("study-art").naturalWidth>0'),true);
  await click('#open-focus',false);await until('screen==="focus"&&studyClock.status==="idle"');
  assert.equal(await ev('studyNode("time").textContent'),'25:00');
  await click('#focus-go',false);await until('studyClock.status==="running"');
  await click('#focus-go',false);await until('studyClock.status==="paused"');
  await click('#focus-reset',false);await click('#study-apply',false);
  await until('studyClock.status==="idle"');await click('#focus-home',false);await until('screen==="home"');
  checks.timer=true;
  await click('#open-breeze',false);await until('screen==="breeze"&&breeze.round.phase==="ready"');
  await click('#bz-back',false);await until('screen==="home"');
  assert.equal(await ev('CHEER_ART.podium.naturalWidth>0&&Object.values(reels).every(fx=>fx.mp3.length>50000)'),true);
  assert.equal(await ev('Object.keys(WOK_ART).length===3&&Object.values(WOK_ART).every(pic=>pic.naturalWidth===1536&&pic.naturalHeight===1024)'),true);
  checks.info=info;
  await screenshot(label+'-home');
  assert.equal(await ev('Object.values(TEA_ART).length===2&&Object.values(TEA_ART).every(pic=>pic.naturalWidth>1024)'),true);
  await click('#open-date',false);await until('screen==="date"&&tea.state==="intro"');
  await click('#tea-home',false);await until('screen==="home"');
  checks.date=true;
  await click('#home .train-open',false);
  await until('dialog==="training"');await screenshot(label+'-club');
  await click('#dialog [data-do=close]',false);
  checks.matches=[];
  for(const [i,mode] of info.venues.entries()){
    const mobile=i%2===0;
    await viewport(mobile?390:1280,mobile?844:800,mobile);
    await sleep(110);
    await click('#map-list [data-map='+mode+']',mobile);
    await until('selectedVenue==="'+mode+'"');
    for(const team of ['frog','otter']){
      await click('#home [data-side='+team+']',mobile);
      await until('active()&&game.mode==="'+mode+'"&&game.side==="'+team+'"&&game.t>.1');
      if(mobile)await click('#action',true);else await press('Space');
      await until('game.player.stats.shots+game.player.stats.swings>=1');
      if(mode==='rink'){
        const before=await ev('game.player.skates');
        await click('#skates',mobile);await until('game.player.skates!=='+before);
      }else if(mode==='beat'&&team==='frog'){
        await until('game.dance&&game.dance.clock>.49',10500);
        await press('Space');await until('game.dance?.taps.length===1');
        await until('!audioTrack.paused');await screenshot(label+'-dance');
      }
      checks.matches.push(await ev('({mode:game.mode,team:game.side,t:game.t,shots:game.player.stats.shots,swings:game.player.stats.swings,move:byId("tech-name").textContent,skates:game.player.skates})'));
      await screenshot(label+'-'+mode+'-'+team);
      await click('#pause',mobile);await until('dialog==="pause"');
      await click('[data-do=home]',mobile);await until('screen==="home"');
    }
    console.log(label,mode,'both sides OK');
  }
  assert.equal(checks.matches.length,12);assert.deepEqual(errors,[]);
  await viewport(320,568,true);await sleep(160);
  const room=await ev('({excess:ui.home.scrollHeight-innerHeight,width:ui.home.scrollWidth-innerWidth,foot:byId("take-offline").getBoundingClientRect().bottom})');
  assert.ok(room.excess<3&&room.width<3&&room.foot<=568,JSON.stringify(room));
  await screenshot(label+'-small');
  await viewport(1280,800,false);await sleep(180);
  await click('#take-offline',false);
  let file;
  for(let i=0;i<900&&!file;i++){
    await sleep(100);
    const name=fs.readdirSync(downloads).find(f=>f.endsWith('.html'));
    if(name)file=path.join(downloads,name);
  }
  assert.ok(file,'missing downloaded offline game');
  assert.equal(path.basename(file),offlineName);
  const bytes=fs.readFileSync(file);
  assert.ok(bytes.equals(fs.readFileSync(path.join(root,'index.html'))),'Published offline download differs from build.');
  assert.ok(requests.every(request=>new URL(request).origin===new URL(url).origin));
  await cdp('Network.setBlockedURLs',{urls:['http://*','https://*']});
  const requestCount=requests.length;
  const fileURL=pathToFileURL(file).href;
  await cdp('Page.navigate',{url:fileURL});
  await until('location.protocol==="file:"&&typeof ART!=="undefined"&&Object.values(ART).length===5&&Object.values(ART).every(img=>img.naturalWidth===1774)');
  await until('byId("take-offline").hidden&&!byId("local-release").hidden');
  await click('#map-list [data-map=beat]',false);await click('#home [data-side=frog]',false);
  await until('active()&&game.mode==="beat"&&audioTrack.readyState>=2');
  await press('Space');await until('game.player.stats.shots>0');
  await until('game.dance?.clock>.5&&!audioTrack.paused',11000);
  await press('Space');await until('game.dance.taps.length===1');
  await screenshot(label+'-offline');
  await click('#pause',false);await until('dialog==="pause"');
  await click('[data-do=home]',false);await click('#open-date',false);
  await click('#tea-start',false);await until('tea?.round?.phase==="away"',7100);
  await press('Space');await until('tea.round.relief>0');
  await screenshot(label+'-offline-date');
  checks.offlineDate=true;
  assert.equal(requests.length,requestCount);assert.deepEqual(errors,[]);
  checks.download={offlineName,bytes:bytes.length,identical:true,offlineRequests:requests.length-requestCount,disco:true};
  console.log(label,'12 starts, sixteen images, same-origin downloads, offline tap and audio passed.',bytes.length);
};
