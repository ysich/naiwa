// Inspect the real drawing commands in an isolated browser. No test hooks in the game.
const {chromium,webkit}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.local-evidence');
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const wk=process.argv.includes('webkit'),tag=(url.startsWith('https:')?'live-':'')+(wk?'webkit':'edge');
const sizes=[[1327,940],[390,844],[740,360],[320,568],[540,720],[1024,1366],[667,375]];
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=wk?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'chromium'});
  const errors=[],report={};
  try{
    const p=await browser.newPage({viewport:{width:1327,height:940}});
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'#kitchen',{timeout:135000});
    await p.waitForFunction(()=>screen==='kitchen'&&boot.hidden);
    // Reference the actual mirrored arena frame, not an approximation of its colours.
    report.face=await p.evaluate(()=>{
      const layer=document.createElement('canvas');layer.width=486;layer.height=764;
      const c=layer.getContext('2d');c.scale(2,2);c.imageSmoothingQuality='high';
      sprite(c,FROG,0,121.5,382,1,-1);
      const pixels=canvas=>canvas.getContext('2d').getImageData(0,0,486,184).data;
      const ref=pixels(layer),actual=pixels(bareCook());
      let changed=0,solid=0;
      for(let i=0;i<ref.length;i+=4){
        if(ref[i+3]<230)continue;
        solid++;
        if(Math.max(...[0,1,2,3].map(k=>Math.abs(ref[i+k]-actual[i+k])))>2)changed++;
      }
      return {solid,changed};
    });
    assert.ok(report.face.solid>25000);assert.equal(report.face.changed,0);
    for(const id of ['rings','greens','rice']){
      await p.click('[data-meal='+id+']');
      assert.ok(await p.evaluate(key=>kt('image').dataset.dish===key&&kt('image').width>100,id));
    }
    await p.click('#k-start');
    // Hold the clock still for exact samples immediately before and after the cut.
    await p.evaluate(()=>{runKitchen=()=>{};});
    let frames=0;
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      await p.emulateMedia({reducedMotion:width===667?'reduce':'no-preference'});
      const run=await p.evaluate(()=>{
        const canvas=kt('wok'),c=canvas.getContext('2d'),draw=c.drawImage;
        let layers=[],frames=0;
        const inFrame=(point,label)=>{
          if(point.x<0||point.y<0||point.x>canvas.width||point.y>canvas.height)throw Error(label+' offscreen');
        };
        c.drawImage=function(img,...a){
          const tx=c.getTransform(),at=(x,y)=>tx.transformPoint(new DOMPoint(x,y));
          if(img===wokBody){
            layers.push('cook');
            inFrame(at(a[0]+105,a[1]+31),'eye');
          }else if(img===grippedPan){
            layers.push('pan');
            for(const [x,y] of [[1270,646],[1180,705],[535,732],[821,951]])inFrame(at(x,y),'wok');
          }else if(img===WOK_ART.chef){
            layers.push('ladle');
            for(const [x,y] of [[851,50],[764,120],[907,344]])inFrame(at(x-1157,y-378),'ladle');
          }else if(img===ART.frog){
            layers.push('idle');
            if(a.slice(0,4).join()!==FROG_FRAMES[0].join())throw Error('not the original idle frame');
          }else if(img===WOK_ART.dishes&&a[2]>700){
            layers.push('plate');
            if(a.slice(0,4).join()!==DISH_CROPS[wok.id].join())throw Error('wrong meal');
            inFrame(at(a[4],a[5]),'plate');inFrame(at(a[4]+a[6],a[5]+a[7]),'plate');
          }else if(img===WOK_ART.flame)layers.push('stove');
          draw.call(this,img,...a);
        };
        try{
          for(const id of recipeKeys){
            const g=wok.g=new WokRound(id);wok.id=id;
            while(!g.done){g.step(.6);g.start();g.step(g.target*g.recipe.heat/100);g.flip();}
            for(const age of [0,.08,.16,.21,.28,.39,.49,.61,.779,.78,.86,1.6]){
              const done=age>=.78;
              g.time=g.toss+age;wok.phase=done?'result':'play';
              layers=[];renderWok();frames++;
              const signature=layers.filter((v,i,a)=>a.indexOf(v)===i).join();
              if(signature!==(done?'idle,plate':'ladle,cook,stove,pan'))throw Error(id+' at '+age+': '+signature);
            }
          }
        }finally{c.drawImage=draw;}
        return frames;
      });
      frames+=run;
    }
    report.frames=frames;report.sizes=sizes.length;
    assert.equal(frames,sizes.length*3*12);assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,tag+'-kitchen-art.json'),JSON.stringify(report,null,2)+'\n');
    console.log('PASS',tag,JSON.stringify(report));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
