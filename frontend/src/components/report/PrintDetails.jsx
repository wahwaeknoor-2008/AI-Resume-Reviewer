import { memo } from 'react'
import { termLabel } from '../../lib/report.js'

function PrintDetails({ data }) {
  return (
    <section className="print-details">
      <h2>Priority fixes</h2>
      {data.actions.map((a) => (
        <article key={a.id}>
          <h3>
            {a.title} · {a.priority} priority
          </h3>
          <p>{a.detail}</p>
          {a.keywords && <p>{a.keywords.map(termLabel).join(', ')}</p>}
          {a.examples && <p>{a.examples.join(' · ')}</p>}
        </article>
      ))}
      <h2>Bullet feedback</h2>
      {data.bullet_fixes.map((f) => (
        <article key={f.line}>
          <b>
            {f.section} · line {f.line}
          </b>
          <blockquote>{f.original}</blockquote>
          <p>{f.issues.join(' · ')}</p>
          <p>{f.why}</p>
          <p>Rewrite prompt — {f.rewrite_hint}</p>
        </article>
      ))}
      <h2>Job terms</h2>
      {data.keyword_details.length ? (
        data.keyword_details.map((k) => (
          <article key={k.keyword}>
            <b>
              {termLabel(k)} · {k.matched ? 'Covered' : 'Missing'}
            </b>
            <p>{k.context}</p>
            {k.evidence && (
              <p>
                Line {k.evidence.line} — {k.evidence.text}
              </p>
            )}
          </article>
        ))
      ) : (
        <p>No identifiable terms in this review.</p>
      )}
      <h2>Structure checks</h2>
      {data.checks.map((c) => (
        <p key={c.label}>
          <b>{c.label}</b> — {c.detail}
        </p>
      ))}
      <h2>Sections</h2>
      {data.sections.map((s) => (
        <p key={s.key}>
          <b>{s.label}</b> — {s.found ? 'Found' : s.tip}
        </p>
      ))}
    </section>
  )
}

export default memo(PrintDetails)
