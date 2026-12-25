// These poses are the same inked drawings as the live arena. Their pivots
// are the belly (during a roll) and the countertop (during the cooking gag).
function beatProgress(t,from,to){return clamp((t-from)/(to-from),0,1);}
function beatEase(u){return u*u*(3-2*u);}
function beatPulse(t,beats,width=.115){
  let strength=0;
  for(const peak of beats)strength=Math.max(strength,Math.max(0,1-Math.abs(t-peak)/width));
  return beatEase(strength);
}
function cheerShakes(c,x,y,r,flip){
  c.save();c.translate(x,y);c.scale(flip,1);c.rotate(-.22);
  for(let i=0;i<2;i++){
    c.beginPath();c.arc(-r,0,r*(1+i*.28),-.52,.41);
    c.lineWidth=r*.19;c.strokeStyle='#fffbe8';c.stroke();
    c.lineWidth=r*.104;c.strokeStyle=INK;c.stroke();
  }
  c.restore();
}
function cookLaugh(c,scene,t){
  if(t<.155||t>=3.77)return false;
  const {left,head,narrow,counter}=scene,mid=left+121.5;
  const still=teaMotion.matches;
  const cough=t<.392,catchBreath=t>3.47;
  const pulse=still?0:beatPulse(t,[.348,.537,.95,1.16,1.345,1.535,1.715,1.895,2.085,2.262,2.46,2.665,2.875,3.09,3.31,3.49],.097);
  const inhale=beatEase(beatProgress(t,.335,.67))*(1-beatEase(beatProgress(t,2.4,3.55)));
  const angle=still?0:cough?-.044:catchBreath?-.08:inhale*.114+pulse*.052-.017;
  const frame=still?5:cough?t<.257?4:6:catchBreath?t<3.63?4:6:pulse>.52?7:5;
  const shift=frame===4?22:frame===6?0:frame===5?13:3;
  const center=mid-((frame===7||frame===5)?16:0);
  c.save();c.translate(center,counter);c.rotate(angle);
  const height=FROG_FRAMES[frame][3],scale=frame===7?.976:1;
  sprite(c,FROG,frame,0,height*scale-232+shift-pulse*6,scale,-1);
  c.restore();
  if(!still&&(cough||catchBreath)){
    if(cough&&t>.26)teaText(c,'噗',left+28,head+64,31,'#fffce5',-.22);
    else teaSweat(c,mid+66,head+56,20,-.41);
  }else{
    const x=left+72,y=head+62;
    for(let i=0;i<2;i++){
      const p=still?.19+i*.5:((t-.39)*2.54+i/2)%1;
      if(p<0||p>.93)continue;
      c.save();
      c.globalAlpha=Math.min(1,(.93-p)*6,p*15);
      teaText(c,'哈',x-91*p,y-(60+25*narrow)*p,24+12*p+pulse*3,p>.53?'#ffea56':'#fff9dc',-.25+p*.46);
      c.restore();
    }
    if(!narrow)cheerShakes(c,mid+113,head+138,35+pulse*5,1);
    cheerShakes(c,left-2+21*narrow,head+114,30+pulse*5,-1);
  }
  return true;
}

