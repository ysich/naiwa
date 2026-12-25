const INK='#123554';
const FROG_FRAMES=[
  [110,31,243,382],[540,35,257,378],[997,35,243,378],[1430,7,245,392],
  [94,506,257,356],[531,480,283,338],[979,472,250,390],[1396,520,302,354]
];
const OTTER_FRAMES=[
  [68,24,333,387],[477,66,369,343],[901,82,446,326],[1375,54,360,375],
  [52,522,382,306],[558,502,220,331],[951,527,294,285],[1381,484,320,365]
];
const COLOR=[null,'#ffdb49','#fc739c'];
const PING={yellow:'#ffea73',pink:'#ffc2d2',mint:'#c7f5da',white:'#fffbea',blue:'#c9edff'};
const ART={};
const TYPE='"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';

function box(ctx,x,y,w,h,r,fill,stroke,line=2) {
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  if (fill) { ctx.fillStyle=fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth=line; ctx.strokeStyle=stroke; ctx.stroke(); }
}

function oval(ctx,x,y,rx,ry,fill,stroke,line=2) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if (fill) { ctx.fillStyle=fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth=line; ctx.strokeStyle=stroke; ctx.stroke(); }
}

function shade(ctx,x,y,rx,ry,opacity=.3) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,ry/rx);
  const grad=ctx.createRadialGradient(0,0,rx*.18,0,0,rx);
  grad.addColorStop(0,'rgba(18,53,84,'+opacity+')');
  grad.addColorStop(1,'rgba(18,53,84,0)');
  oval(ctx,0,0,rx,rx,grad);
  ctx.restore();
}

function label(ctx, value,x,y,size,color=INK,align='center') {
  ctx.font='900 '+size+'px '+TYPE;
  ctx.textBaseline='middle';
  ctx.textAlign=align;
  ctx.fillStyle=color;
  ctx.fillText(value,x,y);
}

function sprite(ctx,team,frame,x,bottom,scale,flip=1,angle=0,opacity=1,skin=null) {
  const art=skin?atlasFor(team,skin):ART[team];
  if (!(art?.naturalWidth||art?.width)) return;
  const [sx,sy,sw,sh]=(team===FROG?FROG_FRAMES:OTTER_FRAMES)[frame];
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.translate(x,bottom);
  ctx.rotate(angle);
  ctx.scale(flip,1);
  // The otter's swing extends forward past the body anchor.
  const pivot=team===OTTER && frame===2 ? .36 : .5;
  ctx.drawImage(art,sx,sy,sw,sh,-sw*scale*pivot,-sh*scale,sw*scale,sh*scale);
  ctx.restore();
}

function arrow(ctx,x,y,r,heading,fill,stroke=INK) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(heading);
  ctx.beginPath();
  ctx.moveTo(-r,-r*.36);
  ctx.lineTo(r*.06,-r*.36);
  ctx.lineTo(r*.06,-r*.72);
  ctx.lineTo(r,0);
  ctx.lineTo(r*.06,r*.72);
  ctx.lineTo(r*.06,r*.36);
  ctx.lineTo(-r,r*.36);
  ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  if (stroke) { ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke(); }
  ctx.restore();
}

class ArenaView {
  constructor(node) {
    this.canvas=node;
    this.ctx=node.getContext('2d');
    this.room=document.createElement('canvas');
    this.cell=70;
    this.top=59;
    this.height=807;
    this.width=1050;
    this.left=175;
    this.detail=true;
    this.texture=document.createElement('canvas');
    this.texture.width=this.texture.height=57;
    const texture=this.texture.getContext('2d');
    let seed=377;
    for (let dot=0;dot<455;dot++) {
      seed=(seed*16807)%2147483647;
      const x=seed%57;
      seed=(seed*16807)%2147483647;
      const y=seed%57;
      texture.fillStyle=dot%4?'#0b36551d':'#ffffff64';
      texture.fillRect(x,y,dot%13?.9:1.4,1);
    }
  }

