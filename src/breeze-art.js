// Summer pier. All objects use a 760-unit camera height. The shoes, hem, body,
// hat and fan are independent layers, so no hidden parts of a figure are needed.
const PIER_H=760,PIER_DECK=664,PIER_HIP=263,PIER_LEG=452;
const breezeEase=(t,a,b)=>beatEase(beatProgress(t,a,b));
const breezeBeats=[.348,.537,.95,1.16,1.345,1.535,1.715,1.895,2.085,2.262,2.46,2.665,2.875,3.09,3.31,3.49];
function pierBackground(c,w,t){
  const pier=BREEZE_ART.pier,zoom=Math.max(w/1536,PIER_H/1024),h=1024*zoom;
  // Retain the horizon and the wooden floor with a wide or tall crop.
  const y=(PIER_H-h)*.5;
  c.drawImage(pier,(w-1536*zoom)/2,y,1536*zoom,h);
  c.save();
  for(let i=0;i<17;i++){
    const shimmer=(1+Math.sin(i*1.71+t*2.7))/2;
    c.globalAlpha=.1+.88*shimmer;
    spark(c,((.16+i*.618)%1)*w,y+(440+i*43%107)*zoom,3+8*shimmer,'#fffed7',4,0,0);
  }
  c.restore();
}
function pierPetals(c,w,age,gust,travel,front){
  for(let i=front?1:0;i<22;i+=2){
    const u=(i*.618+age*(.048+.011*(i%4))+travel*(.051+i%4*.007))%1;
    const x=w*(1.1-1.2*u),y=(i*173%487)+75+57*Math.sin(i+age*1.31)-gust*230*u;
    const size=(front?13:8)+(i*3%5);
    c.save();c.translate(x,y);
    c.rotate(age*1.8+u*5+i);c.scale(size*(.6+.38*Math.cos(i+age*2.7)),size);
    c.beginPath();c.moveTo(-.1,1.05);
    c.bezierCurveTo(-1.65,-.33,-.57,-1.57,.04,-.78);
    c.bezierCurveTo(.48,-1.5,1.62,-.56,-.1,1.05);
    c.fillStyle=i%3?'#ff94b3':'#fff4df';c.fill();
    c.lineWidth=.116;c.strokeStyle=i%3?'#ca396e':'#e88990';c.stroke();
    oval(c,-.34,-.42,.125,.26,'#fffcef');c.restore();
  }
}
function fanRotor(c,spin,wind){
  // The pitched cage stays fixed. Four blades turn in the plane behind it.
  c.save();c.translate(31,2);c.rotate(.24);c.scale(.728,1);
  c.globalAlpha=Math.min(1,wind*6);
  oval(c,0,0,227,227,'#448f9d','#0b2750',7);
  const tint=c.createRadialGradient(0,0,78,0,0,218);
  tint.addColorStop(0,'#009d99');tint.addColorStop(1,'#6cf8eb');
  c.save();c.rotate(-spin*2.7);
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);
    c.beginPath();c.moveTo(6,0);c.bezierCurveTo(-42,-54,-104,-177,-16,-210);
    c.bezierCurveTo(64,-236,151,-123,81,-84);c.lineTo(6,0);
    c.fillStyle=tint;c.fill();c.lineWidth=7;c.strokeStyle=INK;c.stroke();
    c.beginPath();c.moveTo(-38,-167);c.quadraticCurveTo(-11,-207,40,-172);
    c.lineWidth=12;c.strokeStyle='#eaffee';c.stroke();
  }
  c.restore();
  for(let i=0;i<9;i++){
    c.beginPath();c.arc(0,0,88+i*16,spin*-.8+i*2.399,spin*-.8+i*2.399+.84+i*.19);
    c.globalAlpha=wind*(i%2?.58:.41);c.lineWidth=10;
    c.strokeStyle=i%2?'#75fff9':'white';c.stroke();
  }
  c.globalAlpha=Math.min(1,wind*6);
  for(let i=0;i<12;i++){
    c.rotate(Math.PI/6);teaStroke(c,'#072c49',10,0,0,0,-223);teaStroke(c,'#82d7d8',2,2,0,2,-220);
  }
  oval(c,0,0,73,61,'#ffb512','#08294e',10);oval(c,-4,-6,64,52,'#ffdb2e');
  c.beginPath();c.arc(0,0,43,-2.75,-1.78);c.strokeStyle='#fffde8';c.lineWidth=11;c.stroke();c.restore();
}
function pierFan(c,w,clock,spin,wind,retreat,g){
  const scale=Math.min(.461,w/1970)*(1-.29*retreat);
  const narrow=1-breezeEase(w,480,770);
  const x=w-Math.min(.13*w+18-16*narrow,213)+retreat*395,y=705-109*narrow;
  if(x>w+scale*350)return;
  c.save();c.translate(x,y);c.scale(scale,scale);
  shade(c,0,-4,292,42,.59);
  const toppled=g.fault==='topple',warn=g.held>=PIER_WARN;
  const shake=warn?(.06+.20*breezeEase(g.held,PIER_WARN,PIER_TIP)):g.heat>.65?.042:.018*wind;
  const angle=toppled?pierTip(g.time):teaMotion.matches?0:
    warn?-shake*(.46+.54*Math.sin(clock*32)):shake*Math.sin(clock*61);
  const s=Math.sin(angle),q=Math.cos(angle);
  // Follow the lower contact point, first on the foot, then on the rim.
  const contact=Math.max(0,164*Math.abs(s)-13,-48*s-432*q+Math.hypot(224*s,263*q));
  c.translate(0,-contact);c.rotate(angle);
  // The motor swings up on its stand. The base stays planted.
  const sheet=BREEZE_ART.pumps;
  c.drawImage(sheet,808,866,367,156,-187,-141,367,156);
  pierSwitch(c,40,-67,.53,0);
  c.translate(0,-122);c.rotate(.095+.153*wind);
  c.drawImage(sheet,705,276,541,606,-290,-609,541,606);
  c.translate(-101,-331);
  if(wind>.005){
    fanRotor(c,spin,wind);
    c.save();
    for(let i=0;i<8;i++){
      const u=(spin*.17+i*.381)%1;
      const reach=clamp(w/scale*.57,900,2000);
      const lineY=(i-3.5)*46,sweep=reach*(.1+.77*u);
      c.globalAlpha=wind*Math.sin(Math.PI*u)*.87;
      c.beginPath();c.moveTo(-sweep,lineY-.15*sweep);
      c.quadraticCurveTo(-sweep-185,lineY-.22*sweep-33,-sweep-310,lineY-.27*sweep-162+i*10);
      c.lineWidth=i%2?10:15;c.strokeStyle='#fff';c.stroke();
    }
    c.restore();
  }
  c.restore();
  if(g.fault==='heat'||g.heat>.7)pierSmoke(c,x-scale*12,y-455*scale,clock,scale,g.fault==='heat');
}
// A parametric pleated skirt. The anchor stays centred, while the free hem
// picks up a travelling wave from the fan and the two piped seams follow it.
function summerSkirt(c,power,age,t){
  const fly=breezeEase(t,0,.56);
  if(fly===1)return;
  c.save();c.translate(-212*fly,-550*fly);c.rotate(-.39*fly);
  const n=10,flare=power+.34*fly;
  const mesh=(i,d)=>{
    const f=i/n*2-1,outer=f*f;
    const drift=age*2.61+power*9,angle=drift+f*4.1;
    const swish=Math.sin(angle)*(.026+.097*flare)+.035*Math.sin(age*4.21+f*7);
    const half=126+d*(57+flare*93)+swish*22*d;
    const x=f*half+d*d*(-38*flare+Math.sin(drift*.84)*7+swish*95);
    const wave=(5+16*flare)*Math.sin(angle)+(2.7+5*flare)*Math.cos(f*9+2*drift);
    const edge=463-106*power-outer*(20+58*power)-f*27*power+wave+(i%2?7:-4);
    return [x,42+(edge-42)*d];
  };
  const point=(i,d,u)=>{
    const a=mesh(i,d),b=mesh(i+1,d);
    return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+Math.sin(Math.PI*u)*7*d];
  };
  function line(i,d,back=false){
    const a=mesh(i,d),b=mesh(i+1,d);
    c.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+14*d,...(back?a:b));
  }
  c.beginPath();c.moveTo(...mesh(0,0));
  for(let i=0;i<n;i++)c.lineTo(...mesh(i,1));
  c.lineTo(...mesh(n,1));c.lineTo(...mesh(n,0));c.closePath();
  c.fillStyle='#a52350';c.fill();
  for(let i=0;i<n;i++){
    const left=mesh(i,1),right=mesh(i+1,1),top=mesh(i,0),rightTop=mesh(i+1,0);
    const grad=c.createLinearGradient(left[0],left[1],right[0],left[1]);
    grad.addColorStop(0,'#bd235d');grad.addColorStop(.12,'#f24980');
    grad.addColorStop(.34,'#ff81a5');grad.addColorStop(.66,i%2?'#ffa0ba':'#ff95b5');
    grad.addColorStop(1,'#fc6594');
    c.beginPath();c.moveTo(...top);c.quadraticCurveTo(...mesh(i,.47),...left);line(i,1);
    c.quadraticCurveTo(...mesh(i+1,.47),...rightTop);c.closePath();
    c.fillStyle=grad;c.fill();c.strokeStyle='#99254f';c.lineWidth=2.1;c.stroke();
    c.save();c.clip();c.fillStyle=c.createPattern(view.texture,'repeat');c.fillRect(top[0]-210,0,490,510);
    for(const [d,delta,color] of [[.924,.029,'#fffbdf'],[.965,.009,'#fffada']]){
      c.beginPath();c.moveTo(...mesh(i,d));line(i,d);
      c.lineTo(...mesh(i+1,d+delta));line(i,d+delta,true);c.closePath();
      c.fillStyle=color;c.fill();
    }
    c.beginPath();c.moveTo(...point(i,.61,.65));c.quadraticCurveTo(...point(i,.7,.6),...point(i,.772,.61));
    c.strokeStyle='#ffdbc9a3';c.lineWidth=2.8;c.stroke();
    const [mx,my]=point(i,.861,.56);
    if(i%2===0){
      c.fillStyle='#fff8e9';
      for(let k=0;k<5;k++){
        const a=k*Math.PI*.4-.4;oval(c,mx+5.6*Math.cos(a),my+5.6*Math.sin(a),4.5,4.5,'#fff6e7');
      }
      oval(c,mx,my,3.55,3.55,'#ffca47','#d37a48',.9);
    }else{
      spark(c,mx,my,7.3,'#fff5ec',4,.1,0);
    }
    c.restore();
    c.beginPath();c.moveTo(...left);line(i,1);c.lineWidth=4;c.strokeStyle=INK;c.stroke();
  }
  c.beginPath();c.moveTo(...mesh(0,1));c.quadraticCurveTo(...mesh(0,.47),...mesh(0,0));
  c.lineTo(...mesh(n,0));c.quadraticCurveTo(...mesh(n,.47),...mesh(n,1));c.lineWidth=4;c.strokeStyle=INK;c.stroke();c.restore();
}

