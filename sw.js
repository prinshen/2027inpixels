const CACHE="pixels-2027-v2-20261224";
const ROOT=new URL("./",self.location.href);
const FILES=["./","index.html","styles.css","model.js","app.js","manifest.webmanifest","icon-192.png","icon-512.png"].map(p=>new URL(p,ROOT).href);
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("pixels-2027-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET"||!e.request.url.startsWith(ROOT.href))return;
 if(e.request.mode==="navigate"){
 e.respondWith(fetch(e.request).catch(()=>caches.match(new URL("index.html",ROOT).href)));return;
 }
 e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));
});