function drawReel(canvas,id,time,cast){
  const c=canvas.getContext('2d'),still=teaMotion.matches;
  c.save();c.setTransform(1,0,0,1,0,0);
  c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high';
  if(id==='rings'){
    const scene=kitchenStage(950/887),t=still?1.38:time;
    c.scale(950/scene.w,887/scene.h);cookRoom(c,scene);
    platedCook(c,scene,{id:'rings',age:.78+t},t,t);
  }else{
    // Readers who prefer reduced motion see a comic strip at the same audio cues.
    const timecode=still?(id==='relay'?
      (time<3.6?.955+Math.max(0,Math.floor((time-.15)/1.12))*1.12:time<4.42?4.26:time<6.48?5.05:6.8):
      (time<1.72?.46:time<2.62?2.19:time<4.61?3.57:time<5.08?4.72:time<6.38?5.94:6.75)):time;
    if(id==='relay')frogReel(c,timecode,cast);else cleanReel(c,timecode,cast);
  }
  c.restore();
}
function awardStage(c,t){
  const stage=CHEER_ART.podium;
  const sh=stage.naturalHeight,sw=stage.naturalWidth;
  // The side pipes, star and both spotlight feet stay in frame.
  c.drawImage(stage,0,0,sw,sh*887/950,0,0,950,887);
  teaSprinkles(c,950,887,t*.49,true);
}
function popWords(c,text,x,y,size,fill,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);
  c.font='1000 '+size+'px '+TYPE;
  c.textBaseline='middle';c.textAlign='center';
  c.strokeStyle='#fff9e5';c.lineWidth=size*.28;c.strokeText(text,0,0);c.strokeText(text,0,size*.084);
  teaText(c,text,0,0,size,fill);
  c.restore();
}
function burstAt(c,x,y,size,age){
  if(age<0||age>.32)return;
  const p=age/.32;
  c.save();c.translate(x,y);c.rotate(p*.18);
  for(let i=0;i<11;i++){
    c.rotate(Math.PI*2/11);
    const r=size*(.8+i%3*.18);
    const a=r*(.29+p*.92),b=r*(1+p*.46);
    teaStroke(c,INK,14*(1-p),a,0,b,0);
    teaStroke(c,i%2?'#fffad2':'#ffdf36',8*(1-p),a,0,b,0);
  }
  c.restore();
}

