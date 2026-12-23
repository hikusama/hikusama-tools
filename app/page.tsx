import Studio from './Studio'
import {metadataFor,Schema} from './seo'
export const metadata=metadataFor('home')
export default function Home(){return <><Schema slug="home"/><Studio home/></>}
