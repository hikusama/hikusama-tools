import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve('out')
const host=process.argv[2] || '127.0.0.1'
http.createServer((req,res)=>{
const url=new URL(req.url,'http://localhost')
const route=url.pathname.replace(/%5B/gi,'[').replace(/%5D/gi,']').replace(/\/$/,'')
const file=path.resolve(root,'.'+(!route?'/index.html':/^\/[a-z-]+$/.test(route)?route+'.html':route))
if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
res.setHeader('Content-Type',({json:'application/json',xml:'application/xml',txt:'text/plain',wasm:'application/wasm',js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',webmanifest:'application/manifest+json',webp:'image/webp',png:'image/png',mjs:'text/javascript'})[path.extname(file).slice(1)]||'application/octet-stream')
fs.createReadStream(file).pipe(res)
}).listen(Number(process.env.PORT || 3080),host,()=>console.log('http://'+host+':'+Number(process.env.PORT || 3080)))


