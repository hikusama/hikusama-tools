import assert from 'node:assert/strict'
const base='http://127.0.0.1:'+(process.env.PORT||3080)
const get=async p=>{const r=await fetch(base+p);assert.equal(r.status,200,p);return r}
const sw=await (await get('/sw.js')).text()
const paths=JSON.parse(sw.split('addAll(')[1].split(')')[0])
for(const p of paths){const r=await get(p);assert((await r.arrayBuffer()).byteLength>0)}
console.log(paths.length,'offline resources available')
assert((await (await get('/')).text()).includes('ID pictures'))
console.log('Home page passed')

const converter=await (await get('/convert-files')).text()
const scripts=[...converter.matchAll(/<script[^>]+src="([^"]+)"/g)]
assert(scripts.length>0)
for(const [,src] of scripts){
 const response=await get(src)
 assert.match(response.headers.get('content-type')||'',/javascript/)
}
console.log('All converter scripts load using the original HTML URLs')
