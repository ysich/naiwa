// All kitchen views share the same character rig, stove and plated recipes.
// Scene units are pixels of the original 243 × 382 arena idle pose.
const DISH_CROPS={
  rings:[8,14,741,479],greens:[776,27,745,465],rice:[10,538,745,469]
};
const FOOD_CROPS={
  rings:[780,570,233,205],greens:[1030,537,231,238],rice:[1266,570,254,200],
  onion:[819,819,141,134],chili:[1043,816,159,142],egg:[1260,800,228,161]
};
function wokPlate(c,id,cx,base,width){
  const rect=DISH_CROPS[id],height=width*rect[3]/rect[2];
  shade(c,cx,base-height*.089,width*.54,height*.165,.46);
  c.drawImage(WOK_ART.dishes,...rect,cx-width/2,base-height,width,height);
}

// Keep the original profile and replace only the area occupied by resting arms.
// The uncovered belly comes from the cooking sheet. At the table we can use the
// complete, unmodified two-handed idle frame, with neither prop on the screen.
let wokBody,grippedPan;
function bareCook(){
  if(wokBody)return wokBody;
  const layer=document.createElement('canvas');
  layer.width=486;layer.height=764;
  const c=layer.getContext('2d');
  c.scale(2,2);
  // The shoulder line of both drawings coincides at frame row 106.
  c.imageSmoothingQuality='high';
  sprite(c,FROG,0,121.5,382,1,-1);
  const join=c.createLinearGradient(0,94,0,121);
  join.addColorStop(0,'#0000');join.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-out';c.fillStyle=join;c.fillRect(0,94,243,288);
  c.globalCompositeOperation='destination-over';
  c.beginPath();c.rect(0,94,243,288);c.clip();
  c.drawImage(WOK_ART.chef,34,80,487,905,-6.7,0,241,391);
  wokBody=layer;
  return layer;
}

function heldPan(){
  if(grippedPan)return grippedPan;
  const layer=document.createElement('canvas');
  layer.width=992;layer.height=474;
  const c=layer.getContext('2d');
  c.drawImage(WOK_ART.chef,524,491,992,474,0,0,992,474);
  // Leave the inner shoulder open like the original belly pose. The elbow
  // crease, fingers, wooden grip and steel of the wok stay fully inked.
  const socket=c.createRadialGradient(975,1,99,975,1,132);
  socket.addColorStop(0,'#000');socket.addColorStop(1,'#0000');
  c.globalCompositeOperation='destination-out';
  c.fillStyle=socket;c.fillRect(0,0,992,474);
  grippedPan=layer;
  return layer;
}

