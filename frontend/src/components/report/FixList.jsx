import { useState } from 'react'
import Icon from '../Icon.jsx'
import { PRIORITY_LABEL } from '../../lib/report.js'

const FILTERS = [
  ['all', 'All'],
  ['high', 'High'],
  ['medium', 'Medium'],
  ['low', 'Low'],
]

function FixCard({ action, open, onToggle }) {
  const panelId = `fix-${action.id}`
  const points = Math.round(action.impact)

  return (
    <article className={`fix-card priority-${action.priority} ${open ? 'is-open' : ''}`}>
      <button type="button" className="fix-head" onClick={onToggle} aria-expanded={open} aria-controls={panelId}>
        <span className={`pill pill-${action.priority}`}>{PRIORITY_LABEL[action.priority]}</span>
        <span className="fix-title">
          <strong>{action.title}</strong>
          <small>{action.category}</small>
        </span>
        {points >= 1 && <span className="pts">+{points} pts</span>}
        <Icon name="chevron" className="chev" />
      </button>

      <div className="expand" id={panelId} role="region" inert={open ? undefined : true}>
        <div className="expand-inner">
          <p>{action.detail}</p>

          {action.keywords?.length > 0 && (
            <ul className="kw-context">
              {action.keywords.map((item) => (
                <li key={item.keyword}>
                  <code className="kw">{item.keyword}</code>
                  {item.context && <span>Job post: “{item.context}”</span>}
                </li>
              ))}
            </ul>
          )}

          {action.examples?.length > 0 && (
            <div className="chips">
              {action.examples.map((example) => (
                <span className="chip-soft" key={example}>{example}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

export default function FixList({ actions }) {
  const [filter, setFilter] = useState('all')
  const [openId, setOpenId] = useState(actions[0]?.id ?? null)

  const count = (key) => (key === 'all' ? actions.length : actions.filter((a) => a.priority === key).length)
  const shown = filter === 'all' ? actions : actions.filter((a) => a.priority === filter)

  if (actions.length === 0) {
    return (
      <div className="empty">
        <Icon name="check" size={28} />
        <strong>Nothing urgent to fix</strong>
        <p>This resume covers the basics for this job. Review the Bullets tab for small wording upgrades.</p>
      </div>
    )
  }

  return (
    <div className="fixlist">
      <div className="filters" role="group" aria-label="Filter by priority">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`filter ${filter === key ? 'is-on' : ''}`}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label} <span>{count(key)}</span>
          </button>
        ))}
      </div>

      <ul className="fix-items" key={filter}>
        {shown.map((action, index) => (
          <li key={action.id} style={{ '--i': index }}>
            <FixCard action={action} open={openId === action.id} onToggle={() => setOpenId(openId === action.id ? null : action.id)} />
          </li>
        ))}
      </ul>
    </div>
  )
}
