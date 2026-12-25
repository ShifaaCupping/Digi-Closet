const V='paskamer-7',F=['./','stijl.css','app.js','kern.js','config.js','vervang.js','passen.js','kast.js','inzicht.js','koffer.js','foto.js','weer.js','data.js','stijl.js','archivo.woff2','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',...Array.from({length:21},(_,i)=>`img/k${String(i+1).padStart(2,'0')}.webp`),...[1,2,3,4,5,6].map(i=>`img/s${i}.webp`)];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('paskamer-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const stil=/\.(webp|png|woff2)$/.test(u.pathname),net=()=>fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(V).then(c=>c.put(e.request,k))}return r});
 e.respondWith(stil?caches.match(e.request).then(r=>r||net()):net().catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
