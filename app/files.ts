import {downloadId} from './names'
import {blob,canvas,load,dimensions,measured} from './engine'
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
function docx(files:Record<string,Uint8Array>,sizes:number[][]){
 const keys=Object.keys(files)
 const relationships=(s:string)=>strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+s+'</Relationships>')
 const z:Record<string,Uint8Array>={
 '[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
 '_rels/.rels':relationships('<Relationship Id="r1" Type="'+rel+'/officeDocument" Target="word/document.xml"/>'),
 'word/_rels/document.xml.rels':relationships(keys.map((k,i)=>'<Relationship Id="p'+i+'" Type="'+rel+'/image" Target="media/'+k+'"/>').join(''))}
 let body='',section=''
 keys.forEach((k,i)=>{
 const [x,y]=sizes[i].map(n=>Math.round(n*36000))
 const split=i>0&&sizes[i].some((v,j)=>v!==sizes[i-1][j])
 if(split)body=body.replace(/<\/w:pPr>(?![\s\S]*<\/w:pPr>)/,section+'</w:pPr>')
 section='<w:sectPr><w:pgSz w:w="'+Math.round(x/635)+'" w:h="'+Math.round(y/635)+'"/><w:pgMar w:top="0" w:left="0" w:right="0" w:bottom="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>'
 z['word/media/'+k]=files[k]
 body+=`<w:p><w:pPr> ${i&&!split?'<w:pageBreakBefore/>':''}<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:drawing><wp:anchor simplePos="0" relativeHeight="0" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="${x}" cy="${y}"/><wp:wrapNone/><wp:docPr id="${i+1}" name="${k}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i+1}" name="${k}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="p${i}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${x}" cy="${y}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></w:drawing></w:r></w:p>`
 })
 z['word/document.xml']=strToU8(`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${rel}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}${section}</w:body></w:document>`)
 return zipSync(z,{level:0})
}
export async function output(fmt:string,n:number,get:(i:number)=>Promise<HTMLCanvasElement>,W:number,H:number,pageNumbers:number[]=[]){
 const batch=downloadId()
 const pdf=fmt==='pdf'?await (await import('pdf-lib')).PDFDocument.create():null
 const sizes:number[][]=[]
 const files:Record<string,Uint8Array>={}
 for(let i=0;i<n;i++){
 let c=await get(i);const [w,h]=W&&H?[W,H]:dimensions(c);sizes.push([w,h]);const ext=fmt==='jpg'?'jpg':'png'
 if(ext==='jpg'){const original=c;c=canvas(c.width,c.height);c.getContext('2d')!.drawImage(original,0,0);const ctx=c.getContext('2d')!;ctx.globalCompositeOperation='destination-over';ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)}
 const b=await density(await blob(c,ext),c.width*25.4/w)
 if(n===1&&fmt===ext)return {b,ext}
 const bytes=new Uint8Array(await b.arrayBuffer())
 if(pdf){const width=w*72/25.4,height=h*72/25.4;pdf.addPage([width,height]).drawImage(await pdf.embedPng(bytes),{width,height})}
 else files['page-'+(pageNumbers[i]??i+1)+'_'+batch+'.'+ext]=bytes
 }
 const data=pdf?await pdf.save():fmt==='docx'?docx(files,sizes):zipSync(files,{level:0})
 return {b:new Blob([new Uint8Array(data)],{type:pdf?'application/pdf':'application/octet-stream'}),ext:pdf||fmt==='docx'?fmt:'zip'}
}
export async function read(f:File){
 if(f.type.startsWith('image/')){
 const url=URL.createObjectURL(f),img=await load(url);URL.revokeObjectURL(url)
 const c=canvas(img.width,img.height);c.getContext('2d')!.drawImage(img,0,0);return [c]}
 const data=new Uint8Array(await f.arrayBuffer()),pages:HTMLCanvasElement[]=[]
 if(/\.pdf$/i.test(f.name)){
 const pdf=await import('pdfjs-dist');pdf.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
 const d=await pdf.getDocument({data,isEvalSupported:false,standardFontDataUrl:'/standard_fonts/',cMapUrl:'/cmaps/',cMapPacked:true,wasmUrl:'/wasm/'}).promise
 try{for(let i=1;i<=d.numPages;i++){
 const p=await d.getPage(i),base=p.getViewport({scale:1}),v=p.getViewport({scale:Math.min(300/72,Math.sqrt(Math.min(10000000,30000000/d.numPages)/(base.width*base.height)))}),c=measured(canvas(v.width,v.height),base.width*25.4/72,base.height*25.4/72)
 await p.render({canvas:c,viewport:v}).promise;pages.push(c);p.cleanup()
 }}finally{await d.destroy()}
 return pages
 }
 const z=unzipSync(data,{filter:e=>e.name.startsWith('word/')&&e.originalSize<40000000})
 const xml=(k:string)=>new DOMParser().parseFromString(strFromU8(z[k]),'application/xml')
 const doc=xml('word/document.xml'),rels=z['word/_rels/document.xml.rels']?xml('word/_rels/document.xml.rels'):null
 const all=(el:Element|Document,k:string)=>Array.from(el.getElementsByTagNameNS('*',k))
 if(!doc.documentElement||doc.documentElement.localName!=='document')throw Error('Unable to read this Word document.')
 const size=all(doc,'pgSz')[0],w=Number(size?.getAttribute('w:w'))/10||1190,h=Number(size?.getAttribute('w:h'))/10||1684
 if(w>5000||h>5000||w<100||h<100)throw Error('Unsupported page dimensions')
 const margins=all(doc,'pgMar')[0]
 const margin=(key:string)=>Number(margins?.getAttribute('w:'+key)??1440)/10
 const left=margin('left'),right=margin('right'),top=margin('top'),bottom=margin('bottom')
 const styles=z['word/styles.xml']?all(xml('word/styles.xml'),'style'):[]
 let ctx:CanvasRenderingContext2D,y=0
 function next(){const c=measured(canvas(w,h),w*25.4/144,h*25.4/144);pages.push(c);ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.fillStyle='#111';ctx.font='22px Arial';y=top}
 next()
 const paragraphs=all(doc,'p')
 for(const p of paragraphs){
 const styleId=all(p,'pStyle')[0]?.getAttribute('w:val')||'Normal'
 const style=styles.find(s=>s.getAttribute('w:styleId')===styleId)
 const prop=(k:string)=>all(p,k)[0]||(style&&all(style,k)[0])
 const val=(k:string)=>prop(k)?.getAttribute('w:val')
 const gap=prop('spacing'),indent=prop('ind')
 const start=left+Number(indent?.getAttribute('w:left')||0)/10
 const width=w-start-right-Number(indent?.getAttribute('w:right')||0)/10
 if(prop('pageBreakBefore')&&y>top)next()
 y+=Number(gap?.getAttribute('w:before')||0)/10
 let line:{text:string,font:string,color:string}[]=[],used=0,largest=0
 const flush=(force=false)=>{
 if(!line.length&&!force)return
 const height=Math.max(1,largest||Number(val('sz'))||22)*1.2*Number(gap?.getAttribute('w:line')||240)/240
 if(y+height>h-bottom&&y>top)next()
 let x=start+(val('jc')==='center'?(width-used)/2:val('jc')==='right'?width-used:0)
 for(const part of line){
 ctx.font=part.font;ctx.fillStyle=part.color;ctx.fillText(part.text,x,y+(largest||22));x+=ctx.measureText(part.text).width
 }
 y+=height;line=[];used=0;largest=0
 }
 for(const r of all(p,'r')){
 const attr=(k:string)=>all(r,k)[0]||(style&&all(style,k)[0])
 const px=Number(attr('sz')?.getAttribute('w:val'))||22
 const family=attr('rFonts')?.getAttribute('w:ascii')||'Calibri'
 const flag=(k:string)=>attr(k)&&!['0','false'].includes(attr(k).getAttribute('w:val')||'')
 const font=(flag('i')?'italic ':'')+(flag('b')?'bold ':'')+px+'px "'+family+'", Arial'
 const color=attr('color')?.getAttribute('w:val')||''
 for(const el of Array.from(r.children)){
 if(el.localName==='br'){flush(true);if(el.getAttribute('w:type')==='page')next();continue}
 if(!['t','tab'].includes(el.localName))continue
 for(const word of (el.localName==='tab'?'    ':el.textContent||'').match(/\S+\s*|\s+/g)||[]){
 ctx!.font=font;const length=ctx!.measureText(word).width
 if(used+length>width&&line.length)flush()
 line.push({text:word,font,color:/^[a-f0-9]{6}$/i.test(color)?'#'+color:'#111'})
 used+=length;largest=Math.max(largest,px)
 }
 }
 }
 flush(!all(p,'blip').length&&!all(p,'br').length)
 y+=Number(gap?.getAttribute('w:after')??0)/10
 for(const b of all(p,'blip')){
 const target=rels&&all(rels,'Relationship').find(r=>r.id===b.getAttribute('r:embed')||r.getAttribute('Id')===b.getAttribute('r:embed'))?.getAttribute('Target')
 if(!target||!z['word/'+target])continue
 const url=URL.createObjectURL(new Blob([new Uint8Array(z['word/'+target])])),im=await load(url);URL.revokeObjectURL(url)
 const ext=all(b.closest('drawing')||p,'extent')[0],iw=Number(ext?.getAttribute('cx'))/6350||im.width,ih=Number(ext?.getAttribute("cy"))/6350||iw*im.height/im.width
 if(iw>=w-1&&ih>=h-2){ctx!.drawImage(im,0,0,w,h);y=h}
 else{const scale=Math.min(1,(w-left-right)/iw,(h-top-bottom)/ih);if(y+ih*scale>h-bottom)next();ctx!.drawImage(im,left,y,iw*scale,ih*scale);y+=ih*scale+12}
 }
 if(y>=h&&p!==paragraphs.at(-1))next()
 }
 return pages
}

