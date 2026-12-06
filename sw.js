// 行旅 service worker：app 本體有網路時先拿最新版（3 秒逾時用快取）；地圖圖塊和景點小圖看過就存，離線時用存著的
const CACHE='xinglv-v23',TILES='xinglv-tiles',IMGS='xinglv-img',TILE_MAX=4000;
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./lib/leaflet.js','./lib/leaflet.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==TILES&&k!==IMGS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trimTiles(c){const ks=await c.keys();if(ks.length>TILE_MAX)for(const k of ks.slice(0,ks.length-TILE_MAX))await c.delete(k)}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.hostname==='tile.openstreetmap.org'||u.hostname==='server.arcgisonline.com'){
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok||r.type==='opaque'){c.put(e.request,r.clone());trimTiles(c)}return r}catch(err){return new Response('',{status:504})}}));
    return;
  }
  if(u.hostname==='upload.wikimedia.org'){
    e.respondWith(caches.open(IMGS).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}catch(err){return new Response('',{status:504})}}));
    return;
  }
  if(u.origin!==location.origin)return;
  const isNav=e.request.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html');
  const key=isNav?'./index.html':e.request;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const net=fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok)c.put(key,r.clone());return r}).catch(()=>null);
    const fresh=await Promise.race([net,new Promise(res=>setTimeout(()=>res(null),3000))]);
    if(fresh)return fresh;
    const hit=await c.match(key,{ignoreSearch:true});
    return hit||(await net)||new Response('離線中，這個檔案還沒快取',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }));
});
