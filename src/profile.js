// Local training and collection progress. File previews also work without storage.
const SKINS={
  milk:{name:'奶油原味',team:FROG,ink:'#ffda46',accent:'#fff19c',pattern:'dots',cost:0},
  berry:{name:'草莓牛奶',team:FROG,ink:'#fd78a1',accent:'#ffbdd5',pattern:'heart',cost:3},
  taro:{name:'黑糖芋圆',team:FROG,ink:'#b394ff',accent:'#e1ceff',pattern:'pearls',cost:3},
  mint:{name:'薄荷苏打',team:FROG,ink:'#58dcb9',accent:'#b4f5db',pattern:'shine',cost:3},
  peach:{name:'蜜桃流星',team:FROG,ink:'#ff905b',accent:'#ffbd8d',pattern:'stars',challenge:3},
  blue:{name:'海盐工装',team:OTTER,ink:'#63c1fc',accent:'#b6eaff',pattern:'dots',cost:0},
  plum:{name:'葡萄夜班',team:OTTER,ink:'#b589f6',accent:'#edc2ff',pattern:'shine',cost:3},
  matcha:{name:'抹茶工装',team:OTTER,ink:'#4bcca4',accent:'#bcf0cd',pattern:'pearls',cost:3},
  citrus:{name:'汽水橘',team:OTTER,ink:'#ff8a44',accent:'#ffcc83',pattern:'heart',cost:3},
  aurora:{name:'极光冰沙',team:OTTER,ink:'#27e0ea',accent:'#a7efff',pattern:'stars',challenge:3}
};
const jobCount=p=>VENUE_IDS.filter(id=>p.training.jobs[id]>0).length;
function unlockUniforms(p){
  let earned=false;
  for(const [id,skin] of Object.entries(SKINS)){
    if(skin.challenge&&jobCount(p)>=skin.challenge&&!p.owned.includes(id)){
      p.owned.push(id);earned=true;
    }
  }
  return earned;
}
const BADGES=[
  ['newbie','第一天上班','完成一局','roll','#ffdc59',()=>true],
  ['clean','我刚拖的','用阿拖获胜','mop','#90dcfa',r=>r.side===OTTER&&r.winner===OTTER],
  ['splat','憋不住了','用奶蛙获胜','splash','#ffd548',r=>r.side===FROG&&r.winner===FROG],
  ['master','卡点高手','一局完美蓄力 3 次','star','#fa9daf',r=>r.stats.perfect>=3],
  ['bubble','澡堂常客','温泉赢一局','baths','#ffa77b',r=>r.mode==='baths'&&r.winner===r.side],
  ['dance','全场焦点','舞厅赢一局','beat','#cfafff',r=>r.mode==='beat'&&r.winner===r.side],
  ['courier','纸到必达','亲手送达一卷纸','ticket','#67dfc7',r=>r.stats.deliveries>=1],
  ['gear','有备而来','一局用两次道具','pail','#8bdbe6',r=>r.stats.items>=2||r.stats.batteries+r.stats.seals>=2],
  ['electric','电力全开','一局开两次绝招','bolt','#ffda5a',r=>r.stats.special>=2],
  ['double','换班搭档','两个阵营都玩过','heart','#ff8eb2',(_,p)=>p.sides.frog>0&&p.sides.otter>0],
  ['show','镜头给我','完成一次整蛊加演','camera','#fe9767',()=>false],
  ['tour','全城打卡','玩过任意四张图','crown','#ffcc4b',(_,p)=>VENUE_IDS.filter(id=>p.plays[id]>0).length>=4],
  ['goal','一杆入网','亲手打进一球','skate','#79d4ff',r=>r.mode==='rink'&&r.stats.goals>0],
  ['washer','转晕了','一局搭三次滚筒','washer','#ffafd8',r=>r.mode==='laundry'&&r.stats.spins>=3],
  ['combo','舞池王者','摇摆四拍全中','heart','#ab97fe',r=>r.mode==='beat'&&r.stats.combos>0],
  ['diploma','夜班毕业','完成六张图的挑战','pudding','#a0e7c9',(_,p)=>jobCount(p)===VENUE_IDS.length],
  ['lotus','怦然心动','撑过 45 秒约会','heart','#ff94b1',()=>false],
  ['secret','神不知鬼不觉','背着女神喷射一次','splash','#c0f7ca',()=>false]
];
const PROFILE_KEY='just-mopped-v03/shift';
const ALBUM_KEY='just-mopped-v03/album';
const findBadge=id=>BADGES.find(b=>b[0]===id);
const validSkin=(id,team)=>Object.hasOwn(SKINS,id)&&SKINS[id].team===team;
function ownPantry(saved){
  const stock={},best={};
  for(const id of recipeKeys){
    stock[id]=Math.min(999,safeCount(saved?.stock?.[id]));
    best[id]=Math.min(RECIPES[id].flips.length,safeCount(saved?.best?.[id]));
  }
  const packed=isDish(saved?.packed)&&stock[saved.packed]?saved.packed:'';
  return {stock,best,packed,made:safeCount(saved?.made)};
}
// Souvenirs are local to the pier. Seeing a costume never buys an arena skin.
const BEACH_SKINS=Object.keys(SKINS).filter(id=>validSkin(id,FROG));
function beachAlbum(saved){
  const seen=[];
  if(Array.isArray(saved?.seen)){
    for(const id of saved.seen.slice(0,BEACH_SKINS.length)){
      if(BEACH_SKINS.includes(id)&&!seen.includes(id))seen.push(id);
    }
  }
  return {seen,last:seen.includes(saved?.last)?saved.last:''};
}
function newProfile(){
  return {rolls:0,matches:0,wins:0,plays:{},sides:{frog:0,otter:0},owned:['milk','blue'],badges:[],
    wearing:{frog:'milk',otter:'blue'},equipped:'',map:'rink',training:gradeBook(),breeze:beachAlbum(),pantry:ownPantry(),duet:{plays:0,frog:0,chef:0},date:{plays:0,wins:0,stars:0,longest:0}};
}
function safeCount(x){return Number.isSafeInteger(x)&&x>=0?x:0;}
function loadProfile(saved){
  const p=newProfile();
  try {
    if(saved===undefined)saved=JSON.parse(localStorage.getItem(PROFILE_KEY));
    if(!saved)return p;
    for (const key of ['rolls','matches','wins'])p[key]=safeCount(saved[key]);
    for (const id of VENUE_IDS)p.plays[id]=safeCount(saved.plays?.[id]);
    if(typeof saved.map==='string'&&Object.hasOwn(VENUES,saved.map))p.map=saved.map;
    restoreBook(p,saved.training);
    p.pantry=ownPantry(saved.pantry);
    p.breeze=beachAlbum(saved.breeze);
    if(saved.duet){
      p.duet.plays=safeCount(saved.duet.plays);
      p.duet.frog=Math.min(p.duet.plays,safeCount(saved.duet.frog));
      p.duet.chef=Math.min(p.duet.plays-p.duet.frog,safeCount(saved.duet.chef));
    }
    if(saved.date){
      p.date.plays=safeCount(saved.date.plays);
      p.date.wins=Math.min(p.date.plays,safeCount(saved.date.wins));
      p.date.stars=p.date.wins?Math.max(1,Math.min(3,safeCount(saved.date.stars))):0;
      p.date.longest=p.date.wins?Math.min(864000,safeCount(saved.date.longest)):0;
    }
    p.owned=Object.keys(SKINS).filter(id=>SKINS[id].cost===0 || !SKINS[id].challenge&&Array.isArray(saved.owned)&&saved.owned.includes(id));
    unlockUniforms(p);
    for (const side of [FROG,OTTER]) {
      p.sides[side]=safeCount(saved.sides?.[side]);
      if(typeof saved.wearing?.[side]==='string'&&validSkin(saved.wearing[side],side)&&p.owned.includes(saved.wearing[side]))p.wearing[side]=saved.wearing[side];
    }
    if(Array.isArray(saved.badges))p.badges=BADGES.map(b=>b[0]).filter(id=>saved.badges.includes(id));
    if(p.badges.includes(saved.equipped))p.equipped=saved.equipped;
  }catch{}
  return p;
}
let profilePersistent=true;
const profile=loadProfile();
function saveProfile(){
  try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));profilePersistent=true;}
  catch{profilePersistent=false;}
  return profilePersistent;
}
function chooseSkin(id){
  if(!Object.hasOwn(SKINS,id))return false;
  const skin=SKINS[id];
  if(!profile.owned.includes(id)){
    if(skin.challenge||profile.rolls<skin.cost)return false;
    profile.rolls-=skin.cost;
    profile.owned.push(id);
  }
  profile.wearing[skin.team]=id;
  saveProfile();
  return true;
}
function giveSticker(id,record){
  if(!findBadge(id)||profile.badges.includes(id))return false;
  profile.badges.push(id);
  record.newBadges.push(id);
  return true;
}
function rewardMatch(record) {
  if(record.reward)return;
  const id=record.mode;
  const first=!profile.plays[id],won=record.side===record.winner;
  profile.matches++;profile.sides[record.side]++;
  profile.plays[id]=(profile.plays[id]||0)+1;
  if(won)profile.wins++;
  trainMatch(record,profile);
  record.unlockedDuo=unlockUniforms(profile);
  record.reward=1+Number(won)+Number(first);
  record.newMap=first;
  profile.rolls+=record.reward;
  record.newBadges=[];
  for(const [id,,,,,test] of BADGES)if(test(record,profile))giveSticker(id,record);
  record.badge=profile.equipped||record.newBadges.at(-1)||profile.badges[0];
  saveProfile();
}
const atlasCache=new Map();
function atlasFor(team,id){
  const art=ART[team];
  if(!art?.naturalWidth||!validSkin(id,team)||SKINS[id].cost===0)return art;
  if(atlasCache.has(id))return atlasCache.get(id);
  const c=document.createElement('canvas');
  c.width=art.naturalWidth;c.height=art.naturalHeight;
  const ctx=c.getContext('2d');
  ctx.drawImage(art,0,0);
  const pix=ctx.getImageData(0,0,c.width,c.height);
  const values=pix.data;
  const target=SKINS[id].ink.match(/[0-9a-f]{2}/gi).map(n=>parseInt(n,16));
  // Palette the yellow coat or blue uniform. Leave eye, outline and skin highlights intact.
  for(let k=0;k<values.length;k+=4){
    if(!values[k+3])continue;
    const r=values[k],g=values[k+1],b=values[k+2];
    const coat=team===FROG?(r>125&&g>98&&r>=g*.94&&g>b+33&&g>r*.64)
                            :(b>90&&b>r+36&&b>g+20&&g>39);
    if(!coat)continue;
    const intensity=team===FROG?(r+g)/453:Math.min(1.1,(b*.82+g*.18)/201);
    const snow=team===FROG?Math.min(.77,Math.max(0,b-47)/203):Math.max(0,g-150)/133;
    const special=SKINS[id].challenge;
    const accent=team===FROG?[255,200,54]:[133,95,246];
    const shift=special?(.5+.5*Math.sin(((k>>2)%c.width)*.021+Math.floor((k>>2)/c.width)*.022))*.87:0;
    for(let j=0;j<3;j++){
      const tone=target[j]*(1-shift)+accent[j]*shift;
      values[k+j]=Math.min(255,(tone*(1-snow)+255*snow)*intensity);
    }
  }
  ctx.putImageData(pix,0,0);
  if(atlasCache.size>4)atlasCache.delete(atlasCache.keys().next().value);
  atlasCache.set(id,c);
  return c;
}
function applyOutfits(g) {
  setTechnique(g,profile.training);
  g.wearing={...profile.wearing};
  g.actors[0].skin=g.wearing.frog;
  g.actors[1].skin=g.wearing.frog==='berry'?'milk':'berry';
  g.actors[1].name=g.wearing.frog==='berry'?'奶黄':'莓莓';
  g.actors[2].skin=g.wearing.otter;
  g.actors[3].skin='blue';
  g.colors=g.actors.map(a=>SKINS[a.skin].ink);
  g.actors.forEach(a=>atlasFor(a.team,a.skin));
}
function currentInk(g,idx){return g.colors?.[idx-1]||COLOR[idx]||'#ffdc50';}
