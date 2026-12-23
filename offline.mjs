import fs from 'node:fs'
const paths=fs.readdirSync('out',{recursive:true}).map(k=>k.replaceAll('\\','/')).filter(k=>fs.statSync('out/'+k).isFile()&&/\.(css|txt|js|mjs|webmanifest|svg|png|webp|pfb|ttf|bcmap|wasm)$/.test(k)&&k!=='sw.js'&&!k.startsWith('og/')&&(!k.startsWith('portrait-v2/')||k.endsWith('.js')||k.endsWith('.mjs'))).map(k=>'/'+k)
fs.writeFileSync('out/sw.js',`const key="hiku-${Date.now()}"
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(['/',...JSON.parse(fs.readFileSync('app/routes.json','utf8')).map(s=>'/'+s),...paths])})).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hiku-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{if(new URL(e.request.url).pathname==='/portrait-v2/ready.json')e.respondWith(fetch(e.request).then(async r=>{if(r.ok)await (await caches.open(key)).put(e.request,r.clone());return r}).catch(()=>caches.match(e.request)));else if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))})
`)


