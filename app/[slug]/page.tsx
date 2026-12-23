import Studio from '../Studio'
import paths from '../routes.json'
import {metadataFor,Schema} from '../seo'
import {notFound} from 'next/navigation'
export const dynamicParams=false
export function generateStaticParams(){return paths.map(slug=>({slug}))}
type Props={params:Promise<{slug:string}>}
export async function generateMetadata({params}:Props){
 const {slug}=await params
 if(!paths.includes(slug))notFound()
 return metadataFor(slug)
}
export default async function Page({params}:Props){
 const {slug}=await params
 if(!paths.includes(slug))notFound()
 return <><Schema slug={slug}/><Studio key={slug} start={paths.indexOf(slug)}/></>
}
