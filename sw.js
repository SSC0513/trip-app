// 行旅 service worker：app 本體先用快取，背景更新；GitHub API 不快取
const CACHE='xinglv-v1';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const key=u.pathname.endsWith('/')?'./':e.request;
    const hit=await c.match(e.request,{ignoreSearch:true})||(u.pathname.endsWith('/')?await c.match('./index.html'):null);
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>null);
    return hit||(await net)||new Response('離線中，這個檔案還沒快取',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }));
});
