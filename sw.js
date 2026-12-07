const VERSION="a40d4266d0";
const SHELL=["./","index.html","styles.css","app.js","data.js","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","en.js","est/gaucho-grill.webp","est/pan-canela.webp","est/la-semilla.webp","est/so-sweet.webp","est/mozza.webp","est/tamar.webp","est/matok.webp","est/fratellis.webp","est/kuki.webp","est/kosher-atelier.webp","est/wendys.webp","est/casa-amiga.webp","est/los-roles.webp"];
self.addEventListener("install",e=>{e.waitUntil(caches.open("shell-"+VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=="shell-"+VERSION&&k!=="ocr-v1"&&k!=="lib-v1").map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method==="GET" && /html5-qrcode@/.test(u.pathname)){ // barcode library (CDN): cache on first use
    e.respondWith(caches.open("lib-v1").then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok||res.type==="opaque")c.put(e.request,res.clone());return res;}))));
    return; }
  if(e.request.method!=="GET"||u.origin!==location.origin) return; // Open Food Facts etc: network only
  if(u.pathname.includes("/vendor/tesseract/")){ // big OCR files: cache on first use
    e.respondWith(caches.open("ocr-v1").then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res;}))));
    return; }
  // app shell & data: network first (fresh data), cache fallback (offline)
  e.respondWith(fetch(e.request).then(res=>{ if(res.ok){const cp=res.clone(); caches.open("shell-"+VERSION).then(c=>c.put(e.request,cp));} return res; })
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));
});