  resize() {
    const outer=this.canvas.parentElement.getBoundingClientRect();
    if (!outer.width || !outer.height) return;
    const width=outer.width/outer.height<1.16?806:1050;
    this.detail=width===1050;
    this.width=width;
    this.left=(width-700)/2;
    const cssScale=Math.min(outer.width/width,outer.height/this.height);
    this.displayScale=cssScale;
    const deviceScale=Math.min(window.devicePixelRatio || 1,2.5);
    const margin=Math.max(0,(outer.height-this.height*cssScale)/2);
    const frame=this.canvas.parentElement;
    frame.classList.toggle('room-for-tips',margin>=69);
    frame.style.setProperty('--spare',Math.round(margin)+'px');
    this.canvas.style.width=Math.floor(width*cssScale)+'px';
    this.canvas.style.height=Math.floor(this.height*cssScale)+'px';
    this.canvas.width=Math.ceil(width*cssScale*deviceScale);
    this.canvas.height=Math.ceil(this.height*cssScale*deviceScale);
    this.ctx.setTransform(this.canvas.width/width,0,0,this.canvas.height/this.height,0,0);
    this.inkPattern=this.ctx.createPattern(this.texture,'repeat');
    this.cacheRoom();
  }

  x(x) { return this.left+x*this.cell; }
  y(y) { return this.top+y*this.cell; }

  location(clientX,clientY) {
    const rect=this.canvas.getBoundingClientRect();
    return {x:((clientX-rect.left)*this.width/rect.width-this.left)/this.cell,
      y:((clientY-rect.top)*this.height/rect.height-this.top)/this.cell};
  }

  cacheRoom() {
    const {width:w,height:h,left,top}=this;
    this.room.width=w; this.room.height=h;
    const room=this.room.getContext('2d');
    const floor=room.createLinearGradient(0,0,0,h);
    const v=venueOf(this.mode);
    floor.addColorStop(0,v.walls[0]);
    floor.addColorStop(.59,v.walls[1]);
    floor.addColorStop(1,v.walls[2]);
    box(room,3,4,w-6,h-9,23,floor,INK,6);
    room.save();
    room.beginPath();room.roundRect(7,8,w-14,h-17,19);room.clip();
    for (let x=-5;x<w;x+=48) {
      for (let y=7;y<h;y+=42) {
        box(room,x,y,47,41,2,(x+y)%3?'#c0f0d11d':'#16898b12','#e3f9d897',1.5);
      }
    }
    room.fillStyle=room.createPattern(this.texture,'repeat');
    room.fillRect(0,0,w,h);
    box(room,left-7,top-7,714,714,12,'#60b6a3',INK,4);
    for (let y=0;y<10;y++) {
      for (let x=0;x<10;x++) {
        const pale=v.tile[(x+y)%2];
        box(room,this.x(x)+.5,this.y(y)+.5,69,69,2,pale,'#4a8394',1.2);
        box(room,this.x(x)+4,this.y(y)+4,61,4,2,'#ffffffa6');
      }
    }
    if (this.detail) {
      if(!this.mode||this.mode==='classic') this.fixtures(room);
      else venueProps(room,this);
    }
    box(room,left+190,14,320,28,6,'#e5f4c8',INK,2.5);
    label(room,'‹   '+[...v.name].join(' ')+'   ›',left+350,29,18);
    for (let corner=0;corner<2;corner++) {
      const px=corner?left+690:left+10;
      for (let i=0;i<3;i++) oval(room,px+(corner?-1:1)*i*10,33-i*4,3.6,3.6,'#f9ef9b',INK,1);
    }
    box(room,left+251,h-38,198,23,5,'#258274',INK,2);
    for(let x=left+259;x<left+443;x+=12) box(room,x,h-31,6,9,2,'#a0e7be');
    if (!this.detail) {
      for (const [x,y,r] of [[25,124,12],[w-25,292,10],[24,570,10],[w-23,740,11]]) this.bubble(room,x,y,r);
    }
    room.restore();
  }

  bubble(ctx,x,y,r) {
    oval(ctx,x,y,r,r,'#f0fff3a3','#498b9e',1.7);
    oval(ctx,x-r*.28,y-r*.31,r*.37,r*.25,'#fffef6');
  }

