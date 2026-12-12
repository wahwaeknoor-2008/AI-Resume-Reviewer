import Icon from '../Icon.jsx'

const STATUS_ICON = { pass: 'check', warn: 'alert', fail: 'x' }

export default function ChecklistTab({ checks, sections, stats }) {
  return (
    <div className="check-tab">
      <div className="stat-row">
        <div className="stat">
          <strong>{stats.word_count}</strong>
          <span>words</span>
        </div>
        <div className="stat">
          <strong>{stats.bullet_count}</strong>
          <span>bullets read</span>
        </div>
        <div className="stat">
          <strong>{stats.bullets_with_metrics}</strong>
          <span>with a number</span>
        </div>
        <div className="stat">
          <strong>{stats.bullets_with_action_verbs}</strong>
          <span>with an action verb</span>
        </div>
      </div>

      <div className="check-columns">
        <section>
          <h3>Document checks</h3>
          <ul className="checks">
            {checks.map((check) => (
              <li key={check.label} className={`status-${check.status}`}>
                <span className="status-icon">
                  <span className="sr-only">
                    {{ pass: 'Passed', warn: 'Check', fail: 'Issue' }[check.status]}
                  </span>
                  <Icon name={STATUS_ICON[check.status]} size={16} />
                </span>
                <div>
                  <strong>{check.label}</strong>
                  <span>{check.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Section headings</h3>
          <ul className="sections">
            {sections.map((section) => (
              <li key={section.key} className={section.found ? 'is-found' : 'is-missing'}>
                <span className="status-icon">
                  <span className="sr-only">{section.found ? 'Found' : 'Missing'}</span>
                  <Icon name={section.found ? 'check' : 'x'} size={16} />
                </span>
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
