import { useState } from 'react'
import Icon from '../Icon.jsx'
import { PRIORITY_LABEL, termLabel } from '../../lib/report.js'

function evidenceLink(category) {
  if (category === 'Keywords') return ['keywords', 'Compare job keywords']
  if (category === 'Wording' || category === 'Impact') return ['bullets', 'Review bullets']
  return ['checklist', 'Check structure']
}

function Finding({ action, reviewed, expanded, onExpand, onToggle, onTab }) {
  const [target, label] = evidenceLink(action.category)
  return (
    <article className="finding">
      <button
        className="finding-head"
        aria-expanded={expanded}
        onClick={(event) => {
          const button = event.currentTarget
          onExpand()
          if (!expanded)
            requestAnimationFrame(() => {
              if (button.getBoundingClientRect().top < 70) button.scrollIntoView({ block: 'start' })
            })
        }}
      >
        <span className={'priority priority-' + action.priority}>{PRIORITY_LABEL[action.priority]}</span>
        <strong>{action.title}</strong>
        {reviewed && (
          <span className="done">
            <Icon name="check" size={17} />
            <span className="sr-only">Reviewed</span>
          </span>
        )}
        <Icon name="chevron" size={19} />
      </button>
      {expanded && (
        <div className="finding-detail">
          <p>{action.detail}</p>
          {action.keywords?.map((k) => (
            <div className="source-quote" key={k.keyword}>
              <b>{termLabel(k)}</b>
              <span>“{k.context}”</span>
            </div>
          ))}
          {action.examples?.length > 0 && <div className="examples">{action.examples.join(' · ')}</div>}
          <div className="finding-commands">
            <button className="text-btn" onClick={() => onTab(target, action.source_line)}>
              {label}
              <Icon name="arrow" size={16} />
            </button>
            <label>
              <input type="checkbox" checked={reviewed} onChange={onToggle} />
              Reviewed
            </label>
          </div>
        </div>
      )}
    </article>
  )
}

export default function FixList({ actions, reviewed, onToggle, onTab }) {
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(actions[0]?.id)
  const visible = actions.filter((a) => filter === 'all' || a.priority === filter)
  function filterBy(priority) {
    setFilter(priority)
    setOpen(actions.find((a) => priority === 'all' || a.priority === priority)?.id)
  }
  if (!actions.length)
    return (
      <div className="empty">
        <strong>No priority fixes in this draft</strong>
        <p>Check Rewrites for any remaining line edits.</p>
      </div>
    )
  return (
    <div className="fixlist">
      <div className="filter-bar">
        <div className="filters" role="group" aria-label="Filter by priority">
          {['all', 'high', 'medium', 'low'].map((f) => (
            <button key={f} aria-pressed={f === filter} className="filter" onClick={() => filterBy(f)}>
              {PRIORITY_LABEL[f] || 'All'}
            </button>
          ))}
        </div>
        <span className="review-count" role="status">
          {reviewed.size} of {actions.length} reviewed
        </span>
      </div>
      {visible.length ? (
        visible.map((action) => (
          <Finding
            key={action.id}
            action={action}
            expanded={open === action.id}
            onExpand={() => setOpen(open === action.id ? '' : action.id)}
            reviewed={reviewed.has(action.id)}
            onToggle={() => onToggle(action.id)}
            onTab={onTab}
          />
        ))
      ) : (
        <p className="empty">No {filter}-priority findings.</p>
      )}
    </div>
  )
}
