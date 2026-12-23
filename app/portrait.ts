import {canvas,load} from './engine'
export async function portrait(img:HTMLImageElement,status:(s:string)=>void):Promise<HTMLImageElement>{
 const k=Math.min(512/Math.min(img.width,img.height),1024/Math.max(img.width,img.height))
 const edge=(n:number)=>Math.max(32,Math.round(n*k/32)*32)
 const width=edge(img.width),height=edge(img.height)
 const small=canvas(width,height),ctx=small.getContext('2d')!
 ctx.drawImage(img,0,0,width,height)
 const pixels=ctx.getImageData(0,0,width,height).data
 const worker=new Worker('/portrait-worker.js?v=3')
 const result=await new Promise<{alpha:Uint8ClampedArray,w:number,h:number}>((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Portrait processing timed out.')),90000)
  worker.onerror=()=>{clearTimeout(timer);reject(Error('The portrait worker could not start.'))}
  worker.onmessage=({data})=>{if(data.status){status(data.status);return}clearTimeout(timer);if(data.error)reject(Error(data.error));else resolve(data)}
  worker.postMessage({pixels,width,height},[pixels.buffer])
 }).finally(()=>worker.terminate())
 const {alpha,w,h}=result,mask=canvas(w,h),mc=mask.getContext('2d')!,d=mc.createImageData(w,h)
 for(let i=0;i<alpha.length;i++)d.data[i*4+3]=alpha[i]
 mc.putImageData(d,0,0)
 const out=canvas(img.width,img.height),c=out.getContext('2d')!
 c.drawImage(img,0,0);c.globalCompositeOperation='destination-in';c.imageSmoothingQuality='high'
 c.drawImage(mask,0,0,img.width,img.height)
 const url=URL.createObjectURL(await new Promise<Blob>((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject())))
 try{return await load(url)}finally{URL.revokeObjectURL(url)}
}
