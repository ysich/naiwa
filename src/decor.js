// Comic props share the outline weight and paper highlights of the supplied art.
function spark(ctx,x,y,r,fill='#fff396',points=4,turn=0,line=2) {
  ctx.save();ctx.translate(x,y);ctx.rotate(turn);
  ctx.beginPath();
  for(let i=0;i<2*points;i++){
    const a=-Math.PI/2+i*Math.PI/points,k=i%2?r*(points===4?.34:.5):r;
    ctx.lineTo(Math.cos(a)*k,Math.sin(a)*k);
  }
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(line){ctx.lineWidth=line;ctx.strokeStyle=INK;ctx.stroke();}
  ctx.restore();
}
function graphic(ctx,name,x,y,size,turn=0,base='#ffdf56'){
  ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.scale(size/100,size/100);
  ctx.lineJoin='round';ctx.lineCap='round';
  const b=(x,y,w,h,r,c,l=4)=>box(ctx,x,y,w,h,r,c,l?INK:null,l);
  const o=(x,y,w,h,c,l=4)=>oval(ctx,x,y,w,h,c,l?INK:null,l);
  const stroke=(c,w,...v)=>{
    ctx.beginPath();ctx.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1]);
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
  };
  const shape=(c,...v)=>{
    ctx.beginPath();ctx.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1]);
    ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=4;ctx.stroke();
  };
  if(name==='skate'){
    stroke(INK,8,-26,17,-26,33,17,33,17,15);
    stroke(INK,10,-39,35,29,35,41,28);
    stroke('#ccf4ff',4,-39,35,29,35,41,28);
    shape('#5a9ce8',-36,-36,-5,-36,0,-14,14,-5,31,-4,38,6,35,18,-36,18);
    shape('#d5fcff',-36,-12,-19,1,18,7,36,7,36,18,-36,18);
    b(-40,-40,37,11,5,'#fffddd',3);
    b(-40,13,79,9,4,'#ee8b5e',3);
    for(let i=0;i<3;i++)stroke('#fffbe0',4,-13+7*i,-20+7*i,-3+7*i,-25+8*i);
    spark(ctx,27,-22,15,'#fff264',4,0,3);
  }else if(name==='washer'){
    b(-33,-41,66,84,8,'#ff8d99');
    b(-33,-41,66,22,7,'#fff4c9');
    b(-22,-34,19,6,2,INK,0);o(17,-30,5,5,'#63e5dd',3);
    o(0,10,25,25,'#fff9df');o(0,10,18,18,'#6fc9ff',3);
    stroke('#fffaf1',5,11,12,6,20,-5,20,-11,11,-5,2,6,6);
    o(31,18,8,8,'#d9ffff',3);o(39,1,5,5,'#fffbd8',2);
    spark(ctx,-34,-14,11);
  }else if(name==='pudding'){
    o(0,28,45,13,'#c8edff');o(0,23,44,12,'#fffdf1');
    shape('#ffdc4c',-33,20,-22,-21,22,-21,33,20,24,27,0,31,-24,27);
    o(0,-20,23,9,'#dc8058');
    b(-24,-20,7,21,3,'#dc8058',0);b(-15,-19,5,12,2,'#dc8058',0);
    o(-10,9,3,4,INK,0);o(10,9,3,4,INK,0);
    stroke(INK,3,-4,14,0,17,5,14);
    o(2,-30,10,10,'#ff588e',3);stroke(INK,3,6,-39,11,-46,20,-46);
    spark(ctx,33,-20,12);
  }else if(name==='dive'){
    o(0,20,44,14,'#ffdd55');o(0,19,32,8,'#fff2af',2);
    o(-1,-3,23,24,'#ffdb4a');b(-30,5,60,13,5,'#ffdb4a',0);
    o(6,-12,12,12,'#8ae564',3);o(8,-12,6,7,INK,0);
    stroke(INK,4,-25,10,-6,15,16,13,29,7);
    o(-30,-28,7,7,'#e6fbff',3);o(-14,-40,4,4,'white',2);
  }else if(name==='sprint'){
    for(let i=0;i<3;i++)stroke(INK,5,-41+i*6,-18+i*17,-19+i*6,-18+i*17);
    shape('#56dbff',-20,-34,9,-34,42,0,9,34,-20,34,10,0);
    spark(ctx,20,-26,14);
  }else if(name==='ward'){
    o(0,0,40,40,'#8be6df');o(0,0,33,33,'#bdf2ff',0);
    o(-17,-20,10,6,'white',0);graphic(ctx,'heart',2,6,51,.06);spark(ctx,29,-24,14);
  }else if(name==='baths'){
    b(-38,-4,76,42,13,'#d58247');
    for(const u of [-25,-9,7,23])stroke('#844b36',2,u,12,u,35);
    b(-40,20,80,8,3,'#ffc65f',3);
    o(0,0,43,16,'#ffe293');
    o(0,1,35,10,'#56dad1',2.5);
    stroke('#e6fff0',3,-24,2,-12,5,6,3);
    for(let i=0;i<3;i++){
      const x=-17+i*17,y=i===1?-39:-33;
      for(const [off,c] of [[9,INK],[4,'#fff8cf']]){
        ctx.beginPath();ctx.moveTo(x,-9);ctx.bezierCurveTo(x-10,-20,x+8,y+9,x,y);
        ctx.strokeStyle=c;ctx.lineWidth=off;ctx.stroke();
      }
    }
    spark(ctx,36,-25,11,'#fff381');
  }else if(name==='beat'){
    stroke(INK,5,-3,-46,-3,-26);
    o(-3,4,36,36,'#a380f1');
    ctx.save();ctx.beginPath();ctx.arc(-3,4,34,0,Math.PI*2);ctx.clip();
    const colors=['#fc84cf','#b592fc','#76e2ff','#746cee','#fff0be'];
    for(let i=-3;i<=2;i++)for(let j=-3;j<=2;j++){
      box(ctx,-3+i*13,4+j*13,12,12,2,colors[(i*7+j*j+35)%5],'#273663',1);
    }
    ctx.restore();
    o(-3,4,36,36,null,4);
    spark(ctx,-20,-12,15,'#fffbd4',4,0,3);
    spark(ctx,27,22,16,'#fff77f',4,0,3);
    stroke(INK,7,27,-18,27,-36,43,-41,43,-23);
    o(22,-18,7,5,'#ff77a9',3);o(39,-22,7,5,'#ff77a9',3);
  }else if(name==='roll'){
    b(-34,-23,60,55,10,'#e6eef4');
    b(-30,-19,43,44,8,'#fffaf0',0);
    shape('#fffdf3',1,-19,27,-21,30,8,43,28,35,39,27,33,18,41,8,35,0,42,-5,16);
    o(-4,-21,31,15,'#fffdf4');
    o(-4,-21,14,7,'#cd8753');
    for(let i=0;i<4;i++)stroke('#77afcb',2,3+i*6,16,5+i*6,16);
    stroke('#9bcad9',3,-26,1,-26,19);
    spark(ctx,33,-21,12,'#ffe651');
  }else if(name==='mop'){
    o(0,17,40,20,'#faf6df');
    for(let i=-3;i<4;i++)stroke('#8d633a',2,i*9,23,i*10,32-Math.abs(i)*2);
    b(-40,-8,80,32,12,'#28999e');
    o(0,-8,40,21,'#50ead5');o(0,-12,28,13,'#1bb9ae',3);
    o(0,-15,12,6,'#ffec83',3);
    b(-29,5,58,13,6,'#133956',2);b(-21,8,17,5,3,'#fff8a3',0);b(9,8,12,5,3,'#fff8a3',0);
    spark(ctx,-35,-26,11);spark(ctx,27,-25,8,'#fffdf8');
  }else if(name==='boots'){
    stroke(INK,6,-19,12,9,20,-18,27,10,34,-19,39);
    b(-29,35,49,7,3,'#52d4f9',3);
    ctx.rotate(-.13);
    ctx.beginPath();ctx.moveTo(-31,-34);ctx.lineTo(2,-34);ctx.lineTo(5,-15);
    ctx.quadraticCurveTo(35,-20,40,3);ctx.lineTo(40,13);ctx.lineTo(-31,13);ctx.closePath();
    ctx.fillStyle='#ff7999';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=INK;ctx.stroke();
    b(-35,-39,40,11,4,'#ffdf57',3);b(-33,5,75,11,5,'#fff6d1',3);
    spark(ctx,-11,-15,10);stroke('#fff5de',4,8,-7,14,-13,17,-8,22,-12);
  }else if(name==='pail'){
    ctx.beginPath();ctx.arc(0,-10,26,Math.PI,Math.PI*2);ctx.lineWidth=6;ctx.strokeStyle=INK;ctx.stroke();
    shape('#ed6d91',-34,-11,34,-11,25,33,-23,33);
    o(1,-12,36,12,'#fffde5');o(1,-11,30,7,'#ffdb49',2);
    b(-15,-5,12,21,6,'#ffdb49',0);b(3,-6,9,13,4,'#ffdb49',0);
    spark(ctx,14,18,11,'#fffbf2');o(36,-34,6,8,'#69dcff',3);
  }else if(name==='bolt'){
    shape('#ffe335',-6,-44,29,-44,9,-10,34,-10,-16,45,-6,8,-32,8);
    stroke('#fffaf0',4,-1,-34,12,-34,1,-16);
  }else if(name==='crown'){
    shape('#ffcf40',-41,-23,-16,-5,0,-35,18,-4,41,-25,31,29,-32,29);
    b(-33,17,66,13,6,'#ffe65a');
    for(const [x,y] of [[-41,-23],[0,-35],[41,-25]])o(x,y,6,7,'#ff7fa1',3);
    spark(ctx,0,2,11,'#ffdfee');
  }else if(name==='camera'){
    b(-28,-35,30,18,6,'#52cdda');b(13,-31,15,10,4,'#f68ba8');
    b(-41,-23,82,56,10,'#fff4b2');b(-41,-6,82,23,2,'#ff89a1',2);
    o(0,5,22,22,'#94ebe9');o(0,5,14,14,'#344f83');o(-4,-1,5,5,'#fff',0);spark(ctx,31,-27,15);
  }else if(name==='ticket'){
    b(-40,-22,80,49,7,'#fff4cf');b(-35,-17,69,39,4,'#ffc14e',2);
    stroke(INK,3,8,-13,8,-10,8,-4,8,0,8,6,8,10,8,14);
    spark(ctx,-13,2,16,'#fffab5',5);stroke(INK,3,17,-6,17,10);stroke(INK,4,25,-6,25,10);
  }else if(name==='heart'){
    ctx.beginPath();ctx.moveTo(0,39);ctx.bezierCurveTo(-77,-10,-24,-54,0,-20);
    ctx.bezierCurveTo(24,-54,77,-10,0,39);ctx.fillStyle='#fa648f';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=INK;ctx.stroke();
    o(-19,-12,9,6,'#fff2d6',0);
  }else if(name==='splash'){
    splat(ctx,0,0,36,'#ffbd1a',3.2);
    o(-11,-8,9,6,'#fff8d2',0);o(30,-31,6,6,'#ffd738',3);
  }else {
    spark(ctx,0,0,44,base,5,0,4);
    o(-9,0,3,5,INK,0);o(9,0,3,5,INK,0);stroke(INK,3,-5,10,0,13,5,10);
  }
  ctx.restore();
}

