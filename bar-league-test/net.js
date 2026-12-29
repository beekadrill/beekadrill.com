// Connection between the TV and the phones.
// Messages pass through a free public relay, so every message is encrypted with a key made from the room code.
const $=i=>document.getElementById(i),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const shuffle=a=>{a=[...a];for(let i=a.length;i-->1;){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},pickOne=a=>a[Math.floor(Math.random()*a.length)];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const mk=k=>`<svg viewBox="0 0 44 44" aria-hidden="true">${MAS[(k|0)%8][1]}</svg>`;
// The first letter of a room code says which relay the room uses.
// S uses the standard web port, so it gets through the most Wi-Fi networks. The login is shiftr.io's published public one.
const RELAY={S:'wss://public:public@public.cloud.shiftr.io:443',E:'wss://broker.emqx.io:8084/mqtt',H:'wss://broker.hivemq.com:8884/mqtt'};
// Optional: open the page with ?server=wss://... to use your own relay.
const OWN=(()=>{const s=new URLSearchParams(location.search).get('server');return s&&/^wss?:\/\//.test(s)?s:null})();if(OWN)RELAY.X=OWN;
const ABC='23456789ABCDEFGHJKMNPQRSTUVWXYZ',newCode=r=>r+Array.from(crypto.getRandomValues(new Uint32Array(8)),n=>ABC[n%ABC.length]).join('');
const cleanCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,''),showCode=c=>c.slice(0,3)+' '+c.slice(3,6)+' '+c.slice(6);
const text=new TextEncoder(),untext=new TextDecoder();
async function secrets(code){const base=await crypto.subtle.importKey('raw',text.encode(code),'PBKDF2',false,['deriveBits']);
const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:text.encode('bar-league-room'),iterations:150000},base,512));
return {topic:'blg/'+[...bits.slice(32,48)].map(b=>b.toString(16).padStart(2,'0')).join(''),key:await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt'])}}
async function link(code,role,me,on){ // role: 'tv' or 'phone'
const s=await secrets(code),url=RELAY[code[0]];if(!url)throw Error('bad code');
const c=mqtt.connect(url,{clientId:'bl'+Math.random().toString(36).slice(2,14),clean:true,keepalive:20,reconnectPeriod:1500,connectTimeout:7000});
const T={up:s.topic+'/up',st:s.topic+'/st',dn:s.topic+'/dn/'+me};let chain=Promise.resolve();
const send=async(t,o)=>{if(!c.connected&&t===T.st)return;const iv=crypto.getRandomValues(new Uint8Array(12)),x=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},s.key,text.encode(JSON.stringify(o)))),m=new Uint8Array(12+x.length);m.set(iv);m.set(x,12);c.publish(t,m,{qos:t===T.st?0:1})};
c.on('connect',()=>c.subscribe(role==='tv'?T.up:[T.st,T.dn],{qos:1},()=>on.up()));c.on('close',()=>on.down());c.on('error',()=>{});
c.on('message',(t,m)=>{chain=chain.then(async()=>{let o;try{m=new Uint8Array(m);o=JSON.parse(untext.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:m.slice(0,12)},s.key,m.slice(12))))}catch(e){return}on.msg(o,t===T.st?'st':t===T.up?'up':'dn')}).catch(e=>console.error(e))});
return {client:c,state:o=>send(T.st,o),up:o=>send(T.up,{...o,d:me}),to:(d,o)=>send(s.topic+'/dn/'+d,o),kick(){if(!c.connected)c.reconnect()},end(){c.end(true)}}}
let lockScreen=null;const awake=async()=>{try{if(!document.hidden&&navigator.wakeLock)lockScreen=await navigator.wakeLock.request('screen')}catch(e){}};document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake()});
const secs=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return s>90?Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' left':s+(s===1?' second':' seconds')};
