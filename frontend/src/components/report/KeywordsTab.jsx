import PieChart from './PieChart.jsx'
import Icon from '../Icon.jsx'
import { IMPORTANCE_LABEL } from '../../lib/report.js'

export default function KeywordsTab({ details, coverage }) {
  const missing = details.filter((k) => !k.matched)
  const matched = details.filter((k) => k.matched)

  if (coverage.total === 0) {
    return (
      <div className="empty">
        <Icon name="key" size={28} />
        <strong>No keywords found in the job post</strong>
        <p>Paste the full job description, including the requirements, to see which terms your resume is missing.</p>
      </div>
    )
  }

  return (
    <div className="kw-tab">
      <div className="card kw-summary">
        <PieChart
          suffix=""
          size={168}
          centerValue={`${coverage.matched}/${coverage.total}`}
          centerLabel="covered"
          ariaLabel={`${coverage.matched} of ${coverage.total} job keywords found in your resume`}
          slices={[
            { label: 'Covered', value: coverage.matched, color: 'var(--chart-good)', note: 'Found in your resume' },
            { label: 'Missing', value: coverage.missing, color: 'var(--chart-bad)', note: 'Add only if true for you' },
          ]}
        />
      </div>

      <div className="kw-columns">
        <section>
          <h3>Missing from your resume <span className="count">{missing.length}</span></h3>
          {missing.length === 0 ? (
            <p className="muted">Every important term from the job post appears in your resume.</p>
          ) : (
            <ul className="kw-list">
              {missing.map((item, index) => (
                <li key={item.keyword} className={`kw-item importance-${item.importance}`} style={{ '--i': index }}>
                  <div className="kw-item-top">
                    <code className="kw">{item.keyword}</code>
                    <span className={`pill pill-${item.importance}`}>{IMPORTANCE_LABEL[item.importance]}</span>
                    <small>asked for {item.count_in_job}×</small>
                  </div>
                  {item.context && <blockquote>{item.context}</blockquote>}
                  {item.where && <p>{item.where}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3>Already covered <span className="count">{matched.length}</span></h3>
          {matched.length === 0 ? (
            <p className="muted">None of the job’s key terms appear in your resume yet.</p>
          ) : (
            <div className="chips">
              {matched.map((item) => (
                <span className="chip-good" key={item.keyword}>
                  <Icon name="check" size={14} /> {item.keyword}
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