async function density(b:Blob,dpi:number){
 if(!Number.isFinite(dpi)||dpi<=0)return b
 const a=new Uint8Array(await b.arrayBuffer()),view=new DataView(a.buffer)
 if(a[0]===255&&a[1]===216&&a[2]===255&&a[3]===224&&a[6]===74&&a[7]===70){
 a[13]=1;view.setUint16(14,Math.round(dpi));view.setUint16(16,Math.round(dpi))
 return new Blob([a],{type:b.type})
 }
 if(a[0]!==137||a[1]!==80)return b
 const chunk=new Uint8Array(21),v=new DataView(chunk.buffer)
 v.setUint32(0,9);v.setUint32(4,0x70485973);v.setUint32(8,Math.round(dpi/.0254));v.setUint32(12,v.getUint32(8));chunk[16]=1
 let crc=-1
 for(const byte of chunk.slice(4,17)){
 crc^=byte
 for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 v.setUint32(17,~crc)
 for(let pos=8;pos+12<=a.length;pos+=12+view.getUint32(pos)){
 const kind=view.getUint32(pos+4)
 if(kind===0x70485973||kind===0x49444154)return new Blob([a.slice(0,pos),chunk,a.slice(pos+(kind===0x70485973?21:0))],{type:b.type})
 }
 return b
}
