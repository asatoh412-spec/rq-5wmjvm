const CN='rqs-v1';
// 消すのは自分の古いキャッシュ（rqs- で始まる名前）だけ。同じ github.io の別アプリのキャッシュには触らない。
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CN&&k.startsWith('rqs-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const scope=new URL(self.registration.scope).pathname;if(!u.pathname.startsWith(scope))return;
  // 暗号化ファイル・アイコンは名前が変わらない限り中身も同じ → キャッシュ優先（オフラインでも解ける）
  if(/\/enc\/|icon-/.test(u.pathname)){e.respondWith(caches.open(CN).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
  // 画面の殻（html・boot.js・manifest）は通信を先に。つながらないときだけキャッシュ
  const key=new Request(u.origin+u.pathname);
  e.respondWith(caches.open(CN).then(c=>fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(key,r.clone());return r.ok?r:c.match(key).then(h=>h||r)}).catch(()=>c.match(key).then(h=>h||Response.error()))))});
self.addEventListener('message',e=>{const d=e.data;if(!d||d.type!=='rqs-clean'||!Array.isArray(d.keep)||d.keep.length<2)return;
  const keep=new Set(d.keep),pre=new URL(self.registration.scope).pathname+'enc/';
  e.waitUntil(caches.open(CN).then(c=>c.keys().then(rs=>Promise.all(rs.map(r=>{const p=new URL(r.url).pathname;return p.startsWith(pre)&&!keep.has(p)?c.delete(r):0})))).catch(()=>{}))});