  fixtures(ctx) {
    const right=this.width-163;
    for (let i=0;i<2;i++) {
      const x=29+i*57,y=topOfSink(i);
      box(ctx,x,y,52,41,10,'#2c8591',INK,3);
      box(ctx,x,y-7,52,39,13,'#fff7e5',INK,3);
      oval(ctx,x+26,y+10,19,10,'#97dae0',INK,2);
      box(ctx,x+23,y-16,9,19,3,'#89bed3',INK,2);
      box(ctx,x+31,y-14,9,6,2,'#c1e3e9',INK,2);
    }
    function topOfSink(i) { return 414+i*13; }
    for (let i=0;i<3;i++) {
      const x=right+20+i*15,y=74+i*62;
      box(ctx,x,y,64,66,5,'#426384',INK,3);
      box(ctx,x-4,y-5,63,63,4,i%2?'#7fddc1':'#68cdb7',INK,3);
      box(ctx,x+38,y+20,11,7,2,'#f5edac',INK,1.6);
    }
    for (const [x,y,r] of [[43,110,11],[70,91,15],[55,139,6],[112,522,13],[135,535,7],[right+79,411,12],[right+102,394,6],[right+94,682,18],[right+66,664,9]]) {
      this.bubble(ctx,x,y,r);
    }
    for (const [x,y] of [[50,632],[right+64,514]]) {
      box(ctx,x-17,y,35,23,5,'#fff3d6',INK,2);
      oval(ctx,x,y,20,9,'#fffff3',INK,2);
      oval(ctx,x,y,8,3,'#678da2',INK,1.3);
      box(ctx,x+5,y+10,11,20,3,'#fffff3',INK,1.4);
    }
    for (const [x,y] of [[44,285],[right+72,355]]) {
      box(ctx,x-18,y,47,8,3,'#387f80',INK,2);
      box(ctx,x-13,y-26,13,26,4,'#ffdfa3',INK,2);
      box(ctx,x-9,y-33,7,8,2,'#f6f8e9',INK,2);
      box(ctx,x+7,y-20,13,20,4,'#f98bab',INK,2);
    }
  }

  drawPaint(g) {
    const ctx=this.ctx;
    for (const [index,tile] of g.board.entries()) {
      const pos=rotationPose(g,point(index)),x=this.x(pos.x),y=this.y(pos.y);
      if (tile.color) {
        const wobble=(index*17%13)-6;
        ctx.beginPath();
        ctx.moveTo(x-29,y-26);
        ctx.bezierCurveTo(x-11,y-37+wobble,x+5,y-24,x+29,y-29);
        ctx.bezierCurveTo(x+25,y-7,x+36,y+9,x+28,y+27);
        ctx.bezierCurveTo(x+7,y+30,x-4,y+20+wobble,x-28,y+28);
        ctx.bezierCurveTo(x-30,y+14,x-20,y-3,x-29,y-26);
        ctx.fillStyle=currentInk(g,tile.color);ctx.fill();
        ctx.strokeStyle=tile.color===1?'#916420a8':'#ad3662a0';ctx.lineWidth=1.3;ctx.stroke();
        ctx.fillStyle=this.inkPattern;ctx.fill();
        oval(ctx,x-14,y-16,5,2.4,'#fffceaa8');
        oval(ctx,x+18,y+15,3,2.7,'#fffcee83');
        const style=SKINS[g.actors[tile.color-1].skin]?.pattern;
        if (style==='heart') label(ctx,'♥',x,y+2,18,'#ffeff2d9');
        if (style==='pearls') {
          for(const [dx,dy] of [[0,5],[8,-2],[-7,-4]])oval(ctx,x+dx,y+dy,4,4,'#614374ab');
        }
        if (style==='stars') spark(ctx,x,y,12,'#fff5c1',5,.12,1.2);
        if (style==='shine') spark(ctx,x,y,10,'#f1fff2',4,.15,0);
        const age=g.t-tile.ink;
        if (age<.42) {
          ctx.save();ctx.globalAlpha=(1-age/.42)*.48;
          oval(ctx,x+9*age,y-13,20,11,'#fffff4');
          ctx.restore();
        }
      }
      const flash=g.t-tile.wash;
      if (flash<.38) {
        ctx.save();ctx.globalAlpha=1-flash/.38;
        const wash=SKINS[g.actors[2].skin]?.accent||'#8edbfa';
        box(ctx,x-33,y-33,66,66,6,wash+'be',wash,2);
        label(ctx,g.actors[2].skin==='citrus'?'♥':'✦',x-11,y-7,26,'#f9ffff');
        ctx.restore();
      }
    }
  }

