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
