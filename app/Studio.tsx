'use client'
import {dimensions,fitPaper} from './engine'
import {cardSize, type Orientation} from './cards'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import paths from './routes.json'
import Toppers from './Toppers'
import {fileBase} from './names'
import {portrait} from './portrait'
import Developer from './Developer'
import {useEffect,useState,useRef} from 'react'
import {Images,Contact,Printer,Download,ArrowRightLeft,Scissors,Plus,Minus,Upload,RotateCw,Check,SlidersHorizontal,ImagePlus,Layers,ChevronLeft,ChevronRight,X,Camera,SquareDashed,House} from 'lucide-react'
import {arrange,load,save,crop,erase,sheet,papers,blob} from './engine'
const tools=['ID pictures','ID cards','Photo printing','Custom layout','Remove background','Convert files']
const icons=[Images,Contact,Camera,SquareDashed,Scissors,ArrowRightLeft]
const packages=['2×2','1×1','Mixed','Custom']
const initial={orientation:'Auto' as Orientation,cw:85.6,ch:53.98,paper:'A4',margin:3,gap:2,count:1,big:2,small:3,width:40,height:50,pw:210,ph:297,guides:true,pack:2,back:false,flip:'Horizontal'}
type Photo={cutout?:HTMLImageElement,person?:boolean,original:HTMLImageElement,img:HTMLImageElement,z:number,x:number,y:number,a:number,t:number}
let transfer:Photo|undefined
export default function Home({start=0,home=false}:{start?:number,home?:boolean}){
 const router=useRouter()
 const [person,setPerson]=useState(true)
 const [from,setFrom]=useState('pdf'),[to,setTo]=useState('png')
 const mode=start,[s,S]=useState(initial),[photos,P]=useState<(Photo|undefined)[]>([]),[idx,I]=useState(0),[editing,E]=useState<Photo>(),[page,N]=useState(0),[busy,B]=useState(''),[error,A]=useState(''),[download,D]=useState(false),[docs,F]=useState<HTMLCanvasElement[]>([]),[zoom,Z]=useState(1),[ready,R]=useState(false)
 const [source,sourceSet]=useState<File>(),[target,targetSet]=useState('Original')
 const input=useRef<HTMLInputElement>(null),preview=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(start===0&&transfer){P([transfer]);transfer=undefined}try{const d=JSON.parse(localStorage.getItem('hiku-v2')||'{}');S({...initial,...d[start],paper:"A4"})}catch{}R(true)
 if(process.env.NODE_ENV==='production'&&'serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
 },[])
 useEffect(()=>{if(ready)try{const d=JSON.parse(localStorage.getItem('hiku-v2')||'{}');d[mode]=s;localStorage.setItem('hiku-v2',JSON.stringify(d))}catch{}},[s,mode,ready])
 const [W,H]=s.paper==='Custom'?[s.pw,s.ph]:papers[s.paper],card=mode===1,duplex=card&&s.back,free=mode>=4
 const cardSource=(idx===0?editing?.original:undefined)||photos[0]?.original||editing?.original||photos[1]?.original
 const [cw,ch]=cardSize(s.orientation,cardSource,s.cw,s.ch)
 const capacity=Math.max(0,Math.floor((W-2*s.margin+s.gap)/(cw+s.gap)))*Math.max(0,Math.floor((H-2*s.margin+s.gap)/(ch+s.gap)))
 const items=mode===0?[[50.8,50.8,s.pack===1?0:s.big],[25.4,25.4,s.pack===0?0:s.small]]:card?[[cw,ch,s.count]]:mode===2?[[W-2*s.margin,H-2*s.margin,1]]:[[s.width,s.height,s.count]]
 const pages=arrange(W,H,s.margin,s.gap,items),total=free?docs.length||1:pages.length*(duplex?2:1),side=duplex?page%2:0,boxes=pages[Math.floor(page/(duplex?2:1))]||[],photo=photos[side]
 const ratio=mode===4&&editing?(editing.a%180?editing.original.height/editing.original.width:editing.original.width/editing.original.height):items[0][0]/items[0][1]
 function set(p:Partial<typeof s>){S({...s,...p});N(0);A('')}
 function make(e:Photo){const c=crop(e.person&&e.cutout?e.cutout:e.original,ratio,e.z,e.x,e.y,e.a);if(!e.person&&e.t)erase(c,e.t);return c}
 useEffect(()=>{if(editing&&preview.current){const c=make(editing);preview.current.replaceChildren(c)}},[editing,ratio])
 // Always go back to the original pixels when the physical card ratio changes.
 useEffect(()=>{
 if(!card||editing||!photos.some(Boolean))return
 let active=true
 Promise.all(photos.map(async p=>{
 if(!p||Math.abs(p.img.width-p.img.height*ratio)<1+ratio)return p
 return {...p,img:await load(make(p).toDataURL())}
 })).then(next=>{if(active&&next.some((p,i)=>p!==photos[i]))P(next)}).catch(()=>{if(active)A('Could not resize this card.')})
 return ()=>{active=false}
 },[card,ratio,editing,photos])
 const orientationPicker=<><label>Card orientation<select value={s.orientation} onChange={e=>set({orientation:e.target.value as Orientation})}>
 {['Auto','Landscape','Portrait','Custom'].map(o=><option key={o}>{o}</option>)}</select></label>
 {s.orientation==='Custom'&&<div className="row">{(['cw','ch'] as const).map((k,i)=><label key={k}>{i?'Height':'Width'} (mm)<input type="number" step="0.01" min="1" max="420" defaultValue={s[k]} onChange={e=>{const n=e.target.valueAsNumber;if(n>=1&&n<=420)set({[k]:n})}} onBlur={e=>e.target.value=String(s[k])}/></label>)}</div>}
 <p>{cw} × {ch} mm · {capacity} per sheet</p></>
 async function run(fn:()=>Promise<void>){A('');B('Working…');try{await fn()}catch(e){A(e instanceof Error?e.message:'Unable to open file')}finally{B('')}}
 function upload(i=0){I(i);input.current?.click()}
 async function chooseMethod(e:Photo,usePerson:boolean){
 setPerson(usePerson)
 if(!usePerson){E({...e,person:false,t:e.t||65});return}
 B('Removing background…')
 try{const cutout=e.cutout||await portrait(e.original,B);E({...e,person:true,cutout})}
 catch(err){setPerson(false);E({...e,person:false,t:0});A((err instanceof Error?err.message:'Portrait processing failed.')+' Select Person to retry or adjust Plain.')}
 }
 async function open(f:File){if(mode===5){F([]);N(0);sourceSet(undefined);targetSet("Original");if(!f.name.toLowerCase().endsWith('.'+from))throw Error('Choose a '+from.toUpperCase()+' file.');const a=await (await import('./files')).read(f);if(!a.length)throw Error('No pages found');F(a);sourceSet(f);N(0);return}
 const url=URL.createObjectURL(f);try{const img=await load(url);const e={original:img,img,x:.5,y:.5,z:1,a:0,t:0};if(mode===4)await chooseMethod(e,person);else E(e)}finally{URL.revokeObjectURL(url)}}
 async function apply(){if(!editing)return
 const url=make(editing).toDataURL();{const img=await load(url),a=[...photos];a[idx]={...editing,img};P(a);N(duplex?idx:0);E(undefined)}}
 const valid=mode===5?docs.length>0:!!photos[0]&&(free||total>0)&&(!duplex||!!photos[1])
 const current=docs[page]
 const size=current&&dimensions(current)
 const targetSize=target==='Original'?undefined:papers[target]
 const formats=mode===4||mode===5?['png','jpg']:['pdf','png','jpg','docx']
 async function exportFile(fmt:string){
 D(false)
 if(!formats.includes(fmt))return
 const result=await (await import('./files')).output(fmt,total,async i=>{
 if(mode===5)return targetSize?fitPaper(docs[i],targetSize):docs[i]
 const back=duplex&&i%2===1,img=photos[back?1:0]!.img
 if(free)return crop(img,img.width/img.height,1,0,0,0)
 return sheet(W,H,pages[Math.floor(i/(duplex?2:1))],img,s.guides,back?s.flip:'')
 },free?mode===5?0:photo!.img.width*25.4/300:W,free?mode===5?0:photo!.img.height*25.4/300:H)
 save(result.b,fileBase(mode===5?from+'-to-'+to:paths[mode],total)+'.'+result.ext)}
 const num=(key:keyof typeof s,label:string,min=0,max=99)=><label>{label}<input type="number" min={min} max={max} value={Number(s[key])||''} placeholder="0" onChange={e=>set({[key]:Math.min(max,Math.max(min,Math.floor(+e.target.value)))})}/></label>
 const paper=(i:number)=>{
 const b=duplex&&i%2===1,p=photos[b?1:0]
 return <div key={i} className="paper" style={{aspectRatio:W+'/'+H,'--w':W+'mm','--h':H+'mm'} as React.CSSProperties}>
 <div className="margin" style={{inset:s.margin/H*100+'% '+s.margin/W*100+'%'}}/>
 {(pages[Math.floor(i/(duplex?2:1))]||[]).map(({x,y,w,h},j)=><div key={j} className={'slot '+(s.guides?'cut':'')} style={{left:(b&&s.flip==='Horizontal'?W-x-w:x)/W*100+'%',top:(b&&s.flip==='Vertical'?H-y-h:y)/H*100+'%',width:w/W*100+'%',height:h/H*100+'%'}}>{p?<img src={p.img.src} alt=""/>:<><Images/><span>{mode===0?(w>30?'2×2':'1×1'):card?'ID':w+' mm'}</span></>}</div>)}
 </div>}
 return <><div className="app"><input hidden ref={input} type="file" accept={mode===5?'.'+from:'image/*'} onChange={e=>{const f=e.target.files?.[0];if(f)run(()=>open(f));e.target.value=''}}/>
 <header><Link href="/" className="brand"><strong><b>H</b>Hikusama <em>Tools</em></strong></Link><div className="actions">{mode!==3&&<><button disabled={!valid} onClick={()=>mode===5?run(()=>exportFile(to)):D(true)}><Download/>{mode===5?to.toUpperCase():"Download"}</button>{!free&&<button className="primary" disabled={!valid} onClick={()=>window.print()}><Printer/>Print</button>}</>}</div></header>
 <nav aria-label="Tools"><small>PRINT STUDIO</small>{tools.map((name,i)=>{const Icon=icons[i];return <div key={i}>{i===4&&<small>TOOLS</small>}<Link href={'/'+paths[i]} className={mode===i?'active':''} aria-current={!home&&mode===i?'page':undefined}><Icon/>{name}</Link></div>})}
 </nav><Developer/>
 {mode===3?<Toppers/>:<><main><div className="title"><h1>{home?'Photo & print tools':tools[mode]}</h1>{!free&&<div className="scale"><button onClick={()=>Z(Math.max(.5,zoom-.1))}><Minus/></button>{Math.round(zoom*100)}%<button onClick={()=>Z(Math.min(2,zoom+.1))}><Plus/></button></div>}</div>
 {home&&<p className="intro">Start with ID pictures or choose another tool. Your files stay on this device.</p>}{mode===5&&<div className="conversion"><label>From<select value={from} onChange={e=>{setFrom(e.target.value);F([]);sourceSet(undefined);N(0);A('')}}><option value="pdf">PDF</option><option value="docx">DOCX</option></select></label><span>→</span><label>To<select value={to} onChange={e=>setTo(e.target.value)}><option value="png">PNG</option><option value="jpg">JPG</option></select></label></div>}
 <div className="stage">
 {free?mode===5&&docs.length?<div className={targetSize?'doc fit':'doc'} style={targetSize?{aspectRatio:targetSize.join('/')}:{}} key={page} ref={el=>{if(el)el.replaceChildren(docs[page])}}/>:mode===4&&photo?<img className="result" src={photo.img.src} alt="Result"/>:<button className="drop" onClick={()=>upload()}><Upload/>{mode===5?'Choose '+from.toUpperCase():'Choose photo'}</button>:
 <div className="frame" style={{'--ratio':W/H*zoom,width:'min('+90*zoom+'%, '+(W/H)*zoom*56+'dvh)'} as React.CSSProperties}><div className="measure">{W} mm</div><div className="vertical">{H} mm</div>{paper(page)}
 {!photo&&<button className="primary floating" onClick={()=>upload(side)}><ImagePlus/>{card?side?'Add back':'Add front':'Add photo'}</button>}</div>}
 </div>
 <div className="status">{mode===5&&size&&<span>{(targetSize||size).map(n=>+n.toFixed(2)).join(" × ")} mm</span>}{!free&&<span>{s.paper} · {W} × {H} mm</span>}{total>1&&<div className="scale"><button disabled={!page} onClick={()=>N(page-1)}><ChevronLeft/></button>{duplex?(side?'Back ':'Front '):''}{page+1} / {total}<button disabled={page>=total-1} onClick={()=>N(page+1)}><ChevronRight/></button></div>}</div></main>
 <aside>{mode===4&&<><h2>Background</h2><section>{[true,false].map(p=><button key={String(p)} className={p===person?'selected':''} onClick={()=>{if(photo)run(()=>chooseMethod(photo,p));else setPerson(p)}}>{p?'Person':'Plain'}</button>)}</section></>}<h2>{mode===5?'Source file':card?'Card sides':'Photo'}</h2>
 {(duplex?[0,1]:[0]).map(i=><div className="source" key={i}>{mode!==5&&photos[i]&&<img src={photos[i]!.img.src} alt=""/>}<button onClick={()=>upload(i)}><Upload/>{mode===5?'Choose file':card?i?'Back':'Front':photo?'Replace':'Add photo'}</button>{mode!==5&&photos[i]&&<button onClick={()=>{I(i);E(photos[i])}}>Edit</button>}</div>)}
 {mode===5&&<><label>Output size<select value={target} onChange={e=>targetSet(e.target.value)}><option>Original</option>{Object.entries(papers).filter(([k])=>k!=='Custom').map(([k,v])=><option key={k} value={k}>{k} · {v.join(' × ')} mm</option>)}</select></label>
 {source&&current&&<p style={{overflowWrap:'anywhere'}}>{source.name} · {(source.size/1024).toFixed(1)} KB<br/>Page {page+1} of {total} · {current.width} × {current.height} px<br/>Original size · {size.map(n=>+n.toFixed(2)).join(' × ')} mm{source.type.startsWith('image/')?' at 300 ppi':''}</p>}
 {valid&&<button className="primary" onClick={()=>run(()=>exportFile(to))}>Convert to {to.toUpperCase()}</button>}</>}
 {card&&orientationPicker}
 {card&&<label className="row"><input type="checkbox" checked={s.back} onChange={()=>set({back:!s.back})}/>Print front and back</label>}
 {duplex&&<label>Back placement<select value={s.flip} onChange={e=>set({flip:e.target.value})}><option>Horizontal</option><option>Vertical</option></select></label>}
 {mode===0&&<><h2>Picture package</h2><section>{packages.map((name,i)=><button key={i} className={s.pack===i?'selected':''} onClick={()=>set({pack:i,big:i===0?2:2,small:i===1?6:3})}>{name}{i===s.pack&&<Check/>}</button>)}</section>
 <div className="row">{s.pack!==1&&num('big','2×2 copies',s.pack===3?0:1)}{s.pack!==0&&num('small','1×1 copies',s.pack===3?0:1)}</div></>}

 {card&&<>{num('count','Copies',1,Math.max(99,Math.min(500,capacity)))}{capacity>0&&capacity<=500&&<button className="clear" onClick={()=>set({count:capacity})}>Fill sheet ({capacity})</button>}</>}
 {!free?<><h2>Paper</h2><select aria-label="Paper size" value={s.paper} onChange={e=>set({paper:e.target.value})}>{Object.entries(papers).map(([k,v])=><option key={k} value={k}>{k}{k!=='Custom'?'  ·  '+v.join(' × ')+' mm':''}</option>)}</select>
 {s.paper==='Custom'&&<div className="row">{num('pw','Width (mm)',30,420)}{num('ph','Height (mm)',30,420)}</div>}
 <div className="row">{num('margin','Margin (mm)',0,30)}{mode!==2&&num('gap','Gap (mm)',0,30)}</div>
 <label className="row"><input type="checkbox" checked={s.guides} onChange={()=>set({guides:!s.guides})}/>Cutting lines</label>
 {!boxes.length&&<p>Check the copies and paper size. The photo must fit inside the margins.</p>}
 <p>Print at 100% on {s.paper} paper. Choose glossy paper in your printer settings.</p></>:mode===5?<p>{from==='pdf'?'Multiple pages download as a ZIP.':'Missing fonts can change line breaks. For an exact match, save as PDF in Word first.'}</p>:<><p>Person works best for portraits. Plain works best for objects on a solid background. The first portrait needs internet.</p>{photo&&<button onClick={()=>{transfer=photo;router.push("/id-pictures")}}>Use in ID pictures</button>}</>}
 <button className="clear" onClick={()=>{sourceSet(undefined);P([]);F([]);N(0);A('')}}>Clear photos and files</button></aside></>}
 {editing&&<div className="overlay"><article><div className="title"><h1>{mode===4?'Remove background':'Crop photo'}</h1><button onClick={()=>E(undefined)}><X/></button></div>
 {card&&orientationPicker}{mode===4&&<section>{[true,false].map(p=><button key={String(p)} className={p===!!editing.person?"selected":""} onClick={()=>run(()=>chooseMethod(editing,p))}>{p?"Person":"Plain"}</button>)}</section>}<div className="crop" ref={preview}/>{(['z','x','y','t'] as const).map((k,i)=>k==="t"&&editing.person?null:<label className="row" key={k}>{['Zoom','Left / right','Up / down','Remove background'][i]}<input type="range" min={i===0?1:0} max={[5,1,1,220][i]} step={i===3?1:.01} value={editing[k]} onChange={e=>E({...editing,[k]:+e.target.value})}/></label>)}
 <div className="title"><button onClick={()=>E({...editing,a:(editing.a+90)%360})}><RotateCw/>Rotate</button><button className="primary" onClick={()=>run(apply)}>Continue<ChevronRight/></button></div></article></div>}
 {download&&<div className="overlay"><article><div className="title"><h1>Download</h1><button onClick={()=>D(false)}><X/></button></div><section>{formats.map(f=><button key={f} onClick={()=>run(()=>exportFile(f))}>{f.toUpperCase()}</button>)}</section>{mode===4?<p>PNG keeps transparency. JPG adds a white background.</p>:<p>{total>1?'Multiple images download as a ZIP. ':''}Choose PDF for accurate print sizes.</p>}</article></div>}
 {busy&&<div className="overlay"><button>{busy}</button></div>}{error&&<button className="error" onClick={()=>A('')}>{error}<X/></button>}
 </div>{!free&&valid&&<div className="print"><style>{'@page{size:'+W+'mm '+H+'mm;margin:0}'}</style>{Array.from({length:total},(_,i)=>paper(i))}</div>}</>
}

