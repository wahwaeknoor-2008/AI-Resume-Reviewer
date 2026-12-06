import { useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { formatSize } from '../lib/report.js'

export default function UploadPanel({mode, setMode, file, text, setText, onPick, onRemove}) {
  const [drag, setDrag] = useState(false)
  const input = useRef(null)
  return <section className="input-card" aria-labelledby="resume-title">
    <header className="input-head"><span className="tile-icon lilac"><Icon name="file" size={20}/></span><h3 id="resume-title">Your résumé</h3></header>
    <div className="segmented" role="group" aria-label="Résumé input method">
      <button aria-pressed={mode === 'file'} onClick={() => setMode('file')}><Icon name="upload" size={14}/>Upload file</button>
      <button aria-pressed={mode === 'text'} onClick={() => setMode('text')}><Icon name="text" size={14}/>Paste text</button>
    </div>
    {mode === 'file' ? <div className={'dropzone' + (drag ? ' dragging' : '')}
      onDragOver={e => {e.preventDefault(); setDrag(true)}} onDragLeave={() => setDrag(false)}
      onDrop={e => {e.preventDefault(); setDrag(false); onPick(e.dataTransfer.files[0])}}>
      <input hidden ref={input} type="file" accept=".pdf,.docx,.txt,.md" onChange={e => {onPick(e.target.files[0]); e.target.value = ''}}/>
      {file ? <><Icon name="file"/><strong>{file.name}</strong><small>{formatSize(file.size)}</small><div><button className="text-btn" onClick={() => input.current.click()}>Replace</button><button className="text-btn" onClick={onRemove}>Remove</button></div></> :
      <button className="drop-target" onClick={() => input.current.click()}><span className="upload-symbol"><Icon name="upload" size={21}/></span><strong>Drop your résumé here or <u>browse</u></strong><small>PDF, DOCX, TXT or MD · Up to 10 MB</small></button>}
    </div> : <textarea className="resume-input" aria-label="Résumé text" placeholder="Paste your résumé here, keeping each bullet on its own line…" value={text} onChange={e => setText(e.target.value)}/>}
  </section>
}
