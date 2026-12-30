// Open instantly from the saved copy, then refresh it in the background
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open('garden').then(c=>c.addAll(['./','manifest.json','icon-192.png'])))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!='GET')return;
  // never cache Firebase's live data or sign-in requests
  if(![location.hostname,'www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'].includes(new URL(req.url).hostname))return;
  const mine=new URL(req.url).origin==location.origin;
  const work=caches.open('garden').then(async c=>{
    const old=await c.match(req);
    const fresh=fetch(mine?req.url:req,mine?{cache:'no-cache'}:{}).then(async r=>{
      if(r.ok||r.type=='opaque'){
        await c.put(req,r.clone());
        const page=req.mode=='navigate'||req.url.endsWith('/')||req.url.endsWith('.html');
        if(mine&&page&&old&&old.headers.get('etag')!=r.headers.get('etag'))
          (await self.clients.matchAll()).forEach(w=>w.postMessage('update'));
      }
      return r;
    });
    return{old,fresh};
  });
  e.respondWith(work.then(({old,fresh})=>old||fresh));
  e.waitUntil(work.then(({fresh})=>fresh).catch(()=>{}));
});