function kitchenStage(ratio,poster=false){
  // Keep a clear strip between the two HTML badges on small portrait screens.
  const over=ratio<1.94&&!poster;
  const band=over?48:0;
  const w=Math.max(458,(324+band)*ratio),h=w/ratio;
  const narrow=clamp((600-w)/142,0,1);
  const head=25+band+(h-324-band)*.60+narrow*8;
  const left=w/2+16-28*narrow;
  return {w,h,narrow,head,left,over,counter:head+232,scale:.402-.026*narrow};
}
function cookRoom(c,scene){
  const {w,h,counter}=scene;
  // Anchor both sides of the counter to the chef's waist, even after a resize.
  const wall=ART.kitchen,edge=715,wallW=Math.max(w,counter*1.97);
  const roomHeight=Math.max(counter,wallW/3.15);
  c.drawImage(wall,0,0,1774,edge,(w-wallW)/2,counter-roomHeight,wallW,roomHeight+.4);
  c.drawImage(wall,0,edge,1774,887-edge,(w-wallW)/2,counter,wallW,h-counter);
}
function cookArm(c,x,y,lift,t,still,charge){
  // The whole back arm, hand and ladle are a single solid pivot.
  c.save();c.translate(x+58,y+126);
  c.rotate(-.11+lift*.26+(still?0:Math.sin(t*3.1)*.048)-charge*(.22+.14*Math.sin(t*12)));
  c.scale(.314,.314);
  c.drawImage(WOK_ART.chef,746,38,484,442,746-1157,38-378,484,442);
  c.restore();
}
function stove(c,cx,base,heat,t,off){
  const top=base-34;
  c.drawImage(WOK_ART.flame,145,466,1243,540,cx-167,top,334,145);
  if(off)return;
  const gas=170+40*heat;
  c.drawImage(WOK_ART.flame,899,221,548,141,cx-gas/2,base-19-heat*9,gas,32+heat*10+Math.cos(t*38)*1.7);
  if(heat<.04)return;
  const r=150+heat*51,glow=c.createRadialGradient(cx,base,0,cx,base,r);
  glow.addColorStop(0,'#ffe46b');glow.addColorStop(.54,'#ff89388f');glow.addColorStop(1,'#ff713000');
  c.save();c.globalAlpha=heat*.7;c.fillStyle=glow;c.fillRect(cx-r,base-r,2*r,2*r);c.restore();
  // The core of the flame remains fixed to the gas jets as the pan lifts.
  if(heat>.25){
    c.save();c.globalAlpha=Math.min(1,(heat-.25)*2.4);
    for(let i=0;i<9;i++){
      const dx=(i-4)*21,falloff=1-Math.abs(i-4)*.11;
      const tongue=heat*falloff*(62+11*Math.sin(t*25+i*6.95));
      c.save();c.translate(cx+dx,base-4-Math.abs(i-4)*1.7);c.rotate(.11*Math.cos(t*17+i));
      c.beginPath();c.moveTo(-13,0);c.quadraticCurveTo(-16,-tongue*.5,5,-tongue);
      c.bezierCurveTo(2,-tongue*.33,24,-tongue*.27,10,0);
      c.fillStyle='#ff8d21';c.fill();c.strokeStyle='#f15a1b';c.lineWidth=1.8;c.stroke();
      c.scale(.66,.66);c.fillStyle='#fff279';c.fill();c.restore();
    }
    c.restore();
  }
}
function sear(c,cx,base,heat,t){
  if(heat<=.03)return;
  const width=208+heat*116+5*Math.sin(26*t);
  const height=(44+heat*99)*(1+.044*Math.sin(t*39));
  c.save();c.globalAlpha=Math.min(1,heat*4.5);
  c.drawImage(WOK_ART.flame,47,25,770,365,cx-width/2,base-height+6,width,height);
  c.restore();
  for(let i=0;i<12;i++){
    const p=(i*.219+t*(1.1+.1*(i%3)))%1;
    const x=cx+(i%2?-1:1)*(100+Math.sin(i*26)*22+p*51);
    const y=base-43-p*(48+heat*(66+4*i));
    c.save();c.globalAlpha=(1-p)*heat;c.translate(x,y);c.rotate(Math.sin(i)*.72);
    oval(c,0,0,1.5+i%3,4+i%4,'#fff48a','#ff6923',1.5);c.restore();
  }
}
// Centres, widths, launch heights and original orientations in the pan.
// Near and far ingredients deliberately overlap at rest.
const WOK_PILE=[
  ['leaf',-146,-46,144,216,-.89],['leaf',134,-30,123,131,.12],
  ['main',14,-67,164,360,-.23],['main',-102,-27,154,176,.75],
  ['main',115,0,157,89,.19],['main',-13,11,146,54,-.38],
  ['main',-168,8,112,31,-.3],['main',67,37,134,28,.21],
  ['main',-77,37,124,14,-.42],['main',-3,51,114,8,.27],
  ['chili',-82,-45,56,276,.8],['onion',51,-55,57,255,1.2],
  ['onion',155,-26,52,163,-.56],['egg',-113,-31,41,301,.48],
  ['chili',-16,6,47,102,.84],['onion',-113,15,47,54,.26],
  ['onion',96,21,41,38,.8],['chili',173,-14,42,59,-.17],
  ['egg',-5,-66,27,190,.2],['onion',-56,-22,34,376,.52],
  ['egg',154,-57,34,239,1.22],['onion',-186,-13,31,153,.12]
];
function wokFood(c,id,u,weight,heat,t){
  // The hand and the entire rim move together. Clip only against the inner
  // leading lip: airborne food clears the far rim but never pierces the steel.
  c.save();
  c.beginPath();c.moveTo(-460,-970);c.lineTo(460,-970);c.lineTo(268,0);
  c.bezierCurveTo(268,82,-268,82,-268,0);c.closePath();c.clip();
  for(let i=0;i<WOK_PILE.length;i++){
    const [slot,x,y,size,lift,start]=WOK_PILE[i];
    const main=slot==='main',leaf=slot==='leaf';
    const type=main?id:leaf?(id==='rice'?'egg':'greens'):id==='rice'&&slot==='chili'?'egg':slot;
    const rect=FOOD_CROPS[type],a=clamp((u-i%4*.022)/(.96-i%3*.013),0,1);
    const arc=4*a*(1-a)*weight;
    const width=size*(id==='greens'&&main?1.19:1);
    const height=width*rect[3]/rect[2];
    const drift=(i%2?-1:1)*(18+i*3.2);
    const px=x+arc*(drift-x*.16-lift*.41-5);
    const py=y-lift*.61*arc+Math.sin(t*24+i*4)*heat*3;
    c.save();c.translate(px,py);
    c.rotate(start+(i%2?1:-1)*(i<10?1:2)*Math.PI*2*a*(weight===1?1:0));
    c.drawImage(WOK_ART.dishes,...rect,-width/2,-height/2,width,height);
    c.restore();
  }
  c.restore();
}

