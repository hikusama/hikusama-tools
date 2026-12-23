import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const code=fs.readFileSync('public/portrait-worker.js','utf8')
async function simulate(failure){
 const events=[]
 let loaded=''
 const self={location:{origin:'http://localhost'},postMessage:x=>events.push(x)}
 const session={inputNames:['input'],outputNames:['output'],run:async()=>({output:{dims:[1,1,1,1],data:[failure==='empty'?0:1]}})}
 const ort={env:{wasm:{}},Tensor:class{},InferenceSession:{create:async()=>{if(failure==='startup')throw Error('unsupported');return session}}}
 const fetch=async url=>url.endsWith('.json')?new Response('{}',{headers:{'content-type':'application/json'}}):new Response(new Uint8Array(1500),{status:failure==='download'&&url.endsWith('.onnx')?503:200})
 vm.runInNewContext(code,{self,URL,fetch,Response,Blob,ort,importScripts(url){loaded=url},setTimeout,clearTimeout,AbortController})
 await self.onmessage({data:{pixels:[255,0,0,255],width:1,height:1}})
 if(failure!=='download'){
  assert.equal(loaded,'http://localhost/portrait-v2/ort.min.js')
  assert.equal(new URL('ort-wasm-simd-threaded.mjs',ort.env.wasm.wasmPaths).href,'http://localhost/portrait-v2/ort-wasm-simd-threaded.mjs')
 }
 return events.at(-1)
}
assert.match((await simulate('download')).error,/portrait model.*503/)
assert.match((await simulate('startup')).error,/Starting portrait engine/)
assert.match((await simulate('empty')).error,/No person detected/)
assert.equal((await simulate('success')).alpha[0],255)
console.log('Simulated portrait error handling and mask output passed')
