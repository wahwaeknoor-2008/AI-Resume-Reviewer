import {useState} from 'react'
import Icon from '../Icon.jsx'
import {IMPORTANCE_LABEL} from '../../lib/report.js'

export default function KeywordsTab({data, onEdit}) {
  const [filter, setFilter] = useState(data.keyword_coverage.missing ? 'missing' : 'covered')
  const [search, setSearch] = useState('')
  const terms = data.keyword_details
  if (!terms.length) return <div className="empty card"><Icon name="briefcase"/><strong>{data.job_provided ? 'No identifiable job terms' : 'Add a job post for a targeted review'}</strong><p>Include the role’s responsibilities and requirements to see matching terms and gaps.</p><button className="btn btn-ghost" onClick={onEdit}>Edit inputs</button></div>
  const shown = terms.filter(k => (filter === 'covered') === k.matched && k.keyword.toLowerCase().includes(search.trim().toLowerCase()))
  return <div className="card keyword-panel"><div className="workshop-head"><div><h3>Job keyword evidence</h3><p>{data.keyword_coverage.matched} of {terms.length} extracted terms appear in your résumé.</p></div>
    <input type="search" aria-label="Find a keyword" placeholder="Find a keyword…" value={search} onChange={e => setSearch(e.target.value)}/></div>
    <div className="filters">{['missing','covered'].map(f => <button className="filter" key={f} aria-pressed={filter===f} onClick={() => setFilter(f)}>{f === 'missing' ? 'Missing' : 'Covered'} · {f === 'missing' ? data.keyword_coverage.missing : data.keyword_coverage.matched}</button>)}</div>
    {shown.map(k => <article className="kw-row" key={k.keyword}><div><strong>{k.keyword}</strong><span className="issue-chip">{IMPORTANCE_LABEL[k.importance]}</span></div>
      <p><b>Job post</b> “{k.context}”</p>
      {k.evidence ? <p><b>Résumé · line {k.evidence.line}</b> “{k.evidence.text}”</p> : <small>{k.matched ? 'Matched in the extracted text.' : 'If you have this experience, show where you used it in a project or role.'}</small>}</article>)}
    {!shown.length && <p className="empty">No matching terms in this view.</p>}
  </div>
}