  route(g) {
    const ctx=this.ctx;
    if(g.route){nightPath(this,g);return;}
    for (const [i,step] of g.futureSteps(g.boosted?8:4).entries()) {
      ctx.save();
      ctx.globalAlpha=.69-i*.045;
      ctx.setLineDash([8,6]);
      const x=this.x(step.x), y=this.y(step.y);
      box(ctx,x+6,y+8,58,124,10,'#b1f5f72a','#248aa3',2.4);
      ctx.setLineDash([]);
      arrow(ctx,x+35,y+70,12,step.y%4?Math.PI:0,'#78cddd',null);
      ctx.restore();
    }
    if (g.player.team===OTTER && g.player.item==='battery' && !g.boosted) {
      for (const step of g.futureSteps(12).slice(6)) {
        for (let row=0;row<2;row++) {
          const y=step.y+row;
          if (g.board[y*10+step.x].color) box(ctx,this.x(step.x)+4,this.y(y)+4,62,62,8,'#5cc8fe44','#146eb0',3);
        }
      }
    }
  }

  spray(g) {
    const ctx=this.ctx;
    for (const jet of g.splatters) {
      const phase=clamp((g.t-jet.t)/.49,0,1);
      const reach=jet.big?3.5:2.6;
      const {dx,dy}=jet;
      ctx.save();
      ctx.beginPath();ctx.rect(this.left,this.top,700,700);ctx.clip();
      ctx.globalAlpha=(1-phase)**.62;
      for(let i=0;i<(jet.big?23:12);i++) {
        const fan=(i*37%19-9)/9;
        const forward=(.38+(i*11%16)/16)*reach*(1-(1-phase)**3);
        const sideways=fan*(jet.big?.67:.28)*(.2+phase);
        const x=this.x(jet.x+dx*forward-dy*sideways);
        const y=this.y(jet.y+dy*forward+dx*sideways)-7-36*phase*(1-phase);
        const r=(4+i%5)*(1-phase*.64);
        oval(ctx,x,y,r*1.3,r*.77,currentInk(g,jet.color),INK,1);
        if (i%3===0) oval(ctx,x-r*.2,y-r*.17,r*.4,r*.23,'#fff9d7');
      }
      ctx.restore();
    }
  }

  portals(g) {
    for (const [i,portal] of PORTALS.entries()) {
      const x=this.x(portal.x),y=this.y(portal.y);
      shade(this.ctx,x,y+11,27,11);
      sprite(this.ctx,OTTER,7,x,y+16,.117,i?1:-1);
      const ready=g.player.warpReady<=g.t;
      box(this.ctx,x-12,y+19,24,17,5,ready?'#fbf3b4':'#d4e7e6',INK,1.7);
      label(this.ctx,i?'乙':'甲',x,y+28,11);
      if (g.actors.some(actor=>actor.warp?.exit===i)) {
        for(let b=0;b<6;b++) {
          const phase=(g.t*2.3+b*.21)%1;
          this.bubble(this.ctx,x+Math.sin(b*3+phase)*23,y-12-phase*55,5+(1-phase)*6);
        }
      }
    }
  }

  supplies(g) {
    for(const rack of g.racks) {
      const x=this.x(rack.x),y=this.y(rack.y);
      box(this.ctx,x-21,y-20,42,50,9,'#376c81',INK,2.2);
      box(this.ctx,x-20,y-24,40,48,8,'#eef5c9',INK,2.2);
      if (g.t>=rack.ready[g.side]) {
        if(rack.label)graphic(this.ctx,rack.item,x,y,39,Math.sin(g.t*3)*.06);
        else sprite(this.ctx,OTTER,rack.item==='battery'?5:6,x,y+17,.1,1,Math.sin(g.t*3)*.06);
      } else {
        label(this.ctx,Math.ceil(rack.ready[g.side]-g.t)+'秒',x,y-1,13);
      }
    }
    for (const trap of g.traps) {
      const x=this.x(trap.x),y=this.y(trap.y);
      box(this.ctx,x+3,y+3,134,134,12,'#fc6f9e50','#ae244e',3);
      sprite(this.ctx,OTTER,6,x+70,y+92,.16);
    }
  }