// An impulse at release, then the wrist returns under the falling food.
function cookingPose(scene,g,still=false){
  const {left,head,scale}=scene;
  const weight=still?1:teaMotion.matches?.18:1;
  const t=still?0:g.time*weight,u=still?.46:clamp(g.age/.46,0,1);
  const arc=4*u*(1-u)*weight;
  const swing=still?.73:Math.sin(Math.pow(u,.66)*Math.PI)*weight;
  const heat=still?1:Math.max(g.fire?g.heat/100:0,arc*.97);
  // On the last catch, cut the gas and lift the entire arm to serve.
  const serving=g.done&&g.age>.49;
  const pour=serving?weight*(1-Math.cos(Math.PI*clamp((g.age-.49)/.29,0,1)))*.5:0;
  const x=left+Math.sin(t*3.1)*1.4-arc*2-pour*4;
  const y=head+Math.sin(t*2.9)*1.5-arc*5-pour*3;
  const ax=x+171+3*arc-pour*7,ay=y+151-4*swing-13*pour;
  const tilt=.104+swing*.12+(g.fire?Math.sin(t*18)*.009:0)+.046*pour;
  const burnerX=left+171-scale*628,base=head+153+scale*318;
  return {x,y,ax,ay,tilt,heat,t,u,arc,swing,weight,burnerX,base,pour,serving};
}
function cookWok(c,scene,g,still=false){
  const {counter,scale,narrow}=scene;
  const pose=cookingPose(scene,g,still);
  const {x,y,ax,ay,tilt,heat,t,u,arc,swing,weight,burnerX,base}=pose;
  c.save();
  c.beginPath();c.rect(0,0,scene.w,counter+.2);c.clip();
  cookArm(c,x,y,swing+pose.pour*.76,t,still,g.fire?heat*weight:0);
  c.drawImage(bareCook(),x,y,243,382);
  c.restore();
  stove(c,burnerX,base,heat,t,pose.serving);
  if(pose.serving)steamTrails(c,burnerX-26,y+154-pose.pour*33,t);
  // The hand, wood, steel ferrule and bowl share ONE pivot in the painted
  // sheet. No grip positions need to be re-estimated on a different screen.
  c.save();c.translate(ax,ay);c.rotate(tilt);c.scale(scale,scale);
  c.translate(-1438,-582);
  c.drawImage(heldPan(),524,491);
  c.translate(822,731);
  wokFood(c,g.id,u,weight,heat,t);
  c.restore();
  sear(c,burnerX,base,heat,t);
  if(arc>.06){
    teaYell(c,x+53,y+48,46*arc,-1);
    for(let i=0;i<3;i++){
      const sx=burnerX-(118-i*12)*(1-.2*narrow),sy=base-125-i*37;
      spark(c,sx,sy,(8+i*2)*arc,i===1?'#fffef8':'#ffdf46',4,.12,2);
    }
  }
  return pose;
}
function steamTrails(c,x,y,t){
  for(let i=-1;i<=1;i++){
    const p=(t*.71+i*.38+1)%1;
    const dx=x+i*30,dy=y-p*37;
    c.save();c.globalAlpha=(1-p)*.91;c.beginPath();c.moveTo(dx,dy);
    c.bezierCurveTo(dx-19,dy-14,dx+19,dy-23,dx,dy-41);
    c.strokeStyle='#fffce5';c.lineWidth=5;c.stroke();c.restore();
  }
}
function platedCook(c,scene,g,t,laugh=-1){
  const {w,h,left,head,narrow,counter}=scene;
  // Confetti belongs behind the performer, not across the eyes or food.
  teaSprinkles(c,w,h,t*.61,true);
  c.save();c.beginPath();c.rect(0,0,w,counter);c.clip();
  const laughing=laugh>=0&&g.id==='rings'&&cookLaugh(c,scene,laugh);
  if(!laughing)sprite(c,FROG,0,left+121.5,head+382+Math.sin(t*3.3)*2,1,-1);
  c.restore();
  const width=283-36*narrow,x=w*.5-117+narrow*36;
  const base=counter+Math.min(91,(h-counter)*.80);
  const appear=clamp((g.age-.78)/.32,0,1);
  const bob=teaMotion.matches?0:5*Math.sin(appear*Math.PI);
  const top=base-width*DISH_CROPS[g.id][3]/DISH_CROPS[g.id][2];
  steamTrails(c,x,top+28,t);
  wokPlate(c,g.id,x,base-bob,width);
  for(const [n,dx,dy,r] of [[0,-.4,48,16],[1,.24,20,10],[2,-.48,110,8],[3,.43,132,12]]){
    spark(c,x+dx*width,top+dy,r*(1+.15*Math.sin(t*4+n*1.7)),n%2?'#ffffed':'#ffe13e',4,.16,2.4);
  }
  if(!laughing)teaYell(c,left+46,head+38,43+Math.sin(t*4)*2,-1);
  teaText(c,'出锅啦！',x+5,Math.min(top-36,head+57+narrow*23),41-narrow*3,'#fff371',-.102);
}
function kitchenCue(c,scene,pose,g){
  if(!g.just||g.age>=.51)return;
  const text={cold:'火小了',burnt:'糊啦！',perfect:'完美！',good:'好锅！'}[g.just];
  if(!text)return;
  const {w,over,head}=scene;
  c.save();c.globalAlpha=clamp((.51-g.age)/.10,0,1);
  const x=over?w/2:pose.burnerX-111;
  const y=over?head*.56-pose.arc*5:76;
  teaText(c,text,x,y,over?29:32,g.just==='perfect'?'#fff463':'#fffde5',-.125);
  c.restore();
}
function paintCookPoster(canvas,id){
  canvas.dataset.dish=id;
  const cw=canvas.clientWidth,ch=canvas.clientHeight;
  if(!cw||!ch)return;
  canvas.width=Math.min(2048,2*cw);canvas.height=Math.min(1536,2*ch);
  const c=canvas.getContext('2d'),scene=kitchenStage(canvas.width/canvas.height,true);
  const atMenu=canvas.id==='k-image';
  if(atMenu)scene.left+=clamp((scene.w-471)*.35,0,96);
  c.setTransform(canvas.width/scene.w,0,0,canvas.height/scene.h,0,0);
  c.lineJoin=c.lineCap='round';
  c.imageSmoothingQuality='high';
  cookRoom(c,scene);
  cookWok(c,scene,{id},true);
}
// The home tile is nearly square. The recipe cover can be much wider on
// phones. Reframe at the actual CSS size instead of cropping through the face.
const cookPosters=new ResizeObserver(entries=>{
  for(const {target} of entries){
    if(WOK_ART.chef&&ART.kitchen&&target.dataset.dish)paintCookPoster(target,target.dataset.dish);
  }
});
for(const id of ['wok-poster','k-image'])cookPosters.observe(byId(id));

function renderWok(){
  const canvas=kt('wok'),cw=canvas.clientWidth,ch=canvas.clientHeight,g=wok.g;
  if(!g||!cw||!ch)return;
  const dpr=Math.min(2,Math.max(1.5,window.devicePixelRatio||1),2048/Math.max(cw,ch));
  const pw=Math.round(cw*dpr),ph=Math.round(ch*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  const c=canvas.getContext('2d'),scene=kitchenStage(pw/ph);
  c.setTransform(pw/scene.w,0,0,ph/scene.h,0,0);c.lineCap=c.lineJoin='round';
  c.imageSmoothingQuality='medium';
  cookRoom(c,scene);
  if(wok.phase==='result')platedCook(c,scene,g,teaMotion.matches?0:g.time,cheer?.place==='kitchen'?cheer.time:-1);
  else kitchenCue(c,scene,cookWok(c,scene,g),g);
}
