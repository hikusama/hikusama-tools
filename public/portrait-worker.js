const root=new URL('/portrait-v2/',self.location.origin).href
const cdn='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/'
const name='model_quantized.onnx'
const remote='https://huggingface.co/Xenova/modnet/resolve/main/onnx/'+name
const status=message=>self.postMessage({status:message})
let stage='Starting portrait mode'
async function asset(url,label){
 let cache
 try{cache=await self.caches?.open('portrait-v2');const saved=await cache?.match(url);if(saved)return saved}catch{}
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),60000)
 try{
 const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
 if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('HTTP '+r.status)
 const data=await r.arrayBuffer()
 if(data.byteLength<1000)throw Error('Incomplete file')
 const response=new Response(data,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}})
 try{await cache?.put(url,response.clone())}catch{}
 return response
 }catch(e){throw Error('Could not load '+label+' ('+e.message+').')}
 finally{clearTimeout(timeout)}
}
async function init(){
 const local=await fetch(root+'ready.json').then(r=>r.ok&&r.headers.get('content-type')?.includes('json')).catch(()=>false)
 const dist=local?root:cdn
 stage='Loading portrait files';status(stage+'…')
 const [runtime,loader,binary,model]=await Promise.all([
 asset(dist+'ort.min.js','portrait engine'),asset(dist+'ort-wasm-simd-threaded.mjs','engine loader'),
 asset(dist+'ort-wasm-simd-threaded.wasm','processing files'),asset(local?root+name:remote,'portrait model')
 ])
 stage='Starting portrait engine';status(stage+'…')
 const script=async r=>URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'text/javascript'}))
 const js=await script(runtime),mjs=await script(loader)
 importScripts(js)
 ort.env.wasm.numThreads=1
 ort.env.wasm.proxy=false
 ort.env.wasm.wasmPaths={mjs,wasm:dist+'ort-wasm-simd-threaded.wasm'}
 ort.env.wasm.wasmBinary=await binary.arrayBuffer()
 return ort.InferenceSession.create(new Uint8Array(await model.arrayBuffer()),{executionProviders:['wasm']})
}
self.onmessage=async({data:{pixels,width,height}})=>{
 try{
 const session=await init()
 stage='Separating the person';status(stage+'…')
 const n=width*height,values=new Float32Array(n*3)
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)values[j*n+i]=pixels[4*i+j]/127.5-1
 const result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',values,[1,3,height,width])})
 const mask=result[session.outputNames[0]]
 const alpha=Uint8ClampedArray.from(mask.data,x=>255*x)
 const [h,w]=mask.dims.slice(-2)
 if(alpha.length!==w*h||!alpha.some(x=>x>8))throw Error('No person detected. Try a closer portrait.')
 self.postMessage({alpha,w,h},[alpha.buffer])
 }catch(e){
 console.warn(stage,e)
 try{await self.caches?.delete('portrait-v2')}catch{}
 const detail=String(e.message||e).slice(0,145)
 self.postMessage({error:detail.startsWith('Could not load')||detail.startsWith('No person')?detail:stage+' failed. '+detail})
 }
}
