import fs from 'node:fs'
const paths=fs.readdirSync('out',{recursive:true}).map(k=>k.replaceAll('\\','/')).filter(k=>/\.(css|txt|js|mjs|webmanifest|svg|png|webp|pfb|ttf|bcmap|wasm)$/.test(k)&&k!=='sw.js'&&!k.startsWith('og/')).map(k=>'/'+k)
fs.writeFileSync('out/sw.js',`const key="hiku-${Date.now()}"
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(['/',...JSON.parse(fs.readFileSync('app/routes.json','utf8')).map(s=>'/'+s),...paths])})).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hiku-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))})
`)

