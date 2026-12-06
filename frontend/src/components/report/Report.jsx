import {useEffect, useRef, useState} from 'react'
import Icon from '../Icon.jsx'
import FixList from './FixList.jsx'
import BulletsTab from './BulletsTab.jsx'
import KeywordsTab from './KeywordsTab.jsx'
import ChecklistTab from './ChecklistTab.jsx'
import {buildSummary, downloadText} from '../../lib/report.js'

const TABS = [
  ['fixes', 'Fix list', 'list'], ['bullets','Rewrite workshop','edit'],
  ['keywords','Job keywords','key'], ['checklist','Structure checks','layers']
]

function PrintDetails({data}) {
  return <section className="print-details">
    <h2>Priority fixes</h2>{data.actions.map(a => <article key={a.id}><h3>{a.title} · {a.priority} priority</h3><p>{a.detail}</p></article>)}
    <h2>Bullet feedback</h2>{data.bullet_fixes.map(f => <article key={f.line}><b>{f.section} · line {f.line}</b><blockquote>{f.original}</blockquote><p>{f.issues.join(' · ')}</p><p>{f.why}</p><p>Rewrite prompt — {f.rewrite_hint}</p></article>)}
    <h2>Job terms</h2>{data.keyword_details.length ? data.keyword_details.map(k => <article key={k.keyword}><b>{k.keyword} · {k.matched ? 'Covered' : 'Missing'}</b><p>{k.context}</p></article>) : <p>No identifiable terms in this review.</p>}
    <h2>Structure checks</h2>{data.checks.map(c => <p key={c.label}><b>{c.label}</b> — {c.detail}</p>)}
    <h2>Sections</h2>{data.sections.map(s => <p key={s.key}><b>{s.label}</b> — {s.found ? 'Found' : s.tip}</p>)}
  </section>
}

export default function Report({report, onEdit, onRecheck}) {
  const heading = useRef(null)
  useEffect(() => {
    if (report.revision) {
      window.scrollTo(0, 0)
      heading.current?.focus({preventScroll:true})
    }
  }, [report.revision])
  const data = report.analysis
  const [tab, setTab] = useState('fixes')
  const [drafts, setDrafts] = useState({})
  const [reviewed, setReviewed] = useState(new Set())
  const [copyStatus, setCopyStatus] = useState('')
  const targeted = data.mode === 'targeted'
  const delta = report.previous && data.overall_score - report.previous.overall_score
  const bars = [
    ...(targeted ? [['Keyword match',data.keyword_score,data.weights.keywords]] : []),
    ['Writing impact',data.impact_score,data.weights.impact], ['Structure',data.structure_score,data.weights.structure]
  ]
  async function copySummary() {
    try { await navigator.clipboard.writeText(buildSummary(data,report.filename)); setCopyStatus('Copied summary') }
    catch { downloadText(buildSummary(data,report.filename),'review-summary.txt'); setCopyStatus('Downloaded summary') }
  }
  function toggleReviewed(id) {
    setReviewed(old => { const next = new Set(old); if (next.has(id)) next.delete(id); else next.add(id); return next })
  }
  function keyNav(e, index) {
    const step = {ArrowLeft:-1,ArrowRight:1}[e.key]
    const next = step ? (index + step + TABS.length) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length-1 : -1
    if (next < 0) return
    e.preventDefault()
    setTab(TABS[next][0])
    document.getElementById('tab-'+TABS[next][0])?.focus()
  }
  const panels = {
    fixes:<FixList actions={data.actions} reviewed={reviewed} onToggle={toggleReviewed} onTab={setTab}/>,
    bullets:<BulletsTab report={report} drafts={drafts} setDrafts={setDrafts} onRecheck={onRecheck}/>,
    keywords:<KeywordsTab data={data} onEdit={onEdit}/>,
    checklist:<ChecklistTab checks={data.checks} sections={data.sections} stats={data.stats}/>
  }
  return <div className="page report-page">
    <div className="report-head"><div><span className="eyebrow"><span className="studio-line"/>{report.sample ? 'Sample review' : 'Review studio'}</span>
      <h1 tabIndex={-1} ref={heading}>Your review report</h1><p>{report.filename} <span>·</span> {targeted ? 'Role-specific review' : 'General review'}</p></div>
      <button className="btn btn-ghost" onClick={onEdit}><Icon name="edit" size={15}/>Edit inputs</button></div>
    {report.previous && <div className="revision-status" role="status"><Icon name="check" size={19}/><div><b>Revision {report.revision} checked.</b> Editing score {report.previous.overall_score} → {data.overall_score} ({delta > 0 ? '+' : ''}{delta}). Flagged bullets {report.previous.bullet_fixes.length} → {data.bullet_fixes.length}.</div><button className="text-btn" onClick={() => downloadText(report.resume_text,'revised-resume.txt')}><Icon name="download" size={15}/>Revised text</button></div>}
    <div className="report-overview">
      <div className="score-board"><span className="eyebrow">Editing score</span><div className="score-number">{data.overall_score}<small>/100</small></div>
        <strong>{data.verdict.label}</strong><p>{targeted ? 'Based on wording, structure and the job post.' : 'Based on wording and structure.'}</p></div>
      <div className="breakdown card"><h2>Score breakdown</h2>{bars.map(([label,val,weight]) => <div className="score-row" key={label}><div><b>{label}</b><small>{weight}% weight</small><strong>{val}<span>/100</span></strong></div><div className="bar"><i style={{width:val+'%'}}/></div></div>)}</div>
    </div>
    <div className="strengths"><Icon name="check" size={17}/><div><b>Worth keeping</b><p>{data.strengths.join(' · ')}</p></div></div>
    <div className="report-nav" role="tablist" aria-label="Review findings">{TABS.map(([id,label,icon],i) => <button key={id} id={'tab-'+id} role="tab" tabIndex={id===tab ? 0 : -1} aria-selected={id===tab} aria-controls={'panel-'+id} onClick={() => setTab(id)} onKeyDown={e => keyNav(e,i)}><Icon name={icon} size={16}/>{label}</button>)}</div>
    {TABS.map(([id]) => <section role="tabpanel" id={'panel-'+id} aria-labelledby={'tab-'+id} className="report-panel" key={id} hidden={tab!==id}>{tab === id && panels[id]}</section>)}
    <PrintDetails data={data}/>
    <footer className="report-tools"><small>Rule-based editing feedback. Scores guide revisions.</small><div><button className="btn btn-ghost" onClick={copySummary}><Icon name="copy" size={15}/>{copyStatus || 'Copy summary'}</button><button className="btn btn-ghost" onClick={() => window.print()}><Icon name="print" size={15}/>Print / save PDF</button></div></footer>
  </div>
}
