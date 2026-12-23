import Studio from '../Studio'
import paths from '../routes.json'
export const dynamicParams=false
export function generateStaticParams(){return paths.map(slug=>({slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params
 return {alternates:{canonical:'https://hikusama-tools.incentramillano.shop/'+slug}}
}
export default async function Page({params}:{params:Promise<{slug:string}>}){
 return <Studio start={paths.indexOf((await params).slug)}/>
}
