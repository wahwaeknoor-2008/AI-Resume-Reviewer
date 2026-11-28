import Icon from '../Icon.jsx'

const STATUS_ICON = { pass: 'check', warn: 'alert', fail: 'x' }

export default function ChecklistTab({ checks, sections, stats }) {
  return (
    <div className="check-tab">
      <div className="stat-row">
        <div className="stat"><strong>{stats.word_count}</strong><span>words</span></div>
        <div className="stat"><strong>{stats.bullet_count}</strong><span>bullets read</span></div>
        <div className="stat"><strong>{stats.bullets_with_metrics}</strong><span>with a number</span></div>
        <div className="stat"><strong>{stats.bullets_with_action_verbs}</strong><span>with an action verb</span></div>
      </div>

      <div className="check-columns">
        <section className="card">
          <h3>ATS and format checks</h3>
          <ul className="checks">
            {checks.map((check, index) => (
              <li key={check.label} className={`status-${check.status}`} style={{ '--i': index }}>
                <span className="status-icon"><Icon name={STATUS_ICON[check.status]} size={16} /></span>
                <div>
                  <strong>{check.label}</strong>
                  <span>{check.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h3>Sections found</h3>
          <ul className="sections">
            {sections.map((section, index) => (
              <li key={section.key} className={section.found ? 'is-found' : 'is-missing'} style={{ '--i': index }}>
                <span className="status-icon"><Icon name={section.found ? 'check' : 'x'} size={16} /></span>
                <div>
                  <strong>{section.label}</strong>
                  {!section.found && <span>{section.tip}</span>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
