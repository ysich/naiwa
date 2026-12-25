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
class BreezeRound{
  constructor(){
    this.phase='ready';
    this.power=0;
    this.spin=0;
    this.wind=0;
    this.age=0;
    this.time=0;
    this.skin=null;
  }
  gust(dt,held){
    if(this.phase!=='ready')return false;
    this.age+=dt;
    this.power=clamp(this.power+dt*(held?.25:-.115),0,1);
    this.spin+=dt*(.35+this.power*7+(held?2.2:0));
    this.wind+=((held?.22+.78*this.power:0)-this.wind)*(1-Math.exp(-8*dt));
    return this.power===1;
  }
  reveal(id){
    this.phase='reveal';this.skin=id;this.power=1;this.time=0;
  }
  finish(){this.phase='end';this.time=BREEZE_END;}
}
