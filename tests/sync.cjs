// Feed the same controls to different seats with jitter, late delivery and duplicate packets.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const src=['arena','fields','modes','skills','kitchen','profile','sync']
  .map(n=>fs.readFileSync(path.resolve(__dirname,'../src/'+n+'.js'),'utf8')).join('\n');
const {FriendMatch,NET,validCommand,validSeats,VENUE_IDS}=vm.runInThisContext('(()=>{'+src+';return {FriendMatch,NET,validCommand,validSeats,VENUE_IDS}})()');
const p=num=>({num,gear:['milk','blue',['dive','dash','ward','dive'][num],2,!!(num%2)]});
const table=[p(0),p(1),p(2),p(3)];
assert.equal(validSeats([p(0),p(0),null,null]),false);
assert.equal(validSeats(table),true);
assert.equal(validSeats([p(0),{num:1,gear:['toString','blue','dive',1,true]},null,null]),false);
assert.equal(validCommand([1,0,1,NET.move,99,0]),true);
for(const bad of [[0,0,1,1,0,0],[1,0,1,NET.auto,0,0],[2,3,1,NET.aim,6,0],[1,3,1,0,101,0],[1,2,1,2,0,null],[1,'0',1,1,0,0],{}])assert.equal(validCommand(bad),false);
function stable(s){
  const g=s.g;
  return JSON.stringify([s.frame,g.tick,g.score,g.marks,g.actors,g.board,g.puck,g.parcel,g.winner,g.random.get()]);
}
const duel=new FriendMatch(2,'beat',765,table);
const shake=[[1,0,1,NET.down,1,0],[1,0,2,NET.up,1,0],[2,1,1,NET.down,0,0],[52,1,2,NET.up,0,0],[1,2,1,NET.down,0,0],[2,2,2,NET.up,0,0]];
for(const e of shake)duel.put(e);
duel.seek(420);
assert.ok(duel.g.dance);
assert.equal(duel.g.actors[1].stats.charged,1);
assert.equal(duel.g.player.stats.swings,1);
for(let i=0;i<4;i++)for(let seat=0;seat<4;seat++)if(i<=seat)duel.put([457+i*27,seat,3+i,NET.tap,-1,0]);
duel.seek(582);
assert.deepEqual(duel.g.actors.map(a=>a.stats.grooves),[1,2,3,4]);
assert.deepEqual(duel.g.actors.map(a=>a.stats.combos),[0,0,0,1]);
const rink=new FriendMatch(3,'rink',851,table);
rink.put([1,3,1,NET.boots,-1,0]);
rink.put([2,1,1,NET.skill,0,0]);
rink.put([3,2,1,NET.skill,-1,0]);
rink.seek(4);
assert.ok(!rink.g.player.skates&&rink.g.actors[1].skates);
assert.ok(rink.g.actors[1].jump&&rink.g.actors[2].guard);
const other=new FriendMatch(0,'baths',53,[p(0),null,p(1),null]);
other.put([1,2,1,NET.move,90,100]);other.put([3,2,2,NET.auto,-1,0]);
other.seek(89);assert.equal(other.g.actors[2].human,false);
other.put([23,2,3,NET.back,-1,0]);other.seek(90);
assert.equal(other.g.actors[2].human,true);
assert.deepEqual(other.g.actors[2].drive,{x:0,y:0});
let count=0;
for(const mode of VENUE_IDS){
  for(const seats of [table,[p(0),p(2),p(1),null],[p(1),null,p(0),p(2)],[p(0),p(1),null,null],[p(0),null,p(1),null],[null,null,p(0),p(1)]]){
    const humans=seats.flatMap((s,i)=>s?[i]:[]);
    const expected=new FriendMatch(humans[0],mode,73527,seats);
    const late=new FriendMatch(humans.at(-1),mode,73527,seats);
    const seq=[0,0,0,0],deliver=new Map();
    for(let i=1;i<=5740;i++){
      if(i<5500&&i%28===1)for(const seat of humans){
        const dir=(Math.floor(i/28)+seat)%4;
        const [x,y]=[[70,-60],[80,100],[-100,85],[-70,-92]][dir];
        const actions=[[NET.move,x,y]];
        if(i%84===1)actions.push([NET.down,dir,0]);
        if(i%84===57)actions.push([NET.up,dir,0]);
        if(i%224===1)actions.push([NET.skill,dir,0],[NET.item,dir,0]);
        if(i%280===1)actions.push([NET.power,-1,0],[NET.boots,-1,0]);
        for(const a of actions){
          const event=[i,seat,++seq[seat],...a];
          assert.ok(validCommand(event));expected.put(event);
          const arrival=i+(i*3+seat*5)%42;
          if(!deliver.has(arrival))deliver.set(arrival,[]);
          deliver.get(arrival).push(event);
          if(seat===late.local&&event[2]%3===1)late.put([i+1,...event.slice(1)]);
        }
      }
      if(deliver.has(i))for(const event of deliver.get(i)){late.put(event);late.put(event);}
      expected.seek(i);
      late.seek(i);
      if(expected.g.winner&&i-expected.frame>68)break;
    }
    assert.ok(expected.g.winner);
    assert.equal(stable(expected),stable(late),mode+' diverged');
    const reconnect=new FriendMatch(humans.at(-1),mode,73527,seats);
    for(const cmd of Array.from(expected.inputs.values()).reverse())reconnect.put(cmd);
    reconnect.seek(expected.frame);
    assert.equal(stable(expected),stable(reconnect),mode+' rejoined late');
    assert.ok(late.replays>0);count++;
  }
  console.log(mode,'OK');
}
console.log(count,'complete matches with 2, 3 or 4 people, prediction, out-of-order inputs and replay passed.');
