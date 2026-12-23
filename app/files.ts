import {blob,canvas,load} from './engine'
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
function docx(files:Record<string,Uint8Array>,W:number,H:number){
 const keys=Object.keys(files),x=Math.round(W*36000),y=Math.round(H*36000)
 const relationships=(s:string)=>strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+s+'</Relationships>')
 const z:Record<string,Uint8Array>={
 '[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
 '_rels/.rels':relationships('<Relationship Id="r1" Type="'+rel+'/officeDocument" Target="word/document.xml"/>'),
 'word/_rels/document.xml.rels':relationships(keys.map((k,i)=>'<Relationship Id="p'+i+'" Type="'+rel+'/image" Target="media/'+k+'"/>').join(''))}
 let body=''
 keys.forEach((k,i)=>{
 z['word/media/'+k]=files[k]
 body+=`<w:p><w:pPr>${i?'<w:pageBreakBefore/>':''}<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:drawing><wp:anchor simplePos="0" relativeHeight="0" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="${x}" cy="${y}"/><wp:wrapNone/><wp:docPr id="${i+1}" name="${k}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i+1}" name="${k}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="p${i}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${x}" cy="${y}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></w:drawing></w:r></w:p>`
 })
 z['word/document.xml']=strToU8(`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${rel}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="${Math.round(x/635)}" w:h="${Math.round(y/635)}"/><w:pgMar w:top="0" w:left="0" w:right="0" w:bottom="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`)
 return zipSync(z,{level:0})
}
export async function output(fmt:string,n:number,get:(i:number)=>Promise<HTMLCanvasElement>,W:number,H:number){
 const pdf=fmt==='pdf'?await (await import('pdf-lib')).PDFDocument.create():null
 const files:Record<string,Uint8Array>={}
 for(let i=0;i<n;i++){
 const c=await get(i),ext=fmt==='jpg'?'jpg':'png'
 if(ext==='jpg'){const ctx=c.getContext('2d')!;ctx.globalCompositeOperation='destination-over';ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)}
 const b=await blob(c,ext)
 if(n===1&&fmt===ext)return {b,ext}
 const bytes=new Uint8Array(await b.arrayBuffer())
 if(pdf){const width=W*72/25.4,height=H*72/25.4;pdf.addPage([width,height]).drawImage(await pdf.embedPng(bytes),{width,height})}
 else files['page-'+(i+1)+'.'+ext]=bytes
 }
 const data=pdf?await pdf.save():fmt==='docx'?docx(files,W,H):zipSync(files,{level:0})
 return {b:new Blob([new Uint8Array(data)],{type:pdf?'application/pdf':'application/octet-stream'}),ext:pdf||fmt==='docx'?fmt:'zip'}
}
export async function read(f:File){
 if(f.type.startsWith('image/')){
 const url=URL.createObjectURL(f),img=await load(url);URL.revokeObjectURL(url)
 const c=canvas(img.width,img.height);c.getContext('2d')!.drawImage(img,0,0);return [c]}
 const data=new Uint8Array(await f.arrayBuffer()),pages:HTMLCanvasElement[]=[]
 if(/\.pdf$/i.test(f.name)){
 const pdf=await import('pdfjs-dist');pdf.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
 const d=await pdf.getDocument({data,isEvalSupported:false}).promise
 try{for(let i=1;i<=d.numPages;i++){
 const p=await d.getPage(i),v=p.getViewport({scale:2}),c=canvas(v.width,v.height)
 await p.render({canvas:c,viewport:v}).promise;pages.push(c);p.cleanup()
 }}finally{await d.destroy()}
 return pages
 }
 const z=unzipSync(data,{filter:e=>e.name.startsWith('word/')&&e.originalSize<40000000})
 const xml=(k:string)=>new DOMParser().parseFromString(strFromU8(z[k]),'application/xml')
 const doc=xml('word/document.xml'),rels=z['word/_rels/document.xml.rels']?xml('word/_rels/document.xml.rels'):null
 const all=(el:Element|Document,k:string)=>Array.from(el.getElementsByTagNameNS('*',k))
 const size=all(doc,'pgSz')[0],w=Number(size?.getAttribute('w:w'))/10||1190,h=Number(size?.getAttribute('w:h'))/10||1684
 if(w>5000||h>5000||w<100||h<100)throw Error('Unsupported page dimensions')
 let ctx:CanvasRenderingContext2D,y=0
 function next(){const c=canvas(w,h);pages.push(c);ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.fillStyle='#111';ctx.font='22px Arial';y=130}
 next()
 for(const p of all(doc,'p')){
 if((all(p,'pageBreakBefore').length||all(p,'br').some(e=>e.getAttribute('w:type')==='page'))&&y>130)next()
 let line=''
 for(const word of all(p,'t').map(t=>t.textContent).join('').split(' ')){
 if(ctx!.measureText(line+word).width>w-220&&line){ctx!.fillText(line,110,y);line='';y+=29;if(y>h-100)next()}
 line+=word+' '
 }
 if(line.trim()){ctx!.fillText(line,110,y);y+=34}
 for(const b of all(p,'blip')){
 const target=rels&&all(rels,'Relationship').find(r=>r.id===b.getAttribute('r:embed')||r.getAttribute('Id')===b.getAttribute('r:embed'))?.getAttribute('Target')
 if(!target||!z['word/'+target])continue
 const url=URL.createObjectURL(new Blob([new Uint8Array(z['word/'+target])])),im=await load(url);URL.revokeObjectURL(url)
 const ext=all(p,'extent')[0],iw=Number(ext?.getAttribute('cx'))/6350||im.width,ih=iw*im.height/im.width
 if(iw>=w-1&&ih>=h-2){ctx!.drawImage(im,0,0,w,h);y=h}
 else{const scale=Math.min(1,(w-220)/iw,(h-240)/ih);if(y+ih*scale>h-90)next();ctx!.drawImage(im,110,y,iw*scale,ih*scale);y+=ih*scale+12}
 }
 if(y>h-100&&p!==all(doc,'p').at(-1))next()
 }
 return pages
}
