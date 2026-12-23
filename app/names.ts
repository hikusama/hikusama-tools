export function downloadId(now=new Date()){
 const pad=(n:number,w=2)=>String(n).padStart(w,'0')
 const date=[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-')
 const time=pad(now.getHours())+pad(now.getMinutes())+pad(now.getSeconds())+'-'+pad(now.getMilliseconds(),3)
 const suffix=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>v.toString(16).padStart(2,'0')).join('')
 return date+'_'+time+'_'+suffix
}
export function fileBase(tool:string,count:number,page=1){
 return 'hikusama-'+tool+'_'+(count===1?'p'+page:count+'-pages')+'_'+downloadId()
}
