import type { Metadata } from 'next'
import paths from './routes.json'

export const origin='https://hikusama-tools.incentramillano.shop'
export const author={name:'Incent Ramillano',url:'https://incentramillano.shop/'}
export const pages:Record<string,[string,string,string]>={
 home:['Hikusama Tools | Free Online Photo & Document Tools','Make ID pictures, prepare photo prints and convert Word or PDF files to images with free online tools by Incent Ramillano.','Printer producing a landscape photo'],
 'id-pictures':['Free Online 1x1 and 2x2 ID Picture Maker','Create 1x1 and 2x2 ID pictures online for free. Crop one portrait and print mixed sizes on A4, 4R or bond paper with cutting guides.','A sheet of four matching ID portraits'],
 'id-cards':['Free Online ID Card Layout for Two-Sided Printing','Prepare both sides of an ID card online for free. Check the flip direction, arrange multiple copies on one sheet and download a print-ready PDF.','Front and back of a photo ID card'],
 'photo-printing':['Free Online Photo Print Layout Tool','Prepare photos for printing online for free. Crop to fit 4R, 5R, A4, short or long bond paper and preview the margins before you print.','Two glossy beach prints'],
 'custom-layout':['Free Online Cake Topper Layout Maker','Arrange cake toppers and cutouts online for free. Crop each image, set its size in inches, cm or mm and print several designs on one sheet.','Rocket and star cake toppers'],
 'remove-background':['Free Online Photo Background Remover','Remove photo backgrounds online for free. Save a portrait as a transparent PNG or use it to make a 1x1 or 2x2 ID picture.','Portrait cutout with a transparent background'],
 'convert-files':['Free Online PDF and DOCX to PNG or JPG Converter','Convert PDF and Word documents to PNG or JPG online for free. Choose a paper size, preview each page and download multiple images in a ZIP file.','A document converted to a photo']
}
export function metadataFor(slug:string):Metadata{
 const [heading,description,alt]=pages[slug]
 const title=slug==='home'?heading:heading+' | Hikusama Tools'
 const url=origin+(slug==='home'?'/':'/'+slug)
 const image=origin+'/og/'+slug+'.png'
 return {title,description,alternates:{canonical:url},
  openGraph:{title,description,url,siteName:'Hikusama Tools',locale:'en_PH',type:'website',images:[{url:image,width:1200,height:630,type:'image/png',alt}]},
  twitter:{card:'summary_large_image',title,description,images:[{url:image,alt}]}}
}

export function Schema({slug}:{slug:string}){
 const [name,description]=pages[slug]
 const url=origin+(slug==='home'?'/':'/'+slug)
 const creator={'@type':'Person',...author}
 const data={'@context':'https://schema.org',name,description,url,creator,image:origin+'/og/'+slug+'.png',
 ...(slug==='home'?{'@type':'WebSite',name:'Hikusama Tools',hasPart:paths.map(p=>({'@type':'WebPage',name:pages[p][0],url:origin+'/'+p}))}:
 {'@type':'WebApplication',applicationCategory:'UtilitiesApplication',operatingSystem:'Any',isAccessibleForFree:true,isPartOf:{'@type':'WebSite',url:origin+'/'}})}
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data)}}/>
}
