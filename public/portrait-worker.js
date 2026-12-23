// Standalone worker. Only program and model files are fetched.
const dist='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/'
const weights='https://huggingface.co/Xenova/modnet/resolve/main/onnx/model_quantized.onnx'
let session
async function asset(url){
 const cache=await self.caches?.open('portrait-v1').catch(()=>null)
 const cached=await cache?.match(url)
 if(cached)return cached
 const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'})
 if(!response.ok)throw Error('Asset unavailable')
 if(cache)await cache.put(url,response.clone()).catch(()=>{})
 return response
}
async function init(){
 const [runtime,loader,binary,model]=await Promise.all([
  asset(dist+'ort.min.js'),asset(dist+'ort-wasm-simd-threaded.mjs'),
  asset(dist+'ort-wasm-simd-threaded.wasm'),asset(weights)
 ])
 const script=async r=>URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'text/javascript'}))
 const js=await script(runtime),mjs=await script(loader)
 try{
  importScripts(js)
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths={mjs,wasm:dist+'ort-wasm-simd-threaded.wasm'}
  ort.env.wasm.wasmBinary=await binary.arrayBuffer()
  return await ort.InferenceSession.create(new Uint8Array(await model.arrayBuffer()),{executionProviders:['wasm']})
 }finally{URL.revokeObjectURL(js);URL.revokeObjectURL(mjs)}
}
self.onmessage=async({data:{pixels,width,height}})=>{
 try{
  session??=await init()
  const n=width*height,values=new Float32Array(n*3)
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)values[j*n+i]=pixels[4*i+j]/127.5-1
  const result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',values,[1,3,height,width])})
  const mask=result[session.outputNames[0]]
  const alpha=Uint8ClampedArray.from(mask.data,x=>255*x)
  const [h,w]=mask.dims.slice(-2)
  if(alpha.length!==w*h||!alpha.some(x=>x>8))throw Error('Empty mask')
  self.postMessage({alpha,w,h},[alpha.buffer])
 }catch(e){console.warn('Portrait processing failed',e);self.postMessage({error:true})}
}