function splat(ctx,x,y,r,color,line=2,angle=0) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();
  for(let i=0;i<64;i++){
    const t=i*Math.PI/32;
    const radius=r*(.73+.23*Math.cos(t*7)+.09*Math.cos(t*3));
    ctx.lineTo(Math.cos(t)*radius,Math.sin(t)*radius);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
  if(line){ctx.strokeStyle=INK;ctx.lineWidth=line;ctx.stroke();}
  ctx.restore();
}

function badgeArt(ctx,id,x,y,r,angle=0) {
  const row=findBadge(id);
  if(!row)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  oval(ctx,2,r*.08,r,r,INK);
  oval(ctx,0,0,r,r,'#fffbde',INK,r*.05);
  oval(ctx,0,0,r*.86,r*.86,row[4],INK,r*.023);
  graphic(ctx,row[3],0,0,r*1.55,-.07);
  ctx.restore();
}

function venueProps(ctx,v){
  const w=v.width,mode=v.mode;
  const led=(x,y,color)=>{oval(ctx,x,y,8,8,color,INK,2.6);oval(ctx,x-1,y-2,3,3,'#fffbdd');};
  for(const side of [0,1]){
    const x=side?w-83:83;
    if(mode==='rink'||mode==='laundry'){
      sideProps(ctx,x,side,mode);
    }else if(mode==='baths') {
      // A paper lantern and a cedar wash stool flank the three tiled baths.
      box(ctx,x-3,0,6,78,0,INK);
      box(ctx,x-21,50,42,19,5,'#823d42',INK,3);
      box(ctx,x-32,61,64,87,27,'#f78152',INK,4);
      for(let i=0;i<5;i++)box(ctx,x-30,77+i*13,60,2,1,'#aa4b46');
      box(ctx,x-18,145,36,11,4,'#d35137',INK,3);
      oval(ctx,x,106,21,22,'#fff0b8',INK,2);
      label(ctx,side?'泉':'温',x,107,24);
      graphic(ctx,'baths',x,603,109,side?.09:-.09);
      for(const p of [[-30,354,17],[20,330,23],[29,480,12],[-7,475,16],[-36,715,13]]){
        oval(ctx,x+p[0],p[1]+5,p[2]*1.24,p[2]*.8,'#af8973',INK,2);
        oval(ctx,x+p[0]-1,p[1],p[2]*1.21,p[2]*.77,'#dcc5a0',INK,2);
      }
      for(let j=0;j<6;j++){
        ctx.save();ctx.translate(x-4,459);ctx.rotate((j-2)*.56);
        oval(ctx,0,-36,11,38,j%2?'#69ba75':'#8cd67c',INK,2.4);ctx.restore();
      }
    }else if(mode==='beat'){
      for(let i=0;i<2;i++){
        const y=side?102+i*480:89+i*493;
        box(ctx,x-45,y,90,127,10,'#494385',INK,4);
        box(ctx,x-40,y+3,80,119,8,'#625caf',INK,2);
        for(const [cy,r] of [[y+33,22],[y+86,31]]){
          oval(ctx,x,cy,r,r,'#d595ed',INK,3);
          oval(ctx,x,cy,r-7,r-7,'#374878',INK,2);
          oval(ctx,x,cy,r*.38,r*.38,'#87ebff',INK,2.5);
        }
      }
      graphic(ctx,'beat',x,383,114);
      for(let j=0;j<5;j++)led(x-49+j*25,side?758:49,['#fff389','#e899f9','#88eff4'][j%3]);
      spark(ctx,x-29,283,17);spark(ctx,x+34,478,21,'#a6fdf6');
    }else{
      for(let row=0;row<4;row++){
        const cy=85+row*66+(row>1?325:0);
        const cx=x+((row+side)%2?6:-8);
        box(ctx,cx-41,cy+6,83,61,5,'#be8059',INK,3);
        box(ctx,cx-41,cy,83,56,5,'#f9bc60',INK,3);
        box(ctx,cx-8,cy+1,16,25,1,'#ffe5af',INK,1.4);
        box(ctx,cx+8,cy+32,24,15,3,'#fffdd8',INK,1.5);
        for(let k=0;k<4;k++)box(ctx,cx+12+k*4,cy+35,2,9,0,INK);
      }
      for(let j=0;j<3;j++)arrow(ctx,x+(j-1)*32,409,17,side?0:Math.PI,side?'#7ee5ff':'#ffdf56');
      graphic(ctx,'roll',x,307,80,side?.15:-.15);
    }
  }
}

