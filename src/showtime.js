// The scenery is painted in the same logical coordinates as the 10×10 board.
function sideProps(ctx,x,side,mode){
  if(mode==='rink'){
    for(const [y,size] of [[95,56],[182,32],[637,41],[713,62]]){
      ctx.save();ctx.translate(x,y);ctx.rotate(.22*side+y*.015);
      for(let k=0;k<6;k++){
        ctx.rotate(Math.PI/3);
        ribbon(ctx,[0,0,0,-size],'#fffefa',4);
        for(const d of [-1,1])ribbon(ctx,[0,-size*.55,size*.26*d,-size*.76],'#fffefa',3);
      }
      oval(ctx,0,0,8,8,'#8edffb',INK,2);ctx.restore();
    }
    const color=side?'#72caf5':'#ffdc52';
    box(ctx,x-39,252,78,286,18,color,INK,5);
    box(ctx,x-30,264,60,262,12,'#effdff',INK,3);
    for(let i=0;i<3;i++)label(ctx,(side?'蓝队门':'黄队门')[i],x,306+i*43,31);
    graphic(ctx,'skate',x,464,81,side?-.15:.15);
  }else{
    for(let i=0;i<3;i++)graphic(ctx,'washer',x,108+i*143,143,0);
    box(ctx,x-52,491,104,109,22,'#f9df86',INK,4);
    box(ctx,x-49,540,98,59,12,'#ee8ca4',INK,4);
    for(let i=0;i<5;i++)box(ctx,x-40+i*18,551,9,34,4,'#fff1ca',INK,1.8);
    for(let i=0;i<9;i++)oval(ctx,x-38+(i*23)%79,505-(i*14)%48,12+i%6,12+i%6,'#ebfffb',INK,2.5);
    graphic(ctx,'pudding',x,685,107,-.08);
  }
}
function drawBlades(ctx,x,y,d){
  for(const i of [-1,1]){
    ctx.save();ctx.translate(x+i*10,y-1);ctx.scale(d,1);
    box(ctx,-9,-9,17,10,4,'#f9fdff',INK,2);
    box(ctx,-11,-3,24,6,3,'#51b2fa',INK,1.7);
    ctx.beginPath();ctx.moveTo(-11,7);ctx.lineTo(10,7);ctx.lineTo(14,4);
    ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.stroke();
    ctx.restore();
  }
}
function hockeyStick(ctx,x,y,d){
  ctx.save();ctx.translate(x,y);ctx.scale(d,1);
  ribbon(ctx,[3,-46,33,-4,59,-4],'#ffdb4f',4);
  box(ctx,38,-11,22,12,4,'#fc6c93',INK,2);ctx.restore();
}
function iceFloor(v,g){
  const ctx=v.ctx,x=v.left,y=v.top;
  ctx.save();ctx.beginPath();ctx.rect(x,y,700,700);ctx.clip();
  ctx.fillStyle='#fff9';
  for(const [i,j] of [[20,40],[300,100],[110,390],[518,445],[30,645],[515,680]]){
    ctx.save();ctx.translate(x+i,y+j);ctx.rotate(-.52);
    for(let k=0;k<3;k++)box(ctx,k*16,k*18,136-k*29,6-k,2,'#ffffff7e');
    ctx.restore();
  }
  for(const [k,tint] of [[.25,'#65abde'],[.5,'#ed7796'],[.75,'#65abde']]){
    box(ctx,x+700*k-3,y,6,700,0,tint+'8f');
  }
  for(const a of [.21,.79])for(const b of [.24,.76]){
    oval(ctx,x+700*a,y+700*b,57,57,null,'#e66e908c',4);
    oval(ctx,x+700*a,y+700*b,8,8,'#e46d8a93');
  }
  oval(ctx,x+350,y+350,96,96,'#84bdfa20','#3885b6b0',5);
  oval(ctx,x+350,y+350,86,86,null,'#4790be61',2);
  oval(ctx,x+350,y+350,12,12,'#499fd5');
  for(const side of [0,1]){
    ctx.save();ctx.translate(x+700*side,y+350);ctx.scale(side?-1:1,1);
    const color=side?'#61befe':'#ffd544';
    oval(ctx,0,0,115,118,color+'59',INK,4);
    box(ctx,-8,-102,43,204,9,'#fcfdffb3',INK,5);
    ctx.save();ctx.beginPath();ctx.rect(-8,-100,38,200);ctx.clip();
    for(let j=-150;j<170;j+=19)for(let d of [-1,1]){
      ctx.beginPath();ctx.moveTo(-10,j);ctx.lineTo(50,j+d*51);ctx.strokeStyle='#38728e9c';ctx.lineWidth=1.8;ctx.stroke();
    }
    ctx.restore();box(ctx,-4,-98,34,196,5,null,color,5);
    for(const dy of [-57,0,57])arrow(ctx,63,dy,17,Math.PI,color);
    ctx.restore();
  }
  for(const p of g.trace){
    const f=1-(g.t-p.t)/.46;
    ctx.save();ctx.globalAlpha=f*.8;ctx.translate(v.x(p.x),v.y(p.y));ctx.rotate(Math.atan2(p.dy,p.dx));
    for(const d of [-1,1]){
      box(ctx,-15,d*8,24,4,2,p.blade?'#288ace77':'#7bb9d952');
      box(ctx,-15,d*8-3,25,3,1,'#ffffff');
    }
    ctx.restore();
  }
  ctx.restore();
}
function drawPuck(v,g){
  const p=g.puck,ctx=v.ctx,x=v.x(p.x),y=v.y(p.y);
  if(g.t<p.ready){
    box(ctx,x-76,y+35,152,39,11,'#fffbe5',INK,3);
    label(ctx,'开球 '+(p.ready-g.t).toFixed(1),x,y+54,22);
  }
  const speed=Math.hypot(p.vx,p.vy);
  if(speed>1){
    for(let i=5;i>=1;i--)oval(ctx,x-p.vx*i*2.3,y-p.vy*i*2.3,19-i*2,13-i,'#56a7f945');
  }
  const ready=stickReady(g,g.player);
  const tint=p.last==null?'#ff7f9c':p.last<2?'#ffda4c':'#69cfff';
  const r=29+Math.sin(7*g.t)*4;
  oval(ctx,x,y,r,r,null,ready?'#ff6492':'#ffffff',ready?6:3);
  shade(ctx,x,y+10,32,12);
  oval(ctx,x,y+6,22,15,INK,INK,3);
  oval(ctx,x,y-1,22,15,tint,INK,4);
  oval(ctx,x,y-3,14,9,INK);
  spark(ctx,x-3,y-5,8,'#fffbd2',4,0,0);
  if(ready){for(const i of [-1,1])spark(ctx,x+29*i,y-20,10,'#ffdc4c');}
}
function aimShot(v,g,dir){
  const ctx=v.ctx,p=g.puck,x=v.x(p.x),y=v.y(p.y);
  const sign=g.side===FROG?1:-1;
  const toward=dir===(sign>0?0:2);
  const angle=toward?Math.atan2(5-p.y,sign*Math.max(.8,Math.abs((sign>0?10:0)-p.x))):Math.atan2(DIRECTIONS[dir][1],DIRECTIONS[dir][0]||.35*sign);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const length=g.player.charge?175:96;
  ctx.setLineDash([8,5]);
  ctx.beginPath();ctx.moveTo(31,0);ctx.lineTo(length,0);ctx.lineWidth=5;ctx.strokeStyle=INK;ctx.stroke();ctx.setLineDash([]);
  arrow(ctx,length,0,18,0,g.strongReady(g.player)?'#56ffac':'#ffe454');
  ctx.restore();
}
function beltFloor(v,g){
  const ctx=v.ctx;
  for(const row of [2,7]){
    const x=v.x(1),y=v.y(row),d=beltDirection(g.t,row===2);
    box(ctx,x,y+6,560,58,13,'#59c4cf2f',INK,3.5);
    for(const i of [0,1]){
      box(ctx,x+6,y+6+i*51,548,6,3,'#455f82');
      for(let k=0;k<23;k++)box(ctx,x+9+k*23.6,y+7+i*51,12,3,1,'#d2f1ef');
    }
    for(let k=0;k<8;k++){
      const pos=22+(k*65+g.t*d*44+5200)%520;
      arrow(ctx,x+pos,y+36,13,d>0?0:Math.PI,d>0?'#85dafa':'#ffdc59');
    }
  }
}
function bathVent(v,g){
  const {next,pool,to}=ventInfo(g),p=POOLS[pool],q=POOLS[to],ctx=v.ctx;
  const x=v.x(p.cx),y=v.y(p.cy),angle=Math.atan2(q.cy-p.cy,q.cx-p.cx);
  if(next-g.t<3){
    const value=Math.ceil(next-g.t);
    oval(ctx,x,y,46,37,'#fffac9bb',INK,3);oval(ctx,x,y,40,31,null,'#ff9983',5);
    label(ctx,value,x,y,36);
    arrow(ctx,x+Math.cos(angle)*69,y+Math.sin(angle)*69,24,angle,'#ffce44');
    for(let k=0;k<7;k++){
      const a=g.t*3+k*.898;
      v.bubble(ctx,x+59*Math.cos(a),y+48*Math.sin(a),8+k%5);
    }
  }
  if(g.fountain){
    const event=g.fountain,source=POOLS[event.from],age=g.t-event.start;
    const u=v.x(source.cx),w=v.y(source.cy);
    ctx.save();ctx.globalAlpha=1-age;
    for(let i=-3;i<=3;i++){
      const size=1-Math.abs(i)*.13;
      ribbon(ctx,[u,w,u+i*8,w-60*size,u+i*22,w-160*size*Math.sin(age*3.14)],i%2?'#55d6fe':'#bfffea',12);
    }
    for(let i=0;i<17;i++)v.bubble(ctx,u+71*Math.sin(i*2.34)*age,w-210*age+(i%5)*13,10+i%7);
    ctx.restore();
  }
}
function rotationPose(g,p){
  if(!g.turning||!inDrum(p))return p;
  const t=clamp(g.turning.clock/.48,0,1),turn=(t*t*(3-2*t)-1)*Math.PI/2;
  return {x:5+(p.x-5)*Math.cos(turn)-(p.y-5)*Math.sin(turn),y:5+(p.x-5)*Math.sin(turn)+(p.y-5)*Math.cos(turn)};
}
function drumFloor(v,g){
  const ctx=v.ctx,cx=v.x(5),cy=v.y(5);
  const target=laundryTarget(g),count=g.count(target),mark=count>=LAUNDRY_GOAL?'#ffbd33':'#549de0';
  box(ctx,cx-211,cy-211,422,422,28,'#f465ba13',INK,6);
  box(ctx,cx-204,cy-204,408,408,22,null,'#f39aba',6);
  for(let k=0;k<4;k++){
    ctx.save();ctx.translate(cx,cy);ctx.rotate(k*Math.PI/2);
    for(let i=-3;i<=3;i++)oval(ctx,i*49,-207,5.5,5.5,(i+k+Math.floor(g.t*6)+9)%3?'#fffaeb':'#ffcc5e',INK,1.4);
    arrow(ctx,184,-184,19,.7,'#fe83a8');
    ctx.restore();
  }
  const x=v.x(target.x),y=v.y(target.y);
  ctx.save();ctx.setLineDash([14,8]);
  box(ctx,x+7,y+7,target.w*70-14,target.h*70-14,14,mark+'2c',mark,6);
  ctx.restore();
  box(ctx,cx-97,cy-252,194,40,9,'#ffc2cc',INK,3);
  label(ctx,'↑  出口　'+Math.ceil(6-g.t%6)+' 秒转',cx,cy-231,20);
  const tx=v.x(target.cx),ty=v.y(target.cy);
  box(ctx,tx-58,ty-16,116,32,7,'#fffbde',INK,3);
  label(ctx,'将出 '+count+'/12',tx,ty,18);
  oval(ctx,cx,cy,49,49,'#fff9ef8f','#b64989',4);
  for(let i=0;i<3;i++){
    const a=i*2.094+g.t*1.6;
    arrow(ctx,cx+35*Math.cos(a),cy+35*Math.sin(a),15,a+Math.PI/2,'#ffb6d4');
  }
}
function drawSpin(v,g){
  const t=g.turning.clock/.48,ctx=v.ctx,x=v.x(5),y=v.y(5);
  ctx.save();ctx.translate(x,y);ctx.rotate(t*Math.PI/2);
  ctx.globalAlpha=Math.sin(Math.PI*t);
  for(let i=0;i<4;i++){
    ctx.rotate(Math.PI/2);ctx.beginPath();ctx.arc(0,0,178,0,1.21);ctx.strokeStyle='#fffcd3';ctx.lineWidth=11;ctx.stroke();
    arrow(ctx,59,168,24,2.82,'#ffbbdf');
  }
  ctx.restore();
}
function fieldFloor(v,g){
  if(g.mode==='rink')iceFloor(v,g);
  if(g.mode==='laundry')drumFloor(v,g);
  if(g.mode==='express')beltFloor(v,g);
  if(g.mode==='baths')bathVent(v,g);
  for(const p of g.footprints){
    const alpha=clamp(1-(g.t-p.t)/.5,0,1);
    v.ctx.save();v.ctx.globalAlpha=alpha;
    oval(v.ctx,v.x(p.x),v.y(p.y),19*alpha+6,7*alpha+3,null,g.colors?.[p.id]||'#88ecff',3);
    v.ctx.restore();
  }
}
function drawDive(v,g,a,x,y){
  const ctx=v.ctx,ring=g.colors?.[a.id]||'#ffe766',f=a.team===FROG;
  oval(ctx,x,y+1,33,14,ring,INK,3);
  oval(ctx,x,y,24,8,null,'#fffbde',2.5);
  oval(ctx,x,y-13,16,15,ring,INK,3);
  if(!f)box(ctx,x-19,y-28,35,9,4,'#297ae6',INK,2.3);
  oval(ctx,x+5*a.face,y-16,8,9,f?'#95dc65':'#fffadf',INK,1.4);
  oval(ctx,x+7*a.face,y-15,4.4,5.1,INK);
  for(let i=0;i<4;i++)v.bubble(ctx,x-31*a.face+Math.sin(i)*8,y-(g.t*75+i*18)%49,4+i%3);
  if(a===g.player){
    box(ctx,x-30,y-62,60,26,6,INK);
    label(ctx,'我 · 潜',x,y-49,15,'#fffddd');
  }else if(g.online&&a.human){
    box(ctx,x-21,y-62,42,26,6,ring,INK,2);
    label(ctx,a.name,x,y-49,18);
  }
}

