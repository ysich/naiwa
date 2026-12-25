const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.local-evidence');
const useWK=process.argv.includes('webkit');
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const sizes=[[320,568],[360,640],[375,667],[390,844],[414,896],[430,932],[480,800],[540,720],[600,900],[768,1024],[820,1180],[1024,1366],[1440,900],[1920,1080],[1280,720],[1120,680],[1024,768],[900,600],[932,430],[896,414],[852,393],[844,390],[812,375],[740,360],[667,375],[640,360],[568,320],[680,480],[654,500],[717,694]];
const issues=[],errors=[],tag=useWK?'wk':'ed';
(async()=>{
  const b=useWK?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||'chromium'});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(9200);p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'#kitchen');await p.waitForFunction(()=>screen==='kitchen');
    for(const phase of ['menu','play','result']){
      if(phase==='play')await p.tap('#k-start');
      if(phase==='result')await p.evaluate(()=>{const g=wok.g;while(!g.done){g.step(.6);g.start();g.step(g.target/100*g.recipe.heat);g.flip();afterFlip();}g.step(.9);cookDone();});
      for(const [w,h] of sizes){
        await p.setViewportSize({width:w,height:h});
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        const flags=await p.evaluate(()=>{
          const root=ui.kitchen,list=[];
          if(root.scrollHeight>root.clientHeight+1)list.push('scroll '+(root.scrollHeight-root.clientHeight));
          for(const el of root.querySelectorAll('button, .k-info, .k-read, .k-actions, #k-uses div,.k-stage,.k-slip,.k-shelf,.k-board,#k-title')){
            const r=el.getBoundingClientRect();
            if(!r.width||!r.height)continue;
            if(r.x<0||r.y<-1||r.right>innerWidth+.5||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
              list.push((el.id||el.dataset.meal||el.className)+':'+[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,Math.round(r.bottom)].join('/'));
          }
          return list;
        });
        if(flags.length)issues.push([phase,w,h,flags]);
        if([390,740].includes(w)||flags.length)await p.screenshot({path:path.join(dir,tag+'-k-'+phase+'-'+w+'-'+h+'.png')});
      }
    }
    console.log(tag,sizes.length*3,'layout checks',JSON.stringify(issues),errors);fs.writeFileSync(path.join(dir,tag+'-kitchen-layout.json'),JSON.stringify({sizes,issues,errors}));
    assert.equal(issues.length+errors.length,0);
  }finally{await b.close();}
})();
