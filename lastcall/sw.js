/* Keeps Last Call working offline. Always tries the network first so updates to your site show up. */
const CACHE='lastcall-v28';
const FILES=['./','index.html','config.js','web-bridge.js','ads.js','welcome.js','donate.js','ios-note.js','help/','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','favicon.svg','qr.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('lastcall-v')&&k!==CACHE)   /* only Last Call's own old copies; other apps on this site keep theirs */.map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;   /* Google requests go straight through */
  /* ask the site every time (cheap: unchanged files come back as "not modified"), instead of trusting the browser's 10-minute copy */
  const net=r.mode==='navigate'?fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):fetch(r,{cache:'no-cache'});
  e.respondWith(net.then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./'):Response.error()))));
});

/* ---------- bill reminders ----------
   The reminder server sends an empty wake-up. This writes the alert from the bills saved on this device
   (kept by the app in the "lastcall-remind" store), then tells the server the next time. */
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const rDb=()=>new Promise((ok,no)=>{const q=indexedDB.open('lastcall-remind',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function rGet(){try{const db=await rDb();return await new Promise(ok=>{const q=db.transaction('kv').objectStore('kv').get('s');q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)})}catch(e){return null}}
async function rPut(v){try{const db=await rDb();return await new Promise(ok=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,'s');tx.oncomplete=()=>ok(true);tx.onerror=()=>ok(false)})}catch(e){return false}}
function remindText(hit,now){const due={};for(const p of hit)for(const d in p.due)due[d]=(due[d]||0)+p.due[d];
  const ds=Object.keys(due).sort(),n=ds.reduce((a,d)=>a+due[d],0),t=new Date(now);t.setHours(0,0,0,0);
  const when=d=>{const [y,m,dd]=d.split('-').map(Number),dt=new Date(y,m-1,dd),x=Math.round((dt-t)/864e5),lab=WD[dt.getDay()]+', '+MON[dt.getMonth()]+' '+dt.getDate();
    return x<=0?'today':x===1?'tomorrow ('+lab+')':'on '+lab};
  if(ds.length===1)return(n===1?'1 bill is':n+' bills are')+' due '+when(ds[0])+'. Tap to see your bills.';
  return n+' bills are due soon, starting '+when(ds[0])+'. Tap to see your bills.'}
async function onPush(e){let k='due';try{const j=e&&e.data?e.data.json():{};k=(j&&j.data&&j.data.k)||(j&&j.k)||'due'}catch(x){}
  const opt={icon:'icon-192.png',badge:'icon-192.png',tag:'lastcall-bills',data:{url:'./?tab=bills'}};
  if(k==='test')return self.registration.showNotification('Last Call',{...opt,tag:'lastcall-test',body:'Test reminder: bill reminders are working on this device.'});
  const now=Date.now(),st=await rGet();let body='Bills may be coming up. Open Last Call to check.',next=null;
  if(st&&Array.isArray(st.plan)){const shown=st.shown||[],hit=st.plan.filter(p=>p.at<=now+3e5&&p.at>now-2*864e5&&!shown.includes(p.at));
    if(hit.length){body=remindText(hit,now);st.shown=[...shown,...hit.map(p=>p.at)].slice(-40)}
    next=st.plan.find(p=>p.at>now+3e5&&!(st.shown||[]).includes(p.at))}
  await self.registration.showNotification('Bills due',{...opt,body});
  if(st&&st.srv&&st.id&&st.sec){const at=next?next.at:0;
    try{const r=await fetch(st.srv,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({a:'set',id:st.id,sec:st.sec,at})});
      const j=await r.json();if(j&&j.ok)st.sent=at}catch(x){}
    await rPut(st)}}
self.__lcPush=onPush;
self.addEventListener('push',e=>e.waitUntil(onPush(e)));
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{const w=ws.find(c=>c.url.startsWith(self.registration.scope));
    if(w){w.postMessage({lc:'bills'});return w.focus()}return clients.openWindow(url)}))});