  swingArea(source,dir,strong,active=false,alpha=1) {
    const ctx=this.ctx;
    const {range,halfAngle}=swingSpec(strong);
    const angle=dir*Math.PI/2;
    const x=this.x(source.x),y=this.y(source.y);
    ctx.save();
    ctx.beginPath();ctx.rect(this.left,this.top,700,700);ctx.clip();
    ctx.globalAlpha=alpha;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.arc(x,y,range*this.cell,angle-halfAngle,angle+halfAngle);
    ctx.closePath();
    ctx.fillStyle=strong?'#88dfff52':'#bcecff47';
    ctx.fill();
    ctx.strokeStyle=active?'#d9faff':'#14618d';
    ctx.lineWidth=active?5:strong?3:2;
    if (!active) ctx.setLineDash([7,5]);
    ctx.stroke();
    ctx.restore();
  }

  preview(g, aim, cancel) {
    const actor=g.player;
    if (actor.warp||actor.diving||g.dance||g.turning) return;
    const charging=!!actor.charge;
    const big=g.strongReady(actor);
    const dir=aim(big);
    const [dx,dy]=DIRECTIONS[dir];
    const ctx=this.ctx;
    if (cancel) return;
    if(g.puck&&stickReady(g,actor)){aimShot(this,g,dir);return;}
    if(charging&&actor.feast){
      for(const i of feastCells(actor,dir,big)){
        const p=point(i),x=this.x(p.x),y=this.y(p.y);
        box(ctx,x-31,y-31,62,62,8,actor.team===OTTER?'#81eafa81':'#ff914e88','#ac4121',3);
        spark(ctx,x,y,12,'#fff39c',4,.1,2);
      }
    }
    if (charging && actor.team===OTTER) {
      this.swingArea(actor,dir,big);
    } else if (charging) {
      const cells=sprayCells(clamp(Math.floor(actor.x),0,9),clamp(Math.floor(actor.y),0,9),dir,big);
      for(const index of cells) {
        const pos=point(index);
        box(ctx,this.x(pos.x)-31,this.y(pos.y)-31,62,62,8,big?'#ffaf5463':'#fff46a6e','#624415',big?3:2);
      }
      const rx=this.x(clamp(actor.x-dx*(big?2:1),.04,9.96));
      const ry=this.y(clamp(actor.y-dy*(big?2:1),.04,9.96));
      oval(ctx,rx,ry,17,17,'#f7fedba9',INK,2);
      arrow(ctx,rx,ry,12,Math.atan2(-dy,-dx),'#fffef1');
    } else if (g.canCharge(actor)) {
      ctx.save();
      ctx.globalAlpha=.7;
      arrow(ctx,this.x(actor.x+dx*.52),this.y(actor.y+dy*.52),11,Math.atan2(dy,dx),actor.team===OTTER?'#8ce8ff':'#fff1a8');
      ctx.restore();
    }
  }

