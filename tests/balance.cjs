const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const lib=['arena','fields','modes','skills'].map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
const factory=vm.runInThisContext('(()=>{'+lib+';return NightArena})()');
const n=Number(process.argv[2]||12);
for(const mode of (process.env.MODES?.split(',')||['rink','laundry','baths','beat','express'])){
  for(const side of ['frog','otter']){
    let finish=[],tot=0,m=[],data={},score=[];
    for(let k=1;k<=n;k++){
      let seed=k*227;
      const match=new factory(side,mode,()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296);
      // The scripted player gets one physics step, just like a normal AI actor.
      if(mode==='rink'&&!process.argv.includes('--idle')){
        const move=match.move.bind(match);
        let lastPlayerTick=-1;
        match.move=(a,x,y)=>{
          if(a===match.player&&lastPlayerTick===match.tick)return;
          if(a===match.player)lastPlayerTick=match.tick;
          return move(a,x,y);
        };
      }
      while(!match.winner){
        if(!process.argv.includes('--idle')) match.actions.push(()=>{
          if(side==='frog')match.frogAI(match.player);
          else match.otterAI(match.player);
        });
        match.step();
        if(match.t>90.1)throw new Error('no winner');
      }
      finish.push(match.t);
      tot+=Number(match.winner==='frog');
      m.push(...match.marks.map(mark=>mark.metric??mark.team));
      score.push(match.score.frog+'-'+match.score.otter);
      for(const key of Object.keys(match.player.stats))data[key]=(data[key]||0)+match.player.stats[key];
    }
    console.log(mode,side,'frog wins',tot+'/'+n,'mean',Math.floor(finish.reduce((a,b)=>a+b)/n)+'s',['express','rink'].includes(mode)?score.slice(0,14).join(' '):'metrics '+m.slice(0,38).join(','),'mean specials',(data.special/n).toFixed(2));
  }
}
