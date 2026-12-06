// 行旅 service worker：有網路時先拿最新版（3 秒逾時就用快取），沒網路時用快取；GitHub API 不經過這裡
const CACHE='xinglv-v3';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const isNav=e.request.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
  const key=isNav?'./index.html':e.request;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const net=fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok)c.put(key,r.clone());return r}).catch(()=>null);
    const timeout=new Promise(res=>setTimeout(()=>res(null),3000));
    const fresh=await Promise.race([net,timeout]);
    if(fresh)return fresh;
    const hit=await c.match(key,{ignoreSearch:true});
    return hit||(await net)||new Response('離線中，這個檔案還沒快取',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }));
});
