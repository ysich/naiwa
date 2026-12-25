// Cooking, packed inventories, invalid saves and both teams on all six arenas.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['arena','fields','modes','skills','kitchen','profile','sync','progress'];
const source=files.map(id=>fs.readFileSync(path.resolve(__dirname,'../src/'+id+'.js'),'utf8').split('function previousProgress')[0]).join('\n');
const api='recipeKeys,WokRound,packedMeal,spendPortion,newProfile,loadProfile,parseProgress,exportPayload,createOnlineArena,feastCells,VENUE_IDS,NET,FriendMatch';
const {recipeKeys,WokRound,packedMeal,spendPortion,newProfile,loadProfile,parseProgress,exportPayload,createOnlineArena,feastCells,VENUE_IDS,NET,FriendMatch}=
 vm.runInThisContext('(()=>{'+source+';return {'+api+'}})()');
const p=newProfile();
for(const id of recipeKeys){
  for(let n=1;n<=3;n++){
    const g=new WokRound(id),old=p.pantry.stock[id];
    assert.equal(g.serve(p.pantry),0);
    assert.ok(g.start());assert.ok(!g.start());g.step(.13);assert.equal(g.flip(true),false);
    assert.equal(g.misses,0);assert.equal(g.heat,0);
    if(n===2){
      g.start();g.step(.03);g.flip();assert.equal(g.just,'cold');
      assert.ok(!g.start());g.step(.51);g.start();g.step(1.5);assert.equal(g.just,'burnt');
      assert.ok(!g.flip());assert.equal(g.misses,2);g.step(.5);
    }
    for(let j=0;j<g.total;j++){
      assert.ok(g.start());
      const aim=n===1?g.target+g.recipe.half-1:g.target;
      g.step(aim*g.recipe.heat/100);assert.ok(g.flip());
      assert.equal(g.turn,j+1);assert.ok(!g.flip());g.step(.56);
    }
    assert.equal(g.portions,n);assert.ok(g.done);assert.ok(!g.start());
    assert.equal(g.serve(p.pantry),n);assert.equal(g.serve(p.pantry),0);
    assert.equal(p.pantry.stock[id],old+n);
  }
  p.pantry.packed=id;
  assert.equal(packedMeal(p),id);assert.equal(spendPortion(p,'none'),false);
  assert.ok(spendPortion(p,id));assert.ok(!spendPortion(p,id));assert.equal(p.pantry.stock[id],5);
}
p.duet={plays:12,frog:3,chef:5};p.pantry.packed='rice';
const save=exportPayload(p);
assert.deepEqual(parseProgress(save),loadProfile(p));
const old=JSON.parse(save);delete old.player.pantry;delete old.player.duet;
assert.equal(parseProgress(JSON.stringify(old)).pantry.stock.rings,0);
for(const damage of [p=>p.pantry.stock.rice=0,p=>p.pantry.stock.greens=1000,p=>p.pantry.best.rings=10,p=>p.pantry.packed='toString',p=>p.duet.chef=13,p=>p.pantry.made=-2]){
  const data=JSON.parse(save);damage(data.player);assert.equal(parseProgress(JSON.stringify(data)),null);
}
const seats=id=>[{num:0,gear:['milk','blue','dive',1,false,id]},null,{num:1,gear:['milk','blue','dive',1,false,id]},null];
for(const mode of VENUE_IDS){
  for(const seat of [0,2]){
    for(const id of recipeKeys){
      const g=createOnlineArena(seat,mode,742,seats(id)),a=g.player;
      assert.equal(a.item,id);a.gas=0;a.ban=4;a.cooldown=6;a.x=4.5;a.y=4.5;
      assert.ok(g.useItem(a));assert.ok(!g.useItem(a));
      if(id==='greens'){if(seat===0){assert.equal(a.gas,2);assert.equal(a.ban,0);}else assert.equal(a.cooldown,0);}
      if(id==='rice'){if(seat===0)assert.equal(a.immune,8);else assert.equal(g.speedUntil,8);}
      if(id==='rings'){
        assert.equal(a.feast,3);a.gas=2;a.ban=0;a.cooldown=0;
        for(let i=0;i<4;i++){
          g.casts=[];g.paintQueue=[];a.cooldown=0;a.gas=2;a.jump=null;
          const strong=i%2===1;
          if(seat===0){
            a.charge={start:strong?-1:0};assert.ok(g.release(a,0));
            const raw=g.paintQueue[0].cells;
            assert.equal(new Set(raw).size,raw.length);assert.equal(raw.length,(strong?8:3)+(i===3?0:strong?4:3));
          }else{
            if(mode==='classic')delete g.casts;
            for(const t of g.board)t.color=1;g.painted=100;
            const before=feastCells(a,0,strong);assert.ok(g.strike(a,0,strong));
            if(mode==='classic')assert.equal(g.painted,100-(i===3?0:before.length));
            else{
              const cleared=g.casts.flatMap(c=>c.cells);
              assert.equal(new Set(cleared).size,cleared.length);
              assert.equal(cleared.length,(strong?6:3)+(i===3?0:before.length));
            }
          }
          assert.equal(a.feast,Math.max(0,2-i));
        }
      }
    }
  }
  for(const id of recipeKeys){
    const left=new FriendMatch(0,mode,73217,seats(id)),right=new FriendMatch(2,mode,73217,seats(id));
    const cmds=[[11,0,1,NET.item,0,0],[12,2,1,NET.item,2,0],[15,0,2,NET.down,0,0],[16,2,2,NET.down,2,0],[66,0,3,NET.up,0,0],[68,2,3,NET.up,2,0]];
    for(const cmd of cmds)left.put(cmd);left.seek(99);
    for(const cmd of cmds.slice().reverse()){right.put(cmd);right.put(cmd);}
    right.seek(99);
    assert.equal(right.g.painted,left.g.painted);
    assert.deepEqual(right.g.board,left.g.board);assert.deepEqual(right.g.actors.map(a=>a.feast),left.g.actors.map(a=>a.feast));
  }
}
console.log('PASS recipes 1/2/3 portions, no duplicate payout, packed save, V0.6 upgrade, both teams on 6 maps, synchronized meals');
