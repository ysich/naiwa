// Exercises only a temporary browser profile. No state is written in the user's browser.
module.exports=async function testFestival(h){
  const {assert,evaluate:ev,cdp,viewport,mouse,touch,center,screenshot,click,press,until,errors,checks,sleep}=h;
  const metrics=async names=>ev('('+function(names){
    const result={};
    for(const name of names){
      const e=document.querySelector(name);
      if(!e||e.closest('[hidden]'))continue;
      const r=e.getBoundingClientRect();
      result[name]=[r.x,r.y,r.width,r.height,r.right,r.bottom,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight].map(Math.round);
    }
    return result;
  }.toString()+')('+JSON.stringify(names)+')');
  const dimensions=async(w,h,touch)=>{
    await viewport(w,h,touch);await sleep(120);
  };
  const homeShow=async()=>{
    await ev('if(screen==="encore")finishShow(true); closeDialog(); openScreen("home"); true');
    await until('!ui.home.hidden');
  };
  const endFixture=async(side,id)=>{
    await ev('start("'+side+'","'+id+'");game.score[game.side]=2;game.winner=game.side;game.marks=[{team:game.side,at:30,metric:2,painted:68},{team:game.side,at:60,metric:3,painted:56}];finishMatch();true');
    await until('screen==="ending"');
  };
  const sets=[[1536,864,false],[1600,900,false],[1280,800,false],[1024,768,true],[900,690,false],[812,640,false],[768,700,false],[720,900,true],[430,932,true],[393,680,true],[360,640,true],[930,430,true],[1440,900,false],[1280,720,false],[1366,768,false],[841,779,false],[1024,600,false],[768,1024,true],[390,844,true],[375,667,true],[320,568,true],[844,390,true],[740,360,true],[667,375,true],[568,320,true]];
  if(process.argv.includes('--stress')){
    checks.sizes=[];
    for(const [w,h,m] of [[320,568,true],[568,320,true],[390,844,true],[844,390,true],[841,779,false],[1280,720,false]]){
      await homeShow();await dimensions(w,h,m);
      const check={w,h,issues:[],report:{}};
      for(const mode of ['rink','beat','laundry','baths','express','classic'])for(const side of ['frog','otter']){
        await ev('start("'+side+'","'+mode+'"); guideUntil=0;true');
        await sleep(65);
        for(const event of mode==='classic'?['none']:['pipe','twins','rush','star','bubbles','encore']){
          const bounds=await ev('('+function(id){
            const g=game;
            const w=innerWidth,h=innerHeight;
            if(id!=='none'){
              g.deck[0]=id;
              g.t=5;g.tick=300;g.beforeMoves();
              g.t=7.5;g.tick=450;g.beforeMoves();
              g.player.item='boots';g.player.power=100;
              if(g.mode==='express'){
                g.parcel.holder=g.side===FROG?2:0;
                g.actors.forEach((a,i)=>{a.x=4.77+i*.27;a.y=5.1+(i%2)*.25;});
                g.emit('掉卷了！',5,5);g.emit('绝招满啦！',4.7,5);
              }
              if(g.mode==='beat')g.roundBeats=12;
            }
            lastHud='';updateHud();view.render(g,getAim,false);
            const issues=[];
            const rect=selector=>document.querySelector(selector).getBoundingClientRect();
            for(const selector of ['#game','.team','#field-tools','#tech','#skates','#field','.floor-hud','#action','#power','#item','#target','#live-goal','.bulletin','.charge-status','.control-status','#joystick']){
              const node=document.querySelector(selector);
              if(!node.offsetWidth)continue;
              const r=rect(selector);
              if(r.x<-.5||r.right>w+.5||r.y<-.5||r.bottom>h+.5||node.scrollWidth-node.clientWidth>2)issues.push([selector,Math.round(r.width),node.scrollWidth-node.clientWidth]);
            }
            const floor=rect('.floor-hud'),pad=rect('.action-pad'),field=rect('#field');
            if(pad.top<floor.bottom&&pad.left<floor.right)issues.push('overlap with floor');
            if(pad.top<field.bottom-1&&pad.left<field.right-1)issues.push('overlap with field');
            return issues;
          }.toString()+')("'+event+'")');
          if(bounds.length)check.issues.push([mode,side,event,bounds]);
          if(mode==='express'&&side==='frog'&&event==='pipe'&&[320,844,841].includes(w))await screenshot('pile-'+w);
        }
      }
      await endFixture('otter','express');
      await ev('result.score={frog:2,otter:3};result.marks=[0,1,2,3,4].map(i=>({at:11*(i+1),painted:23,team:i<2?FROG:OTTER}));result.newBadges=BADGES.slice(0,8).map(it=>it[0]);beginShow("foam");showPress("sim");for(let i=0;i<52;i++)runShow(.16);true');
      check.report=await metrics(['#ending','.report','#again','.post-actions','#save-note']);
      if([320,568,844,390,841].includes(w))await screenshot('long-report-'+w);
      console.log(w+'x'+h,JSON.stringify(check.issues.slice(0,3)),'report y overflow',check.report['#ending'][7],check.report['.report'][7]);
      checks.sizes.push(check);
    }
    assert.deepEqual(checks.sizes.flatMap(x=>x.issues).slice(0,4),[]);
    for(const {report} of checks.sizes){
      assert.ok(report['#ending'][7]<3&&report['.report'][7]<3);
      assert.ok(report['.post-actions'][5]<=report['#ending'][5]);
    }
    return;
  }
  if(process.argv.includes('--layouts')){
    const report=[];
    for(const [w,h,m] of sets){
      await homeShow();await dimensions(w,h,m);
      const home=await metrics(['#home','.hero','.home-bar','#map-list','#home .toolbox','#map-job','.cover-start','[data-side=frog]','.home-foot']);
      if([390,320,844,568,1280,841].includes(w))await screenshot('home-'+w);
      await ev('start("frog","rink");true');await sleep(220);
      const game=await metrics(['#game','#field','#field-tools','#tech','#joystick','.action-pad','#power','#item','#action','.floor-hud','.control-status','.bulletin','#quick-guide']);
      if([390,320,844,568,1280,841,667].includes(w))await screenshot('match-'+w);
      await endFixture('frog','baths');
      await ev('beginShow("paint");showPress("sim");for(let i=0;i<52;i++)runShow(.16);true');
      const end=await metrics(['#ending','#ending-art','#stamp','.report','#again','#choose-badge','.result-frame']);
      if([390,320,844,568,1280,841].includes(w))await screenshot('report-'+w);
      await ev('beginShow("heart");true');await sleep(85);
      const stage=await metrics(['#encore','#show-canvas','.show-hint','#perform']);
      if([390,320,844,568,1280].includes(w))await screenshot('encore-'+w);
      const bad=[];
      for(const page of [home,game,end,stage])for(const [key,r] of Object.entries(page)){
        if(r[0]<-2||r[1]<-2||r[4]>w+2||r[5]>h+2||r[6]>3||r[7]>4)bad.push([key,...r.slice(0,4),r[6],r[7]]);
      }
      const info={w,h,bad,home,game,end,stage};report.push(info);
      console.log(w,h,'board',game['#field'].slice(2,4).join('x'),'issues',JSON.stringify(bad));
    }
    checks.layouts=report;
    assert.deepEqual(report.filter(sample=>sample.bad.length).map(({w,h,bad})=>({w,h,bad})),[]);
    return;
  }
  const mapResults={};
  for(const id of ['rink','beat','laundry','baths','express','classic']){
    for(const side of ['frog','otter']){
      const mobile=side==='otter';
      await homeShow();await dimensions(...(mobile?[390,844,true]:[1366,768,false]));
      await click('#map-list [data-map='+id+']',mobile);await until('selectedVenue==="'+id+'"');
      await click('[data-side='+side+']',mobile);
      await until('screen==="game" && game.mode==="'+id+'" && game.side==="'+side+'" && game.t>.12');
      await ev('guideUntil=0;true');
      if(mobile)await click('#action',true);else await press('Space');
      await until('game.player.stats.shots+game.player.stats.swings>=1');
      if(id!=='classic'){
        await ev('game.player.power=100;game.player.ban=0; game.player.immune=game.t+2;true');
        await until('!byId("power").disabled');
        if(mobile)await click('#power',true);else await press('KeyR');
        await until('game.player.stats.special===1');
        if(id==='express')await until('game.t>1.95');
        await sleep(300);
      }
      await screenshot('venue-'+id+'-'+side);
      mapResults[id+'-'+side]=await ev('({mode:game.mode,side:game.side,power:game.player.stats.special,painted:game.painted,goal:ui.target.innerText,field:ui.field.width})');
      if(id!=='classic'){
        for(const item of ['boots','pail']) {
          await ev('game.player.item="'+item+'";game.player.jump=null;game.player.warp=null;lastHud="";true');
          await until('ui.item.innerText===RACKS["'+item+'"][0]');
          if(mobile)await click('#item',true);else await press('KeyE');
          await until('game.player.item!=="'+item+'"');
        }
      }
      await click('#pause',mobile);await until('paused');
      await click('[data-do=switch]',mobile);
      await until('active() && game.mode==="'+id+'" && game.side!=="'+side+'"');
      await click('#pause',mobile);await click('[data-do=home]',mobile);
    }
  }
  checks.maps=mapResults;
  console.log('Both sides launched; ability, controls and switch verified in all six venues.');
  await dimensions(390,844,true);
  await endFixture('frog','baths');
  assert.equal(await ev('profile.rolls'),3);
  await click('#ending .closet-open',true);
  await screenshot('closet-before');
  await click('[data-skin=taro][data-do=try]',true);
  await click('[data-do=poke]',true);
  await screenshot('closet-preview');
  await click('[data-do=wear]',true);
  assert.deepEqual(await ev('[profile.rolls,profile.wearing.frog]'),[0,'taro']);
  await click('[data-do=close]',true);
  await click('#choose-badge',true);await screenshot('stickers');
  await click('[data-badge=bubble]',true);
  await until('!dialog && result.badge==="bubble"');
  await click('[data-show=heart]',true);
  await until('screen==="encore"');
  const aim={...await center('#show-canvas'),id:12};
  await touch('touchStart',[aim]);await until('show.t>.42');
  await touch('touchMove',[{...aim,x:aim.x+50,y:aim.y-21}]);
  await sleep(540);await screenshot('hearts');
  await touch('touchEnd');
  await until('screen==="ending" && result.sequence.length===3',12000);
  assert.ok(await ev('profile.badges.includes("show") && result.sequence[2].hits>0'));
  assert.equal(await ev('result.badge'),'bubble');
  await click('[data-take="0"]',true);await click('#pin',true);
  await until('ui.pin.disabled');
  await click('#ending .gallery-open',true);
  await screenshot('album-festival');
  await click('[data-do=close]',true);
  await click('#again',true);
  await until('game.actors[0].skin==="taro" && screen==="game"');
  await click('#action',true);
  await screenshot('taro');
  await cdp('Page.reload',{ignoreCache:true});
  await until('typeof screen!=="undefined" && screen==="home" && ART.otter?.naturalWidth>0');
  assert.deepEqual(await ev('[profile.wearing.frog,profile.matches,getAlbum().length,getAlbum()[0].sequence[0].type]'),['taro',1,1,'heart']);
  await endFixture('otter','express');
  await click('#ending .closet-open',true);
  await click('[data-skin=citrus][data-do=try]',true);
  await click('[data-do=wear]',true);
  await until('profile.wearing.otter==="citrus"');
  await screenshot('otter-closet');
  await click('[data-do=close]',true);
  await dimensions(844,390,true);
  await click('[data-show=foam]',true);
  await until('screen==="encore"');
  await click('#perform',true);
  await until('show.t>.2');
  await screenshot('foam-short');
  for(let i=0;i<10;i++){await sleep(450);await click('#perform',true);}
  await until('screen==="ending" && result.sequence.length===3',10000);
  await screenshot('foam-end');
  await click('#pin',true);
  await until('getAlbum().length===2');
  await click('#ending .gallery-open',true);
  await click('[data-do=photo-next]',true);
  assert.equal(await ev('ui.dialog.dataset.photo'),'1');
  await screenshot('album-wide');
  const remove=await center('[data-do=remove-pin]');
  assert.ok(await ev('document.elementFromPoint('+remove.x+','+remove.y+')?.closest("button")?.dataset.do==="remove-pin"'),JSON.stringify(remove));
  await click('[data-do=remove-pin]',true);
  assert.equal(await ev('getAlbum().length'),1);
  await click('[data-do=close]',true);
  assert.deepEqual(errors,[]);
  checks.album=await ev('({items:getAlbum().length,skins:profile.owned,badges:profile.badges,frame:result.sequence[2].type})');
  console.log('Touch encores, palette and sticker selection, pins, reload, album cycling and removal passed.');
  // Re-pinning should edit an existing photo, not fill the album with copies.
  const before=await ev('[profile.matches,profile.rolls]');
  await click('[data-show=jet]',true);
  await until('screen==="encore"');
  await click('#skip-show',true);
  assert.deepEqual(await ev('[profile.matches,profile.rolls]'),before);
  assert.equal(await ev('result.sequence[0].type'),'foam');
  const saved=await ev('(()=>{const id=result.created;for(let n=1;n<=9;n++)pinPhoto({...result,created:id+n});pinPhoto({...result,created:id+5});return getAlbum().map(shot=>shot.created-id)})()');
  assert.deepEqual(saved,[5,9,8,7,6,4]);
  // An unavailable storage device must not prevent finishing or replaying a game.
  await ev('Storage.prototype.setItem=function(){throw new Error("Quota");};true');
  await endFixture('frog','beat');
  assert.ok(await ev('!profilePersistent && ui["save-note"].innerText.includes("本页")'));
  await click('#pin',true);
  assert.ok(await ev('ui["save-note"].innerText.includes("当前页面")'));
  await click('#again',true);
  await until('active() && game.mode==="beat"');
  assert.deepEqual(errors,[]);
  checks.noStorage=true;
  checks.sixSlots=true;
  checks.noDuplicateReward=true;
  console.log('Six photo slots, edit by re-pinning, no duplicate rewards and storage failure fallback passed.');
};
