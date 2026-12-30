// network first, saved copy when offline
self.addEventListener('fetch',e=>{if(e.request.method!='GET')return;
e.respondWith(caches.open('garden').then(c=>fetch(e.request).then(r=>{c.put(e.request,r.clone());return r}).catch(()=>c.match(e.request))))});
self.addEventListener('install',e=>e.waitUntil(caches.open('garden').then(c=>c.addAll(['./','manifest.json','icon-192.png']))));
