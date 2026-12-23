const fs=require('fs'),path=require('path')
const root='node_modules/@silurus/ooxml'
if(fs.existsSync(root+'/package.json')){
 const route=JSON.parse(fs.readFileSync(root+'/package.json')).exports['./docx']
 const mod=route.import||route.default||route
 const entry=mod.default||mod
 if(!entry.startsWith('./dist/'))throw Error('Unexpected Word viewer entry')
 fs.cpSync(root+'/dist','public/word/dist',{recursive:true})
 for(const name of fs.readdirSync(root).filter(k=>/^(license|third_party_notices)/i.test(k)))fs.copyFileSync(path.join(root,name),path.join('public/word',name))
 fs.writeFileSync('public/word/entry.js','export {DocxDocument} from '+JSON.stringify(entry))
}