  actor(g, actor) {
    if (actor.warp) return;
    const ctx=this.ctx;
    const {team}=actor;
    const pos=rotationPose(g,actor),x=this.x(pos.x),y=this.y(pos.y);
    if(actor.diving){drawDive(this,g,actor,x,y);return;}
    let height=0, angle=0, frame=0, jitter=0;
    if (team===FROG) {
      if (actor.moving) frame=(Math.floor(actor.walk*3)%2)+1;
      if (actor.charge) { frame=4; jitter=Math.sin(g.t*73)*2.6; }
      if (actor.jump) {
        const phase=clamp((g.t-actor.jump.start)/actor.jump.duration,0,1);
        height=4*phase*(1-phase)*(actor.jump.fountain?122:actor.jump.dash?9:actor.jump.duration>.3?39:21);
        frame=phase<.46?5:3;
        angle=actor.face*.15*Math.sin(phase*Math.PI);
      }
      if (actor.reaction>g.t && !actor.jump) frame=6;
      if (g.winner===FROG) frame=7;
    } else {
      if (actor.moving) {
        frame=1;
        height=Math.abs(Math.sin(actor.walk*10))*5;
        angle=Math.sin(actor.walk*10)*.034;
      }
      if(actor.jump){
        const phase=clamp((g.t-actor.jump.start)/actor.jump.duration,0,1);
        height=4*phase*(1-phase)*(actor.jump.fountain?113:19);
        frame=actor.jump.fountain?3:1;
        angle=actor.face*.18*Math.sin(phase*Math.PI);
      }else if (actor.strike>g.t) {
        frame=2;
        if (actor.strongStrike) this.swingArea(actor.swingOrigin,actor.swingOrigin.dir,true,true,(actor.strike-g.t)/.42);
      }
      else if (actor.surprise>g.t || actor.reaction>g.t) frame=3;
      if (actor.charge) { frame=0; jitter=Math.sin(g.t*73)*2.6; }
    }
    const ring=g.colors?.[actor.id]||['#ffe45d','#fb80ab','#75d8f8','#b2c6ff'][actor.id];
    shade(ctx,x,y+5,36+height*.12,15,.42-height*.004);
    oval(ctx,x,y+1,24,10,ring+'88',INK,2.2);
    oval(ctx,x,y+1,20,6,null,ring,3);
    if (g.player===actor) {
      oval(ctx,x,y+1,29,13,null,'#fffcee',4);
      oval(ctx,x,y+1,29,13,null,INK,1.5);
    }
    if (team===FROG && actor.immune>g.t) {
      oval(ctx,x,y-25,27,37,null,g.t<actor.ban?'#e95185b9':'#70d7ee93',2.5);
    }
    if (actor.guard>g.t) oval(ctx,x,y-28,30,40,'#aff5da33','#258b7ca9',3);
    const flip=team===OTTER && frame!==2 ? -actor.face : actor.face;
    if(actor.flashUntil>g.t) {
      const radius=50+Math.sin(g.t*16)*6;
      oval(ctx,x,y,radius,radius*.65,ring+'50',INK,2);
      for(let i=0;i<5;i++)spark(ctx,x+Math.cos(g.t*7+i*1.257)*radius,y+Math.sin(g.t*7+i*1.257)*radius*.65,8,ring,4,g.t);
    }
    if(SKINS[actor.skin]?.challenge&&actor.moving&&!g.turning){
      for(let j=0;j<4;j++){
        const t=(g.t*1.95+j/4)%1;
        spark(ctx,x-actor.face*(21+t*36),y-19-height+Math.sin(j*4)*17-9*t,
          10-t*8,j%2?'#fffcdd':'#ffe353',5,t*3,1.7);
      }
    }
    if(g.puck&&actor.skates)angle+=clamp(actor.vx*.032,-.18,.18);
    sprite(ctx,team,frame,x+jitter,y+1-height,team===FROG?.216:.207,flip,angle,1,actor.skin);
    if(g.puck&&actor.skates)drawBlades(ctx,x,y-height,actor.face);
    if(g.puck&&actor.strike>g.t)hockeyStick(ctx,x,y,actor.face);
    if (actor.id===1 || actor.id===3) {
      box(ctx,x+14,y-19-height,15,14,4,ring,INK,1.4);
      label(ctx,actor.id===1?'★':'Ⅱ',x+21.5,y-11.5-height,10);
    }
    this.labels.push({actor,x,y,height});
  }

