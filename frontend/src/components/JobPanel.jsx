import Icon from './Icon.jsx'

export default function JobPanel({ value, onChange }) {
  const chars = value.length
  const level = Math.min(1, chars / 1200)
  const label =
    chars === 0 ? 'Paste the full job post' : chars < 400 ? 'A longer post gives better matches' : 'Good amount of detail'

  return (
    <section className="panel" aria-labelledby="job-title">
      <header className="panel-head">
        <span className="panel-icon"><Icon name="target" /></span>
        <div>
          <h2 id="job-title">The job post</h2>
          <p>Paste the responsibilities and requirements.</p>
        </div>
      </header>

      <textarea
        className="job-input"
        aria-label="Job description"
        placeholder={'Paste the job description here.\n\nInclude responsibilities, qualifications and the skills the role asks for.'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />

      <div className="meter" aria-hidden="true">
        <span style={{ transform: `scaleX(${level})` }} />
      </div>
      <div className="meter-row">
        <span>{label}</span>
        <span>{chars.toLocaleString()} characters</span>
      </div>
    </section>
  )
}
