export default function JobPanel({ value, onChange }) {
  const count = value.trim() ? value.trim().split(/\s+/).length : 0
  return (
    <section className="job">
      <header className="input-head">
        <h2>
          <label htmlFor="job">Job description</label>
        </h2>
        <small>Optional</small>
      </header>
      <div className="job-box">
        <textarea
          id="job"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste a job description to check for missing keywords…"
        />
        <div className="job-meta">
          {count > 0 && (
            <button className="text-btn" onClick={() => onChange('')}>
              Clear
            </button>
          )}
          <small>
            {count} {count === 1 ? 'word' : 'words'}
          </small>
        </div>
      </div>
    </section>
  )
}
