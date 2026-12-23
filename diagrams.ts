import {arrange} from './app/engine'
import fs from 'node:fs'
import sharp from 'sharp'
const photo=fs.readFileSync('docs/sample.jpg').toString('base64')
function pic(x,y,w){return `<image x="${x}" y="${y}" width="${w}" height="${w}" xlink:href="data:image/jpeg;base64,${photo}"/>`}
function label(x,y,t,size=22,color='#192943'){return `<text x="${x}" y="${y}" font-family="Arial" font-weight="bold" font-size="${size}" fill="${color}">${t}</text>`}
function rect(x,y,w,h,c,r=0){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`}
async function diagram(name,content){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1100" height="490">${rect(0,0,1100,490,'#edf2fa',18)}${content}</svg>`
 await sharp(Buffer.from(svg)).png().toFile('docs/'+name+'.png')
}
let mixed=label(54,70,'Mixed package',36)+label(55,109,'4R paper   /   4 × 6 in',21,'#2855d6')+pic(55,155,250)+label(334,243,'2 × 2 in     2 copies')+label(334,290,'1 × 1 in     3 copies')+label(334,355,'3 mm margins',19,'#536585')+label(334,386,'2 mm gaps',19,'#536585')+rect(706,24,294.64,441.96,'white')
for(const b of arrange(101.6,152.4,3,2,[[50.8,50.8,2],[25.4,25.4,3]])[0])mixed+=pic(706+b.x*2.9,24+b.y*2.9,b.w*2.9)
await diagram('mixed',mixed)
let cards=label(55,72,'Two-sided ID cards',32)+label(55,129,'A4 paper',23,'#2855d6')+label(55,176,'3 copies',20)+label(55,212,'85.6 × 53.98 mm',20)+label(55,306,'Horizontal flip',23,'#2855d6')+label(55,351,'Backs switch columns',19)+label(55,381,'to line up after printing.',19)
for(const back of [false,true]){
 let left=back?760:420
 cards+=label(left,44,back?'Back':'Front')+rect(left,60,273,386.1,'white')
 for(const b of arrange(210,297,10,5,[[85.6,53.98,3]])[0]){
 const x=left+1.3*(back?210-b.x-b.w:b.x),y=60+b.y*1.3
 cards+=rect(x,y,111.28,70.174,back?'#194bbd':'#dae9ff',4)
 if(!back)cards+=pic(x+6,y+14,42)
 for(let i=0;i<3;i++)cards+=rect(x+(back?12:54),y+19+i*12,(back?84:49)-i*7,4,back?'#d7e5fd':'#335ba9',2)
 }}
await diagram('cards',cards)
