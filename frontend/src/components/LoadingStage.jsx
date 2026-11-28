import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'

const STEPS = [
  'Reading your resume',
  'Matching the job’s keywords',
  'Checking bullets and structure',
  'Building your fix list',
]

export default function LoadingStage() {
  const [active, setActive] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setActive((step) => Math.min(step + 1, STEPS.length - 1)), 650)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <section className="container loading" role="status" aria-live="polite">
      <div className="loading-card">
        <div className="loading-orb" aria-hidden="true"><span /><span /><Icon name="file" size={28} /></div>
        <h2>Reviewing your resume</h2>
        <ol className="steps">
          {STEPS.map((label, index) => {
            const state = index < active ? 'is-done' : index === active ? 'is-active' : ''
            return (
              <li key={label} className={state}>
                <span className="step-mark">
                  {index < active ? <Icon name="check" size={14} /> : index === active ? <span className="spinner" /> : null}
                </span>
                {label}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
