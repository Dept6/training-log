// Opens instantly from the saved copy, then refreshes it in the background.
const C='training-v4',FILES=['/','/local.js','/manifest.webmanifest','/dmsans.woff2','/newsreader.woff2','/sky-night.webp','/sky-dawn.webp','/sky-day.webp','/sky-dusk.webp','/icon-180.png','/icon-192.png','/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  const key=e.request.mode==='navigate'?'/':e.request,net=fetch(e.request).then(async r=>{if(r.ok)await(await caches.open(C)).put(key,r.clone());return r});
  e.waitUntil(net.catch(()=>{}));e.respondWith(caches.match(key).then(h=>h||net))});
