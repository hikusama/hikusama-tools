import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const domain='https://hikusama-tools.incentramillano.shop'
const read=p=>fs.readFileSync('out/'+p,'utf8')
const paths=JSON.parse(fs.readFileSync('app/routes.json','utf8'))
const sitemap=read('sitemap.xml')
assert(read('robots.txt').includes(domain+'/sitemap.xml'))
const titles=new Set(),descriptions=new Set()
for(const slug of ['home',...paths]){
 const url=domain+'/'+(slug==='home'?'':slug)
 const html=read((slug==='home'?'index':slug)+'.html')
 const image=domain+'/og/'+slug+'.png'
 assert(sitemap.includes('<loc>'+url+'</loc>'),slug)
 assert(html.includes('rel="canonical" href="'+url.replace(/\/$/,"")+'"'),slug)
 for(const [name,val] of Object.entries({'og:image':image,'twitter:image':image,'og:url':url.replace(/\/$/,''),'twitter:card':'summary_large_image'}))
 assert(html.includes('"'+name+'" content="'+val+'"'),slug+' '+name)
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
 assert.equal(schema.url,url)
 for(const p of paths)assert(html.includes('href="/'+p+'"'))
 const {width,height}=await sharp('out/og/'+slug+'.png').metadata()
 assert.deepEqual([width,height],[1200,630])
 titles.add(html.match(/<title>([^<]+)<\/title>/)[1])
 descriptions.add(html.match(/name="description" content="([^"]+)"/)[1])
 for(const tag of ['title','description','og:title','og:description','twitter:title','twitter:description']){
  const text=tag==='title'?html.match(/<title>([^<]+)/)[1]:html.split('"'+tag+'" content="')[1].split('"')[0]
  for(const term of ['free','online'])assert(text.toLowerCase().split(/[^a-z]+/).includes(term),slug+' '+tag+' '+term)
 }
 console.log(slug,'passed')
}
assert.equal(titles.size,7)
assert.equal(descriptions.size,7)


