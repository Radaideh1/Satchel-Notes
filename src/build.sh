#!/bin/sh
# Rebuilds ../index.html and ../sw.js from the source parts in this folder.
cd "$(dirname "$0")"
{ cat head.html; cat body.html; printf '<script>\n'; cat app.js; printf '\n</script>\n</body>\n</html>\n'; } > ../index.html
cd ..
VER=$(sha1sum index.html | cut -c1-10)
FILES=$(find fonts icons -type f | sort | sed 's/^/".\//;s/$/",/' | tr -d '\n')
cat > sw.js <<SW
const V='satchel-$VER';
const FILES=['./','./index.html','./manifest.webmanifest',$FILES];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('./index.html'):null);
  const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res;}).catch(()=>hit);return hit||net;}));});
SW
