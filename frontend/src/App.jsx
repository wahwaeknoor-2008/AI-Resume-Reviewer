import { useCallback, useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import InputStage from './components/InputStage.jsx'
import LoadingStage from './components/LoadingStage.jsx'
import Report from './components/report/Report.jsx'
import Icon from './components/Icon.jsx'
import { useTheme } from './hooks/useTheme.js'
import { requestReview, validateFile } from './lib/api.js'
import { SAMPLE_JOB, SAMPLE_RESUME } from './lib/sample.js'

// Keeps the loading animation on screen long enough to read, even on a fast server.
const MIN_LOADING_MS = 2600
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

export default function App() {
  const { theme, toggle } = useTheme()
  const [stage, setStage] = useState('input') // 'input' | 'loading' | 'report'
  const [resume, setResume] = useState(null)
  const [job, setJob] = useState('')
  const [data, setData] = useState(null)
  const [filename, setFilename] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [stage])

  const pickFile = useCallback((file) => {
    if (!file) return
    const problem = validateFile(file)
    if (problem) {
      setError(problem)
      return
    }
    setResume(file)
    setError('')
  }, [])

  async function runReview(file, description) {
    setError('')
    setStage('loading')
    try {
      const [result] = await Promise.all([requestReview(file, description), wait(MIN_LOADING_MS)])
      setData(result.analysis)
      setFilename(result.filename || file.name)
      setStage('report')
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.')
      setStage('input')
    }
  }

  function startSample() {
    const file = new File([SAMPLE_RESUME], 'sample-resume.txt', { type: 'text/plain' })
    setResume(file)
    setJob(SAMPLE_JOB)
    runReview(file, SAMPLE_JOB)
  }

  function startOver() {
    setResume(null)
    setJob('')
    setData(null)
    setFilename('')
    setError('')
    setStage('input')
  }

  return (
    <div id="top" className="app">
      <Header theme={theme} onToggleTheme={toggle}>
        {stage === 'report' && (
          <button type="button" className="btn btn-quiet btn-sm" onClick={startOver}>
            <Icon name="refresh" size={16} /> New review
          </button>
        )}
      </Header>

      <main key={stage} className="stage">
        {stage === 'input' && (
          <InputStage
            resume={resume}
            job={job}
            error={error}
            onPick={pickFile}
            onRemove={() => setResume(null)}
            onJobChange={setJob}
            onDismissError={() => setError('')}
            onAnalyze={() => runReview(resume, job)}
            onSample={startSample}
          />
        )}
        {stage === 'loading' && <LoadingStage />}
        {stage === 'report' && data && (
          <Report data={data} filename={filename} onNew={startOver} onEdit={() => setStage('input')} />
        )}
      </main>

      <footer className="site-footer">
        <div className="container">
          <span>Resumind © 2026</span>
          <span>Scores are heuristic signals, not a real employer ATS score or a prediction of interview success.</span>
        </div>
      </footer>
    </div>
  )
}
