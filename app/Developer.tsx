import {useRef} from 'react'
import {ChevronRight, ExternalLink} from 'lucide-react'

export default function Developer(){
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    <button className="developer" aria-label="Meet the developer" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>
      <img src="/profile.webp" alt=""/>
      <span>Meet the developer</span><ChevronRight/>
    </button>
    <dialog className="profiles" ref={dialog} aria-labelledby="developer-title"
      onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div>
        <h2 id="developer-title">Incent Ramillano</h2>
        <div className="destinations">
          <a href="https://incentramillano.shop/" target="_blank" rel="noopener noreferrer">
            <img src="/profile.webp" alt=""/>
            <span>Visit website <ExternalLink/></span>
          </a>
          <a href="https://desktop.incentramillano.shop/" target="_blank" rel="noopener noreferrer">
            <img src="/desktop-mockup.webp" alt=""/>
            <span>Visit desktop <ExternalLink/></span>
          </a>
        </div>
        <button onClick={()=>dialog.current?.close()}>Exit</button>
      </div>
    </dialog>
  </>
}