// pivot=(0,0) at hip level. Crop above the arena feet and close the contour
// with the same ink stroke. This keeps the eyes, smile, belly and hands intact.
function pierBody(c,skin,laugh,pulse,age,blink=false){
  const [sx,sy]=FROG_FRAMES[laugh?5:0],atlas=atlasFor(FROG,skin);
  c.save();
  if(laugh){
    c.translate(0,-16*pulse);c.scale(1+.049*pulse,1+.051*pulse);
    c.translate(-124,-238);c.scale(1,1.125);
  }else c.translate(-121.5,-PIER_HIP);
  function hem(){
    if(laugh){
      c.moveTo(7,217);c.bezierCurveTo(38,254,205,254,242,214);
    }else{
      c.moveTo(12,265);c.bezierCurveTo(46,322,201,325,231,262);
    }
  }
  c.save();c.beginPath();hem();c.lineTo(258,170);c.lineTo(258,-5);c.lineTo(-5,-5);c.lineTo(-5,190);c.closePath();c.clip();
  c.drawImage(atlas,sx,sy,laugh?251:243,320,0,0,laugh?251:243,320);c.restore();
  c.beginPath();hem();c.lineWidth=7;c.strokeStyle='#0b254b';c.stroke();
  const ex=laugh?107:137,ey=laugh?32:31;
  if(blink&&!laugh){
    c.drawImage(atlas,sx+95,sy+26,22,29,ex-17,ey-16,35,34);
    teaStroke(c,INK,4.4,ex-10,ey-2,ex+9,ey+3,ex-9,ey+6);
  }
  c.translate(ex-20,ey-27);
  if(skin==='berry'){
    c.rotate(-.24);
    teaStroke(c,INK,6,-38,24,13,24);
    teaLove(c,14,30,53,.16);
    sparkleGlint(c,10,18,7);
  }else if(skin==='mint'){
    c.rotate(-.14);teaStroke(c,INK,7,-25,17,-25,-38);
    c.translate(-25,-41);c.rotate(age*6);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);
      c.beginPath();c.moveTo(0,0);c.lineTo(10,-28);c.quadraticCurveTo(38,-21,0,0);
      c.fillStyle=['#ff7597','#ffda42','#69d0ff','#f8fbf3'][i];c.fill();c.strokeStyle=INK;c.lineWidth=3;c.stroke();
    }
    oval(c,0,0,6.5,6.5,'#fff2d8',INK,3);
  }else if(skin==='taro'){
    c.translate(-42,11);c.rotate(-.14+.09*Math.sin(age*2.3));
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);oval(c,0,-16,10,14,'#fff7f0',INK,3.3);
    }
    oval(c,0,0,10,10,'#ffcc32',INK,3.6);
  }else if(skin==='peach'){
    c.translate(-14,-1);c.rotate(-.22);
    box(c,-41,-36,82,40,15,'#ffde85',INK,4);
    box(c,-41,-13,82,14,3,'#f85463',INK,3);
    oval(c,0,4,74,10,'#ffe2a2',INK,5);teaLove(c,29,-9,26,.22);
  }
  c.restore();
}
function sparkleGlint(c,x,y,r){
  spark(c,x,y,r+1,'#fff7d4',4,0,0);
}
// One matched illustration from thigh to toe. The heel spacing, knee direction
// and proportions never change, even halfway through a somersault.
const PIER_PAIR={width:624,height:1536,center:307,hip:114,sole:1506};
const PIER_SUPPORT=[[38,60],[173,22],[459,22],[575,62],[569,1470],[558,1492],
                    [536,1500],[260,1506],[204,1500],[118,1478],[77,1324]];