  actorTag(g,{actor,x,y,height}) {
    const ctx=this.ctx,team=actor.team;
    const ring=g.colors?.[actor.id]||'#ffe45d';
    const title=g.player===actor?'我':actor.name;
    let tagY=Math.max(22,y-94-height);
    const player=g.player===actor,carrier=g.rollActor===actor;
    // Keep the player and the parcel readable at the goal line.
    if(!player&&!carrier&&this.labels.some(tag=>tag.actor!==actor&&
        Math.abs(tag.x-x)<45&&Math.abs(tag.y-y)<31&&
        (tag.actor===g.player||tag.actor===g.rollActor||tag.actor.id<actor.id)))return;
    if(carrier&&!player) {
      const me=this.labels.find(tag=>tag.actor===g.player);
      if(me&&Math.abs(me.x-x)<78&&Math.abs(me.y-y)<57){
        const otherY=Math.max(22,me.y-94-me.height);
        tagY=otherY>62?otherY-42:otherY+41;
      }
    }
    const mag=g.online?clamp(.65/this.displayScale,1,1.55):1;
    const size=g.online?(player?21:actor.human?18:15)*mag:player?20:13;
    const width=(player?31:43)*mag,half=12*mag;
    tagY=Math.max(half+3,tagY-(half-12)*.45);
    box(ctx,x-width/2,tagY-half,width,half*2,6,player?INK:g.online&&!actor.human?'#f5edce':ring,INK,2*mag);
    label(ctx,title,x,tagY+1,size,player?'#fffba7':INK);
    if (player) {
      ctx.beginPath();ctx.moveTo(x-6,tagY+half-2);ctx.lineTo(x+6,tagY+half-2);ctx.lineTo(x,tagY+half+6);
      ctx.closePath();ctx.fillStyle=INK;ctx.fill();
    }
    if(g.rollActor===actor) {
      graphic(ctx,'roll',x+(x>this.x(8.8)?-33:33),Math.max(24,tagY+Math.sin(g.t*8)*4),51,.14);
    }
    if (actor.charge) {
      const progress=g.chargeLevel(actor);
      box(ctx,x-24,tagY-half-10,48,7,3,'#fffbd9',INK,1.5);
      if (progress>0) box(ctx,x-23,tagY-half-9,46*progress,5,progress*2,progress===1?'#f4789e':'#f8bd3f');
    }
    if (g.player===actor && team===FROG && g.t<actor.ban) label(ctx,'×',x+23,tagY,20,'#aa264e');
  }

  speech(g) {
    const ctx=this.ctx;
    // Reserve actors' faces and key labels. Place speech by the speaker, in the nearest free space.
    const blocks=this.labels.map(({x,y,height,actor})=>({
      x,y:y-height-51,w:actor===g.rollActor?71:37,h:actor===g.rollActor?96:68
    }));
    if(g.parcel&&!g.rollActor)blocks.push({x:this.x(g.parcel.x),y:this.y(g.parcel.y)-10,w:54,h:42});
    let count=0;
    for(let i=g.events.length-1;i>=0&&count<4;i--){
      const event=g.events[i],age=g.t-event.t;
      const width=event.text.length*16+13,w=width/2+6;
      const x=this.x(event.x),y=this.y(event.y)-age*32;
      const dx=w+43;
      const choices=[[dx,-50],[-dx,-50],[0,-148],[dx,-101],[-dx,-101],[0,45],[dx,13],[-dx,13],[0,-187]];
      const last=this.speechSlots.get(event);
      if(last)choices.unshift(last);
      const slot=choices.find(([u,v])=>{
        const X=x+u,Y=y+v;
        return X>=w&&X<=this.width-w&&Y>=26&&Y<=this.height-29&&
          !blocks.some(r=>Math.abs(X-r.x)<r.w+w&&Math.abs(Y-r.y)<r.h+19);
      });
      if(!slot)continue;
      this.speechSlots.set(event,slot);
      const [u,v]=slot;
      blocks.push({x:x+u,y:y+v,w,h:16});
      ctx.save();
      ctx.translate(x+u,y+v);ctx.rotate(-.065);
      ctx.globalAlpha=clamp((1.25-age)*3,0,1);
      box(ctx,-width/2,-13,width,26,8,PING[event.tone],INK,2.2);
      label(ctx,event.text,0,1,15);
      ctx.restore();
      count++;
    }
  }

