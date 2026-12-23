import {canvas,measured} from './engine'
import {unzipSync,strFromU8} from 'fflate'

type WordLayout={
 pageCount:number
 renderPage:(surface:HTMLCanvasElement,index:number,options:{width:number,pixelRatio:number})=>Promise<unknown>
 destroy?:()=>void
}
type WordModule={DocxDocument:{load:(bytes:ArrayBuffer)=>Promise<WordLayout>}}

async function renderer():Promise<WordModule>{
 // Installed builds serve the renderer alongside the app. The CDN is only
 // needed for development checkouts without the new dependency installed.
 let entry='/word/entry.js'
 try{
  return await import(/* webpackIgnore: true */ entry)
 }catch{
  const base='https://cdn.jsdelivr.net/npm/@silurus/ooxml@0.88.0/'
  const manifest=await (await fetch(base+'package.json',{credentials:'omit'})).json()
  const route=manifest.exports['./docx']
  const module=route.import||route.default||route
  const url=new URL(module.default||module,base)
  if(!url.href.startsWith(base))throw Error('Invalid viewer path')
  return await import(/* webpackIgnore: true */ url.href)
 }
}

export async function renderWordPages(doc:WordLayout,widthMM:number){
 const pages:HTMLCanvasElement[]=[]
 try{
  const width=Math.round(Math.min(3500,widthMM*300/25.4,Math.sqrt(25000000/Math.max(1,doc.pageCount))))
  for(let i=0;i<doc.pageCount;i++){
   const page=canvas(1,1)
   await doc.renderPage(page,i,{width,pixelRatio:1})
   if(page.width<2||page.height<2)throw Error('Word page could not be drawn.')
   pages.push(measured(page,widthMM,widthMM*page.height/page.width))
  }
  return pages
 }finally{doc.destroy?.()}
}

export async function wordPages(data:Uint8Array){
 const part=unzipSync(data,{filter:e=>e.name==='word/document.xml'&&e.originalSize<40000000})['word/document.xml']
 if(!part)throw Error('Unable to read this Word file.')
 const xml=new DOMParser().parseFromString(strFromU8(part),'application/xml')
 const sz=xml.getElementsByTagNameNS('*','pgSz')[0]
 const twips=Number(sz?.getAttributeNS(sz.namespaceURI,'w'))
 const widthMM=twips>0?twips*25.4/1440:210
 const {DocxDocument}=await renderer().catch(()=>{throw Error('Word viewer unavailable. Connect to the internet or use a PDF saved from Word.')})
 const doc=await DocxDocument.load(new Uint8Array(data).buffer)
 return renderWordPages(doc,widthMM)
}