function pierLegs(c,curl,lift){
  const pair=PIER_PAIR,k=PIER_LEG/(pair.sole-pair.hip);
  c.save();c.translate(0,-lift);c.rotate(curl);c.scale(k,k);
  c.drawImage(BREEZE_ART.pumps,0,0,pair.width,pair.height,-pair.center,-pair.hip,pair.width,pair.height);
  c.restore();
}
function pierBadge(canvas,id){
  const c=canvas.getContext('2d');
  c.save();c.clearRect(0,0,canvas.width,canvas.height);c.scale(canvas.width/190,canvas.width/190);
  c.translate(80,306);pierBody(c,id,false,0,.17);c.restore();
}
// Keep the heels attached through the roll. Support points on the head, belly,
// toes and heels determine contact with the deck at each rotation.
function pierPose(w,time,still,postcard,skin){
  const laugh=time-BREEZE_LAUGH,pulse=still?0:beatPulse(laugh,breezeBeats,.098);
  const wide=clamp((w-480)/540,0,1),enter=breezeEase(time,0,BREEZE_LIFT);
  const poseBack=breezeEase(laugh,3.48,3.88);
  const roll=still?0:breezeEase(laugh,.71,1.02)*(1-breezeEase(laugh,3.13,3.72));
  const turn=still?0:breezeEase(laugh,.68,3.57);
  const smile=laugh>.215&&laugh<3.59;
  const a=-turn*4*Math.PI;
  // Laugh from the shoulders while standing. Tuck both legs together on takeoff.
  const lean=smile&&!still?-(.045+.07*pulse)*(1-roll):0;
  const curl=-roll*(.5+.066*Math.sin(turn*4*Math.PI)),lift=46*roll;
  const close=Math.min(1.54-.115*(1-wide),Math.max(1.27,w/307));
  let z=close-(close-.808)*enter;
  if(w<760&&!postcard)z-=poseBack*(skin==='mint'?.079:skin==='peach'?.042:0);
  if(postcard)z=.807;
  const floor=PIER_DECK-(still?0:pulse*13+roll*(37+38*Math.abs(Math.sin(turn*4*Math.PI))));
  const sin=Math.sin(a),cos=Math.cos(a);
  const head=-196,top=head*cos+69,seat=-56*cos+104;
  let low=Math.max(top,seat),lo=Math.min(-sin*head-74,sin*56-122),hi=Math.max(-sin*head+74,sin*56+122);
  const b=a+curl,s=Math.sin(b),q=Math.cos(b),hx=lift*sin,hy=-lift*cos;
  // Points on the two shoes and the outer silhouette, in the original sprite.
  const k=PIER_LEG/(PIER_PAIR.sole-PIER_PAIR.hip);
  for(const [px,py] of PIER_SUPPORT){
    const x=(px-PIER_PAIR.center)*k,y=(py-PIER_PAIR.hip)*k;
    low=Math.max(low,hy+s*x+q*y);
    lo=Math.min(lo,hx+q*x-s*y);hi=Math.max(hi,hx+q*x-s*y);
  }
  const zoom=Math.min(.766,(w-44)/763);
  z+=(zoom-z)*roll;
  const center0=w*(.39+.058*wide),center1=w*(.50-.06*wide*poseBack);
  let x=center0+(center1-center0)*enter-(wide*.235+.085)*w*Math.sin(2*Math.PI*turn)*roll;
  const pad=Math.min(23,w*.04);
  x=clamp(x,pad-z*lo,w-pad-z*hi);
  if(still||postcard)x=center0+(center1-center0)*enter;
  return {x,y:floor-z*low,z,curl,lift,lean,a,roll,pulse,smile,laugh,enter,poseBack};
}
function pierWords(c,w,pose,skin,age,postcard){
  const {x,y,z,roll,pulse,laugh,smile,poseBack}=pose;
  const small=w<760;
  if(smile){
    const count=w<560?3:5;
    for(let k=0;k<count;k++){
      const u=(k/count+.92*laugh)%1;
      const left=k%2===1;
      const cx=clamp(w*(left?.21:.79)+Math.sin(k*13+u*4)*w*.108,42,w-46);
      const cy=(.48-u*.44)*PIER_H+(k%3)*37;
      c.save();c.globalAlpha=clamp(4*(1-u),0,1);
      popWords(c,'哈',cx,cy,(small?48:72)*(1+.3*pulse)*(1-.41*u),k%2?'#ffea42':'#ff96bc',left?-.31:.29);c.restore();
    }
    if(roll<.4){
      cheerShakes(c,x-z*153,y-z*69,42*z,-1);cheerShakes(c,x+z*153,y-z*69,42*z,1);
    }
  }else if(laugh<.216){
    const n=Math.min(3,Math.max(0,Math.floor((laugh+1.95)*2.45)));
    for(let i=0;i<n;i++){
      const r=small?7.7:10;
      oval(c,x+z*101+i*r*3.33,y-z*219-i*6,r,r,'#fffde6',INK,3.8);
    }
  }else if(poseBack>.45||postcard){
    const txt=BEACH_QUOTES[skin],size=small?Math.min(36,w/(txt.length+2)):Math.min(56,w*.297/(txt.length-.6));
    const cx=small?w*.5:x+Math.min(w*.288,390),cy=small?42:181;
    popWords(c,txt,cx,cy,size,'#ffef65',small?-.039:-.097);
    teaYell(c,x-z*98,y-z*207,59*z,-1);
    for(const [dx,dy,r] of [[-135,-75,17],[139,56,24],[72,303,14],[-117,372,21]]){
      spark(c,x+dx*z,y+dy*z,r,'#ffec51',4,.12,3.3);
    }
  }
}
function drawPier(canvas,round,postcard=false,poster=false){
  const c=canvas.getContext('2d'),ratio=canvas.height/PIER_H,w=canvas.width/ratio;
  const still=teaMotion.matches||postcard;
  const failure=!!round.fault;
  const t=postcard?BREEZE_END:round.phase==='reveal'||round.phase==='end'?round.time:-1;
  const age=still?0:round.age+(t<0?0:t),spin=still?0:round.spin+(t<0?0:Math.min(.4,t)*4);
  const wind=round.wind*(1-breezeEase(t,0,.6));
  const pose=pierPose(w,t,still,postcard,round.skin);
  if(poster)pose.y-=84;
  const {x,y,z,curl,lift,lean,a,roll,pulse,smile,laugh,enter}=pose;
  c.save();c.scale(ratio,ratio);c.lineCap='round';c.lineJoin='round';
  pierBackground(c,w,age);
  if(failure&&round.time>=PIER_CUT){
    pierShutdown(c,w,round,still);c.restore();return;
  }
  pierPetals(c,w,age,wind,spin,false);
  const deck=PIER_DECK-(poster?84:0);
  shade(c,x,deck-5,(117+roll*83)*z,23*z,.44);
  if(roll<.5)for(const dx of [-58,13]){
    shade(c,x+dx*z,deck-9*z,19*z,6*z,.28*(1-2*roll));
    shade(c,x+(dx+38)*z,deck-1.5*z,36*z,7*z,.32*(1-2*roll));
  }
  if(t<0||enter<1){
    for(let k=0;k<4;k++){
      const side=k%2?-1:1;
      const px=clamp(x+side*(w*.142+40+17*Math.sin(age*1.8+k)),16,w-16);
      const py=PIER_DECK-66-122*k+Math.sin(age*2.1+k)*14;
      if(k===2)teaLove(c,px,py,45,-.13);else spark(c,px,py,16+6*Math.sin(age*3+k),'#fff568',4,.16,3);
    }
  }
  c.save();c.translate(x,y);c.scale(z,z);c.rotate(a);
  pierLegs(c,curl,lift);
  if(t>=0){
    c.save();c.rotate(lean);
    pierBody(c,round.skin,smile,pulse,age,!still&&laugh>-1.05&&laugh<-.92);
    c.restore();
  }
  if(t<.56){
    c.translate(0,-PIER_HIP);
    const flutter=still?0:Math.sin(Math.PI*round.puff/.41)*.085;
    const sway=failure?round.power*(1-breezeEase(round.time,0,.36)):Math.min(1,round.power*.9+flutter);
    summerSkirt(c,t<0?sway:1,age,t);
  }
  c.restore();
  if(t<BREEZE_LIFT){
    c.save();if(poster)c.translate(0,-70);
    pierFan(c,w,age,spin,wind,enter,round);c.restore();
  }
  if(t<0||roll>.1)pierPetals(c,w,age,wind,spin,true);
  if(t<0&&!poster)pierSignals(c,w,round,still);
  if(t>=BREEZE_LIFT)pierWords(c,w,pose,round.skin,age,postcard);
  if(postcard){
    popWords(c,'夏日微风',212,82,64,'#fff397',-.061);
    c.save();c.translate(w-192,671);c.rotate(-.06);
    box(c,-145,-39,290,83,12,'#fff7da',INK,5);
    label(c,SKINS[round.skin].name+' · '+String(BEACH_SKINS.indexOf(round.skin)+1).padStart(2,'0'),0,-10,31);
    label(c,'我刚拖的！  /  海边限定',0,21,19);c.restore();
  }
  c.restore();
}
function paintBreezePoster(){
  const poster=new BreezeRound();
  poster.age=1.27;poster.power=.14;poster.wind=.46;
  drawPier(byId('bz-poster'),poster,false,true);
}
