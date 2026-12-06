import {useState} from 'react'
import Icon from '../Icon.jsx'
import {PRIORITY_LABEL} from '../../lib/report.js'

export default function FixList({actions, reviewed, onToggle, onTab}) {
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(actions[0]?.id)
  const visible = actions.filter(a => filter === 'all' || a.priority === filter)
  return <div className="fixlist card">
    <div className="workshop-head"><div><h3>Your fix list</h3><p>Open a finding for the evidence and the next edit.</p></div><span className="review-count">{reviewed.size} / {actions.length} reviewed</span></div>
    <div className="filters" role="group" aria-label="Filter by priority">{['all','high','medium','low'].map(f => <button key={f} aria-pressed={f===filter} className="filter" onClick={() => {setFilter(f); setOpen(actions.find(a => f==='all' || a.priority === f)?.id)}}>{PRIORITY_LABEL[f] || 'All priorities'}</button>)}</div>
    {visible.length ? visible.map(action => <article className="finding" key={action.id}>
      <button className="finding-head" aria-expanded={open===action.id} onClick={() => setOpen(open===action.id ? '' : action.id)}>
        <span className={'priority priority-'+action.priority}>{PRIORITY_LABEL[action.priority]}</span><strong>{action.title}</strong><Icon name={reviewed.has(action.id) ? 'check' : 'chevron'} size={17}/></button>
      {open===action.id && <div className="finding-detail"><span className="eyebrow">{action.category}</span><p>{action.detail}</p>
        {action.keywords?.map(k => <div className="source-quote" key={k.keyword}><b>{k.keyword}</b><span>“{k.context}”</span></div>)}
        {action.examples?.length > 0 && <div className="chips">{action.examples.map(e => <span className="issue-chip" key={e}>{e}</span>)}</div>}
        <div className="finding-commands"><button className="text-btn" onClick={() => onTab(action.category === 'Keywords' ? 'keywords' : ['Wording','Impact'].includes(action.category) ? 'bullets' : 'checklist')}>View {action.category === 'Keywords' ? 'job terms' : ['Wording','Impact'].includes(action.category) ? 'bullet evidence' : 'structure checks'} <Icon name="arrow" size={14}/></button>
          <label><input type="checkbox" checked={reviewed.has(action.id)} onChange={() => onToggle(action.id)}/>Reviewed</label></div>
      </div>}
    </article>) : <p className="empty">No findings at this priority.</p>}
  </div>
}
