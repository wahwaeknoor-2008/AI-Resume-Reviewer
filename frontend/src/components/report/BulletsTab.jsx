import { useState } from 'react'
import Icon from '../Icon.jsx'

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <button type="button" className="btn btn-quiet btn-sm" onClick={copy}>
      <Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export default function BulletsTab({ fixes }) {
  if (fixes.length === 0) {
    return (
      <div className="empty">
        <Icon name="check" size={28} />
        <strong>No weak bullets found</strong>
        <p>The bullets we could read open with strong verbs and include results.</p>
      </div>
    )
  }

  return (
    <ul className="bullet-list">
      {fixes.map((fix, index) => (
        <li key={fix.original} className="card bullet-card" style={{ '--i': index }}>
          <div className="bullet-before">
            <span className="label">Your bullet</span>
            <p>{fix.original}</p>
            <div className="chips">
              {fix.issues.map((issue) => (
                <span className="chip-bad" key={issue}>{issue}</span>
              ))}
            </div>
          </div>
          <div className="bullet-after">
            <span className="label">Try this shape</span>
            <p>{fix.rewrite_hint}</p>
            <small>{fix.suggestion}</small>
            <CopyButton text={fix.rewrite_hint} />
          </div>
        </li>
      ))}
    </ul>
  )
}
