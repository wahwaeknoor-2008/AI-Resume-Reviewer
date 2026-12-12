import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import PrintDetails from './PrintDetails.jsx'
import FixList from './FixList.jsx'
import BulletsTab from './BulletsTab.jsx'
import KeywordsTab from './KeywordsTab.jsx'
import ChecklistTab from './ChecklistTab.jsx'
import { buildSummary, downloadText } from '../../lib/report.js'

const TABS = [
  ['fixes', 'Fix list', 'list'],
  ['bullets', 'Rewrites', 'edit'],
  ['keywords', 'Keywords', 'key'],
  ['checklist', 'Structure', 'layers'],
]

export default function Report({ report, onEdit, onRecheck }) {
  const heading = useRef(null)
  const findings = useRef(null)
  useEffect(() => {
    if (report.revision) {
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
  }, [report.revision])
  const data = report.analysis
  const [reviewed, setReviewed] = useState(() => new Set())
  const [tab, setTab] = useState('fixes')
  const [copyStatus, setCopyStatus] = useState('')
  const [keywordView, resetKeywords] = useState(0)
  const [line, setLine] = useState(data.bullet_fixes[0]?.line)
  function selectTab(id) {
    setTab(id)
    const button = document.getElementById('tab-' + id)
    button.focus({ preventScroll: true })
    // The tab bar sticks to the screen. Scroll to its original position in the document.
    const top = findings.current.getBoundingClientRect().top
    if (top < 0 || top > window.innerHeight / 2) {
      findings.current.scrollIntoView({ block: 'start' })
    }
  }

  function showEvidence(id, sourceLine) {
    if (id === 'keywords') resetKeywords((value) => value + 1)
    if (sourceLine) setLine(sourceLine)
    selectTab(id)
  }
  useEffect(() => {
    if (!copyStatus) return
    const timer = setTimeout(() => setCopyStatus(''), 3000)
    return () => clearTimeout(timer)
  }, [copyStatus])
  const targeted = data.mode === 'targeted'
  const delta = report.previous && data.overall_score - report.previous.overall_score
  const bars = [
    ...(targeted ? [['Keyword match', data.keyword_score, data.weights.keywords]] : []),
    ['Writing impact', data.impact_score, data.weights.impact],
    ['Structure', data.structure_score, data.weights.structure],
  ]
  async function copySummary() {
    try {
      await navigator.clipboard.writeText(buildSummary(data, report.filename))
      setCopyStatus('Copied summary')
    } catch {
      downloadText(buildSummary(data, report.filename), 'review-summary.txt')
      setCopyStatus('Downloaded summary')
    }
  }
  function toggleReviewed(id) {
    setReviewed((old) => {
      const next = new Set(old)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function keyNav(e, index) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    const next = step
      ? (index + step + TABS.length) % TABS.length
      : e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? TABS.length - 1
          : -1
    if (next < 0) return
    e.preventDefault()
    selectTab(TABS[next][0])
  }
  const panels = {
    fixes: (
      <FixList
        actions={data.actions}
        reviewed={reviewed}
        onToggle={toggleReviewed}
        onTab={showEvidence}
      />
    ),
    bullets: <BulletsTab report={report} line={line} setLine={setLine} onRecheck={onRecheck} />,
    keywords: <KeywordsTab key={keywordView} data={data} onEdit={onEdit} />,
    checklist: <ChecklistTab checks={data.checks} sections={data.sections} stats={data.stats} />,
  }
  return (
    <div className="page report-page">
      <header className="report-head">
        <div>
          <h1 tabIndex={-1} ref={heading}>
            {report.sample ? 'Sample' : 'Résumé'} <em>report</em>
          </h1>
          <p>
            {report.filename} <span>·</span> {targeted ? 'Job-specific review' : 'General review'}
          </p>
        </div>
        <div className="report-tools">
          <button className="btn btn-ghost" onClick={onEdit}>
            <Icon name="edit" size={16} />
            Edit inputs
          </button>
          <button className="btn btn-ghost" onClick={copySummary}>
            <Icon name="copy" size={16} />
            <span aria-live="polite">{copyStatus || 'Copy summary'}</span>
          </button>
          <button className="btn btn-ghost" onClick={() => window.print()}>
            <Icon name="print" size={16} />
            Print / PDF
          </button>
        </div>
      </header>
      {report.previous && (
        <div className="revision-status" role="status">
          <Icon name="check" size={19} />
          <div>
            <b>Revision {report.revision} checked.</b> Editing score {report.previous.overall_score} →{' '}
            {data.overall_score} ({delta > 0 ? '+' : ''}
            {delta}). Flagged bullets {report.previous.bullet_fixes.length} → {data.bullet_fixes.length}.
          </div>
          <button
            className="text-btn"
            onClick={() => downloadText(report.resume_text, 'revised-resume.txt')}
          >
            <Icon name="download" size={16} />
            Download revised text
          </button>
        </div>
      )}
      <div className="report-overview">
        <section className="score-board">
          <h2>Editing score</h2>
          <div className="score-number">
            {data.overall_score}
            <small>/100</small>
          </div>
          <strong>{data.verdict.label}</strong>
        </section>
        <section className="breakdown">
          <h2>Score breakdown</h2>
          {bars.map(([label, val, weight]) => (
            <div className="score-row" key={label}>
              <div>
                <b>{label}</b>
                <small>{weight}% weight</small>
                <strong>
                  {val}
                  <span>/100</span>
                </strong>
              </div>
              <div className="bar">
                <i style={{ width: val + '%' }} />
              </div>
            </div>
          ))}
        </section>
        <section className="strengths">
          <h2>What works</h2>
          <ul>
            {data.strengths.map((item) => (
              <li key={item}>
                <Icon name="check" size={17} />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="score-note">
        This rule-based score guides edits. It can’t predict hiring decisions.
      </p>
      <div ref={findings} className="findings">
        <div className="report-nav" role="tablist" aria-label="Review findings">
          {TABS.map(([id, label, icon], i) => (
            <button
              key={id}
              id={'tab-' + id}
              role="tab"
              tabIndex={id === tab ? 0 : -1}
              aria-selected={id === tab}
              aria-controls={'panel-' + id}
              onClick={() => selectTab(id)}
              onKeyDown={(e) => keyNav(e, i)}
            >
              <Icon name={icon} size={17} />
              {label}
            </button>
          ))}
        </div>
        {TABS.map(([id]) => (
          <section
            role="tabpanel"
            tabIndex={0}
            id={'panel-' + id}
            aria-labelledby={'tab-' + id}
            className="report-panel"
            key={id}
            hidden={tab !== id}
          >
            {panels[id]}
          </section>
        ))}
      </div>
      <PrintDetails data={data} />
    </div>
  )
}