  robot(g, pos) {
    const ctx=this.ctx, x=this.x(pos.x),y=this.y(pos.y);
    const speed=g.boosted;
    const row=Math.floor(pos.y/2);
    const flip=row%2?-1:1;
    if (speed) {
      for(let i=0;i<4;i++) {
        box(ctx,x-flip*(34+i*8)-12,y-17+i*10,26+i*7,4,2,'#25b8f4a0');
      }
    }
    shade(ctx,x,y+15,45,18,.38);
    sprite(ctx,OTTER,4,x,y+20+Math.sin(g.t*14)*1.5,.215,flip,Math.sin(g.t*10)*.018);
    for(let i=0;i<3;i++) {
      const phase=(g.t*2.5+i*.34)%1;
      this.bubble(ctx,x-flip*(27+21*phase),y+13+phase*18,5-2*phase);
    }
  }

  render(g, aim, cancel) {
    if (!this.room.width || !this.canvas.width) return;
    const ctx=this.ctx;
    ctx.clearRect(0,0,this.width,this.height);
    if(g.dance){drawDance(this,g);return;}
    ctx.drawImage(this.room,0,0);
    this.drawPaint(g);
    this.route(g);
    if(g.route)drawVenue(this,g);
    this.spray(g);
    this.portals(g);
    this.supplies(g);
    this.preview(g,aim,cancel);
    const robot=g.routePosition();
    const twin=g.activeEffect==='twins'?g.routePosition(25):null;
    this.labels=[];
    this.speechSlots??=new WeakMap();
    const ordered=[...g.actors,robot,...(twin?[twin]:[])].sort((a,b)=>a.y-b.y);
    // Avoid hiding the player behind teammates in a scrum.
    if(ordered.some(p=>p!==g.player&&Math.abs(p.x-g.player.x)<.64&&Math.abs(p.y-g.player.y)<.8)){
      ordered.push(...ordered.splice(ordered.indexOf(g.player),1));
    }
    for(const actor of ordered) {
      if (actor===robot||actor===twin) this.robot(g,actor);
      else this.actor(g,actor);
    }
    if(g.route)drawAir(this,g);
    this.labels.sort((a,b)=>Number(a.actor===g.player)-Number(b.actor===g.player));
    for(const tag of this.labels)this.actorTag(g,tag);
    this.speech(g);
    if(g.turning)drawSpin(this,g);
    if (g.marks.length&&!g.turning&&!g.dance) {
      const age=g.t-g.marks.at(-1).at;
      if (age<.35) {
        ctx.save();ctx.globalAlpha=(.35-age)*1.12;
        box(ctx,this.left,this.top,700,700,5,'#ffffff','#ffdf50',11);
        ctx.restore();
      }
    }
  }
}

function drawEnding(ctx,w,h,winner,pose) {
  const crop=[winner===OTTER?0:824,winner===OTTER?976:950];
  const leftPane=winner===OTTER;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#8edcc1';ctx.fillRect(0,0,w,h);
  for(let y=13;y<h;y+=32) {
    for(let x=(y%3)*7;x<w;x+=32) oval(ctx,x,y,1.5,1.5,'#2d8b84a0');
  }
  ctx.save();ctx.scale(w/crop[1],h/887);
  const boundary=leftPane ? [[939,0],[741,887]] : [[961,0],[759,887]];
  ctx.beginPath();
  ctx.moveTo(boundary[0][0]-crop[0],0);
  ctx.lineTo(boundary[1][0]-crop[0],887);
  ctx.lineTo(leftPane?0:crop[1],887);
  ctx.lineTo(leftPane?0:crop[1],0);
  ctx.closePath();ctx.clip();
  if (ART.ending?.naturalWidth) ctx.drawImage(ART.ending,-crop[0],0);
  ctx.restore();
  if (pose!=='default') {
    const colors=leftPane?['#ffffff','#91ecff','#43b9e9']:['#fff0a2','#ff7da3','#fffdf1'];
    for(let i=0;i<17;i++) {
      const fraction=(i*43%100)/100;
      const x=(leftPane?.08:.20)*w+fraction*w*.75;
      const y=(.1+(i*59%100)/128)*h;
      if (pose==='small' && i%3) continue;
      oval(ctx,x,y,w*(.004+i%3*.0015),h*(.005+i%4*.003),colors[i%3],INK,w*.0013);
    }
  }
}
