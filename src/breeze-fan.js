// An unruly motor and a close-up of the same red power switch.
function pierTip(t){
  return -1.42*breezeEase(t,0,.31)+.23*breezeEase(t,.31,.435)-.23*breezeEase(t,.435,.56);
}
function pierSwitch(c,x,y,scale,press){
  c.save();c.translate(x,y);c.scale(scale,scale);
  oval(c,0,24,86,30,'#044470',INK,6);
  oval(c,0,16,81,27,'#ffdb61',INK,5);
  const top=-19+press*28;
  box(c,-66,top,132,25-top,12,'#c32042',INK,5);
  oval(c,0,top,66,23,press?'#df2243':'#ff4f60',INK,6);
  c.beginPath();c.ellipse(0,top,52,15,0,-2.95,-2.05);
  c.strokeStyle='#ffdbca';c.lineWidth=5;c.stroke();
  c.beginPath();c.ellipse(0,top,18,8,0,-1.04,4.18);c.lineWidth=4;c.strokeStyle='#fffbe8';c.stroke();
  teaStroke(c,'#fffbe8',4,0,top-10,0,top-1);
  c.restore();
}
function pierSmoke(c,x,y,age,k,billowing){
  c.save();c.translate(x,y);
  for(let i=0;i<(billowing?10:4);i++){
    const u=(i*.391+age*(billowing?.96:1.15))%1;
    const r=(26+u*127)*k*(billowing?1.35:.68);
    c.globalAlpha=Math.sin(Math.PI*u)*(billowing?.94:.69);
    const px=k*(75*Math.sin(i+u*6)-u*128),py=-k*(134+u*(billowing?737:370));
    oval(c,px,py,r,r*.94,billowing?'#fcf7e3':'#ffe5c6','#6e6677',5*k);
    oval(c,px-r*.15,py-r*.29,r*.61,r*.43,'#ffffffdb');
  }
  c.restore();
}
function pierSignals(c,w,g,still){
  const mid=w*.5,headline=Math.min(81,w/6.4),size=Math.min(49,w/9.4);
  if(g.fault){
    if(g.fault==='topple'&&g.time>.27&&!still)burstAt(c,w*.73,w<730?568:650,86,g.time-.27);
    popWords(c,g.fault==='topple'?'哐当！':'冒烟了！',mid,129,headline,'#fff25b',-.067);
    return;
  }
  if(g.held>=PIER_WARN||g.heat+PIER_HEAT>=1){
    const danger=g.held>=PIER_WARN;
    const s=still?1:1+Math.sin(g.age*18)*.048;
    popWords(c,danger?'快松手！':'烫烫烫！',mid,105,size*s,'#ffeb4e',-.069);
    teaYell(c,mid-size*2.27,117,size*.84,-1);
    teaYell(c,mid+size*2.27,86,size*.84,1);
  }else if(g.phase==='suspense'){
    for(let k=0;k<Math.min(3,1+Math.floor(g.time*5));k++)oval(c,mid+(k-1)*35,119,10,10,'#fffbe6',INK,4.5);
  }else if(g.puff>0){
    const u=1-g.puff/.41;
    const x=Math.min(w*.72,w-1.6*size);
    c.save();
    c.globalAlpha=1-breezeEase(u,.42,1);
    const px=still?x:x+54*(1-u),py=still?320:373-111*u;
    popWords(c,g.taps===5?'嗯？':g.taps===9?'嘘…':'呼',px,py,size*(.72+g.power*.33),'#fff6d6',.095);
    c.restore();
  }
}
// Coordinates in the keeper illustration. The moving switch top stays under
// the index fingertip through contact, then clicks down with the finger.
function pierCloseup(w,t,still){
  const k=Math.min(.589,w/1080);
  const key=Math.min(1.22,w/490);
  const x=Math.max(.191*w,w/2-254),y=634;
  const enter=still?1:breezeEase(t,PIER_CUT,1.47);
  const down=still?Number(t>=PIER_OFF):breezeEase(t,1.51,PIER_OFF);
  const dip=still?Number(t>=PIER_OFF):breezeEase(t,PIER_OFF-.082,PIER_OFF);
  const fx=x+(1-enter)*(w-x+130);
  const fy=y-29*(1-down)+28*key*dip;
  return {x,y,k,key,fx,fy,dip,enter};
}
function pierShutdown(c,w,g,still){
  const t=g.time,off=t>=PIER_OFF,hot=g.fault==='heat';
  const {k,key,x,y,fx,fy,dip}=pierCloseup(w,t,still);
  c.save();
  // A physical console on the pier, with the blade assembly behind the hand.
  const r=Math.min(1.05,w/1170),mx=x-246*r,my=460;
  // The fan is planted behind the counter, including on a tall phone.
  const stem=mx+88*r;
  box(c,stem-32*r,my+64*r,64*r,314,16*r,'#28c9c2',INK,7*r);
  teaStroke(c,'#93fff0',9*r,stem-12*r,my+122*r,stem-12*r,677);
  c.save();
  c.translate(mx,my);c.scale(r,r);
  if(!hot)c.rotate(-.26);
  c.drawImage(BREEZE_ART.pumps,705,276,541,606,-189,-278,541,606);
  fanRotor(c,g.spin,g.wind);
  c.restore();
  if(hot&&t<PIER_OFF+.35)pierSmoke(c,mx+30,my-160*r,g.age,.52,true);
  const art=BREEZE_ART.keeper;
  c.drawImage(art,fx-127*k,fy-1113*k,1254*k,1254*k);
  box(c,-15,660,w+30,136,14,'#ffdf9c',INK,7);
  for(let i=0;i<5;i++)teaStroke(c,'#cf9660',2,0,682+i*18,w,682+i*18);
  const base=Math.min(1.27,w/480);
  c.save();c.translate(x,665);c.scale(base,base);
  box(c,-161,-7,322,91,23,'#098fa9',INK,7);
  oval(c,0,9,161,43,'#70f3df',INK,7);
  oval(c,116,8,12,8,off?'#35657a':'#ffef40',INK,4);
  c.restore();
  // Draw the control first, then lay the fingertip over its rim.
  pierSwitch(c,x,y+19*key,key,dip);
  c.save();c.beginPath();c.rect(fx-91*k,fy-150*k,192*k,161*k);c.clip();
  c.drawImage(art,fx-127*k,fy-1113*k,1254*k,1254*k);c.restore();
  if(!off&&t<1.4){
    popWords(c,hot?'谁开的？':'谁干的？',Math.max(w*.26,x),140,Math.min(62,w*.088),'#ffe945',-.06);
  }
  if(off){
    const font=Math.min(57,w*.083),bw=font*5.58,bh=font*1.93;
    const cx=clamp(x,w*.026+bw/2,w-bw/2-9),cy=w<650?101:146;
    c.save();c.translate(cx,cy);c.rotate(-.074);
    oval(c,0,7,bw*.51,bh*.53,INK);
    oval(c,0,0,bw*.51,bh*.53,'#fffce2',INK,6);
    c.beginPath();c.moveTo(bw*.34,bh*.31);c.lineTo(bw*.49,bh*.76);c.lineTo(bw*.46,bh*.15);c.fillStyle='#fffce2';c.fill();c.strokeStyle=INK;c.lineWidth=5;c.stroke();
    label(c,hot?'烤我呢？':'这叫微风？',0,1,font,INK);c.restore();
    if(!still)burstAt(c,x,y,83,t-PIER_OFF);
    popWords(c,'咔哒',x+Math.min(180,w*.26),596,Math.min(53,w*.082),'#ffe74c',.085);
  }
  c.restore();
}
