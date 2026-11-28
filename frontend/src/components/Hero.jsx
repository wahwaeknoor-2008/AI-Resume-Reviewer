import Icon from './Icon.jsx'

// One orchestrated moment: a beam scans the page and marks what matches the job.
function ScannerVisual() {
  return (
    <div className="scanner" aria-hidden="true">
      <div className="paper">
        <div className="paper-top">
          <span className="avatar-dot" />
          <div className="paper-name">
            <span className="bar w60" />
            <span className="bar w40" />
          </div>
        </div>
        <span className="bar w90" />
        <span className="bar hit w70" style={{ '--d': '0.9s' }} />
        <span className="bar w80" />
        <span className="bar miss w55" style={{ '--d': '1.9s' }} />
        <span className="bar w85" />
        <span className="bar hit w65" style={{ '--d': '2.7s' }} />
        <span className="bar w75" />
        <span className="bar hit w50" style={{ '--d': '3.5s' }} />
        <span className="bar w60" />
        <span className="bar miss w45" style={{ '--d': '4.3s' }} />
        <span className="bar w80" />
        <span className="bar hit w70" style={{ '--d': '5s' }} />
        <span className="beam" />
      </div>
      <span className="chip chip-hit" style={{ '--d': '0.5s' }}>
        <Icon name="check" size={14} /> React matched
      </span>
      <span className="chip chip-miss" style={{ '--d': '0.9s' }}>
        <Icon name="x" size={14} /> Docker missing
      </span>
      <span className="chip chip-tip" style={{ '--d': '1.3s' }}>
        <Icon name="sparkle" size={14} /> Add a number here
      </span>
    </div>
  )
}

export default function Hero({ onStart, onSample }) {
  return (
    <section className="hero container">
      <div className="hero-grid">
        <div className="hero-copy">
          <h1>See exactly what to change in your resume.</h1>
          <p className="hero-lead">
            Upload your resume and paste the job post. Resumind ranks the fixes by impact, shows the
            keywords you are missing and estimates your chance of getting shortlisted.
          </p>
          <div className="hero-cta">
            <button type="button" className="btn btn-primary" onClick={onStart}>
              Review my resume <Icon name="arrow" size={18} />
            </button>
            <button type="button" className="btn btn-ghost" onClick={onSample}>
              Try a sample review
            </button>
          </div>
        </div>
        <ScannerVisual />
      </div>
    </section>
  )
}
