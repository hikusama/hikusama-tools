import {origin} from './seo'
import paths from './routes.json'
export const dynamic='force-static'
export default function sitemap(){return ['',...paths].map(path=>({url:origin+'/'+path}))}