// Two members of the cheering section go first. The actual winners close the line.
function frogColors(cast){
  const pair=[cast[1]||'berry',cast[0]||'milk'];
  return [...['mint','taro','milk','berry'].filter(s=>!pair.includes(s)).slice(0,2),...pair];
}
const relayBeats=[.24,1.36,2.48,3.60];
const treadX=i=>122+i*227,treadY=i=>351+i*141;
let stairsLayer;
function drawStairs(c){
  if(!stairsLayer){
    stairsLayer=document.createElement('canvas');stairsLayer.width=950;stairsLayer.height=887;
    const d=stairsLayer.getContext('2d');d.lineJoin='round';
    const paint=d.createLinearGradient(0,300,0,886);
    paint.addColorStop(0,'#217e94');paint.addColorStop(.51,'#165577');paint.addColorStop(1,'#102f56');
    for(let i=0;i<4;i++){
      const left=i*227-22,top=treadY(i),w=230;
      // Face, tile seams, lit porcelain sill and a repeating row of marquee bulbs.
      box(d,left,top,w,980-top,6,paint,INK,6);
      for(let y=top+84;y<894;y+=71)teaStroke(d,'#90edef49',3,left+4,y,left+w-4,y);
      for(let j=1;j<3;j++)teaStroke(d,'#95e4db40',2.5,left+w/3*j,top+35,left+w/3*j,890);
      box(d,left,top+20,w,20,2,'#08244987');
      box(d,left-5,top-11,w+14,39,8,'#96ddde',INK,6);
      box(d,left-5,top-11,w+14,22,8,'#fff6da',INK,4);
      for(let j=0;j<4;j++){
        const x=left+28+j*58;
        oval(d,x,top+57,11,11,'#fff494',INK,3);
        oval(d,x-2,top+54,5,5,'white');
      }
    }
    d.globalCompositeOperation='source-atop';
    d.fillStyle=d.createPattern(view.texture,'repeat');d.fillRect(0,300,950,587);
  }
  c.drawImage(stairsLayer,0,0);
}
function tumblingFrog(c,skin,x,y,height,angle,pose=7){
  // Rotate a seated pose around its centre of mass, never the soles.
  c.save();c.translate(x,y);c.rotate(angle);
  sprite(c,FROG,pose,0,height*.534,height/FROG_FRAMES[pose][3],-1,0,1,skin);
  c.restore();
}
function rollStep(c,i,age,skin){
  const x=treadX(i),floor=treadY(i),h=200+i*10;
  const laugh=.335+i*.062,toss=laugh+.155;
  if(age<laugh){
    const wobble=beatPulse(age,[.02],.133);
    const pose=age<-.02?0:age<.135?4:6;
    const height=h*(pose===4?.92:pose===6?1.036:1);
    shade(c,x,floor,88,13,.64);
    sprite(c,FROG,pose,x+17*wobble,floor+3-8*wobble,height/FROG_FRAMES[pose][3],-1,.073*wobble,1,skin);
    if(age>=0&&age<.25)teaYell(c,x+64,floor-h+46,65,1);
    return;
  }
  if(i===3||age>1.79)return;
  const t=beatProgress(age,toss,1.10),hit=age-1.10,fall=beatProgress(age,1.18,1.79);
  const radius=h*.427;
  // The arc falls one riser. Hold upside down briefly at contact,
  // bounce towards the camera and drop past the front of the next tread.
  const cx=x+(t*.83+t*t*.17)*123+fall*116;
  const cy=floor-radius+141*t*t-4*t*(1-t)*44+680*fall*fall-124*fall;
  const roll=.1+.12*beatPulse(age,[laugh+.05])+3.27*beatEase(t)+fall*4.78;
  if(hit<.12)shade(c,x+122*t,floor+(t>.71?141:0),92-t*9,15,.43);
  if(t>.16&&t<.94)cheerShakes(c,cx-90,cy-15,56,-1);
  tumblingFrog(c,skin,cx,cy,radius*2*(1+fall*.24),roll,t===0?5:7);
  if(hit<.01)teaText(c,'哈',cx+65,cy-radius-16,46+10*Math.cos(t*10),'#fff988',-.18);
  if(hit>=0)burstAt(c,x+175,floor+90,86,hit);
}
function frogReel(c,t,cast){
  const skins=frogColors(cast);
  awardStage(c,t);
  if(t>=6.49){
    // Smash cut back to four utterly straight faces.
    for(let i=0;i<4;i++){
      const x=141+223*i;
      shade(c,x,734,109,19,.58);
      sprite(c,FROG,0,x,731,.777,i<2?1:-1,0,1,skins[i]);
    }
    popWords(c,'没笑。',493,247,115,'#fffce5',-.033);
    return;
  }
  if(t<4.2){
    c.save();
    const exit=beatEase(beatProgress(t,3.96,4.2));
    c.translate(0,exit*560);
    drawStairs(c);
    c.restore();
    for(let i=3;i>=0;i--){
      if(i===3&&t>=3.94)continue;
      rollStep(c,i,t-relayBeats[i],skins[i]);
    }
    const i=relayBeats.reduce((idx,beat,n)=>t>=beat?n:idx,0);
    const u=t-relayBeats[i],laugh=.335+i*.062;
    if(t<3.98){
      if(u<-.005)popWords(c,'排排站！',555,195,83,'#fff37b',-.076);
      else if(u<laugh)popWords(c,'奶蛙！',551,193,92+beatPulse(u,[.06],.13)*19,'#fff782',-.09);
      else{
        for(let k=0;k<3;k++){
          const dt=u-laugh-.115*k;
          if(dt<0)continue;
          const size=77+24*k+18*beatPulse(dt,[.05]);
          popWords(c,'哈',414+k*143,217-29*k,size,k===1?'#ffc0d6':'#fff77a',-.21+.152*k);
        }
      }
    }
  }
  if(t<3.94)return;
  const jump=beatEase(beatProgress(t,3.94,4.28)),skin=skins[3];
  const x=803-328*jump,y=774-39*jump-232*4*jump*(1-jump);
  if(t<4.405){
    const height=230+210*jump;
    shade(c,x,735,160,23,.42);
    const pose=jump>=1?0:3;
    sprite(c,FROG,pose,x,y,height/FROG_FRAMES[pose][3],-1,-.17*(1-jump),1,skin);
    if(t>4.155)teaText(c,'……',475,185,87,'#fffef6');
    return;
  }
  const pulse=beatPulse(t,[4.52,4.82,5.06,5.224,5.41,5.57,5.75,5.93,6.12,6.32],.091);
  const out=beatProgress(t,5.37,6.49);
  const radius=214+14*pulse;
  const cx=475-278*out*out,cy=735-radius-36*pulse-423*out+1220*out*out;
  shade(c,475,728,227,27,.53*(1-out));
  for(let i=0;i<5;i++){
    const u=beatProgress(t,4.419+i*.109,4.63+i*.109);
    if(!u)continue;
    const a=i*.615-1.23;
    popWords(c,'哈',475+337*Math.sin(a),506-322*Math.cos(a),u*(72+pulse*19),i%2?'#fffbdc':'#ffea55',a*.57);
  }
  tumblingFrog(c,skin,cx,cy,radius*2,.11+.093*pulse-out*Math.PI*2.1,pulse>.4?7:5);
  if(!out){
    cheerShakes(c,253,567,63+pulse*22,-1);cheerShakes(c,702,567,69+pulse*22,1);
  }
}

