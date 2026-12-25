// Timers use wall time. A throttled tab catches up once, never starts the
// next session on its own and never awards a tomato for skipping or resetting.
const STUDY_DEFAULT={focus:25,short:5,long:15};
const STUDY_PERIODS=Object.keys(STUDY_DEFAULT);
const STUDY_NAMES={focus:'专注',short:'短休',long:'长休'};
function studyDay(at){
  const d=new Date(at);
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
}
function validStudyLength(id,n){
  return Number.isInteger(n)&&n>=1&&n<=(id==='focus'?120:60);
}
function studyTime(ms){
  const sec=Math.ceil(Math.max(0,ms)/1000);
  return [Math.floor(sec/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':');
}
class TomatoClock{
  constructor(saved,now){
    this.minutes={...STUDY_DEFAULT};
    for(const id of STUDY_PERIODS){
      const n=saved?.minutes?.[id];
      if(validStudyLength(id,n))this.minutes[id]=n;
    }
    this.sound=saved?.sound!==false;
    this.day=studyDay(now);
    this.count=saved?.day===this.day&&Number.isSafeInteger(saved.count)&&saved.count>0?saved.count:0;
    this.reset(STUDY_PERIODS.includes(saved?.period)?saved.period:'focus');
    if(!validStudyLength(this.period,saved?.total/60000))return;
    if(saved.status==='running'&&Number.isSafeInteger(saved.deadline)&&saved.deadline>0){
      this.status='running';this.total=saved.total;
      this.deadline=Math.min(saved.deadline,now+this.total);
      this.remaining=this.left(now);
    }else if(saved.status==='paused'&&Number.isFinite(saved.remaining)&&saved.remaining>0&&saved.remaining<=saved.total){
      this.status='paused';this.total=saved.total;this.remaining=saved.remaining;
    }else if(saved.status==='done'){
      this.status='done';this.total=saved.total;this.remaining=0;
    }
  }
  reset(id=this.period){
    this.period=id;this.total=this.remaining=this.minutes[id]*60000;
    this.status='idle';this.deadline=0;
  }
  left(now){
    return this.status==='running'?Math.max(0,Math.min(this.total,this.deadline-now)):this.remaining;
  }
  tick(now){
    if(studyDay(now)!==this.day){this.day=studyDay(now);this.count=0;}
    if(this.status!=='running'||this.deadline>now)return false;
    if(this.period==='focus'&&studyDay(this.deadline)===this.day)this.count++;
    this.deadline=0;this.remaining=0;this.status='done';
    return true;
  }
  next(){
    if(this.period!=='focus')return 'focus';
    return this.count>0&&this.count%4===0?'long':'short';
  }
  toggle(now){
    if(this.tick(now))return;
    if(this.status==='running'){
      this.remaining=this.left(now);this.status='paused';this.deadline=0;return;
    }
    if(this.status==='done')this.reset(this.next());
    this.deadline=now+this.remaining;this.status='running';
  }
  configure(minutes){
    if(!STUDY_PERIODS.every(id=>validStudyLength(id,minutes[id])))return false;
    this.minutes={...minutes};
    if(this.status==='idle')this.reset();
    return true;
  }
}
