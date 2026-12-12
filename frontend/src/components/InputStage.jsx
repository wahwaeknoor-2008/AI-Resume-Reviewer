import { useRef } from 'react'
import Hero from './Hero.jsx'
import UploadPanel from './UploadPanel.jsx'
import JobPanel from './JobPanel.jsx'
import Icon from './Icon.jsx'

export default function InputStage({ input, job, onJob, error, onReview, onSample }) {
  const field = useRef(null)
  function submit() {
    if (input.mode === 'file' && !input.file) {
      field.current.click()
    } else if (input.mode === 'text' && !input.text.trim()) {
      field.current.setCustomValidity('Paste your résumé to start a review.')
      field.current.reportValidity()
    } else {
      onReview()
    }
  }
  return (
    <div className="page input-page">
      <Hero onSample={onSample} />
      <section aria-label="New review" className="builder">
        <UploadPanel {...input} field={field} />
        {error && (
          <p className="error" role="alert">
            <Icon name="alert" size={18} />
            {error}
          </p>
        )}
        <JobPanel value={job} onChange={onJob} />
        <button className="btn btn-primary submit" onClick={submit}>
          Review my résumé <Icon name="arrow" size={20} />
        </button>
        <p className="privacy">
          <Icon name="lock" size={15} />
          Files are discarded after processing.
        </p>
      </section>
    </div>
  )
}
