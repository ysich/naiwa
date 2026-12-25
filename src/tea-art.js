// The two new cast members share a transparent atlas. Every change of expression
// is a different drawing. The regular player keeps the owner's original eight poses.
const TEA_FRAMES=[
  [31,5,404,503,.685],[537,4,389,504,.653],[1054,5,379,503,.657],
  [17,536,473,466,.561],[525,539,476,463,.544],[1050,549,396,453,.634]
];
const teaMotion=matchMedia('(prefers-reduced-motion: reduce)');
function teaCast(c,index,x,y,h,flip=1,tilt=0){
  const [sx,sy,sw,sh,pivot]=TEA_FRAMES[index],w=sw*h/sh;
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(flip,1);
  c.drawImage(TEA_ART.date,sx,sy,sw,sh,-w*pivot,-h,w,h);
  c.restore();
}
function teaStroke(c,color,line,...coords){
  c.beginPath();c.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
  c.strokeStyle=color;c.lineWidth=line;c.stroke();
}
function teaText(c,text,x,y,size,fill='#fffbde',angle=0){
  c.save();c.translate(x,y);c.rotate(angle);
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.font='1000 '+size+'px '+TYPE;
  c.lineWidth=size*.2;c.strokeStyle=INK;c.strokeText(text,0,size*.07);c.strokeText(text,0,0);
  c.fillStyle=fill;c.fillText(text,0,0);c.restore();
}
function teaFood(c,index,x,y,size,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/100,size/100);
  c.lineCap='round';c.lineJoin='round';
  const b=(x,y,w,h,r,color,n=4)=>box(c,x,y,w,h,r,color,INK,n);
  const o=(x,y,w,h,color,n=4)=>oval(c,x,y,w,h,color,n?INK:null,n);
  const line=(...points)=>teaStroke(c,INK,3,...points);
  if(index===0){
    o(0,28,45,12,'#fff9db');
    c.beginPath();c.moveTo(-37,21);c.lineTo(-26,-22);c.lineTo(25,-22);c.lineTo(37,21);c.bezierCurveTo(37,35,-37,35,-37,21);
    c.fillStyle='#fdec66';c.fill();c.strokeStyle=INK;c.lineWidth=4;c.stroke();
    o(0,-21,26,8,'#ff9753');o(-1,-30,10,10,'#fe6687');
    line(0,-38,3,-44,9,-46);
    teaStroke(c,'#fff',5,-22,2,-25,15);
    for(const [a,d] of [[10,-3],[20,13],[-7,11]]){o(a,d,7,6,'#79aa35',0);o(a+4,d-4,4,4,'#528f4b',0);}
  }else if(index===1){
    b(-28,-22,56,63,4,'#fff9e7');b(-17,-45,41,12,3,'#fff9de');
    c.beginPath();c.moveTo(-28,-20);c.lineTo(-17,-36);c.lineTo(23,-36);c.lineTo(28,-20);c.closePath();c.fillStyle='#7ce2cc';c.fill();c.lineWidth=4;c.stroke();
    line(14,-19,14,39);line(14,-20,23,-35);
    box(c,-26,20,38,18,1,'#79dce1');box(c,16,20,10,18,0,'#4eb6bf');
    o(-7,1,14,13,'#fd9dba',3);line(-12,-4,-2,5);line(-12,5,-2,-4);
  }else if(index===2){
    c.beginPath();c.moveTo(-41,21);c.quadraticCurveTo(-33,-9,-15,-31);c.quadraticCurveTo(0,-48,15,-30);c.quadraticCurveTo(33,-10,41,21);c.quadraticCurveTo(43,39,25,39);
    c.lineTo(-25,39);c.quadraticCurveTo(-43,39,-41,21);c.fillStyle='#fffef2';c.fill();c.strokeStyle=INK;c.lineWidth=5;c.stroke();
    b(-14,6,28,33,3,'#245e62');
    for(const [a,d] of [[10,-13],[17,-7],[-18,1],[-20,8]])o(a,d,5,4,'#a7b45a',0);
    line(-7,-23,-9,-19);line(25,16,27,22);
  }else{
    b(-40,-19,80,12,6,'#ff646a');
    c.beginPath();c.moveTo(-34,-6);c.lineTo(34,-6);c.lineTo(26,38);c.lineTo(-25,38);c.closePath();
    c.fillStyle='#ffad58';c.fill();c.lineWidth=4;c.strokeStyle=INK;c.stroke();
    for(const x of [-20,-8,4,16]){
      c.beginPath();c.moveTo(x,-15);c.bezierCurveTo(x+9,-34,x+4,-39,x+9,-42);
      c.strokeStyle=INK;c.lineWidth=8;c.stroke();c.strokeStyle='#f3db4f';c.lineWidth=3;c.stroke();
    }
    o(0,15,16,15,'#fff1b6',3);line(-6,9,5,20);line(-6,20,5,9);
  }
  c.restore();
}
function teaEye(c,phase){
  c.clearRect(0,0,124,124);c.save();c.translate(62,62);c.lineWidth=7;c.lineCap='round';c.strokeStyle=INK;
  if(phase==='away'){
    c.beginPath();c.arc(0,-14,43,.43,Math.PI-.43);c.stroke();
    for(const i of [-1,0,1])teaStroke(c,INK,6,i*24,26-i*i*8,i*31,41-i*i*9);
    spark(c,26,-28,20,'#fff78c',4,.15,4);
  }else if(phase==='warn'){
    spark(c,0,0,55,'#ff886c',9,.07,5);
    box(c,-6,-28,12,36,7,INK);oval(c,0,22,7,7,INK);
  }else{
    c.beginPath();c.moveTo(-53,1);c.bezierCurveTo(-19,-45,19,-45,53,1);c.bezierCurveTo(19,45,-19,45,-53,1);c.fillStyle='#fffef5';c.fill();c.stroke();
    oval(c,0,0,24,25,'#9cda54',INK,5);oval(c,0,0,13,15,INK);oval(c,6,-7,6,6,'white');
  }
  c.restore();
}
function teaBubble(c,text,x,y,size,fill='#fffbe3',angle=0,tail=0){
  c.save();c.translate(x,y);c.rotate(angle);c.font='950 '+size+'px '+TYPE;
  const w=c.measureText(text).width+size*1.21,h=size*1.82,r=size*.69,d=size*.105;
  c.lineCap='round';c.lineJoin='round';
  box(c,-w/2,h*-.5+d,w,h,r,INK,INK,d);
  box(c,-w/2,-h*.5,w,h,r,fill,INK,d);
  const a=tail*w;
  c.beginPath();c.moveTo(a-size*.45,h*.5-d);c.lineTo(a+size*.2,h*.5+size*.45);c.lineTo(a+size*.33,h*.5-d);
  c.fillStyle=fill;c.fill();c.strokeStyle=INK;c.lineWidth=d;c.stroke();
  label(c,text,0,size*.02,size);c.restore();
}
function teaShadow(c,x,y,w){
  oval(c,x,y,w,w*.155,'#54346740');
  oval(c,x,y,w*.77,w*.105,'#41346155');
  for(let i=-5;i<=5;i++)oval(c,x+w*i*.14,y,w*.013,w*.012,'#14345141');
}
function teaYell(c,x,y,s,flip=1){
  c.save();c.translate(x,y);c.scale(flip,1);
  for(const k of [-1,0,1]){
    c.save();c.rotate(k*.48-.79);
    box(c,s*.32,-s*.095,s*(k?.49:.69),.18*s,s*.05,'#ffe049',INK,s*.065);
    c.restore();
  }
  c.restore();
}
function teaSweat(c,x,y,size,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size/30,size/30);
  c.beginPath();c.moveTo(0,-21);c.bezierCurveTo(3,-10,19,3,10,13);c.bezierCurveTo(3,21,-11,18,-12,8);c.bezierCurveTo(-13,0,-3,-13,0,-21);
  c.fillStyle='#68daff';c.fill();c.lineWidth=3.3;c.strokeStyle=INK;c.stroke();
  oval(c,4,7,2.7,4,'white');c.restore();
}
function teaLove(c,x,y,size,angle){graphic(c,'heart',x,y,size,angle);}
function teaSky(c,w,h,t){
  const img=TEA_ART.lake;
  const mix=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const imageW=img.naturalWidth*mix,imageH=img.naturalHeight*mix;
  c.drawImage(img,(w-imageW)*.5,(h-imageH)*.47,imageW,imageH);
  for(let i=0;i<10;i++){
    const a=.5+.5*Math.sin(t*2+i*7.15);
    c.save();c.globalAlpha=.4+a*.56;
    spark(c,((i*.357+.1)%1)*w,(.09+(i*.092%1)*.3)*h,(.003+.006*a)*w,'#fffad1',4,.05,0);
    c.restore();
  }
}
// Curved comic jets, droplets with independent arcs, and a coconut-sized splat.
function teaSplash(c,x,y,s,age,col){
  const t=dateClamp(age,0,1);
  if(t<=0)return;
  const reach=Math.min(1,t*3.7);
  const z=1-Math.pow(1-reach,3);
  c.save();c.translate(x,y);c.scale(s,s);
  c.globalAlpha=Math.min(1,(1-t)*4);c.lineJoin='round';c.lineCap='round';
  const fat=.8+.14*Math.sin(t*19);
  c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(-.32*z,.08,-.71*z,.44*fat,-1.32*z,.23*fat);
  c.bezierCurveTo(-1.58*z,.13,-1.52*z,.34,-1.3*z,.375);
  c.bezierCurveTo(-1.46*z,.43,-1.24*z,.54,-1.03*z,.46);
  c.bezierCurveTo(-1.08*z,.6,-.67*z,.48,-.46*z,.39);
  c.bezierCurveTo(-.22*z,.31,-.14*z,.12,0,.06);c.closePath();
  c.fillStyle=col;c.fill();c.strokeStyle=INK;c.lineWidth=.014;c.stroke();
  c.beginPath();c.moveTo(-.16*z,.105);c.quadraticCurveTo(-.47*z,.38,-1.06*z,.337);c.lineWidth=.031;c.strokeStyle='#fff9cb';c.stroke();
  for(let k=0;k<19;k++){
    const q=t*(.71+(k%7)*.12),x=-q*(1.3+(k%5)*.35),y=q*(-.6-(k%6)*.34)+q*q*3.15;
    if(y>.55)continue;
    c.save();c.translate(x,y);c.rotate(Math.atan2(y,x));
    oval(c,0,0,.036+(k%3)*.008,.023,col,INK,.009);
    oval(c,-.008,-.008,.012,.006,'#fff9c8');c.restore();
  }
  c.restore();
}
function teaBreath(c,x,y,s,t){
  c.save();c.translate(x,y);c.rotate(t*3.4);
  for(let j=0;j<2;j++){
    c.rotate(Math.PI);c.beginPath();c.arc(0,0,s,.1,2.41);c.strokeStyle=INK;c.lineWidth=s*.18;c.stroke();
    c.strokeStyle='#76ffcb';c.lineWidth=s*.09;c.stroke();
    arrow(c,Math.cos(2.42)*s,Math.sin(2.42)*s,s*.35,2.42+Math.PI/2,'#7effcf',INK);
  }
  c.restore();
}
function teaSprinkles(c,w,h,t,confetti){
  const n=confetti?58:12;
  for(let i=0;i<n;i++){
    const p=(i*.37+t*(confetti?.38:.098)*(1+i%5*.12))%1;
    const x=w*((i*.0978+.04)%1+Math.sin(i+p*8)*.027),y=p*h;
    c.save();c.globalAlpha=confetti?.99:.78;c.translate(x,y);c.rotate(p*7+i);
    if(confetti){
      if(i%7===0)teaLove(c,0,0,w*.027,.2);
      else box(c,-w*.005,-h*.014,w*.01,h*.028,1,['#ffe04c','#ff638f','#8affee','#fff6d1'][i%4],INK,1.7);
    }else oval(c,0,0,w*.009,w*.004,'#ffafc6','#f477a9',1.5);
    c.restore();
  }
}

