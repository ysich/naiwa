// Real wall-clock games. Only arrows/movement, ability and attack keys affect the match.
// No simulation clock changes, post-launch score edits or AI replacements.
module.exports=async function tour(h){
  const {assert,ev,click,viewport,screenshot,sleep,until,checks,errors}=h;
  checks.tour=[];
  const modes=process.env.MODES?.split(',')||await ev('VENUE_IDS.slice()');
  for(const mode of modes){
    for(const side of ['frog','otter']){
      await viewport(1280,800,false);
      await click('#map-list [data-map='+mode+']',false);
      await click('[data-side='+side+']',false);
      await until('active() && game.mode==="'+mode+'" && game.side==="'+side+'"');
      const started=Date.now();
      await ev('('+function pilot(){
        const g=game,a=g.player;
        const send=(k,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:k,bubbles:true}));
        const tap=k=>{send(k,true);send(k,false);};
        let pressed=new Set(),attackSince=null,nextTry=0,lastTap=-1,phase=null;
        window.tourResult={events:[]};
        const steer=setInterval(()=>{
          if(screen!=='game'||g.winner){
            clearInterval(steer);
            for(const k of pressed)send(k,false);
            send('Space',false);
            return;
          }
          if(!active())return;
          const frog=g.side===FROG;
          if(g.activeEffect&&!window.tourResult.events.includes(g.activeEffect))window.tourResult.events.push(g.activeEffect);
          if(g.dance||g.turning){
            for(const k of pressed)send(k,false);
            pressed.clear();attackSince=null;
            if(g.dance){
              if(phase!==g.dance){lastTap=-1;phase=g.dance;}
              const beat=SWAY_BEATS.findIndex(b=>Math.abs(g.dance.clock-b)<.12);
              if(beat>=0&&beat!==lastTap){tap('Space');lastTap=beat;}
            }
            return;
          }
          let target;
          if(g.mode==='classic'){
            target=frog?{x:5+3*Math.sin(g.t),y:5+2*Math.cos(g.t*.6)}:g.actors[0];
          }else if(g.mode==='rink'){
            if(!a.skates&&g.t<.22)tap('KeyC');
            target={x:g.puck.x+(frog?-.52:.52)+g.puck.vx*.12,y:g.puck.y+g.puck.vy*.12};
          }else if(g.mode==='laundry'){
            const z=laundryTarget(g);
            target={x:z.cx,y:z.cy};
          }else if(g.mode==='express'){
            const ally=g.rollActor?.team===a.team;
            target=ally?BASKETS[a.team]:(g.rollActor||g.parcel);
            if(ally&&g.rollActor!==a)target={x:g.rollActor.x+(frog?-.8:.8),y:g.rollActor.y};
          } else {
            const zone=g.mode==='beat'?g.spot():POOLS.map(z=>({z,
              value:Math.abs(5-g.count(z))+.38*distToBox(a,z)+
                (frog&&g.count(z)>=5||!frog&&g.count(z)<5?6:0)})).sort((a,b)=>a.value-b.value)[0].z;
            target={x:zone.cx,y:zone.cy};
          }
          const keys=new Set();
          if(Math.abs(target.x-a.x)>.21)keys.add(target.x>a.x?'KeyD':'KeyA');
          if(Math.abs(target.y-a.y)>.21)keys.add(target.y>a.y?'KeyS':'KeyW');
          for(const k of pressed)if(!keys.has(k))send(k,false);
          for(const k of keys)if(!pressed.has(k))send(k,true);
          pressed=keys;
          if(a.item)tap('KeyE');
          if(g.canPower?.(a))tap('KeyR');
          const inRange=g.mode==='classic'?(frog||distance(a,target)<2.6):g.mode==='rink'?stickReady(g,a):g.mode==='express'?g.rollActor&&g.rollActor.team!==a.team&&distance(a,g.rollActor)<2.5:distance(a,target)<1.15;
          if(attackSince!==null){
            if(g.t-attackSince>=.87||!a.charge){
              send('Space',false);attackSince=null;nextTry=g.t+.22;
            }
          }else if(inRange&&g.t>nextTry&&g.canCharge(a)){
            if(g.mode==='rink'||g.mode==='express'||frog&&a.gas===1||g.nextMark-g.t<.9){
              tap('Space');nextTry=g.t+.42;
            }else{
              attackSince=g.t;send('Space',true);
            }
          }
        },86);
        return true;
      }.toString()+')()');
      await until('game.t>5.55 && (game.mode==="classic"||game.episode!=null)',11000);
      await screenshot('tour-'+mode+'-'+side+'-warning');
      await until('game.t>8.1',10500);
      await screenshot('tour-'+mode+'-'+side+'-active');
      await until('screen==="ending"',125000);
      const stats=await ev('({mode:result.mode,side:result.side,marks:result.marks,score:result.score,stats:result.stats,winner:result.winner,events:window.tourResult.events,seconds:game.t,reward:result.reward,xp:result.growth,played:profile.matches,rolls:profile.rolls})');
      stats.elapsed=(Date.now()-started)/1000;
      assert.ok(stats.elapsed>=stats.seconds-1);
      assert.ok(stats.seconds<=(['express','rink'].includes(mode)?75:mode==='laundry'?60:90));
      if(mode==='classic')assert.equal(stats.events.length,0);
      else assert.ok(stats.events.length>=1);
      assert.equal(stats.played,checks.tour.length+1);
      assert.ok(stats.winner==='frog'||stats.winner==='otter');
      assert.ok(stats.reward>=1&&stats.reward<=3);
      assert.deepEqual(errors,[]);
      checks.tour.push(stats);
      await screenshot('tour-'+mode+'-'+side+'-end');
      console.log(mode,side,stats.seconds,'s',JSON.stringify(stats.score),stats.winner,stats.events.join(','));
      await click('#end-home',false);
      await until('screen==="home"');
      await sleep(75);
    }
  }
  assert.equal(await ev('profile.matches'),modes.length*2);
  assert.deepEqual(checks.tour.map(x=>[x.mode,x.side]),modes.flatMap(id=>[[id,'frog'],[id,'otter']]));
};
