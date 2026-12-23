import {Analytics} from '@vercel/analytics/next'
import './style.css'
import {author,origin} from './seo'
export const metadata={metadataBase:new URL(origin),authors:[author],creator:author.name,publisher:'Hikusama Tools',manifest:'/manifest.webmanifest',icons:{icon:'/icon.svg'}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en-PH"><body>{children}{process.env.VERCEL === '1' && <Analytics/>}</body></html>}
