const fs=require('fs'),sharp=require('sharp')
fs.copyFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','public/pdf.worker.min.mjs')
const m=JSON.parse(fs.readFileSync('public/manifest.webmanifest'))
m.icons=[192,512].map(n=>{sharp('public/icon.svg').resize(n).png().toFile('public/'+n+'.png');return {src:'/'+n+'.png',type:'image/png',sizes:n+'x'+n}})
fs.writeFileSync('public/manifest.webmanifest',JSON.stringify(m))

for(const dir of ['standard_fonts','cmaps','wasm'])fs.cpSync('node_modules/pdfjs-dist/'+dir,'public/'+dir,{recursive:true})