function cleanScan(c,x,y,t,i){
  // The smile vanishes as the reticle locks onto its own team.
  const r=149-27*beatEase(beatProgress(t,2.72,3.17));
  c.save();c.translate(x,y);
  for(let k=0;k<4;k++){
    c.rotate(Math.PI/2);
    for(const [ink,weight] of [[INK,16],['#ff4777',8]])
      teaStroke(c,ink,weight,-r+57,-r,-r,-r,-r,-r+57);
  }
  const z=(t*1.23)%1;
  const yBar=r*(z*2-1);
  teaStroke(c,'#ff286ca8',8,-r+6,yBar,r-6,yBar);
  teaStroke(c,'#fffcab',2,-r+6,yBar,r-6,yBar);
  c.restore();
  c.save();c.translate(x,y-r-42);c.rotate(i?.058:-.058);
  box(c,-95,-31,190,61,13,'#b72456',INK,5);
  label(c,'污渍 0'+(i+1),0,1,39,'#fff7c7');
  c.restore();
}
function cleanReel(c,t,cast){
  awardStage(c,t);
  const vac=beatEase(beatProgress(t,2.41,2.875)),zoom=beatEase(beatProgress(t,3.52,4.56));
  const locked=t>=2.67,feet=729;
  const jerk=beatPulse(t,[1.775,2.015,2.244],.106);
  const pops=beatPulse(t,[4.59,5.087,6.544],.103);
  const rock=beatPulse(t,[.31,.448,.58,.70,1,1.172,1.33,1.459,1.65],.09);
  const size=vac*(.47+.58*zoom+.07*pops);
  const finish=beatEase(beatProgress(t,5.44,5.94)),escape=beatEase(beatProgress(t,6.18,6.58));
  const base=feet+61+finish*14-escape*70;
  if(t>=2.61&&t<5.13){
    c.save();c.globalAlpha=.065+.03*Math.sin((t-2.61)*6);
    c.fillStyle='#e53051';c.fillRect(0,0,950,887);c.restore();
  }
  if(t<1.74)popWords(c,t<.77?'我来！':'让我来！',475,204,99+rock*17,t<.77?'#ffef68':'#fff1c1',t<.77?-.09:.075);
  else if(t<2.595){
    const words=t<1.958?'我！':t<2.19?'我我！':'我我我！';
    popWords(c,words,479,208,114+jerk*25,'#ffed52',-.117+jerk*.13);
  }else if(t<4.59){
    popWords(c,'检测到 2 坨污渍',476,178,78,'#fff3ac',-.04);
  }else if(t<5.095)popWords(c,'还剩 1 坨！',479,195,99,'#ffe85b',.076);
  else if(t<6.376){
    popWords(c,'清扫完成！',471,216,105,'#fff36d',-.081);
    for(const k of [-2,-1,1,2])spark(c,475+178*k,360+29*Math.sin(k*5+t*7),33-k,'#fff48e',4,.26,5);
  }else popWords(c,'我被拖了？！',491,218,98+22*pops,'#ffeb63',-.08);
  for(let i=0;i<2;i++){
    const d=i?-1:1,skin=cast[i]||'blue',x=475-d*236;
    const bite=i?5.09:4.59;
    if(t<1.71){
      const myTurn=i?t>=.79:t>=.25&&t<.79;
      const hop=myTurn?Math.sin(Math.PI*beatProgress(t,i?.795:.24,i?1.69:.78)):0;
      const lift=hop*(51+rock*62);
      shade(c,x,feet,164-lift*.45,25,.5);
      sprite(c,OTTER,myTurn?1:0,x+hop*d*40,feet-lift,.948+hop*.12,-d,d*(myTurn?.125*rock-.104:0),1,skin);
      if(myTurn)cheerShakes(c,x-d*170,feet-177,47,-d);
    }else if(!locked){
      const scale=.922;
      // Both suction cups meet on the same centre line, then spring apart.
      const reach=beatEase(beatProgress(t,1.71,1.776));
      const anchor=475-d*(scale*248+(1-jerk)*55+(1-reach)*40);
      shade(c,anchor,feet,146,23,.5);
      sprite(c,OTTER,2,anchor,feet-jerk*19,scale,d,0,1,skin);
      if(jerk>.2)spark(c,475,feet-151,60+28*jerk,'#fff05b',8,-t,6);
    }else if(t<bite){
      const u=beatProgress(t,bite-.60,bite);
      const drag=u*u;
      const pull=zoom*Math.sin(53*t)*6;
      const px=x+d*(drag*229+pull-29*Math.sin(Math.PI*u));
      const py=feet+6-176*4*u*(1-u)+drag*23;
      const height=352*(1-.83*drag);
      shade(c,x,feet,152*(1-drag),23,.48);
      c.save();c.translate(px,py-height*.49);c.rotate(d*drag*5.06+pull*.007);
      sprite(c,OTTER,3,0,height*.49,height/375,-d,0,1,skin);
      c.restore();
      if(t<3.94)cleanScan(c,x-d*11,feet-233,t,i);
      if(t>3.82){
        for(let j=0;j<4;j++){
          const q=((t-3.82)*3+j*.25)%1;
          const tx=x+d*(39+155*q);
          teaStroke(c,'#fffbd0',9,tx,feet-145+36*j,tx+54*d,feet-131+36*j);
        }
      }
    }else if(t>6.28){
      // A pair of gobsmacked faces pops out from UNDER the scrubber.
      const slide=beatEase(beatProgress(t,6.28,6.53));
      const px=475-d*(230*slide+14*Math.sin(t*26));
      shade(c,px,feet+12,110,17,.46);
      c.save();c.translate(px,641+135*(1-slide)+pops*21);
      c.rotate(-d*(.84+Math.cos(t*37)*.073));
      sprite(c,OTTER,3,0,132,.745,d,0,1,skin);c.restore();
    }
  }
  if(vac){
    const machine=475+Math.sin(66*t)*zoom*4+Math.sin(21*t)*escape*15;
    shade(c,machine,815,236*size,40,.56);
    if(zoom>0&&t<5.32){
      c.save();c.translate(machine,base-72);
      c.scale(1,.26);c.rotate(t*16);
      for(let j=0;j<5;j++){
        c.rotate(Math.PI*.4);c.beginPath();c.arc(0,0,230*size,0,.893);
        c.lineWidth=31;c.strokeStyle='#fff9e5';c.stroke();
      }
      c.restore();
    }
    sprite(c,OTTER,4,machine,base+Math.abs(Math.sin(t*26))*6*escape,size,1,pops*.068);
    for(const beat of [4.59,5.09]){
      const dt=t-beat;
      if(dt<0||dt>.39)continue;
      burstAt(c,475,449,119,dt);
      popWords(c,'啵！',478,431-155*dt,71,'#ffea4c',-.15);
    }
    if(t>5.56&&t<6.37){
      c.save();c.translate(475,358);c.rotate(-.065);
      box(c,-113,-48,226,96,19,INK,'#fffce3',7);
      label(c,'2 / 2',0,4,65,'#8afadc');c.restore();
      for(const dx of [-1,1])spark(c,475+256*dx,base-142,35,'#ffffce',4,t*.72,4);
    }
    if(escape)for(const d of [-1,1])teaYell(c,475+escape*d*300,461,81,d);
  }
}
