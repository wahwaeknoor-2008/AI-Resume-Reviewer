import Icon from './Icon.jsx'
export default function JobPanel({value, onChange}) {
  const count = value.trim() ? value.trim().split(/\s+/).length : 0
  return <section className="input-card job-card">
    <header className="input-head"><span className="tile-icon apricot"><Icon name="briefcase" size={20}/></span><h3><label htmlFor="job">Job description</label></h3><small className="optional">Optional</small></header>
    <p className="field-hint">Add a job post to find the skills your résumé may be missing.</p>
    <div className="job-box"><textarea id="job" value={value} onChange={e => onChange(e.target.value)} placeholder="Paste the job description here…"/><div className="job-meta"><span>{count} {count === 1 ? 'word' : 'words'}</span>{count > 0 && <button className="text-btn" onClick={() => onChange('')}>Clear</button>}</div></div>
  </section>
}