function nightPath(v,g){
  const ctx=v.ctx;
  const n=g.boosted?8:4;
  const path=g.futureSteps(n+1);
  ctx.save();
  for(let i=0;i<n;i++){
    const s=path[i],next=path[i+1];
    ctx.globalAlpha=.77-i*.05;
    ctx.setLineDash([8,6]);
    box(ctx,v.x(s.x)+5,v.y(s.y)+6,s.horizontal?130:60,s.horizontal?58:128,10,'#b1f5f72c','#349bb8',2.8);
    ctx.setLineDash([]);
    if(Math.hypot(next.cx-s.cx,next.cy-s.cy)<3)arrow(ctx,v.x(s.cx),v.y(s.cy),12,Math.atan2(next.cy-s.cy,next.cx-s.cx),'#5cacc5',null);
  }
  if(g.player.item==='battery'&&g.side===OTTER&&!g.boosted){
    for(const step of g.futureSteps(12).slice(6))for(const i of step.indices)if(g.board[i].color){
      const p=point(i);box(ctx,v.x(p.x)-30,v.y(p.y)-30,60,60,8,'#60c2ff33','#087bb2',3);
    }
  }
  ctx.restore();
}
function drawVenue(v,g) {
  const ctx=v.ctx;
  fieldFloor(v,g);
  if(g.mode==='baths') {
    POOLS.forEach((p,i)=>{
      const x=v.x(p.x),y=v.y(p.y),n=g.count(p),c=n>=5?'#ffe262':'#81d4fa';
      box(ctx,x+1,y+1,208,208,16,n>=5?'#ffca5820':'#7bdaff22',INK,7);
      box(ctx,x+1,y+1,208,208,16,null,c,4.5);
      for(const [dx,dy] of [[0,0],[210,0],[0,210],[210,210]])oval(ctx,x+dx,y+dy,6,6,c,INK,2);
      for(let j=0;j<3;j++){
        const t=(g.t*.8+j*.3+i*.7)%1;
        v.bubble(ctx,x+185+Math.sin(t*10)*8,y+175-t*52,4+3*t);
      }
      box(ctx,x+53,y-25,104,32,13,c,INK,3);
      label(ctx,'甲乙丙'[i]+'池  '+n+'/9',x+105,y-9,18);
    });
  } else if(g.mode==='beat'){
    const z=g.spot();
    const x=v.x(z.x),y=v.y(z.y);
    const good=g.count(z)>=8;
    const glow=good?'#fff891':'#bc95ff';
    const scale=g.t%1;
    box(ctx,v.left,v.top,700,700,4,'#302e7517');
    const gradient=ctx.createRadialGradient(x+140,y+140,30,x+140,y+140,194);
    gradient.addColorStop(0,'#ffffff30');gradient.addColorStop(1,'#fde4fc80');
    box(ctx,x+3,y+3,274,274,12,gradient,INK,8);
    box(ctx,x+3,y+3,274,274,12,null,glow,5);
    for(let d=0;d<4;d++)for(let k=0;k<6;k++){
      const u=(k+.5)*46;
      const px=x+[u,278,u,2][d],py=y+[2,u,278,u][d];
      oval(ctx,px,py,4.8,4.8,(k+Math.floor(g.t*5))%3?'#fff7ca':'#ff568f',INK,1.4);
    }
    if(g.t-g.beatTime<.6){
      ctx.save();ctx.globalAlpha=1-scale;
      box(ctx,x+scale*25,y+scale*25,280-50*scale,280-50*scale,10,null,'#fff689',9);ctx.restore();
    }
    const secs=Math.ceil((g.lightIndex+1)*10-g.t);
    box(ctx,x+68,y-16,144,34,9,glow,INK,3);
    label(ctx,g.count(z)+' 格 · '+secs+'秒',x+140,y+1,19);
    if(secs<=2) {
      const next=g.spot(1);
      ctx.setLineDash([11,8]);
      box(ctx,v.x(next.x)+6,v.y(next.y)+6,268,268,14,'#f099e813','#933c90',4);
      ctx.setLineDash([]);
      box(ctx,v.x(next.cx)-40,v.y(next.cy)-13,80,26,6,'#ffe8fc',INK,2);
      label(ctx,'下一站',v.x(next.cx),v.y(next.cy),16);
    }
  } else if(g.mode==='express') {
    for(const team of [FROG,OTTER]){
      const home=BASKETS[team],x=v.x(home.x),y=v.y(home.y);
      const c=team===FROG?'#ffde4b':'#73ceff',d=team===FROG?-1:1;
      box(ctx,x-34,y-66,68,132,13,c+'52',INK,3);
      box(ctx,x-31,y-62,62,124,11,null,c,5);
      for(let k=-1;k<=1;k++)arrow(ctx,x-d*69,y+k*34,14,d===1?0:Math.PI,c);
      box(ctx,x-29,y-14,58,40,6,c,INK,3);
      box(ctx,x-33,y-21,66,12,4,'#fffdea',INK,3);
      label(ctx,g.side===team?'我方':team===FROG?'黄筐':'蓝筐',x,y+9,17);
    }
    const p=g.parcel,carrier=g.rollActor;
    if(carrier) {
      const goal=BASKETS[carrier.team];
      const a=Math.atan2(goal.y-carrier.y,goal.x-carrier.x);
      if(g.player.team===carrier.team) {
        ctx.save();ctx.setLineDash([8,10]);ctx.strokeStyle=carrier.team===FROG?'#b9870a':'#1788cd';ctx.lineWidth=4;
        ctx.beginPath();ctx.moveTo(v.x(carrier.x),v.y(carrier.y));ctx.lineTo(v.x(goal.x),v.y(goal.y));ctx.stroke();ctx.restore();
        arrow(ctx,v.x(carrier.x)+Math.cos(a)*57,v.y(carrier.y)+Math.sin(a)*57,18,a,carrier.team===FROG?'#ffda42':'#84d8ff');
      }
    } else {
      const x=v.x(p.x),y=v.y(p.y);
      oval(ctx,x,y,48,23,'#ffd85a4f','#a06113',3);
      if(p.ready>g.t){
        box(ctx,x-52,y-13,104,27,7,'#fff7ca',INK,2);
        label(ctx,'到货 '+(p.ready-g.t).toFixed(1),x,y,16);
      }
    }
  }
  for(const cast of g.casts)if(cast.zone){
    const z=cast.zone;
    const color=cast.team===FROG?'#ffe133':'#20c0ff';
    ctx.save();ctx.setLineDash([7,5]);
    box(ctx,v.x(z.x)+6,v.y(z.y)+6,198,198,12,color+'48',INK,4);ctx.restore();
    graphic(ctx,'pail',v.x(z.cx),v.y(z.cy)-120*(cast.at-g.t),53,(cast.at-g.t)*5);
  }
  const ev=g.episode;
  if(ev?.id==='pipe'){
    const x=ev.horizontal?0:ev.row,y=ev.horizontal?ev.row:0;
    ctx.save();ctx.globalAlpha=ev.started?clamp(1-(g.t-ev.start),0,1):.7+.24*Math.sin(g.t*14);
    ctx.setLineDash(ev.started?[]:[10,8]);
    box(ctx,v.x(x),v.y(y),ev.horizontal?700:140,ev.horizontal?140:700,6,ev.started?'#29b4e4a8':'#41b5ff36','#1174a6',4);
    ctx.setLineDash([]);
    for(let i=0;i<7;i++){
      const px=v.x(x+1+(ev.horizontal?i*1.28:0)),py=v.y(y+1+(!ev.horizontal?i*1.28:0));
      if(ev.started)v.bubble(ctx,px+Math.sin(i*31+g.t)*18,py+Math.cos(i*21+g.t)*22,17);
      else label(ctx,'!',px,py,37,'#0e638c');
    }
    ctx.restore();
  }
  for(const d of g.drops) {
    const x=v.x(d.x),y=v.y(d.y)-6*Math.sin(g.t*5+d.x);
    if(d.id==='star')graphic(ctx,'star',x,y,68,g.t*1.5);
    else {v.bubble(ctx,x,y,29);spark(ctx,x,y,15,'#fffc9a');}
  }
  for(const w of g.waves){
    const t=(g.t-w.t)/.62;
    const c=w.team===FROG?currentInk(g,1):currentInk(g,3);
    ctx.save();ctx.globalAlpha=Math.max(.03,1-t);
    const rad=w.size*70*(.5+t*.64);
    oval(ctx,v.x(w.x),v.y(w.y),rad,rad*.85,c+'37',c,6);
    for(let j=0;j<11;j++){
      const angle=j*6.28/11+t*.51;
      const dx=Math.cos(angle)*rad,dy=Math.sin(angle)*rad*.85;
      spark(ctx,v.x(w.x)+dx,v.y(w.y)+dy,10*(1-t)+3,j%2?c:'#fff9e0',4,t*2,1);
    }
    ctx.restore();
  }
}
function drawAir(v,g) {
  if(g.puck)drawPuck(v,g);
  if (g.parcel&&!g.rollActor&&g.parcel.ready<=g.t) {
    const x=v.x(g.parcel.x),y=v.y(g.parcel.y)-16+Math.sin(g.t*6)*6;
    graphic(v.ctx,'roll',x,y,78,-.2+Math.sin(g.t*2)*.18);
    spark(v.ctx,x-36,y-20,10+Math.sin(g.t*7)*2);
  }
}
