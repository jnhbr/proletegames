const C='proletegames-v8';
const P='../proleteferie/';
const F=['./','index.html','app.js','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png','beni.webp?2',P+'config.js',P+'games.js',P+'reise.css',...['rosen','eicheln','schellen','schilten'].map(t=>P+`img/jass/${t}.webp?2`)];
const FB=['app','firestore'].map(f=>`https://www.gstatic.com/firebasejs/10.12.0/firebase-${f}-compat.js`).concat('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js');
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all([...F.map(f=>c.add(f).catch(()=>{})),...FB.map(u=>fetch(new Request(u,{mode:'no-cors'})).then(r=>c.put(u,r)).catch(()=>{}))])));self.skipWaiting()});
// Nur eigene alte Speicher löschen: Proleteferie liegt auf derselben Adresse
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('proletegames-')&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(FB.includes(e.request.url)){e.respondWith(caches.open(C).then(c=>c.match(e.request.url).then(m=>m||fetch(e.request))));return}
  if(u.origin!==location.origin)return;
  // Netz zuerst, offline aus dem Speicher
  e.respondWith(caches.open(C).then(c=>fetch(e.request,e.request.destination==='image'?{}:{cache:'no-cache'}).then(r=>{if(r.ok&&!u.searchParams.has('c'))c.put(e.request,r.clone());return r}).catch(()=>c.match(e.request,{ignoreSearch:true}))));
});
