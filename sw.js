const V='shopping-v6';
const CORE=['./','index.html','config.js','sync.js','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];
const FB=['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(f=>'https://www.gstatic.com/firebasejs/10.12.2/'+f);
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'}))).then(()=>Promise.all(FB.map(u=>c.add(u).catch(()=>{})))) ).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  const mine=u.origin===location.origin;
  const lib=u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/');
  const fonts=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!mine&&!lib&&!fonts)return;
  if(mine&&u.pathname.includes('/__/'))return;
  const key=r.mode==='navigate'?'index.html':r;
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(key,{ignoreSearch:mine});
    const net=(mine?fetch(u.href,{cache:'no-cache'}):fetch(r)).then(res=>{if(res.ok||res.type==='opaque')c.put(key,res.clone());return res}).catch(()=>hit||Response.error());
    return hit||net;
  }));
});