// The live stage, title poster and photo share the same camera and cast.
// A narrower screen staggers the characters in depth instead of shrinking them.
function teaPicture(c,w,h,{kind='intro',g=null,t=0,skin='milk',age=0,ending=''}={}){
  const poster=kind==='poster',card=kind==='card',playing=kind==='play';
  const outcome=ending||g?.ended||'',won=outcome==='win',bad=outcome==='spray',heard=outcome==='caught';
  const motion=teaMotion.matches?0:1;
  const seconds=t*motion;
  const narrow=dateClamp((h/w-.55)*2.85,0,1);
  const big=Math.min(h,w*.81),scale=Math.min(w/1150,h/490);
  const styleSize=Math.min(h*.078,w*(.034+narrow*.015));
  c.save();c.lineCap='round';c.lineJoin='round';
  teaSky(c,w,h,seconds);
  if(!playing&&!poster)teaSprinkles(c,w,h,seconds*.75,false);
  const flat=dateClamp((w/h-2.05)*.85,0,1);
  let yF=h*(poster?.791:.873-.045*narrow),yL=h*(poster?.766:.831-.198*narrow),yR=h*(poster?.79:.84-.111*narrow);
  const floor=yF,heroX=w*(poster?.478:.477-.031*narrow);
  const xL=w*(.172+.019*narrow),xR=w*(.766+.016*narrow);
  const sizeF=Math.min(w*(.43+.09*narrow),big*(poster?.62:.57+narrow*.07));
  const sizeL=Math.min(w*.319,big*(poster?.526:.456));
  const sizeR=poster?big*.701:Math.min(w*.509,big*(.589+narrow*.049),h*(.601-.117*narrow-.056*flat-(card?.049:0)));
  const j=g?.frame??0;
  const over=!!outcome;
  const ageBite=(j-(g?.biteAt??-600))/60;
  const justAte=!over&&g&&ageBite<.32;
  const disc=over?won?0:1:g?dateClamp((g.pressure-36)/55,0,1):.51;
  const startle=g&&!over&&j-g.caughtAt<38;
  const flight=playing&&!over&&g?g.flight:-1;
  const toss=poster||flight>=0&&flight<.72;
  const wrong=over&&!won;
  const whiff=!!g&&!g.looking&&!over;
  const alert=!!g&&g.phase==='warn'&&!over;
  const chew=!!g?.digesting;
  const recentLaunch=bad?age:!over&&g?(j-g.blastAt)/60:5;
  const launched=recentLaunch<1.05;
  const f=dateClamp(recentLaunch/.92,0,1),kick=Math.sin(Math.PI*f);
  const bop=Math.sin(seconds*2.5)*.011*motion;
  // When he hits the ceiling the kick follows an arc and his shadow stays on the tiles.
  let xF=heroX+(launched?sizeF*(.145-.106*narrow)*kick*motion:0);
  if(g&&!over&&g.pressure>76&&!launched)xF+=Math.sin(seconds*41)*.008*sizeF;
  const shock=bad||heard||startle;
  const sneakEnd=playing&&!over&&g&&j-g.blastAt<110;
  const scary=bad||sneakEnd||won||heard;
  const chef=scary?5:toss?4:3;
  const lift=Math.max(0,Math.sin(Math.PI*dateClamp((flight+.15)*1.7,0,1)))*motion;
  const petalTurn=whiff?1:-1;
  const swivel=playing&&!over&&g?Math.max(0,1-(j-g.phaseStart)/21):0;
  const turnHop=swivel&&g.phase!=='warn'&&g.frame>18?Math.sin(Math.PI*swivel)*motion:0;
  const skinData=validSkin(skin,FROG)?SKINS[skin]:SKINS.milk;
  const tint=skinData.ink;
  const stageShake=launched?Math.sin(f*55)*Math.max(0,1-f*3)*h*.01*motion:0;
  c.translate(stageShake,0);
  teaShadow(c,xL,yL,sizeL*.413);
  teaShadow(c,xR,yR,sizeR*.31);
  teaShadow(c,xF,floor,sizeF*(.343-kick*.082));
  yL-=sizeL*(bop+lift*.08);
  yR-=sizeR*(.014+bop*.81+.087*turnHop);
  yF-=sizeF*(.006-bop*.6+(justAte?.056*Math.sin(Math.PI*ageBite/.32)*motion:0)+kick*.198*motion);
  if(over&&won)yF-=sizeF*.034*(1+Math.cos(seconds*6))*motion;
  if(wrong&&recentLaunch>1)yF+=sizeF*.015;
  teaCast(c,chef,xL,yL,sizeL,1,(toss?.049:-.04)-.086*lift);
  teaCast(c,shock?2:whiff?1:0,xR,yR,sizeR,petalTurn,whiff?.043+bop:won?-.086:-.023+bop);
  if(won||poster||!g&&!over){
    for(let n=0;n<(won?4:2);n++){
      const r=(n*.49+.06+seconds*.23)%1;
      teaLove(c,w*(.594+(n%2?.049:-.018)+.02*Math.sin(r*4.7+n)),h*(.375+narrow*.023)-big*.2*r,sizeF*(n%2?.1:.16),n%2?.21:-.18);
    }
  }
  if(g&&g.escapes&&!bad&&j-g.blastAt<137||bad&&recentLaunch>.4){
    oval(c,heroX-sizeF*.54,floor-sizeF*.016,sizeF*.453,sizeF*.066,tint,INK,3*scale);
    oval(c,heroX-sizeF*.356,floor-sizeF*.025,sizeF*.14,sizeF*.017,'#fff6b5');
    for(let a=0;a<4;a++)oval(c,heroX-sizeF*(.29+a*.24),floor+sizeF*(a%2?.046:-.079),sizeF*.036,sizeF*.014,tint,INK,2*scale);
  }
  if(launched)teaSplash(c,xF-sizeF*.135,yF-sizeF*.226,sizeF,f,tint);
  if(bad&&recentLaunch>=.19&&recentLaunch<1||sneakEnd&&recentLaunch>.22){
    for(let n=0;n<6;n++){
      const ax=xL+sizeL*(.12+Math.cos(n*6)*.2),ay=yL-sizeL*(.07+.056*n);
      oval(c,ax,ay,sizeL*.052,sizeL*.063,tint,INK,2*scale);
    }
  }
  let pose=0,dir=1,tilt=-.014+bop;
  if(launched){pose=5;tilt=kick*.119;dir=1;}
  else if(won){pose=3;tilt=-.11;}
  else if(wrong){pose=bad?7:4;tilt=.08;}
  else if(justAte||flight>.78){pose=6;dir=-1;tilt=-.089;}
  else if(chew||disc>.84){pose=4;tilt=.035*Math.sin(seconds*14);}
  else if(startle||poster){pose=6;tilt=.04;}
  const height=sizeF*(launched?.875:[4,7].includes(pose)?.918:1);
  sprite(c,FROG,pose,xF,yF,height/FROG_FRAMES[pose][3],dir,tilt,1,skinData===SKINS[skin]?skin:'milk');
  const stomachX=xF+sizeF*.046,stomachY=yF-height*.39;
  if(chew&&!launched){
    teaBreath(c,stomachX,stomachY,sizeF*.154,seconds);
    for(let n=0;n<4;n++){
      const r=(seconds*1.5+.25*n)%1;
      const a=xF-sizeF*(.29+Math.sin(n+r*3)*.061),b=yF-sizeF*(.32+.41*r);
      const sz=sizeF*(.018+.021*(1-r));
      oval(c,a,b,sz,sz,'#67dfef',INK,2.4*scale);oval(c,a-sz*.2,b-sz*.25,sz*.26,sz*.26,'#fffcea');
    }
  }else if((poster||disc>.16)&&!won&&!launched){
    teaSweat(c,xF-sizeF*.205,yF-height*.805,sizeF*.082,-.48);
    if(poster||disc>.5)teaSweat(c,xF-sizeF*.302,yF-height*.722,sizeF*.059,-.56);
    if(disc>.73&&!over)teaSweat(c,xF+sizeF*.297,yF-height*.76,sizeF*.069,.83);
  }
  if(alert||shock){
    teaYell(c,xR-sizeR*.245,yR-sizeR*.738,sizeR*.13,-1);
  }else if(g&&!whiff&&!over&&!launched){
    const eyeX=xR-sizeR*.094,eyeY=yR-sizeR*.741,endX=xF+sizeF*.186,endY=yF-sizeF*.86;
    c.save();c.globalAlpha=.63;c.setLineDash([scale*9,scale*11]);c.lineDashOffset=-seconds*44;
    teaStroke(c,'#c63467',4.5*scale,eyeX-sizeR*.084,eyeY,endX+sizeF*.07,endY);
    c.restore();
    if(!justAte)teaLove(c,(eyeX+endX)*.5,(eyeY+endY)*.5,sizeF*.114,.17);
  }
  if(poster||flight>=0&&flight<1){
    const u=poster?.43:dateClamp(flight,0,1);
    const px=xL+sizeL*.369,py=yL+sizeL*.018-sizeL*.48;
    const destX=xF-sizeF*.154,destY=yF-height*.792;
    const coords=q=>[px+(destX-px)*q,py+(destY-py)*q-(poster?.88:narrow>.7?1.12:1.01)*sizeF*q*(1-q)];
    const [fx,fy]=coords(u);
    c.save();c.globalAlpha=.88;
    for(let v=1;v<5;v++){
      const [ax,ay]=coords(u-v*.048);oval(c,ax,ay,(5-v)*2.5*scale,(5-v)*2.5*scale,'#fff5c2',INK,1.1*scale);
    }
    c.restore();
    teaFood(c,g?.menu??0,fx,fy,sizeF*(poster?.242:.21)*(u>.85?Math.max(.32,1-(u-.85)*5):1),u*3-.7);
  }
  if(playing&&g&&!over&&ageBite<.73&&!launched){
    teaText(c,'+'+(g.lastLoad??DATE_FOOD[g.lastFood].load),xF-sizeF*.29,yF-height*(.71+.23*ageBite),sizeF*.137,'#ff98a8',-.16);
  }
  if(poster){
    teaYell(c,xF-sizeF*.17,yF-sizeF*.88,sizeF*.186,-1);
    teaText(c,'过期！',w*.157,h*(.191+narrow*.17),h*(.083-narrow*.013),'#ffdf61',-.105);
    spark(c,w*.911,h*.285,w*.031,'#fff260',4,.21,5);
    spark(c,w*.873,h*.164,w*.016,'#ffe576',4,.18,4);
  }else if(!playing||over&&age>.72){
    const left=won?'下次还来？':wrong?'我先溜了！':'过期的，来一口？';
    const right=won?'明天还约吗？':bad?'刚才那是…？':heard?'你肚子在说话？':'今天月色真好。';
    const level=Math.max(styleSize*1.39,h*(card?.1:.107+narrow*.02));
    const large=kind==='card'?sizeF*.092:styleSize*.91;
    teaBubble(c,left,w*.231,level+big*.039,large,'#fff9d9',-.044,-.11);
    teaBubble(c,right,w*.771,level,large,'#ffd9e5',.035,-.055);
    if(!over)teaYell(c,xF-sizeF*.173,yF-sizeF*.885,sizeF*.13,-1);
  }
  if(launched&&f<.93&&f>.066){
    teaText(c,'噗——！',w*.312,h*(.264+.057*narrow),sizeF*.188,'#fff669',-.175);
  }
  if(won)teaSprinkles(c,w,h,seconds,true);
  c.restore();
}
let lastTeaSkin='';
function paintDatePoster(){
  if(!TEA_ART.lake?.naturalWidth||!TEA_ART.date?.naturalWidth||lastTeaSkin===profile.wearing.frog)return;
  lastTeaSkin=profile.wearing.frog;
  const c=byId('tea-poster');
  teaPicture(c.getContext('2d'),c.width,c.height,{kind:'poster',skin:lastTeaSkin});
}
function isTeaPhoto(r){
  return r&&r.dateCard===1&&['win','caught','spray'].includes(r.reason)&&typeof r.skin==='string'&&validSkin(r.skin,FROG)&&
    [r.tenths,r.eaten,r.stars,r.near,r.escaped].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000)&&r.stars<=3;
}
function drawTeaPhoto(canvas,r){
  const c=canvas.getContext('2d'),won=r.reason==='win';
  const title=r.duel===true?(won?'奶蛙赢了！':'小浣熊赢了！'):won?'约会成功！':r.reason==='spray'?'当场社死！':'肚子出卖了我！';
  c.fillStyle='#ffbbce';c.fillRect(0,0,1080,1280);
  for(let y=0;y<1280;y+=13)for(let x=0;x<1080;x+=13)oval(c,x,y,2,2,'#5b1d501d');
  box(c,37,38,1006,1206,33,'#fff8de',INK,9);
  label(c,'我刚拖的！',79,103,55,INK,'left');
  box(c,695,66,304,68,28,'#ffdb5b',INK,4);
  label(c,'女神，别回头！',851,102,36);
  c.save();c.translate(71,168);
  c.beginPath();c.roundRect(0,0,938,650,17);c.clip();
  teaPicture(c,938,650,{kind:'card',ending:r.reason,skin:r.skin,age:r.reason==='spray'?.43:2,t:.78});
  c.restore();
  box(c,71,168,938,650,17,null,INK,7);
  teaText(c,title,540,814,74,won?'#ffe14d':'#ffb1c2',-.051);
  label(c,(r.duel===true?'双人约会':r.endless?'无尽加餐':'心动约会')+'   ·   '+(r.tenths/10).toFixed(1)+' 秒',540,934,47);
  for(let i=0;i<3;i++){
    const x=100+i*297;
    box(c,x,994,276,135,18,['#ffdfa2','#a8eed9','#ffd7eb'][i],INK,4);
    label(c,['吃下点心','完美收手','偷偷喷射'][i],x+138,1033,30);
    label(c,([r.eaten,r.near,r.escaped][i])+(i?' 次':' 份'),x+138,1084,43);
  }
  label(c,'月光露台  /  深夜保洁社',97,1180,29,INK,'left');
  if(won)for(let i=0;i<3;i++)spark(c,800+i*67,1180,29,i<r.stars?'#ffda46':'#dddad3',5,0,4);
  else label(c,'明天再约！',984,1182,35,INK,'right');
  return canvas;
}
