// A portable copy of the player's progress. Photos and device preferences stay on this device.
const BACKUP_KEY='just-mopped-v04/previous';
const SAVE_FORMAT='just-mopped/progress-1';
let candidateSave=null;
function exportPayload(p){
  return JSON.stringify({format:SAVE_FORMAT,player:loadProfile(p)});
}
function parseProgress(text){
  if(typeof text!=='string'||text.length>24576)return null;
  try{
    const raw=JSON.parse(text);
    if(raw?.format!==SAVE_FORMAT)return null;
    const p=raw.player;
    const training=p.training;
    const validInt=x=>Number.isSafeInteger(x)&&x>=0&&x<1e8;
    if(![p.matches,p.wins,p.rolls,p.sides.frog,p.sides.otter,training.xp,training.puddings].every(validInt))return null;
    if(p.wins>p.matches||p.sides.frog+p.sides.otter!==p.matches||training.xp>LEVEL_GATES.at(-1)||training.puddings>999)return null;
    if(!Array.isArray(p.owned)||!Array.isArray(p.badges)||typeof p.map!=='string'||!Object.hasOwn(VENUES,p.map))return null;
    if(!VENUE_IDS.every(id=>validInt(p.plays[id])&&validInt(training.jobs[id])&&training.jobs[id]<=p.plays[id]))return null;
    if(VENUE_IDS.reduce((n,id)=>n+p.plays[id],0)!==p.matches)return null;
    // Keep only fields and IDs supported by this copy of the game.
    const clean=loadProfile(p);
    if(p.pantry!==undefined){
      const b=p.pantry;
      if(!b||!validInt(b.made)||b.packed!==clean.pantry.packed)return null;
      for(const id of recipeKeys)for(const key of ['stock','best'])
        if(!validInt(b[key]?.[id])||b[key][id]!==clean.pantry[key][id])return null;
    }
    if(p.breeze!==undefined){
      const b=p.breeze;
      if(!Array.isArray(b?.seen)||b.last!==clean.breeze.last||b.seen.length!==clean.breeze.seen.length)return null;
    }
    if(p.duet!==undefined&&(!p.duet||Object.keys(clean.duet).some(k=>!validInt(p.duet[k])||clean.duet[k]!==p.duet[k])))return null;
    if(p.date!==undefined&&(!p.date||Object.keys(clean.date).some(k=>!validInt(p.date[k])||clean.date[k]!==p.date[k])))return null;
    if(clean.training.active!==training.active||clean.owned.length!==p.owned.length||clean.badges.length!==p.badges.length)return null;
    if(![FROG,OTTER].every(id=>p.wearing[id]===clean.wearing[id]))return null;
    if(!Object.keys(MOVES).every(id=>training.grades[id]===clean.training.grades[id]))return null;
    return clean;
  }catch{return null;}
}
function previousProgress(){
  try{return parseProgress(localStorage.getItem(BACKUP_KEY));}catch{return null;}
}
function previewRow(labelText,p){
  const lv=levelOf(p.training);
  return '<section class="progress-row"><b>'+labelText+'</b><strong>Lv.'+lv+' '+LEVEL_TITLES[lv-1]+'</strong><span>'+p.matches+' 局 · '+p.owned.length+' 套配色 · '+p.badges.length+' 枚贴纸 · 饭盒 '+dishCount(p.pantry)+' 份</span></section>';
}
function progressRoom(note=''){
  candidateSave=null;
  const canRestore=!!previousProgress();
  showDialog('progress','成长存档',
    previewRow('当前',profile)+
    '<p>把进度带到另一台设备或离线版，先导出文件，再到那边的「个人主页」导入。</p>'+
    '<p class="file-note">包含等级、技能、布丁、挑战、约会纪录、卷纸章、配色、贴纸、饭盒和海边图鉴。留影单独保留在这台设备，可在主页下载。</p>'+
    (note?'<p class="file-note notice" role="status">'+note+'</p>':'')+
    '<div class="dialog-actions"><button class="primary" data-do="export">导出进度</button><button class="secondary" data-do="open-save">导入文件</button>'+
    '<button class="small" data-do="back-gallery">返回</button></div>'+
    (canRestore?'<button class="small backup-link" data-do="last-save">查看替换前的备份</button>':''));
}
function previewProgress(p,restore=false){
  candidateSave=p;
  showDialog('progress',restore?'恢复备份？':'导入这份进度？',
    previewRow('当前',profile)+previewRow(restore?'备份':'文件',p)+
    '<p>确认会替换当前成长进度和收藏。替换前会保留一份本机备份，留影不变。</p>'+
    '<div class="dialog-actions"><button class="small" data-do="progress">取消</button><button class="primary" data-do="accept-save">确认替换</button></div>');
}
function exportProgress(){
  const blob=new Blob([exportPayload(profile)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='我刚拖的！成长存档-Lv'+levelOf(profile.training)+'-'+profile.matches+'局.json';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function acceptProgress(){
  if(!candidateSave||screen!=='home'||dialog!=='progress')return;
  try{
    localStorage.setItem(BACKUP_KEY,exportPayload(profile));
    localStorage.setItem(PROFILE_KEY,JSON.stringify(candidateSave));
  }catch{
    progressRoom('浏览器无法保存备份或新进度，当前进度未替换。');
    return;
  }
  Object.assign(profile,candidateSave);
  selectedVenue=profile.map;
  profilePersistent=true;
  refreshLobby();
  progressRoom('载入成功。下局会用你带来的配色和技能。');
}
const progressFile=byId('progress-file');
progressFile.addEventListener('change',async()=>{
  const file=progressFile.files?.[0];
  progressFile.value='';
  if(!file||screen!=='home'||dialog!=='progress')return;
  const startPanel=ui.dialog.firstElementChild;
  let p=null;
  if(file.size<=24576){
    try{p=parseProgress(await file.text());}catch{}
  }
  if(screen!=='home'||dialog!=='progress'||ui.dialog.firstElementChild!==startPanel)return;
  if(p)previewProgress(p);
  else progressRoom('文件无法识别。请选择从本游戏导出的成长存档，当前进度未改变。');
});
function handleProgress(action){
  if(screen!=='home')return;
  if(action==='progress')progressRoom();
  if(dialog!=='progress')return;
  if(action==='export')exportProgress();
  if(action==='open-save')progressFile.click();
  if(action==='accept-save')acceptProgress();
  if(action==='back-gallery')gallery();
  if(action==='last-save'){
    const p=previousProgress();
    if(p)previewProgress(p,true);else progressRoom('没有找到可恢复的备份。');
  }
}
