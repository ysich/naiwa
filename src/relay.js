// The only external resource in the game is a WebSocket, opened on an explicit
// create/join. No names, raw room codes, album entries or saved games go to it.
const PARTY_ALPHABET='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const PARTY_LINK='https://ysich.github.io/naiwa/';
const PARTY_VERSION=5;
function inviteCode(size=12){
  return Array.from(crypto.getRandomValues(new Uint8Array(size)),n=>PARTY_ALPHABET[n&31]).join('');
}
function fromInvite(value){
  const source=String(value||'').trim().normalize('NFKC').toUpperCase();
  const raw=source.includes('#ROOM=')?source.split('#ROOM=')[1].split(/[?&#]/)[0]:source;
  const code=raw.replace(/[\s-]+/g,'');
  return code.length===12&&Array.from(code).every(x=>PARTY_ALPHABET.includes(x))?code:'';
}
const prettyCode=code=>code.match(/.{1,4}/g)?.join('-')||'';
function inviteURL(code,duet=false){
  const here=location.protocol==='https:'||location.protocol==='http:'?location.href.split(/[?#]/)[0]:PARTY_LINK;
  return here+'#room='+prettyCode(code)+(duet?'&duet':'');
}
function toBase64(arr){
  let s='';
  for(let start=0;start<arr.length;start+=4096)s+=String.fromCharCode(...arr.subarray(start,start+4096));
  return btoa(s);
}
async function openEnvelope(code){
  const text=new TextEncoder(),untext=new TextDecoder();
  const digest=async tag=>new Uint8Array(await crypto.subtle.digest('SHA-256',text.encode('naiwa/'+tag+'/'+code)));
  const channel=Array.from(await digest('room'),x=>x.toString(16).padStart(2,'0')).join('');
  const key=await crypto.subtle.importKey('raw',await digest('payload'),{name:'AES-GCM'},false,['encrypt','decrypt']);
  return {
    url:'wss://itty.ws/c/naiwa-'+channel+'?announce=true&list=true',
    async wrap(data){
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,text.encode(JSON.stringify(data))));
      const out=new Uint8Array(iv.length+bytes.length);
      out.set(iv);out.set(bytes,iv.length);
      return toBase64(out);
    },
    async read(payload){
      if(typeof payload!=='string'||payload.length>60000||payload.length<40)throw Error('bad packet');
      const bytes=Uint8Array.from(atob(payload),x=>x.charCodeAt(0));
      return JSON.parse(untext.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12))));
    }
  };
}

// itty-sockets routes messages by the UID it assigns to an open WebSocket.
// Preserve the order of async Web Crypto calls. Close rather than send stale
// packets when the connection backs up. The room handles rejoining and catch-up.
class RoomRelay {
  constructor(box,owner){
    this.box=box;
    this.owner=owner;
    this.socket=null;
    this.sent=0;this.received=0;
    this.sendChain=Promise.resolve();this.readChain=Promise.resolve();this.sending=[];
  }
  connect(){
    const ws=this.socket=new WebSocket(this.box.url);
    this.uid='';
    this.sending=[];
    this.timeout=setTimeout(()=>{if(ws===this.socket&&!this.uid)ws.close();},12500);
    ws.onmessage=event=>{
      if(typeof event.data!=='string'||event.data.length>65536||ws!==this.socket)return;
      this.readChain=this.readChain.then(async()=>{
        if(ws!==this.socket)return;
        let info;
        try{info=JSON.parse(event.data);}catch{return;}
        if(!info||typeof info.uid!=='string'||info.uid.length>80)return;
        if(info.type==='join'&&info.self&&!this.uid){
          clearTimeout(this.timeout);
          this.uid=info.uid;
          this.owner.connected(info.total);
        }else if(info.type==='leave'){
          this.owner.lost(info.uid);
        }else if(!info.type&&info.uid!==this.uid&&info.message){
          let body;
          try{body=await this.box.read(info.message);}catch{return;}
          if(this.socket!==ws||!body||body.v!==PARTY_VERSION||typeof body.t!=='string'||(body.to&&body.to!==this.uid))return;
          this.received++;
          this.owner.receive(body,info.uid);
        }
      }).catch(e=>this.owner.fault(e));
    };
    ws.onerror=()=>{if(ws===this.socket)ws.close();};
    ws.onclose=()=>{
      if(ws!==this.socket)return;
      this.socket=null;
      clearTimeout(this.timeout);
      this.uid='';
      this.owner.disconnected();
    };
  }
  send(type,body={},to=''){
    const ws=this.socket;
    if(!this.uid||ws?.readyState!==1)return;
    const item={...body,t:type,to,v:PARTY_VERSION};
    // Begin encryption immediately so later UI changes cannot mutate this packet.
    const wrapped=this.box.wrap(item);
    const direct=to?'\x1f'+to+'\x1f':'';
    this.sendChain=this.sendChain.then(async()=>{
      const text=await wrapped;
      if(ws!==this.socket||ws.readyState!==1)return;
      const now=performance.now();
      this.sending=this.sending.filter(t=>now-t<1000);
      if(this.sending.length>=36||ws.bufferedAmount>192000||text.length>60000){ws.close();return;}
      this.sending.push(now);
      ws.send(direct+JSON.stringify(text));
      this.sent++;
    }).catch(e=>this.owner.fault(e));
  }
  close(){
    const ws=this.socket;
    clearTimeout(this.timeout);
    // Flush a final leave/disband message. The server's leave event is a backup.
    this.sendChain.finally(()=>{if(this.socket===ws)this.socket=null;ws?.close();});
  }
}
