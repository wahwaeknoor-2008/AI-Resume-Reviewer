import { useState } from 'react'
import Icon from '../Icon.jsx'
import ScoreRing from './ScoreRing.jsx'
import PieChart from './PieChart.jsx'
import FixList from './FixList.jsx'
import KeywordsTab from './KeywordsTab.jsx'
import BulletsTab from './BulletsTab.jsx'
import ChecklistTab from './ChecklistTab.jsx'
import { buildSummary } from '../../lib/report.js'

function ScoreCard({ data }) {
  const bars = [
    { label: 'Keyword match', value: data.keyword_score, weight: '45% of overall' },
    { label: 'Impact', value: data.impact_score, weight: '30% of overall' },
    { label: 'Structure', value: data.structure_score, weight: '25% of overall' },
  ]
  const gain = Math.max(0, data.potential_score - data.overall_score)

  return (
    <section className="card score-card" aria-labelledby="score-title">
      <div className="score-top">
        <ScoreRing score={data.overall_score} tone={data.verdict.tone} />
        <div className="verdict">
          <span className={`pill pill-tone-${data.verdict.tone}`}>{data.verdict.label}</span>
          <h2 id="score-title">{data.verdict.summary}</h2>
        </div>
      </div>

      <ul className="bars">
        {bars.map((bar, index) => (
          <li key={bar.label}>
            <div className="bar-label"><strong>{bar.label}</strong><span>{bar.value}<small>/100</small></span></div>
            <div className="track"><i style={{ width: `${bar.value}%`, '--i': index }} /></div>
            <small>{bar.weight}</small>
          </li>
        ))}
      </ul>

      {gain > 0 && (
        <div className="potential">
          <p>Up to <b>{data.potential_score}</b> if you fix what is true for you</p>
          <div className="potential-track">
            <i className="now" style={{ width: `${data.overall_score}%` }} />
            <i className="more" style={{ left: `${data.overall_score}%`, width: `${gain}%` }} />
          </div>
        </div>
      )}
    </section>
  )
}

function OutlookCard({ outlook, disclaimer }) {
  return (
    <section className="card outlook-card" aria-labelledby="outlook-title">
      <h2 id="outlook-title">Shortlist outlook</h2>
      <p className="muted">How this resume is likely to fare in a first screen for this job.</p>
      <PieChart
        centerValue={`${outlook.shortlist}%`}
        centerLabel="likely"
        ariaLabel={`Shortlist outlook: ${outlook.shortlist}% likely, ${outlook.borderline}% borderline, ${outlook.screened_out}% unlikely`}
        slices={[
          { label: 'Likely shortlisted', value: outlook.shortlist, color: 'var(--chart-good)', note: 'Strong enough to pass a first screen' },
          { label: 'Borderline', value: outlook.borderline, color: 'var(--chart-warn)', note: 'Could go either way' },
          { label: 'Likely screened out', value: outlook.screened_out, color: 'var(--chart-bad)', note: 'Gaps a screener would notice' },
        ]}
      />
      <p className="fine-print">{disclaimer}</p>
    </section>
  )
}

export default function Report({ data, filename, onNew, onEdit, initialTab = 'fixes' }) {
  const [tab, setTab] = useState(initialTab)
  const [copied, setCopied] = useState(false)
  const [printing, setPrinting] = useState(false)

  const actions = data.actions || []
  const missingCount = data.keyword_coverage?.missing ?? 0

  const tabs = [
    { id: 'fixes', label: 'Fix list', count: actions.length },
    { id: 'keywords', label: 'Keywords', count: missingCount },
    { id: 'bullets', label: 'Bullets', count: (data.bullet_fixes || []).length },
    { id: 'checklist', label: 'Checklist' },
  ]

  const panels = {
    fixes: <FixList actions={actions} />,
    keywords: <KeywordsTab details={data.keyword_details || []} coverage={data.keyword_coverage} />,
    bullets: <BulletsTab fixes={data.bullet_fixes || []} />,
    checklist: <ChecklistTab checks={data.checks || []} sections={data.sections || []} stats={data.stats} />,
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(buildSummary(data, filename))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  function printReport() {
    setPrinting(true) // renders every tab so the printout is complete
    window.setTimeout(() => {
      window.print()
      setPrinting(false)
    }, 80)
  }

  function onKeyDown(event) {
    const index = tabs.findIndex((t) => t.id === tab)
    if (event.key === 'ArrowRight') setTab(tabs[(index + 1) % tabs.length].id)
    if (event.key === 'ArrowLeft') setTab(tabs[(index - 1 + tabs.length) % tabs.length].id)
  }

  return (
    <section className="container report">
      <div className="report-head">
        <div>
          <h1>Your resume review</h1>
          <p className="muted">Results for <strong>{filename}</strong></p>
        </div>
        <div className="report-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}>
            <Icon name="edit" size={16} /> Edit inputs
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={copySummary}>
            <Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Copied' : 'Copy summary'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={printReport}>
            <Icon name="print" size={16} /> Save as PDF
          </button>
        </div>
      </div>

      <div className="summary-grid">
        <ScoreCard data={data} />
        <OutlookCard outlook={data.outlook} disclaimer={data.disclaimer} />
      </div>

      {data.strengths?.length > 0 && (
        <section className="card strengths" aria-labelledby="strengths-title">
          <h2 id="strengths-title">What is already working</h2>
          <ul>
            {data.strengths.map((item) => (
              <li key={item}><Icon name="check" size={18} /> {item}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="tabs" role="tablist" aria-label="Report sections" onKeyDown={onKeyDown}>
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            className="tab"
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.count !== undefined && <span className="tab-count">{item.count}</span>}
          </button>
        ))}
      </div>

      {tabs.map((item) => (
        <div
          key={item.id === tab ? `${item.id}-active` : item.id}
          className={`tab-panel ${printing ? 'is-printing' : ''}`}
          role="tabpanel"
          id={`panel-${item.id}`}
          aria-labelledby={`tab-${item.id}`}
          hidden={!printing && tab !== item.id}
        >
          <h2 className="print-title">{item.label}</h2>
          {(printing || tab === item.id) && panels[item.id]}
        </div>
      ))}
    </section>
  )
}
