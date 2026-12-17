// offline first: answer from the cache at once, and refresh the cache in the background so the next open has the newest copy
const C='west-v12';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','song.mp3','ui.js','ui.css',
 'fonts/IBMPlexSansArabic-400-arabic.woff2','fonts/IBMPlexSansArabic-400-latin.woff2','fonts/IBMPlexSansArabic-600-arabic.woff2','fonts/IBMPlexSansArabic-600-latin.woff2',
 'fonts/IBMPlexSansArabic-700-arabic.woff2','fonts/IBMPlexSansArabic-700-latin.woff2','fonts/Lalezar-400-arabic.woff2','fonts/Lalezar-400-latin.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return (await net)||(await c.match('index.html'))||Response.error();
  }));
});
