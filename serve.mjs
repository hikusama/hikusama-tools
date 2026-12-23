import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve('out')
http.createServer((req,res)=>{
const url=new URL(req.url,'http://localhost')
const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',webmanifest:'application/manifest+json',png:'image/png',mjs:'text/javascript'})[path.extname(file).slice(1)]||'application/octet-stream')
fs.createReadStream(file).pipe(res)
}).listen(3080,'127.0.0.1',()=>console.log('http://localhost:3080'))
