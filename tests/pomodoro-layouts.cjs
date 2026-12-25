const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const sizes=[[320,568],[360,640],[375,667],[390,844],[414,896],[430,932],[480,800],[540,720],[600,900],[768,1024],[820,1180],[1024,1366],[1440,900],[1920,1080],[1280,720],[1120,680],[1024,768],[900,600],[932,430],[896,414],[852,393],[844,390],[812,375],[740,360],[667,375],[640,360],[568,320],[680,480],[654,500],[717,694]].concat([[360,803],[320,812],[384,553],[500,328],[768,501],[1440,517]]).concat([[600,600],[712,600],[901,600],[768,560],[736,414],[1024,600],[915,412],[960,540],[1070,620],[1280,600],[390,665]]);
const wk=process.argv.includes('webkit'),type=wk?'webkit':'edge',errors=[],issues=[];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=wk?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'chromium'});
 const p=await b.newPage({hasTouch:true,isMobile:true});p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.goto(url,{timeout:150000});await p.waitForFunction(()=>boot.hidden);
  for(const stage of ['home','focus','custom']){
    if(stage==='focus')await p.evaluate(()=>openStudy());
    if(stage==='custom')await p.evaluate(()=>{changeStudy(g=>g.configure({focus:120,short:60,long:60}));});
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      const problems=await p.evaluate(async()=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const problem=[],r=ui[screen],seen=[];
        if(r.scrollWidth-innerWidth>2||r.scrollHeight-innerHeight>2)problem.push(['scroll',r.scrollWidth-innerWidth,r.scrollHeight-innerHeight]);
        for(const el of r.querySelectorAll('button,h1,h2,#focus-time,#focus-caption,#focus-rule,.study-count,#focus-today')){
          const q=el.getBoundingClientRect(),id=el.id||el.dataset.period||el.className||el.tagName;
          if(q.width*q.height===0)continue;
          if(q.left<-2||q.top<-2||q.right>innerWidth+2||q.bottom>innerHeight+2||el.scrollWidth>el.clientWidth+4||el.scrollHeight>el.clientHeight+3&&getComputedStyle(el).overflowY!=='visible')
            problem.push([id,'clip',Math.round(q.left),Math.round(q.top),Math.round(q.right-innerWidth),Math.round(q.bottom-innerHeight),el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
          if(el.id==='focus-today')continue;
          for(const [other,box] of seen)if(Math.min(box.right,q.right)-Math.max(box.left,q.left)>2&&Math.min(box.bottom,q.bottom)-Math.max(box.top,q.top)>3)problem.push([other,id]);
          seen.push([id,q]);
        }
        return problem;
      });
      if(problems.length)issues.push([stage,width,height,problems]);
      if([390,844,1280,320].includes(width)||problems.length&&issues.length<10)
        await p.screenshot({path:path.join(out,type+'-study-'+stage+'-'+width+'-'+height+'.png')});
    }
  }
  fs.writeFileSync(path.join(out,type+'-study-layouts.json'),JSON.stringify({sizes,issues,errors}));
  console.log(type,sizes.length*3,'checks',issues.length,'issues',JSON.stringify(issues).slice(0,620));
  assert.equal(issues.length+errors.length,0);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
