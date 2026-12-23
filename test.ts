import assert from 'node:assert/strict'
import {arrange} from './app/engine'
import {output} from './app/files'
import {PDFDocument} from 'pdf-lib'
import {unzipSync,strFromU8} from 'fflate'
import fs from 'node:fs'
const long=arrange(215.9,330.2,6.35,0,[[50.8,50.8,25]])
assert.deepEqual(long.map(p=>p.length),[24,1])
assert.equal(arrange(101.6,152.4,3,2,[[50.8,50.8,2],[25.4,25.4,3]])[0].length,5)
assert.equal(arrange(85,54,0,0,[[85.6,53.98,1]]).length,0)
for(let n=1;n<=99;n++){
 const pages=arrange(210,297,3,2,[[85.6,53.98,n]])
 assert.equal(pages.flat().length,n)
 for(const p of pages)for(const a of p){
 assert(a.x+a.w<=207&&a.y+a.h<=294)
 for(const b of p)if(a!==b)assert(a.x+a.w<=b.x||a.y+a.h<=b.y||b.x+b.w<=a.x||b.y+b.h<=a.y)
 }}
const src=new Blob([fs.readFileSync('public/192.png')])
const get=async()=>({toBlob:(f:any)=>f(src)} as HTMLCanvasElement)
for(const fmt of ['pdf','png','docx']){
 const {b,ext}=await output(fmt,2,get,101.6,152.4)
 const buf=new Uint8Array(await b.arrayBuffer())
 if(fmt==='pdf'){const d=await PDFDocument.load(buf);assert.equal(d.getPageCount(),2);assert.equal(Math.round(d.getPage(0).getWidth()),288)}
 else{const z=unzipSync(buf);if(fmt==='docx')assert(strFromU8(z['word/document.xml']).includes('pageBreakBefore'));else assert.equal(Object.keys(z).length,2)}
 console.log(ext,'passed')
}
console.log('Layout tests passed')
const mixedPages=async(i:number)=>({dataset:{mmW:i?'101.6':'210',mmH:i?'152.4':'297'},width:192,toBlob:(f:any)=>f(src)} as unknown as HTMLCanvasElement)
const pdf=await output('pdf',2,mixedPages,0,0)
const result=await PDFDocument.load(await pdf.b.arrayBuffer())
assert.deepEqual(result.getPages().map(p=>[Math.round(p.getWidth()),Math.round(p.getHeight())]),[[595,842],[288,432]])
const word=await output('docx',2,mixedPages,0,0)
const xml=strFromU8(unzipSync(new Uint8Array(await word.b.arrayBuffer()))['word/document.xml'])
assert(xml.includes('w:w="11906"')&&xml.includes('w:w="5760"'))
const image=await output('png',1,mixedPages,16.256,16.256)
const info=await (await import('sharp')).default(Buffer.from(await image.b.arrayBuffer())).metadata()
assert.equal(info.density,300)
console.log('A4 and 4R page dimensions and 300 ppi metadata passed')
import {fileBase} from './app/names'
const names=new Set(Array.from({length:1000},()=>fileBase('toppers',1,4)))
assert.equal(names.size,1000)
assert.match([...names][0],/^hikusama-toppers_p4_\d{4}-\d{2}-\d{2}_\d{6}-\d{3}_[a-f0-9]{12}$/)
const batch=await output('png',2,mixedPages,0,0,[2,5])
const entries=Object.keys(unzipSync(new Uint8Array(await batch.b.arrayBuffer())))
assert(entries[0].startsWith('page-2_')&&entries[1].startsWith('page-5_'))
console.log('Unique filenames and ZIP page numbering passed')
import {cardSize} from './app/cards'
assert.deepEqual(cardSize('Auto',{width:540,height:856},40,50),[53.98,85.6])
assert.deepEqual(cardSize('Auto',{width:856,height:540},40,50),[85.6,53.98])
assert.deepEqual(cardSize('Portrait',{width:856,height:540},40,50),[53.98,85.6])
assert.deepEqual(cardSize('Custom',undefined,61,94),[61,94])
assert.deepEqual(arrange(210,297,3,2,[[53.98,85.6,10]]).map(p=>p.length),[9,1])
console.log('ID orientations, custom sizing and portrait overflow passed')
import {renderWordPages} from './app/word'
import {dimensions} from './app/engine'
// The converter must use the page renderer's canvas directly, without reflow.
const rendered:HTMLCanvasElement[]=[]
let released=false
const mockDocument={createElement:()=>({dataset:{}})}
Object.defineProperty(globalThis,'document',{value:mockDocument,configurable:true})
try{
 const pages=await renderWordPages({
  pageCount:2,
  async renderPage(c,i,opts){c.width=opts.width;c.height=opts.width*(i?0.5:1.5);rendered.push(c)},
  destroy(){released=true}
 },200)
 assert.equal(pages[0],rendered[0])
 assert.equal(pages[1],rendered[1])
 assert.deepEqual(dimensions(pages[0]),[200,300])
 assert.deepEqual(dimensions(pages[1]),[200,100])
 assert(released)
 console.log('Word page handoff and aspect ratios passed')
}finally{Reflect.deleteProperty(globalThis,'document')}
