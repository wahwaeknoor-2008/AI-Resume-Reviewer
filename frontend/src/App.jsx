import { useEffect, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import InputStage from './components/InputStage.jsx'
import LoadingStage from './components/LoadingStage.jsx'
import Report from './components/report/Report.jsx'
import { requestReview, validateFile } from './lib/api.js'
import { SAMPLE_JOB, SAMPLE_RESUME } from './lib/sample.js'

function textFile(text, name = 'My résumé.txt') {
  return new File([text], name, { type: 'text/plain;charset=utf-8' })
}

export default function App() {
  const [stage, setStage] = useState('input')
  const [mode, setMode] = useState('file')
  const [file, setFile] = useState(null)
  const [text, setText] = useState('')
  const [job, setJob] = useState('')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const request = useRef(null)
  const main = useRef(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    if (request.current) main.current?.focus({ preventScroll: true })
  }, [stage])
  function pick(next) {
    if (!next) return
    const problem = validateFile(next)
    setError(problem)
    if (!problem) setFile(next)
  }
  async function review(source, description, sample = false) {
    const problem = validateFile(source)
    if (problem) {
      setError(problem)
      return
    }
    const controller = new AbortController()
    request.current = controller
    setError('')
    setStage('loading')
    try {
      const result = await requestReview(source, description, controller.signal)
      if (controller.signal.aborted) return
      setReport({ ...result, job: description, sample, previous: null, revision: 0 })
      setStage('report')
    } catch (err) {
      if (controller.signal.aborted) return
      setError(err.message)
      setStage('input')
    }
  }
  function input() {
    request.current?.abort()
    setReport(null)
    setStage('input')
    setError('')
  }
  function newReview() {
    if (stage === 'report' && !report.sample) {
      setFile(null)
      setText('')
      setJob('')
      setMode('file')
    }
    input()
  }
  function editInputs() {
    setJob(report.job)
    if (report.revision || report.sample || mode === 'text') {
      setMode('text')
      setText(report.resume_text)
    }
    input()
  }
  function sample() {
    review(textFile(SAMPLE_RESUME, 'Alex Morgan · Sample.txt'), SAMPLE_JOB, true)
  }
  async function recheck(draft) {
    const controller = new AbortController()
    request.current = controller
    const source = textFile(draft, report.filename.replace(/\.[^.]+$/, '') + '.txt')
    const problem = validateFile(source)
    if (problem) throw new Error(problem)
    const result = await requestReview(source, report.job, controller.signal)
    if (controller.signal.aborted) return
    setReport({
      ...result,
      job: report.job,
      sample: report.sample,
      revision: report.revision + 1,
      previous: report.analysis,
    })
    if (!report.sample) {
      setText(result.resume_text)
      setMode('text')
    }
  }
  return (
    <Header stage={stage} sample={report?.sample} onInput={newReview}>
      <main ref={main} tabIndex={-1}>
        {stage === 'input' && (
          <InputStage
            input={{
              mode,
              setMode: (next) => {
                setMode(next)
                setError('')
              },
              file,
              text,
              setText: (next) => {
                setText(next)
                setError('')
              },
              onPick: pick,
              onRemove: () => {
                setFile(null)
                setError('')
              },
            }}
            job={job}
            onJob={setJob}
            error={error}
            onReview={() => review(mode === 'text' ? textFile(text) : file, job)}
            onSample={sample}
          />
        )}
        {stage === 'loading' && <LoadingStage onCancel={input} />}
        {stage === 'report' && (
          <Report key={report.revision} report={report} onEdit={editInputs} onRecheck={recheck} />
        )}
      </main>
    </Header>
  )
}