function drawDance(v,g){
  const ctx=v.ctx,d=g.dance,w=v.width,h=v.height,c=w/2,t=d.clock;
  const phase=(t-SWAY_BEATS[0])/.45,step=Math.floor(phase+.5);
  const bounce=Math.pow(Math.max(0,Math.cos(phase*Math.PI*2)),2);
  const dark='#212351',lemon='#ffe665',pink='#ff81ac',mint='#7ef1d3';
  const colors=[mint,pink,lemon,'#9cbfff','#daa0ff'];
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  box(ctx,5,5,w-10,h-10,24,dark,INK,9);ctx.clip();
  const bg=ctx.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,dark);bg.addColorStop(.57,'#8255b8');bg.addColorStop(.58,'#55479c');bg.addColorStop(1,'#191f49');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const poly=(color,points,edge=null)=>{
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=4;ctx.stroke();}
  };
  for(let i=0;i<6;i++){
    const u=(i+.5)*w/6,end=u+w*.22*Math.sin(t*2.5+i*4);
    poly(colors[i%5]+'42',[u-20,0,u+20,0,end+98,510,end-98,510]);
    oval(ctx,u,14,26,16,colors[i%5],INK,5);
  }
  // Tiles get wider and deeper towards the front of the stage.
  const floorPt=(col,row)=>[c+col*w*(.082+row*.015),452+row*26+row*row*6.8];
  for(let j=0;j<6;j++)for(let i=-7;i<7;i++){
    const k=(i+j+step+90)%5;
    poly(colors[k]+(k===1?'ac':'53'),[...floorPt(i,j),...floorPt(i+1,j),...floorPt(i+1,j+1),...floorPt(i,j+1)],dark);
  }
  for(let i=0;i<34;i++){
    const x=(i*283+31)%w,y=25+((103*i+t*(40+i%4*32))%382);
    ctx.save();ctx.translate(x,y);ctx.rotate(i*3+t*1.7);
    if(i%3===0)spark(ctx,0,0,11+i%7,colors[i%5],4,.13,2);
    else box(ctx,-6,-11,11,19,1,colors[i%5],INK,2);
    ctx.restore();
  }
  for(const dir of [-1,1]){
    const x=c+dir*w*.39;
    ribbon(ctx,[x,0,x,80],'#7af5fa',5);
    graphic(ctx,'beat',x,123,132,Math.sin(t*3)*.18);
  }
  ctx.save();ctx.translate(c,118);ctx.rotate(-.045+.03*Math.cos(phase*Math.PI));
  const rw=Math.min(490,w*.57);
  box(ctx,-rw/2, -60,rw,121,21,pink,INK,8);
  box(ctx,-rw/2,-72,rw,119,20,lemon,INK,8);
  for(let i=0;i<13;i++)for(const y of [-60,34])
    oval(ctx,(i-6)*(rw-65)/12,y,5.3,5.3,(i+step)%2?'#fffdee':'#ff927d',INK,1);
  label(ctx,'全员摇摆！',8,-12,65+bounce*2);
  ctx.restore();
  // The cleaner gets a solo between the two rows. Gameplay positions never change.
  const sway=Math.sin(phase*Math.PI),up=Math.max(0,Math.sin((phase+.28)*Math.PI*2));
  shade(ctx,c,412,86,22);
  sprite(ctx,OTTER,4,c+21*sway,412-25*up,.39,sway>0?-1:1,sway*.16);
  for(const i of [0,3,1,2]){
    const a=g.actors[[1,0,2,3][i]],frog=a.team===FROG,front=i===1||i===2;
    const base=front?555:473,flip=i<2?1:-1;
    const x=w*[.14,.355,.64,.86][i]+sway*12;
    const dist=Math.max(0,Math.sin((phase+.24+(front?0:.5))*Math.PI*2));
    const y=base-31*dist,angle=sway*(front?1:-1)*.18;
    const pose=frog?(front&&step>=2?7:dist>.46?3:step%2?1:2):(dist>.14?3:1);
    const scale=Math.min(1,w/929)*(front?.625:.507)*(frog?1:.98);
    oval(ctx,x,base-5,front?114:91,25,front?'#fffad76e':'#b6f6f978',dark,3);
    shade(ctx,x,base-7,87,22);
    sprite(ctx,a.team,pose,x,y,scale,flip,angle,1,a.skin);
    if(a===g.player||g.online&&a.human){
      const top=y-390*scale-20;
      const tagX=x+angle*300*scale;
      const me=a===g.player;
      box(ctx,tagX-26,top-17,52,35,10,me?mint:g.colors[a.id],INK,4);
      label(ctx,me?'我':a.name,tagX,top,24);
    }
  }
  box(ctx,c-315,580,630,201,29,'#181f4aee','#bea2fc',5);
  const good=d.taps.length,full=good===4;
  const status=full?'四拍全中！绝招 +20':t>2.17?(good?'踩中 '+good+' 拍　绝招 +'+good*4:'收！继续比赛'):'看灯亮起，点「踩拍」或空格';
  label(ctx,status,c,616,31,full?lemon:'#fffbdc');
  for(let i=0;i<4;i++){
    const x=c+(i-1.5)*142,y=705,delta=SWAY_BEATS[i]-t;
    const hit=d.taps.includes(i),now=Math.abs(delta)<=.215&&!hit,past=delta<-.215;
    const fill=hit?mint:now?lemon:past?'#756899':'#ffe8f1';
    if(now){
      oval(ctx,x,y,55,55,pink,INK,3);
      oval(ctx,x,y,48,48,null,'#fffdf1',4);
    }else if(delta>0&&delta<.5)oval(ctx,x,y,50+delta*21,50+delta*21,null,lemon,4);
    oval(ctx,x,y,42,42,fill,INK,5);
    if(hit){
      ribbon(ctx,[x-21,y,x-5,y+16,x+21,y-15],lemon,9);
      spark(ctx,x+33,y-29,16,lemon);
    }else label(ctx,String(i+1),x,y,now?47:40,past?'#dfd2f5':INK);
  }
  ctx.restore();
}
