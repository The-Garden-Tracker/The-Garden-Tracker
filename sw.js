// Always ask the server for the newest files, use the saved copy only when offline
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open('garden').then(c=>c.addAll(['./','manifest.json','icon-192.png'])))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!='GET')return;
  const mine=new URL(e.request.url).origin==location.origin;
  e.respondWith(caches.open('garden').then(c=>fetch(mine?e.request.url:e.request,mine?{cache:'no-cache'}:{})
    .then(r=>{if(r.ok||r.type=='opaque')c.put(e.request,r.clone());return r})
    .catch(()=>c.match(e.request))));
});
