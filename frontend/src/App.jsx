import { useEffect, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import InputStage from './components/InputStage.jsx'
import LoadingStage from './components/LoadingStage.jsx'
import Report from './components/report/Report.jsx'
import { useTheme } from './hooks/useTheme.js'
import { requestReview, validateFile } from './lib/api.js'
import { SAMPLE_JOB, SAMPLE_RESUME } from './lib/sample.js'

function textFile(text, name = 'My résumé.txt') {
  return new File([text], name, {type: 'text/plain;charset=utf-8'})
}

export default function App() {
  const {theme, toggle} = useTheme()
  const [motion, setMotion] = useState(() => {
    try { return localStorage.getItem('resumind-motion') !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches }
    catch { return !matchMedia('(prefers-reduced-motion: reduce)').matches }
  })
  const [stage, setStage] = useState('input')
  const [mode, setMode] = useState('file')
  const [file, setFile] = useState(null)
  const [text, setText] = useState('')
  const [job, setJob] = useState('')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const generation = useRef(0)
  const main = useRef(null)
  useEffect(() => {
    document.documentElement.dataset.motion = motion ? 'on' : 'off'
  }, [motion])
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => {
      let off = false
      try { off = localStorage.getItem('resumind-motion') === 'off' } catch {}
      setMotion(!off && !media.matches)
    }
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    if (stage !== 'input' || generation.current) main.current?.focus({preventScroll: true})
  }, [stage])
  function toggleMotion() {
    const next = !motion && !matchMedia('(prefers-reduced-motion: reduce)').matches
    setMotion(next)
    try { localStorage.setItem('resumind-motion', next ? 'on' : 'off') } catch {}
  }
  function pick(next) {
    if (!next) return
    const problem = validateFile(next)
    setError(problem)
    if (!problem) setFile(next)
  }
  async function review(source, description, sample = false) {
    const problem = validateFile(source)
    if (problem) { setError(problem); return }
    const id = ++generation.current
    setError('')
    setStage('loading')
    try {
      const result = await requestReview(source, description)
      if (generation.current !== id) return
      setReport({...result, job: description, sample, previous: null, revision: 0})
      setStage('report')
    } catch (err) {
      if (generation.current !== id) return
      setError(err.message)
      setStage('input')
    }
  }
  function input() {
    generation.current++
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
  function sample() { review(textFile(SAMPLE_RESUME, 'Alex Morgan · Sample.txt'), SAMPLE_JOB, true) }
  async function recheck(draft) {
    const id = ++generation.current
    const source = textFile(draft, report.filename.replace(/\.[^.]+$/, '') + '.txt')
    const problem = validateFile(source)
    if (problem) throw new Error(problem)
    const result = await requestReview(source, report.job)
    if (generation.current !== id) return
    setReport({...result, job: report.job, sample: report.sample, revision: report.revision + 1, previous: report.analysis})
    if (!report.sample) { setText(result.resume_text); setMode('text') }
  }
  const ready = mode === 'text' ? Boolean(text.trim()) : Boolean(file)
  return <Header theme={theme} onTheme={toggle} motion={motion} onMotion={toggleMotion} stage={stage} sample={report?.sample} onInput={newReview} onSample={sample}>
    <main ref={main} tabIndex={-1}>
      {stage === 'input' && <InputStage input={{mode, setMode: next => {setMode(next); setError('')}, file, text, setText: next => {setText(next); setError('')}, onPick:pick, onRemove:() => {setFile(null); setError('')}}}
        job={job} onJob={setJob} error={error} ready={ready} motion={motion}
        onReview={() => review(mode === 'text' ? textFile(text) : file, job)} onSample={sample}/>}
      {stage === 'loading' && <LoadingStage/>}
      {stage === 'report' && <Report key={report.revision} report={report} onEdit={editInputs} onRecheck={recheck}/>}
    </main>
  </Header>
}
