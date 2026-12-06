import Hero from './Hero.jsx'
import UploadPanel from './UploadPanel.jsx'
import JobPanel from './JobPanel.jsx'
import Icon from './Icon.jsx'

export default function InputStage({input, job, onJob, ready, error, onReview, onSample, motion}) {
  return <div className="page input-page">
    <Hero onSample={onSample} motion={motion}/>
    <section className="builder"><div className="builder-title"><div><h2>Build your review</h2><p>Start with a résumé. Add a role for a closer match.</p></div>
      <span className={'readiness' + (ready ? ' ready' : '')}><i/>{ready ? 'Ready to review' : 'Awaiting résumé'}</span></div>
      <div className="input-grid"><UploadPanel {...input}/><JobPanel value={job} onChange={onJob}/></div>
      {error && <p className="error" role="alert"><Icon name="alert" size={18}/>{error}</p>}
      <div className="action-bar"><div className="session-hint"><Icon name="lock" size={15}/>Your files stay in this review session.</div><button className="btn btn-primary" disabled={!ready} onClick={onReview}>Review my résumé <Icon name="arrow" size={17}/></button></div>
    </section>
  </div>
}
