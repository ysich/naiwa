// Sample a whole tumble at 60 Hz. Check the actual atlas silhouette against the
// stage edges, including the tips of the heels and the join under the belly.
const path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.local-evidence');
const url=process.env.GAME_URL||pathToFileURL(path.join(root,'index.html')).href;
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,headless:true});
 try{
 const p=await b.newPage({viewport:{width:1120,height:740}});
 await p.goto(url+'#breeze',{timeout:135000});await p.waitForFunction(()=>breeze.round?.phase==='ready');
 const metrics=await p.evaluate(()=>{
  const check=document.createElement('canvas'),contact=check.getContext('2d',{willReadFrequently:true});
  check.width=340;check.height=430;contact.lineCap=contact.lineJoin='round';
  const src=document.createElement('canvas');src.width=624;src.height=1536;const src2=src.getContext('2d');src2.drawImage(BREEZE_ART.pumps,0,0);
  const rgba=src2.getImageData(0,0,624,1536).data;
  const border=[];
  for(let y=0;y<1536;y+=4){
   let l=624,r=-1;for(let x=0;x<624;x++)if(rgba[(x+y*624)*4+3]>127){l=Math.min(l,x);r=x;}
   if(r>=0)border.push([l,y],[r,y]);
  }
  const report={frames:0,projected:0,straight:true,maxMisses:0,minEdge:10000,minClear:10000,maxLandingError:0};
  const pair=PIER_PAIR,k=PIER_LEG/(pair.sole-pair.hip);
  for(let i=0;i<=401;i++){
   const t=Math.min(i/60,6.68),pose=pierPose(1440,t,false,false,'milk');
   if(!pose.roll&&(pose.curl||pose.lift))report.straight=false;
   report.frames++;
   contact.clearRect(0,0,340,430);contact.save();contact.translate(170,307);contact.rotate(pose.lean);pierBody(contact,'milk',pose.smile,pose.pulse,t);contact.restore();
   const data=contact.getImageData(0,0,340,430).data;
   let misses=0;
   for(const [px,py] of border){
    if(py>110)break; // Upper rim must remain hidden even during the loudest laugh.
    const dx=(px-pair.center)*k,dy=(py-pair.hip)*k;
    const x=Math.round(170+dx*Math.cos(pose.curl)-dy*Math.sin(pose.curl)),y=Math.round(307-pose.lift+dx*Math.sin(pose.curl)+dy*Math.cos(pose.curl));
    if(data[(x+y*340)*4+3]<245){
      misses++;const a=data[(x+y*340)*4+3];
      if(!report.exposed||report.exposed.a>a)report.exposed={a,x,y,px,py,t,curl:pose.curl,lift:pose.lift,smile:pose.smile};
    }
   }
   report.maxMisses=Math.max(report.maxMisses,misses);
   for(const w of [360,400,468,625,780,1060,1400,1800]){
    const {x,y,z,curl,lift,a}=pierPose(w,t,false,false,'milk'),s=Math.sin(a+curl),c=Math.cos(a+curl);
    let low=-1;
    for(const [px,py] of border){
      const dx=(px-pair.center)*k,dy=(py-pair.hip)*k;
      const X=x+z*(lift*Math.sin(a)+dx*c-dy*s),Y=y+z*(-lift*Math.cos(a)+dx*s+dy*c);
      if(report.minEdge>Math.min(X,w-X,760-Y))report.closest={X,Y,px,py,w,t,z,a,lift,curl};
      report.minEdge=Math.min(report.minEdge,X,w-X,760-Y);low=Math.max(low,Y);
      if(t>=.72)report.minClear=Math.min(report.minClear,Y);
    }
    if(t===6.68||t===0)report.maxLandingError=Math.max(report.maxLandingError,Math.abs(PIER_DECK-low));
    report.projected++;
   }
  }
  return report;
 });
 console.log(metrics);
 fs.writeFileSync(path.join(dir,'pose.json'),JSON.stringify(metrics,null,2));
 assert.ok(metrics.minEdge>6&&metrics.minClear>=0&&metrics.straight&&metrics.maxMisses===0&&metrics.maxLandingError<2);
 }finally{await b.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
