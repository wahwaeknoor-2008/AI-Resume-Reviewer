import Hero from './Hero.jsx'
import UploadPanel from './UploadPanel.jsx'
import JobPanel from './JobPanel.jsx'
import Icon from './Icon.jsx'

const FEATURES = [
  { icon: 'list', title: 'Ranked fixes', text: 'Every change is ordered by how many points it can add to your score.' },
  { icon: 'key', title: 'Keyword gaps', text: 'See which terms the job asks for and the exact line that asks for them.' },
  { icon: 'chart', title: 'Shortlist outlook', text: 'A clear estimate of how likely this resume is to pass a first screen.' },
]

export default function InputStage({ resume, job, error, onPick, onRemove, onJobChange, onDismissError, onAnalyze, onSample }) {
  const ready = Boolean(resume) && job.trim().length > 0
  let hint = 'Everything is in place.'
  if (!resume && !job.trim()) hint = 'Add your resume and the job post to begin.'
  else if (!resume) hint = 'Upload your resume to continue.'
  else if (!job.trim()) hint = 'Paste the job post to continue.'

  return (
    <>
      <Hero
        onStart={() => document.querySelector('#review-form')?.scrollIntoView({ behavior: 'smooth' })}
        onSample={onSample}
      />

      <section className="container review" id="review-form">
        <div className="section-head">
          <h2>Start your review</h2>
          <p>Two inputs, then a ranked list of what to change.</p>
        </div>

        <div className="review-grid">
          <UploadPanel file={resume} onPick={onPick} onRemove={onRemove} />
          <JobPanel value={job} onChange={onJobChange} />
        </div>

        {error && (
          <div className="alert" role="alert">
            <Icon name="alert" />
            <div>
              <strong>Review failed</strong>
              <p>{error}</p>
            </div>
            <button type="button" className="icon-btn" onClick={onDismissError} aria-label="Dismiss message">
              <Icon name="x" size={18} />
            </button>
          </div>
        )}

        <div className="action-bar">
          <p className={ready ? 'is-ready' : ''}>{hint}</p>
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={onAnalyze}>
            Analyse my resume <Icon name="arrow" size={18} />
          </button>
        </div>

        <ul className="features">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <Icon name={feature.icon} />
              <div>
                <strong>{feature.title}</strong>
                <p>{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
