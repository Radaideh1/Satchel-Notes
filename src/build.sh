#!/bin/sh
cd "$(dirname "$0")"
{ cat head.html; cat body.html; printf '<script>\n'; awk '/^\/\*@IOT\*\/$/{system("cat iot.js");next} /^\/\*@EXPORT\*\/$/{system("cat export.js");next} 1' app.js; printf '\n</script>\n</body>\n</html>\n'; } > index.html
cp index.html dist/index.html
VER=$(sha1sum index.html | cut -c1-10)
FILES=$(cd dist && find fonts icons pdfjs -type f | sort | sed 's/^/".\//;s/$/",/' | tr -d '\n')
cat > dist/sw.js <<SW
const V='satchel-$VER';
const FILES=['./','./index.html','./manifest.webmanifest',$FILES];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 const page=r.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname);
 if(page){e.respondWith(caches.open(V).then(async c=>{try{const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),3500);const res=await fetch(r,{signal:ctl.signal});clearTimeout(t);if(res&&res.ok){c.put('./index.html',res.clone());return res;}throw 0;}catch{return (await c.match('./index.html'))||(await c.match(r,{ignoreSearch:true}))||Response.error();}}));return;}
 e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res;}).catch(()=>hit);return hit||net;}));});
