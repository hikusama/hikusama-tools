import assert from 'node:assert/strict'
const base='http://127.0.0.1:3080'
const get=async p=>{const r=await fetch(base+p);assert.equal(r.status,200,p);return r}
const sw=await (await get('/sw.js')).text()
const paths=JSON.parse(sw.split('addAll(')[1].split(')')[0])
for(const p of paths){const r=await get(p);assert((await r.arrayBuffer()).byteLength>0)}
console.log(paths.length,'offline resources available')
assert((await (await get('/')).text()).includes('ID pictures'))
console.log('Home page passed')
