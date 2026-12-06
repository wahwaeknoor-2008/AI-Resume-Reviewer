import { useRef, useState } from 'react'
import Icon from './Icon.jsx'

export function BrandMark() {
  return <svg width="34" height="36" viewBox="0 0 36 38" fill="none" aria-hidden="true">
    <path d="m3 24 12-8 17 8-12 9z" fill="#302343"/>
    <path d="m3 18 12-8 17 8-12 9z" fill="#9e75fc"/>
    <path d="m3 12 12-8 17 8-12 9z" fill="#6c45cb"/>
    <path d="m10 12 6-4 10 4-6 4z" fill="#e4d8ff"/>
  </svg>
}

export default function Header({theme, onTheme, motion, onMotion, stage, sample, onInput, onSample, children}) {
  const guide = useRef(null)
  const [menu, setMenu] = useState(false)
  const title = stage === 'input' ? 'New review' : stage === 'loading' ? 'Reviewing résumé' : sample ? 'Sample report' : 'Your report'
  function navigate(action) { setMenu(false); action() }
  return <div className="shell">
    <aside className={'sidebar' + (menu ? ' menu-open' : '')}>
      <div className="brand"><BrandMark/>Resumind<span className="brand-period">.</span></div>
      <button className="mobile-nav icon-btn" aria-label="Toggle navigation" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name={menu ? 'x' : 'menu'}/></button>
      <div className="side-content">
        <div className="nav-group"><p className="nav-title">Workspace</p>
          <nav aria-label="Workspace">
            <button className={'nav-link ' + (stage === 'input' ? 'active' : '')} disabled={stage === 'loading'} onClick={() => navigate(onInput)}><Icon name="studio"/>New review</button>
            <button className={'nav-link ' + (sample && stage === 'report' ? 'active' : '')} disabled={stage === 'loading'} onClick={() => navigate(onSample)}><Icon name="example"/>Sample report</button>
          </nav>
        </div>
        <div className="side-bottom">
          <button className="nav-link" onClick={() => navigate(() => guide.current?.showModal())}><Icon name="book"/>Review guide</button>
          <button className="nav-link" onClick={onTheme}><Icon name={theme === 'light' ? 'moon' : 'sun'}/>{theme === 'light' ? 'Dark' : 'Light'} mode</button>
        </div>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="crumb"><Icon name="grid" size={15}/><span>Workspace</span><i>/</i><b>{title}</b></div>
        <button type="button" className="motion-switch" aria-pressed={motion} onClick={onMotion}><i className={motion ? 'dot-on' : ''}/>Motion {motion ? 'on' : 'off'}</button>
      </header>
      {children}
    </div>
    <dialog ref={guide} className="guide" onClick={e => { if (e.target === guide.current) guide.current.close() }}>
      <div><header><h2>Review guide</h2><button className="icon-btn" aria-label="Close guide" onClick={() => guide.current.close()}><Icon name="x"/></button></header>
        <h3>Start with your résumé</h3><p>Upload a text-based file or paste your résumé. Add a job posting to compare the language in both documents.</p>
        <h3>Read the evidence</h3><p>Open your highest-priority fix to see what triggered it. The workshop shows the original line and an editable starting point.</p>
        <h3>Try a revision</h3><p>Replace any placeholders with details from your own work. Recheck the draft, then download the edited text to use in your formatted résumé.</p>
        <h3>How the score works</h3><p>A general review weighs writing impact at 55% and structure at 45%. With identifiable job terms, the weights are 45% keyword match, 30% impact and 25% structure. These are rule-based editing signals.</p>
      </div>
    </dialog>
  </div>
}
