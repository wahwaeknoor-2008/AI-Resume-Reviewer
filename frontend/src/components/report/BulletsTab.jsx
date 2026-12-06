import {useState} from 'react'
import Icon from '../Icon.jsx'
import {reviseLines} from '../../lib/report.js'

export default function BulletsTab({report, drafts, setDrafts, onRecheck}) {
  const fixes = report.analysis.bullet_fixes
  const [index, setIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fix = fixes[index]
  if (!fix) return <div className="empty"><Icon name="file"/><strong>{report.analysis.stats.bullet_count ? 'No flagged bullets in this draft' : 'No bullets detected'}</strong><p>{report.analysis.stats.bullet_count ? 'The scanned bullets passed the wording checks.' : 'Use an Experience or Projects heading, then put each achievement on a separate bulleted line.'}</p></div>
  const value = drafts[fix.line] ?? fix.original
  const changes = fixes.filter(f => drafts[f.line]?.trim() && drafts[f.line].trim() !== f.original).length
  function update(value) { setDrafts(old => ({...old, [fix.line]: value})); setError('') }
  async function apply() {
    setBusy(true)
    setError('')
    try {
      const blank = fixes.find(f => Object.hasOwn(drafts, f.line) && !drafts[f.line].trim())
      if (blank) throw new Error('Add a rewrite for line ' + blank.line + ' or restore its original wording.')
      await onRecheck(reviseLines(report.resume_text, fixes, drafts))
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <div className="workshop card">
    <div className="workshop-head"><div><h3>Rewrite workshop</h3><p>Revise a real line and see how your score changes.</p></div>
      <label className="select-wrap">Flagged bullet<select value={index} onChange={e => {setIndex(Number(e.target.value)); setError('')}}>
        {fixes.map((f,i) => <option key={f.line} value={i}>{i+1} of {fixes.length} · {f.section} · line {f.line}</option>)}</select></label>
    </div>
    <div className="workbench" key={fix.line}><div className="source-side"><span className="eyebrow">Your original line</span><blockquote>“{fix.original}”</blockquote>
      <div className="chips">{fix.issues.map(issue => <span className="issue-chip" key={issue}>{issue}</span>)}</div>
      <h4>Why it matters</h4><p>{fix.why}</p>
    </div><div className="draft-side"><label className="eyebrow" htmlFor="rewrite">Your revision</label><textarea disabled={busy} id="rewrite" value={value} onChange={e => update(e.target.value)}/>
      <p>{fix.suggestion}</p><div className="editor-links"><button className="text-btn" disabled={busy} onClick={() => update(fix.rewrite_hint)}>Use rewrite prompt</button>
        {value !== fix.original && <button className="text-btn" disabled={busy} onClick={() => update(fix.original)}>Restore original</button>}</div>
    </div></div>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="workshop-footer"><small>The revised draft is plain text. Keep your original file for formatting.</small><button className="btn btn-primary" disabled={busy || !changes} onClick={apply}>{busy ? 'Rechecking…' : 'Recheck edits' + (changes ? ' (' + changes + ')' : '')}<Icon name="arrow" size={16}/></button></div>
  </div>
}
