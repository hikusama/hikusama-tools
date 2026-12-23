import type { Metadata } from 'next'
import paths from './routes.json'

export const origin='https://hikusama-tools.incentramillano.shop'
export const author={name:'Incent Ramillano',url:'https://incentramillano.shop/'}
export const pages:Record<string,[string,string,string]>={
 home:['Hikusama Tools | Photo Printing, ID Pictures & File Conversion','Make ID pictures, arrange cake toppers, remove photo backgrounds and convert documents in your browser with free tools by Incent Ramillano.','Printer producing a landscape photo'],
 'id-pictures':['1×1 and 2×2 ID Picture Maker','Crop one portrait and arrange 1×1 and 2×2 ID photos together on A4, 4R or bond paper. Choose copies, margins and cutting lines before printing.','A sheet of four matching ID portraits'],
 'id-cards':['Double-Sided ID Card Printing','Arrange front and back images for 85.6 × 53.98 mm ID cards. Set the copy count, check the flip direction and download a print-ready PDF.','Front and back of a photo ID card'],
 'photo-printing':['Photo Printing on 4R, 5R, A4 and Bond Paper','Crop a photo to fit your paper, set margins in millimeters and preview it before printing on glossy paper, short bond or long bond.','Two glossy beach prints'],
 'custom-layout':['Custom Print Layout for Cake Toppers & Cutouts','Arrange multiple images on a sheet, crop each one and resize in inches, cm or mm. Print one page or download all your cake topper layouts.','Rocket and star cake toppers'],
 'remove-background':['Photo Background Remover','Remove the background from a portrait or cut out objects against a plain backdrop. Download a transparent PNG or use the result in an ID picture.','Portrait cutout with a transparent background'],
 'convert-files':['Convert PDF or DOCX to PNG or JPG','Turn pages from PDF and Word documents into PNG or JPG images. Preview the page size and download multiple images together in a ZIP file.','A document converted to a photo']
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
