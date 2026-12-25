// Real wall-clock games. Only arrows/movement, ability and attack keys affect the match.
// No simulation clock changes, post-launch score edits or AI replacements.
module.exports=async function tour(h){
  const {assert,ev,click,viewport,screenshot,sleep,until,checks,errors}=h;
  checks.tour=[];
  for(const mode of ['express','baths','beat']){
    for(const side of ['frog','otter']){
      await viewport(1280,800,false);
      await click('[data-map='+mode+']',false);
      await click('[data-side='+side+']',false);
      await until('active() && game.mode==="'+mode+'" && game.side==="'+side+'"');
      const started=Date.now();
      await ev('('+function pilot(){
        const g=game,a=g.player;
        const send=(k,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:k,bubbles:true}));
        const tap=k=>{send(k,true);send(k,false);};
        let pressed=new Set(),attackSince=null,nextTry=0;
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
          let target;
          if(g.mode==='express'){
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
          if(g.canPower(a))tap('KeyR');
          const inRange=g.mode==='express'?g.rollActor&&g.rollActor.team!==a.team&&distance(a,g.rollActor)<2.5:distance(a,target)<1.15;
          if(attackSince!==null){
            if(g.t-attackSince>=.87||!a.charge){
              send('Space',false);attackSince=null;nextTry=g.t+.22;
            }
          }else if(inRange&&g.t>nextTry&&g.canCharge(a)){
            if(g.mode==='express'||frog&&a.gas===1||g.nextMark-g.t<.9){
              tap('Space');nextTry=g.t+.42;
            }else{
              attackSince=g.t;send('Space',true);
            }
          }
        },86);
        return true;
      }.toString()+')()');
      await until('game.t>5.55 && game.episode!=null',11000);
      await screenshot('tour-'+mode+'-'+side+'-warning');
      await until('game.t>8.1');
      await screenshot('tour-'+mode+'-'+side+'-active');
      await until('screen==="ending"',103000);
      const stats=await ev('({mode:result.mode,side:result.side,marks:result.marks,score:result.score,stats:result.stats,winner:result.winner,events:window.tourResult.events,seconds:game.t,reward:result.reward,played:profile.matches,rolls:profile.rolls})');
      stats.elapsed=(Date.now()-started)/1000;
      assert.ok(stats.elapsed>=stats.seconds-1);
      assert.ok(stats.seconds<=(mode==='express'?75:90));
      assert.ok(stats.events.length>=1);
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
  assert.equal(await ev('profile.matches'),6);
};
