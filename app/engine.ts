export type Box={x:number,y:number,w:number,h:number}
export const papers:Record<string,number[]>={'4R':[101.6,152.4],'5R':[127,177.8],'A4':[210,297],'Short bond':[215.9,279.4],'Long bond':[215.9,330.2],Legal:[215.9,355.6],Custom:[210,297]}
export function arrange(W:number,H:number,m:number,g:number,items:number[][]){
 let pages:Box[][]=[[]],x=m,y=m,row=0
 for(let [w,h,n] of items){
 if(!n)continue
 if(w<=0||h<=0||w+2*m>W+.00001||h+2*m>H+.00001)return []
 for(let i=0;i<n;i++){
 if(x+w>W-m+.00001){x=m;y+=row+g;row=0}
 if(y+h>H-m+.00001){pages.push([]);x=y=m;row=0}
 pages[pages.length-1].push({x,y,w,h});x+=w+g;row=Math.max(h,row)
 }}
 return pages[0].length?pages:[]
}
export function canvas(w:number,h:number){
 const c=document.createElement('canvas'); c.width=Math.round(w);c.height=Math.round(h);return c
}
export function crop(img:HTMLImageElement,ratio:number,z:number,x:number,y:number,angle:number){
 const swap=angle%180!==0,W=swap?img.height:img.width,H=swap?img.width:img.height
 const w=Math.min(W,H*ratio)/z,h=w/ratio
 const scale=Math.min(1,4000/Math.max(w,h)),c=canvas(Math.max(1,w*scale),Math.max(1,h*scale)),ctx=c.getContext('2d')!
 ctx.scale(scale,scale);ctx.translate(W/2-(W-w)*x,H/2-(H-h)*y);ctx.rotate(angle*Math.PI/180);ctx.drawImage(img,-img.width/2,-img.height/2)
 return c
}
export function erase(c:HTMLCanvasElement,t:number){
 const ctx=c.getContext('2d')!,w=c.width,h=c.height,d=ctx.getImageData(0,0,w,h),a=d.data
 const queue=new Int32Array(w*h),seen=new Uint8Array(w*h)
 let head=0,end=0
 const corners=[0,w-1,w*(h-1),w*h-1].map(i=>a.slice(i*4,i*4+3))
 function add(i:number){
 if(seen[i])return
 seen[i]=1;let k=i*4,best=Infinity
 for(const p of corners)best=Math.min(best,(a[k]-p[0])**2+(a[k+1]-p[1])**2+(a[k+2]-p[2])**2)
 if(best<t*t){queue[end++]=i;a[k+3]*=Math.max(0,(Math.sqrt(best)/t-.8)*5)}
 }
 for(let i=0;i<w;i++){add(i);add(w*(h-1)+i)}
 for(let i=0;i<h;i++){add(i*w);add(i*w+w-1)}
 while(head<end){let i=queue[head++];if(i%w)add(i-1);if(i%w<w-1)add(i+1);if(i>=w)add(i-w);if(i<w*(h-1))add(i+w)}
 ctx.putImageData(d,0,0)
}
export function sheet(W:number,H:number,boxes:Box[],img:HTMLImageElement,guides:boolean,mirror:string){
 const s=300/25.4,c=canvas(W*s,H*s),ctx=c.getContext('2d')!
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.scale(s,s);ctx.lineWidth=.12;ctx.strokeStyle='#999'
 for(let {x,y,w,h} of boxes){
 if(mirror==='Horizontal')x=W-x-w
 if(mirror==='Vertical')y=H-y-h
 const r=Math.max(w/img.width,h/img.height),a=w/r,b=h/r
 ctx.drawImage(img,(img.width-a)/2,(img.height-b)/2,a,b,x,y,w,h)
 if(guides)ctx.strokeRect(x,y,w,h)
 }
 return c
}
export const blob=(c:HTMLCanvasElement,fmt:string)=>new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Image too large')),fmt==='jpg'?'image/jpeg':'image/png',.97))
export async function load(src:string){const i=new Image();i.src=src;await i.decode();return i}
export function save(b:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}


export function dimensions(c:HTMLCanvasElement){
 return [Number(c.dataset?.mmW)||c.width*25.4/300,Number(c.dataset?.mmH)||c.height*25.4/300]
}
export function measured(c:HTMLCanvasElement,w:number,h:number){
 c.dataset.mmW=String(w);c.dataset.mmH=String(h);return c
}
export function paperPixels([w,h]:number[]):[number,number]{
 return [Math.round(w*300/25.4),Math.round(h*300/25.4)]
}
export function fitPaper(src:HTMLCanvasElement,[w,h]:number[]){
 const c=measured(canvas(...paperPixels([w,h])),w,h)
 const ctx=c.getContext('2d')!,k=Math.min(c.width/src.width,c.height/src.height)
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingQuality='high'
 ctx.drawImage(src,(c.width-src.width*k)/2,(c.height-src.height*k)/2,src.width*k,src.height*k)
 return c
}
