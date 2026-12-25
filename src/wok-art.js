// A live, jointed cook with a pivoting pan, utensil, springing ingredients and a gas flame.
// Coordinates are in the stove plane. Only the camera changes on portrait displays.
const wokPath=(c,path,fill,stroke=INK,size=5)=>{
  const p=new Path2D(path);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=size;c.stroke(p);}
};
function wokGrad(c,x,y,x2,y2,...colors){
  const g=c.createLinearGradient(x,y,x2,y2);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function wokPiece(c,kind,x,y,s,theta=0){
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(theta);
  if(kind==='rings'){
    wokPath(c,'M-31 -5 Q-35 -23 -13 -26 Q12 -32 26 -17 C35 -8 34 15 22 23 Q-1 35 -25 19 Q-34 11 -31 -5Z',
      wokGrad(c,0,-4,0,29,'#ec7336','#bf3f24','#69172b'),INK,4);
    oval(c,0,-7,31.5,21,'#e96529','#76272b',3);
    oval(c,0,-6,17,11,'#7e1e21','#60192a',3);
    wokPath(c,'M-16 -22Q-2 -28 11 -23M20 -19Q30 -11 23 -4',null,'#ffda67',5);
    teaStroke(c,'#fff7c9',3,-19,-19,-23,-16);
    teaStroke(c,'#ff9c3b',4,-18,16,-15,21);
  }else if(kind==='greens'){
    wokPath(c,'M-5 32 Q-8 12 -19 8 C-39 6 -36 -17 -25 -18 C-20 -42 3 -37 9 -27 C24 -35 38 -19 29 -7 Q34 7 12 13 L10 32Z',
      wokGrad(c,0,-27,0,27,'#1caa54','#67c633','#d8f475'),INK,4);
    wokPath(c,'M-6 -18 Q3 -8 4 27 M20 -12L4 9 M-20 -8L2 9',null,'#197e4a',3.5);
    wokPath(c,'M-3 1 Q3 8 2 34 L10 37 Q11 17 6 8Z','#fcfbc8','#5b9f34',2.5);
    wokPath(c,'M-16 -15 Q-17 -24 -7 -25',null,'#c4ff73',4);
  }else if(kind==='rice'){
    for(const [a,b,t] of [[-14,6,.5],[.5,7,-.2],[14,4,1],[-8,-10,.05],[7,-10,-.65]]){
      c.save();c.translate(a,b);c.rotate(t);
      oval(c,0,0,11,14,b<-2?'#fff1b7':'#ffc342',INK,3);
      oval(c,1,-4,4,6,'#fffde0');c.restore();
    }
    box(c,-7,-7,17,15,3,'#fca628',INK,2.5);
  }else if(kind==='onion'){
    box(c,-10,-16,20,32,5,'#72cc54',INK,3);
    oval(c,0,-11,10,6,'#e1ff94',INK,3);oval(c,0,-11,4,2.7,'#21894b');
  }else{
    wokPath(c,'M-21 11 Q2 13 7 -13 C14 -26 31 -5 17 8 Q-1 23 -21 11Z','#ff5744',INK,3.7);
    teaStroke(c,'#fdf1ab',3,11,0,7,6,2,9);
    wokPath(c,'M6 -13 Q11 -24 20 -18 L26 -24 L25 -12 L29 -5 Z','#86ce4a',INK,3);
  }
  c.restore();
}
function wokPlate(c,kind,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  oval(c,2,47,92,17,'#18305029');
  wokPath(c,'M-109 -3 Q-96 67 0 59 Q94 65 109 -3Z','#9ddfeb',INK,6);
  oval(c,0,-3,109,45,'#fffcde',INK,5);
  oval(c,0,-3,94,34,'#d3f6ee','#246082',4);
  if(kind==='rice')oval(c,0,-16,68,44,'#ffd450',INK,4);
  for(const [j,[cx,cy,r]] of [[-49,-17,-.33],[46,-15,.76],[-9,-40,-.1],[-11,-7,.6],[33,4,-.63],[-45,4,.4]].entries()){
    wokPiece(c,kind,cx,cy,(kind==='rice'?1.01:.94)*(j<2?.94:1),r);
  }
  for(let j=0;j<7;j++)wokPiece(c,j%3?'onion':'chili',60*Math.sin(j*2.3+.47),Math.cos(j*3.3)*17-19,.49,1.3*j);
  spark(c,85,-43,16,'#fff46a',4,.1,3);spark(c,-84,-31,11,'#fffef7',4,.1,3);c.restore();
}
let grainMat=null;
function wokTexture(c,w,h){
  if(!grainMat){
    const patch=document.createElement('canvas');patch.width=patch.height=96;
    const b=patch.getContext('2d'),rand=dateDice(1267);
    for(let n=0;n<2290;n++){
      b.fillStyle=rand()<.54?'#113a68':'#fffefd';
      b.fillRect(rand()*96,rand()*96,rand()*1.6+.4,1.25);
    }
    grainMat=c.createPattern(patch,'repeat');
  }
  c.save();c.fillStyle=grainMat;c.globalAlpha=.083;c.fillRect(0,0,w,h);c.restore();
}
function wokRoom(c,w,h,work){
  c.fillStyle=wokGrad(c,0,0,0,h,'#89e2cd','#bff6de','#68c9b7');c.fillRect(0,0,w,h);
  c.save();c.globalAlpha=.62;
  for(let x=-20;x<w;x+=83)teaStroke(c,'#fbffd8',4,x,0,x,work);
  for(let y=work-47;y>0;y-=83)teaStroke(c,'#fbffd8',4,0,y,w,y);
  c.restore();
  // Hood, condiment bottles, shelves and hanging brass utensils.
  const shelf=work-214;
  if(shelf>185){
    box(c,-18,shelf,202,17,6,'#ffbb68',INK,4);
    for(let j=0;j<3;j++){
      const x=11+j*55;
      box(c,x+11,shelf-89,20,41,5,'#f1c599',INK,4);
      box(c,x+6,shelf-94,30,12,4,j===1?'#f85b41':'#e69a38',INK,3);
      box(c,x,shelf-70,42,70,11,['#d76839','#f7b941','#984427'][j],INK,4);
      box(c,x+2,shelf-47,38,26,5,'#fff8cf',INK,2);
      oval(c,x+21,shelf-33,8,8,'#ff714a');
    }
  }
  const rail=Math.max(22,work-443);
  box(c,w-178,rail,205,14,6,'#ffa653',INK,4);
  for(let i=0;i<3;i++){
    const x=w-25-59*i,y=rail+115+(i%2)*26;
    teaStroke(c,INK,12,x,y,x,rail+9);teaStroke(c,'#fbaf5a',5,x,y,x,rail+9);
    oval(c,x,y,24,29,'#ec853a',INK,5);oval(c,x-3,y-4,14,17,'#ffc560');
    teaStroke(c,'#fff5be',5,x-10,y-7,x-7,y-12);
  }
  if(rail>82){
    wokPath(c,'M-12 -9 H'+(w*.7)+' L'+(w*.77)+' '+(rail-27)+' H-12Z','#479697',INK,6);
    box(c,-8,rail-46,w*.78,28,10,'#e4eded',INK,5);
    for(let i=0;i<9;i++)teaStroke(c,'#316d81',12,w*.23+i*37,rail-73,w*.23+i*37+20,rail-111);
    if(rail>290){
      c.save();c.translate(w*.365,rail-183);c.rotate(-.048);
      box(c,-179,-40,358,86,10,'#e94f37',INK,6);
      label(c,'没空忧伤。',9,0,53,'#fff9de');c.restore();
    }
  }
  box(c,-11,work,w+25,h-work+12,5,'#ffda92',INK,7);
  for(let i=0;i<10;i++)teaStroke(c,'#d7894a85',2,0,work+i*17+11,w,work+i*17+6);
}
function wokArm(c,ax,ay,hx,hy,bend){
  const mx=(ax+hx)*.5+bend,my=(ay+hy)*.5+47;
  const path='M'+ax+' '+ay+' Q'+mx+' '+my+' '+hx+' '+hy;
  wokPath(c,path,null,INK,67);wokPath(c,path,null,wokGrad(c,hx,hy,ax,ay,'#bc7521','#ffce30','#ffe361'),55);
}
function wokHand(c,x,y,t){
  c.save();c.translate(x,y);c.rotate(t);
  oval(c,0,0,32,31,'#a5661e',INK,5);
  for(let j=0;j<3;j++)wokPath(c,'M-23 '+(-19+j*15)+' Q-7 '+(-17+j*15)+' -4 '+(-8+j*15),null,INK,4);
  c.restore();
}
function wokChef(c,x,y,t,up){
  // Bellied body, two green eyes, and an entirely unchanged poker face.
  c.save();c.translate(x,y);
  wokPath(c,'M-205 436 Q-244 339 -160 229 C-120 173 -90 158 -86 92 Q-80 -4 2 1 C102 0 92 91 109 148 C118 185 182 220 198 257 C267 407 146 475 8 480 Q-134 488 -205 436Z',wokGrad(c,-117,48,98,439,'#ffe766','#ffda30','#ffa624'),INK,8);
  oval(c,-20,332,145,129,'#fff0c7');
  wokPath(c,'M-78 91 Q-71 11 6 12 Q38 13 57 39',null,'#fffac4',8);
  const blink=t%5.69<.114;
  for(const dx of [-47,43]){
    const ey=dx<0?78:83;
    if(blink){teaStroke(c,INK,5,dx-15,ey,dx+14,ey-1);continue;}
    oval(c,dx,ey,20,21,'#98cb42','#397538',3.8);
    oval(c,dx-3,ey+1,12.2,13.4,'#102335');
    oval(c,dx-9,ey-5,3.8,3.8,'#fffde6');
  }
  teaStroke(c,INK,5.6,-27,116,17,120);
  if(up>.05)teaYell(c,101,42,46,1);c.restore();
}
function wokFlame(c,cx,base,heat,t,front){
  for(let j=0;j<12;j++){
    const x=cx+(j-5.5)*33;
    const depth=Math.sin(t*16+j*4.8);
    const v=Math.min(1,Math.abs(j-5.5)/5);
    const a=(front?19:45)+heat*(front?52:167)*(v*.52+.48)+depth*(8+heat*24);
    c.save();c.translate(x,base);c.scale(1,a/100);
    wokPath(c,'M-26 3 Q-42 -25 -13 -68 Q0 -75 2 -104 C30 -75 24 -57 35 -47 Q46 3 14 10Z',heat>.14?'#ff6736':'#2c9ee5',heat>.14?'#dc4d29':'#1761ab',3);
    wokPath(c,'M-22 6 Q-12 -16 -6 -31 L2 -61 Q11 -31 21 -18 L19 7Z',heat>.14?'#ffdc39':'#92f4fe',null);
    c.restore();
  }
}
function renderWok(){
  const canvas=kt('wok'),cw=canvas.clientWidth,ch=canvas.clientHeight,g=wok.g;
  if(!g||!cw||!ch)return;
  const dpr=Math.min(2,window.devicePixelRatio||1,2048/Math.max(cw,ch));
  const pw=Math.round(cw*dpr),ph=Math.round(ch*dpr);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  const c=canvas.getContext('2d');
  const ratio=pw/ph,w=clamp(563*ratio,888,1780),h=w/ratio;
  c.setTransform(pw/w,0,0,ph/h,0,0);c.lineCap=c.lineJoin='round';
  const result=wok.phase==='result',t=g.time;
  const narrow=clamp((h/w-.53)*2.8,0,1);
  const work=h-104-narrow*58;
  const motion=teaMotion.matches?.23:1;
  const u=clamp(g.age/.46,0,1),arc=4*u*(1-u)*motion;
  const flame=result?0:g.fire?g.heat/100:Math.max(.06,arc*.84);
  const force=flame*motion;
  const cx=w*.5-134+20*narrow,cy=work-51;
  const px=cx+arc*27,py=cy+arc*8+force*4;
  const tilt=-.069+arc*.28+(g.fire?Math.sin(17*t)*.024*motion:0);
  const hX=px+Math.cos(tilt)*337+Math.sin(tilt)*76;
  const hY=py+Math.sin(tilt)*337-Math.cos(tilt)*76;
  const x=w*.5+244-15*narrow,y=work-401+Math.cos(t*3)*3*motion-arc*15;
  // The ring of fire flares as the pan leaves the burner.
  const lx=x-222-arc*15,ly=y+194-arc*58+Math.sin(6*t)*9*motion;
  wokRoom(c,w,h,work);
  // Over the shoulder and dimples of the utensil.
  wokArm(c,x-78,y+256,lx,ly,-33);
  c.save();c.translate(lx,ly);c.rotate(-.62+arc*.52+Math.sin(4*t)*.12*motion);
  box(c,-12,-135,24,190,11,'#c4d9e7',INK,6);
  teaStroke(c,'#fdfff3',4,-5,-124,-5,45);
  oval(c,0,-136,67,45,'#fbffeb',INK,7);oval(c,0,-130,51,32,'#5486a5',INK,4);
  wokPath(c,'M-28 -122 Q-7 -143 31 -128',null,'#abd1de',9);c.restore();
  wokHand(c,lx,ly,-.6);
  wokChef(c,x,y,t,arc);
  wokArm(c,x+118,y+229,hX,hY,52);
  // Double burner, flame bed and heat shimmer sit behind the pan.
  box(c,cx-282,cy+96,571,97,21,'#5b8fa3',INK,7);
  box(c,cx-282,cy+91,571,38,16,'#d1f3eb',INK,7);
  oval(c,cx,cy+83,252,36,'#243f61',INK,7);
  if(!result)wokFlame(c,cx,cy+77,flame,t*motion,false);
  else oval(c,cx,cy+80,183,27,'#538098',INK,4);
  for(const dx of [-169,162]){
    oval(c,cx+dx,cy+155,22,22,'#fa8e42',INK,6);
    teaStroke(c,INK,5,cx+dx,cy+155,cx+dx+9,cy+142);
  }
  if(!result){
    c.save();c.translate(px,py);c.rotate(tilt);
    wokPath(c,'M177 -15 L346 -96 Q376 -91 375 -65 L202 25Z','#eca253',INK,7);
    teaStroke(c,'#ffe4ab',5,224,-23,343,-75);
    wokPath(c,'M172 -4 L240 -37 L255 -6 L193 24Z','#c9dfea',INK,6);
    oval(c,0,0,228,53,'#28435c',INK,8);
    oval(c,0,2,208,38,'#5d382e','#7891a0',5);
    // Each tossed ingredient has its own ballistic arc, spin, launch and landing.
    for(let i=0;i<23;i++){
      const a=i*2.399963,seed=(i*17%23)/23;
      const jump=4*u*(1-u)*motion*(95+seed*174+narrow*65);
      const ox=Math.sin(a)*152*(1-.24*arc)+arc*34*Math.sin(i*.64);
      const oy=-9-28*Math.cos(i*.89)-jump-((i+3)%4)*force*6;
      const type=i%5===1?'onion':i%5===3?'pepper':i%7===0?'greens':g.id;
      const scale=(i%5===1?.57:i%5===3?.83:1.11)*(1-.18*seed);
      wokPiece(c,type,ox,oy,scale,a*.64+u*(seed+.8)*Math.PI*2*(i%2?1:-1)*motion);
    }
    wokPath(c,'M-228 -3 Q-225 115 -22 121 Q204 131 228 0 Q52 93 -228 -3Z',
      wokGrad(c,0,0,0,120,'#51698b','#203b5d','#1c263f'),INK,8);
    wokPath(c,'M-222 -3 Q-14 88 223 -1',null,'#e3e8ef',9);
    wokPath(c,'M-169 45 Q-145 67 -119 73',null,'#839fba',8);
    c.restore();
    wokFlame(c,cx,cy+117,flame,t*motion,true);
    for(let n=0;n<19;n++){
      const v=((t*motion*1.67+n*.312)%1),r=3+n%6;
      if(!g.fire&&!g.flipping)break;
      c.save();c.globalAlpha=.98-v*.83;
      oval(c,cx+Math.sin(n*2.7)*(172+v*126),cy+30-v*(120+force*272),r,r*1.38,'#fff187','#ff7b36',2);c.restore();
    }
  }else{
    wokPlate(c,g.id,cx,cy-34,2.49+.05*Math.sin(t*3)*motion);
    teaSprinkles(c,w,h,t*motion,true);
    teaText(c,'出锅啦！',cx,cy-258,62,'#fff372',-.13);
  }
  wokHand(c,hX,hY,-.4+tilt);
  if(arc>.08){
    for(let k=0;k<3;k++)spark(c,cx-226-19*k,cy-97-k*44,10+5*k,'#fff775',4,.24,3);
  }
  if(!result&&g.age<.51){
    const txt={cold:'火小了',burnt:'糊啦！',perfect:'完美！',good:'好锅！'}[g.just];
    if(txt)teaText(c,txt,cx-68,Math.max(128,cy-231)-arc*26,57,g.just==='perfect'?'#fff463':'#fffde5',-.159);
  }
  if(narrow>.36){
    box(c,-24,h-78,w+48,90,14,'#ffd78b',INK,7);
    for(let i=0;i<10;i++)wokPiece(c,i%3?'onion':'greens',w-253+26*i,h-26+14*Math.sin(i),1,1.34*i);
    wokPiece(c,'pepper',85,h-31,1.3,-.52);
  }
  wokTexture(c,w,h);
}
