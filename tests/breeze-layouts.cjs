// Exercise every surface with the real CSS and the rendered poster in both orientations.
const {chromium,webkit}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
fs.mkdirSync(out,{recursive:true});
const wk=process.argv.includes('webkit');
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const sizes=[[320,568],[360,640],[375,667],[390,844],[414,896],[430,932],[480,800],[540,720],[600,900],[768,1024],[820,1180],[1024,1366],[1440,900],[1920,1080],[1280,720],[1120,680],[1024,768],[900,600],[932,430],[896,414],[852,393],[844,390],[812,375],[740,360],[667,375],[640,360],[568,320],[680,480],[654,500],[717,694]].concat([[360,803],[320,812],[384,553],[500,328],[768,501],[1440,517]]);
const issues=[],errors=[],label=wk?'webkit':'edge';
(async()=>{
  const b=wk?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'chromium'});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'#breeze',{timeout:120000});await p.waitForFunction(()=>screen==='breeze');
    for(const state of ['ready','failed','reveal','end']){
      if(state==='failed')await p.evaluate(()=>{breeze.round.fail('heat');breeze.round.advance(3);breezePanel();renderBreeze();});
      if(state==='reveal')await p.evaluate(()=>{freshBreeze();breeze.round.reveal('mint');profile.breeze.seen=BEACH_SKINS.slice();breezePanel();renderBreeze();});
      if(state==='end')await p.evaluate(()=>finishBreeze(true));
      for(const [w,h] of sizes){
        await p.setViewportSize({width:w,height:h});
        const flags=await p.evaluate(async phase=>{
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          if(phase==='reveal'){breeze.round.time=3.1;renderBreeze();}
          const problems=[],rects=[];
          if(ui.breeze.scrollHeight>innerHeight+2||ui.breeze.scrollWidth>innerWidth+2)problems.push('scroll');
          for(const el of ui.breeze.querySelectorAll('button,#bz-stage,#bz-heat,#bz-meter,.bz-info,#bz-count,#bz-message,#bz-title,#bz-after,.bz-board')){
            const r=el.getBoundingClientRect();
            if(!r.width||!r.height)continue;
            const id=el.id||el.className||el.title||el.getAttribute('aria-label');
            if(r.left<-.51||r.top<-.51||r.right>innerWidth+1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)
              problems.push([id,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,r.right-innerWidth]);
            if(el.matches('button,#bz-title,#bz-count,#bz-after,.bz-info')){
              for(const [other,s] of rects){
                if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)problems.push(id+' × '+other);
              }
              rects.push([id,r]);
            }
          }
          if(breeze.round.phase!==phase)problems.push('unexpected phase');
          return problems;
        },state);
        if(flags.length)issues.push([state,w,h,flags]);
        if(flags.length||[390,740,820].includes(w))await p.screenshot({path:path.join(out,label+'-pier-'+state+'-'+w+'-'+h+'.png')});
      }
    }
    console.log(label,sizes.length*4,'layout checks',JSON.stringify(issues),errors);
    fs.writeFileSync(path.join(out,label+'-pier-layout.json'),JSON.stringify({sizes,issues,errors}));
    assert.equal(issues.length+errors.length,0);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
