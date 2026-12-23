const fs=require('node:fs')
const crypto=require('node:crypto')
const base='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/'
const files=['ort.min.js','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm','model_quantized.onnx']
const folder='public/portrait-v2/'
fs.mkdirSync(folder,{recursive:true})
async function download(name){
 const target=folder+name
 const url=name.endsWith('.onnx')?'https://huggingface.co/Xenova/modnet/resolve/main/onnx/'+name:base+name
 if(fs.existsSync(target))return
 const response=await fetch(url,{signal:AbortSignal.timeout(60000)})
 if(!response.ok)throw Error(name+' HTTP '+response.status)
 const data=Buffer.from(await response.arrayBuffer())
 if(name.endsWith('.onnx')&&crypto.createHash('sha256').update(data).digest('hex')!=='92e49898c3e05a6d7a944fc67a8cb87c4aad754ffb6ebd949528c7d1105fee3a')throw Error('Unexpected model file')
 if(data.length<1000||data[0]===60)throw Error('Invalid '+name)
 fs.writeFileSync(target,data)
}
Promise.all(files.map(download)).then(()=>fs.writeFileSync(folder+'ready.json','{}')).catch(e=>console.warn('Portrait assets unavailable at build time. Using on-demand downloads.',e.cause?.code||e.message))
