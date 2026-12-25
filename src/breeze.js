// The reveal is a one-way transition. Only a fresh 100% gust awards a souvenir.
const BEACH_QUOTES={
  milk:'腿是我的。',berry:'别问，天生的。',mint:'风停了，头还在转。',taro:'看花，别看腿。',peach:'我平时都蹲着。'
};
const BREEZE_LIFT=.72,BREEZE_LAUGH=BREEZE_LIFT+2,BREEZE_END=BREEZE_LAUGH+3.96;
function nextBeachSkin(album,random=Math.random){
  if(!album.seen.includes('milk'))return 'milk';
  let choices=BEACH_SKINS.filter(id=>!album.seen.includes(id));
  if(!choices.length)choices=BEACH_SKINS.filter(id=>id!==album.last);
  return choices[Math.floor(random()*choices.length)];
}
// A press can only earn one puff on release. Both event handlers and the
// animation loop call advance(), so a skipped frame cannot turn a hold into a tap.
const PIER_TAPS=10,PIER_HEAT=.28,PIER_COOL=.36,PIER_WARN=.33,PIER_TIP=.82;
const PIER_SUSPENSE=.80,PIER_CUT=.99,PIER_OFF=1.74,PIER_RETRY=2.26,PIER_STARE=2;
class BreezeRound{
  constructor(){
    this.phase='ready';
    this.power=this.taps=this.heat=this.held=0;
    this.spin=this.wind=this.age=this.time=this.puff=0;
    this.skin=this.fault=null;
    this.pressed=false;
  }
  press(){
    if(this.phase!=='ready'||this.pressed)return false;
    this.pressed=true;this.held=0;
    return true;
  }
  cancel(){this.pressed=false;this.held=0;}
  release(){
    if(!this.pressed||this.phase!=='ready')return;
    this.cancel();
    this.heat=Math.min(1,this.heat+PIER_HEAT);
    if(this.heat>=1-1e-8){this.heat=1;this.fail('heat');return;}
    this.power=++this.taps/PIER_TAPS;
    this.puff=.41;
    this.wind=Math.max(this.wind,.49+.43*this.power);
    if(this.taps===PIER_TAPS){this.phase='suspense';this.time=0;}
  }
  fail(why){
    this.cancel();this.fault=why;this.time=0;
    this.puff=0;this.wind=1;this.phase='caught';
  }
  advance(dt){
    if(this.phase==='ready'){
      this.age+=dt;
      this.heat=Math.max(0,this.heat-PIER_COOL*dt);
      this.puff=Math.max(0,this.puff-dt);
      if(this.pressed){
        this.held+=dt;
        if(this.held>=PIER_TIP-1e-8){this.fail('topple');return;}
      }
      const strength=this.pressed?.37+.63*this.held/PIER_TIP:this.puff*(1.2+this.power);
      this.wind+=(strength-this.wind)*(1-Math.exp(-12*dt));
      this.spin+=dt*(.19+8.3*this.wind);
    }else if(this.phase==='suspense'){
      this.age+=dt;this.time+=dt;
      this.wind=Math.max(.02,this.wind-dt*2.6);this.spin+=this.wind*dt*9;
    }else if(this.phase==='caught'){
      this.age+=dt;this.time+=dt;
      this.wind=this.time<PIER_OFF?.9:Math.max(0,this.wind-7*dt);
      this.spin+=dt*this.wind*12;
      if(this.time>=PIER_RETRY){this.phase='failed';this.time=PIER_RETRY;this.wind=0;}
    }else if(this.phase==='reveal'||this.phase==='deadpan')this.time+=dt;
  }
  reveal(id){
    this.phase='reveal';this.skin=id;this.power=1;this.time=0;this.wind=1;
  }
  cut(){this.phase='deadpan';this.time=0;}
  finish(){this.phase='end';this.time=BREEZE_END;}
}
