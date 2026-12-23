import {fileBase} from './names'
import {useRef,useState,useEffect} from 'react'
import {createPortal} from 'react-dom'
import {Pencil,X,Plus,ArrowUp,ArrowDown,ChevronLeft,ChevronRight,Download,Printer,Copy,Crop,Lock} from 'lucide-react'
import {papers,canvas,save,load} from './engine'

type Trim={left:number,right:number,top:number,bottom:number}
type Item={id:number,name:string,image:HTMLImageElement,x:number,y:number,w:number,h:number,trim:Trim}
const full={left:0,right:0,top:0,bottom:0}
const clamp=(v:number,max:number)=>Math.max(0,Math.min(v,max))
function bounds(image:HTMLImageElement,t:Trim){
 return [image.width*t.left/100,image.height*t.top/100,image.width*(100-t.left-t.right)/100,image.height*(100-t.top-t.bottom)/100] as const
}
function Thumbnail({item,trim=item.trim}:{item:Item,trim?:Trim}){
 const [x,y,w,h]=bounds(item.image,trim)
 return <span className="cutout" style={{aspectRatio:w/h,'--crop-ratio':w/h} as React.CSSProperties}><img alt="" draggable={false} src={item.image.src} style={{position:'absolute',width:100*item.image.width/w+'%',height:100*item.image.height/h+'%',left:-100*x/w+'%',top:-100*y/h+'%'}}/></span>
}
function Dialog({children,close}:{children:React.ReactNode,close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 return <dialog className="topperDialog" ref={ref} onCancel={close}>{children}</dialog>
}
function Field({label,value,set}:{label:string,value:number,set:(n:number)=>void}){
 const [draft,write]=useState('')
 const [active,focus]=useState(false)
 return <label>{label}<input type="number" min="0" step="0.1" inputMode="decimal" value={active?draft:+value.toFixed(2)} onFocus={e=>{write(e.target.value);focus(true);e.target.select()}} onChange={e=>{write(e.target.value);if(e.target.value!=='')set(+e.target.value)}} onBlur={()=>focus(false)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></label>
}
export default function Toppers(){
 const [pages,setPages]=useState<Item[][]>([[]]),[index,go]=useState(0),[id,pick]=useState(0)
 const [paper,choose]=useState('A4'),[margin,setMargin]=useState(3),[zoom,scale]=useState(1)
 const [modal,show]=useState(''),[trim,edit]=useState(full),[message,tell]=useState('')
 const [unit,units]=useState('mm'),factor=unit==='in'?25.4:unit==='cm'?10:1
 const [custom,setCustom]=useState([210,297])
 const [W,H]=paper==='Custom'?custom:papers[paper],mw=W-2*margin,mh=H-2*margin
 const active=pages[index],item=active.find(a=>a.id===id)
 const serial=useRef(0),input=useRef<HTMLInputElement>(null),urls=useRef(new Set<string>())
 const [header,attach]=useState<Element|null>(null)
 useEffect(()=>{attach(document.querySelector('header .actions'));const pool=urls.current;return ()=>pool.forEach(u=>URL.revokeObjectURL(u))},[])
 function replace(list:Item[]){setPages(pages.map((a,i)=>i===index?list:a))}
 function update(a:Item){replace(active.map(b=>a.id===b.id?a:b))}
 function jump(n:number){go(n);pick(pages[n]?.[0]?.id||0);tell('')}
 function newPage(){setPages([...pages,[]]);jump(pages.length)}
 function fit(a:Item,width:number,t=a.trim){
 const [,,sw,sh]=bounds(a.image,t),r=sw/sh,w=Math.min(Math.max(0.1,width),mw,mh*r),h=w/r
 return {...a,trim:t,w,h,x:clamp(a.x,mw-w),y:clamp(a.y,mh-h)}
 }
 function locate(a:Item,list:Item[]){
 const xs=[0,...list.map(b=>b.x+b.w+2)].sort((a,b)=>a-b)
 const ys=[0,...list.map(b=>b.y+b.h+2)].sort((a,b)=>a-b)
 for(const y of ys)for(const x of xs)if(x+a.w<=mw+.001&&y+a.h<=mh+.001&&list.every(b=>x>=b.x+b.w||y>=b.y+b.h||x+a.w<=b.x||y+a.h<=b.y))return {...a,x,y}
 }
 async function add(files:File[]){
 if(!files.length)return
 show('busy');let next=pages.slice(),n=index,list=active.slice(),failed=0,last=0
 for(const file of files){
 const url=URL.createObjectURL(file);urls.current.add(url)
 try{
 const image=await load(url),id=++serial.current
 const a=fit({id,image,name:file.name,trim:full,x:0,y:0,w:0,h:0},Math.min(60,75*image.width/image.height))
 let placed=locate(a,list)
 if(!placed){next[n]=list;n=next.length;list=[];placed=a}
 list.push(placed);last=id
 }catch{failed++;URL.revokeObjectURL(url);urls.current.delete(url)}
 }
 next[n]=list;setPages(next);go(n);pick(last);show('');tell(failed?failed+' images could not be opened.':n!==index?'Extra images placed on new pages.':'')
 }
 function reorder(i:number,j:number){const list=active.slice();[list[i],list[j]]=[list[j],list[i]];replace(list)}
 function remove(){
 const next=modal==='page'?pages.filter((_,i)=>i!==index):pages.map((a,i)=>i===index?a.filter(b=>b.id!==id):a)
 const n=Math.min(index,next.length-1)
 for(const url of urls.current)if(!next.some(list=>list.some(a=>a.image.src===url))){URL.revokeObjectURL(url);urls.current.delete(url)}
 setPages(next);go(n);pick(next[n][0]?.id||0);show('');tell('')
 }
 function resizePaper(name:string,size:number[],m:number){
 const [w,h]=size
 if(active.length||pages.length>1){
 if(pages.some(list=>list.some(a=>a.x+a.w>w-2*m+.001||a.y+a.h>h-2*m+.001))){tell('Move or resize the images to fit the new margins first.');return}
 }
 choose(name);setMargin(m);if(name==='Custom')setCustom(size);tell('')
 }
 async function download(fmt:string,all:boolean){
 show('busy')
 try{
 const sheets=all?pages.filter(a=>a.length):[active],k=300/25.4
 const result=await (await import('./files')).output(fmt,sheets.length,async i=>{
 const c=canvas(W*k,H*k),ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.scale(k,k)
 for(const a of sheets[i])ctx.drawImage(a.image,...bounds(a.image,a.trim),margin+a.x,margin+a.y,a.w,a.h)
 return c
 },W,H, sheets.map(list=>pages.indexOf(list)+1))
 save(result.b,fileBase('toppers',sheets.length,pages.indexOf(sheets[0])+1)+'.'+result.ext)
 }catch{tell('Download failed. Try one page at a time.')}finally{show('')}
 }
 const drag=useRef<{a:Item,x:number,y:number,k:number}|null>(null)
 const actions=<><button disabled={!pages.some(a=>a.length)} onClick={()=>show('download')}><Download/>Download</button><button className="primary" disabled={!active.length} onClick={()=>window.print()}><Printer/>Print</button></>
 function sheet(print=false){return <div className="paper topperPaper" style={{aspectRatio:W+'/'+H,'--w':W+'mm','--h':H+'mm'} as React.CSSProperties}>
 {!print&&<div className="margin" style={{inset:margin/H*100+'% '+margin/W*100+'%'}}/>}
 {active.map(a=><div key={a.id} className={'piece '+(!print&&id===a.id?'chosen':'')} style={{left:(a.x+margin)/W*100+'%',top:(a.y+margin)/H*100+'%',width:a.w/W*100+'%',height:a.h/H*100+'%'}}
 onPointerDown={e=>{pick(a.id);e.currentTarget.setPointerCapture(e.pointerId);drag.current={a,x:e.clientX,y:e.clientY,k:W/e.currentTarget.parentElement!.getBoundingClientRect().width}}}
 onPointerMove={e=>{const d=drag.current;if(d&&d.a.id===a.id)update({...a,x:clamp(d.a.x+(e.clientX-d.x)*d.k,mw-a.w),y:clamp(d.a.y+(e.clientY-d.y)*d.k,mh-a.h)})}}
 onLostPointerCapture={()=>drag.current=null}><Thumbnail item={a}/></div>)}
 {!active.length&&!print&&<button className="primary floating" onClick={()=>input.current?.click()}><Plus/>Add images</button>}
 </div>}
 return <>
 {header&&createPortal(actions,header)}
 <main className="topper"><input type="file" hidden multiple accept="image/*" ref={input} onChange={e=>{add(Array.from(e.target.files||[]));e.target.value=''}}/>
 <div className="title"><h1>Custom layout</h1><button className="primary" onClick={()=>input.current?.click()}><Plus/>Add images</button></div>
 {!!active.length&&<div className="strip">{active.map((a,i)=><div key={a.id} className={a===item?'selected':''}>
 <button aria-label={'Select '+a.name} onClick={()=>pick(a.id)}><img src={a.image.src} alt=""/>{i+1}</button>
 <button aria-label={'Edit '+a.name} onClick={()=>{pick(a.id);show('size')}}><Pencil/></button>
 <button aria-label={'Remove '+a.name} onClick={()=>{pick(a.id);show('remove')}}><X/></button></div>)}</div>}
 <div className="stage"><div className="frame" style={{width:'min('+90*zoom+'%, '+W/H*zoom*50+'dvh)','--ratio':W/H*zoom} as React.CSSProperties}>{sheet()}</div></div>
 <div className="status"><div className="scale"><button disabled={!index} onClick={()=>jump(index-1)}><ChevronLeft/></button>Page {index+1} / {pages.length}<button disabled={index===pages.length-1} onClick={()=>jump(index+1)}><ChevronRight/></button></div><button onClick={newPage}>+ Page</button><select aria-label="Zoom" value={zoom} onChange={e=>scale(+e.target.value)}>{[.75,1,1.5,2,3].map(z=><option key={z} value={z}>{z*100}%</option>)}</select></div></main>
 <aside className="inspector"><h2>Page {index+1} · {W} × {H} mm</h2>
 {message&&<p role="status">{message}</p>}
 {active.map((a,i)=><div className={'layer '+(a===item?'selected':'')} key={a.id}><button onClick={()=>pick(a.id)}><span>{i+1}. {a.name}</span></button><button aria-label="Move up" disabled={!i} onClick={()=>reorder(i,i-1)}><ArrowUp/></button><button aria-label="Move down" disabled={i===active.length-1} onClick={()=>reorder(i,i+1)}><ArrowDown/></button></div>)}
 {active.length>1&&<p>Last image prints on top.</p>}
 {item&&<><h2>Selected image</h2><div className="row"><button onClick={()=>show('size')}><Lock/>Resize</button><button onClick={()=>{edit(item.trim);show('crop')}}><Crop/>Crop</button></div>
 <p>{+(item.w/factor).toFixed(2)} × {+(item.h/factor).toFixed(2)} {unit}</p>
 <div className="row" key={id}><Field label={'X ('+unit+')'} value={item.x/factor} set={x=>update({...item,x:clamp(x*factor,mw-item.w)})}/><Field label={'Y ('+unit+')'} value={item.y/factor} set={y=>update({...item,y:clamp(y*factor,mh-item.h)})}/></div>
 <button className="clear" onClick={()=>{const copy=locate({...item,id:++serial.current},active);if(copy){replace([...active,copy]);pick(copy.id)}else tell('No space for a copy on this page.')}}><Copy/>Duplicate</button></>}
 <h2>Paper</h2><select aria-label="Paper size" value={paper} onChange={e=>resizePaper(e.target.value,e.target.value==='Custom'?custom:papers[e.target.value],margin)}>{Object.keys(papers).map(k=><option key={k}>{k}</option>)}</select>
 {paper==='Custom'&&<div className="row">{['Width','Height'].map((s,i)=><Field key={s} label={s+' (mm)'} value={custom[i]} set={v=>resizePaper(paper,custom.map((n,j)=>j===i?Math.min(420,Math.max(2*margin+10,v)):n),margin)}/>)}</div>}
 <Field label="Margin (mm)" value={margin} set={v=>resizePaper(paper,[W,H],clamp(v,Math.min(30,(Math.min(W,H)-10)/2)))}/>
 <p>Print uses the current page. Download a PDF for all pages.</p>
 {pages.length>1&&<button onClick={()=>show('page')}>Remove page</button>}</aside>
 {modal&&<Dialog close={()=>{if(modal!=='busy')show('')}}>
 {modal==='busy'?<p>Working…</p>:modal==='download'?<><h2>Download</h2>{[false,true].map(all=><div key={String(all)}><p>{all?'All non-empty pages':'Current page'}</p><section>{['pdf','png','jpg','docx'].map(f=><button disabled={!all&&!active.length} key={f} onClick={()=>download(f,all)}>{f.toUpperCase()}</button>)}</section></div>)}</>:modal==='size'&&item?<><h2>Resize image</h2>
 <div className="mini"><Thumbnail item={item}/></div>
 <label>Units<select value={unit} onChange={e=>units(e.target.value)}>{['mm','cm','in'].map(u=><option key={u}>{u}</option>)}</select></label>
 <div className="row" key={unit}><Field label="Width" value={item.w/factor} set={w=>update(fit(item,w*factor))}/><Field label="Height" value={item.h/factor} set={h=>update(fit(item,h*factor*item.w/item.h))}/></div><p>Proportions are locked. Size is limited to the printable area.</p>
 <button onClick={()=>{edit(item.trim);show('crop')}}><Crop/>Crop separately</button></>:modal==='crop'&&item?<><h2>Crop image</h2><div className="mini"><Thumbnail item={item} trim={trim}/></div>
 {(['left','right','top','bottom'] as const).map((k,i)=><label className="row" key={k}>{k} {trim[k]}%<input type="range" min={0} max={98-trim[(['right','left','bottom','top'] as const)[i]]} value={trim[k]} onChange={e=>edit({...trim,[k]:+e.target.value})}/></label>)}
 <div className="row"><button onClick={()=>edit(full)}>Reset</button><button className="primary" onClick={()=>{const [,,old]=bounds(item.image,item.trim);update(fit(item,item.w*bounds(item.image,trim)[2]/old,trim));show('')}}>Apply crop</button></div></>:<><h2>{modal==='page'?'Remove page '+(index+1)+'?':'Remove this image?'}</h2><p>{modal==='page'?'All images on this page will be removed.':item?.name}</p><button className="danger" onClick={remove}>Remove</button></>}
 {modal!=='busy'&&<button className="clear" onClick={()=>show('')}>{modal==='size'?'Done':'Cancel'}</button>}
 </Dialog>}
 {header&&createPortal(<div className="print"><style>{'@page{size:'+W+'mm '+H+'mm;margin:0}'}</style>{sheet(true)}</div>,document.body)}
 </>
}


