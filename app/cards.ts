export type Orientation='Auto'|'Landscape'|'Portrait'|'Custom'
export function cardSize(mode:Orientation,source:{width:number,height:number}|undefined,w:number,h:number){
 if(mode==='Custom')return [w,h]
 const vertical=mode==='Portrait'||(mode==='Auto'&&source&&source.height>source.width)
 return vertical?[53.98,85.6]:[85.6,53.98]
}
