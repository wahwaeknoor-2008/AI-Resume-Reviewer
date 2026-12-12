import { useRef } from 'react'
import { useMotion } from '../hooks/useMotion.js'
import { useTheme } from '../hooks/useTheme.js'
import Icon from './Icon.jsx'
import mark from '../assets/mark.svg'

function Guide({ guide }) {
  return (
    <dialog
      ref={guide}
      className="guide"
      aria-labelledby="guide-title"
      onClick={(event) => {
        if (event.target === guide.current) guide.current.close()
      }}
    >
      <div>
        <header>
          <h2 id="guide-title">How it works</h2>
          <button className="icon-btn" aria-label="Close guide" onClick={() => guide.current.close()}>
            <Icon name="x" />
          </button>
        </header>
        <h3>Start with your résumé</h3>
        <p>
          Upload a text-based file or paste your résumé. If your PDF is a scan, use text recognition
          first. Add a job description to compare the wording of both documents.
        </p>
        <h3>Check the findings</h3>
        <p>
          Open a fix to see what triggered it. Resumind checks for details like action verbs, numbers and
          section headings. It can’t verify your skills or predict a hiring decision.
        </p>
        <h3>Try a revision</h3>
        <p>
          In Rewrites, choose a flagged bullet and edit it. Replace any bracketed prompts with your own
          details. Recheck your edits to compare scores and download the revised text.
        </p>
        <h3>How the editing score works</h3>
        <p>
          A general review weighs writing impact at 55% and structure at 45%. When Resumind recognizes
          job terms, it weighs keyword match at 45%, impact at 30% and structure at 25%.
        </p>
        <h3>Your files</h3>
        <p>
          The server processes your file for this review and discards it. Refreshing the page clears the
          report and your edits.
        </p>
      </div>
    </dialog>
  )
}

export default function Header({ stage, sample, onInput, children }) {
  const guide = useRef(null)
  const { theme, toggle } = useTheme()
  const { motion, reduced, toggleMotion } = useMotion()
  const dark = theme === 'dark'
  return (
    <div className="shell">
      <header className="masthead">
        <div className="frame">
          <div className="brand">
            <img src={mark} width="34" height="34" alt="" />
            Resumind
          </div>
          <nav aria-label="Review">
            {stage === 'report' && (
              <button className="new-review" onClick={onInput}>
                <Icon name={sample ? 'back' : 'plus'} size={17} />
                {sample ? 'Back' : 'New review'}
              </button>
            )}
            <button
              className="guide-link"
              aria-haspopup="dialog"
              aria-label="How it works"
              onClick={() => guide.current.showModal()}
            >
              <Icon name="book" size={18} />
              <span>How it works</span>
            </button>
            <button
              className="icon-btn theme"
              aria-label={dark ? 'Use light mode' : 'Use dark mode'}
              title={dark ? 'Light mode' : 'Dark mode'}
              onClick={toggle}
            >
              <Icon name={dark ? 'sun' : 'moon'} size={20} />
            </button>
          </nav>
        </div>
      </header>
      {children}
      <footer className="colophon frame">
        <span>Resumind by Eknoor Wadhwa</span>
        <button role="switch" aria-checked={motion} disabled={reduced} onClick={toggleMotion}>
          {reduced ? 'Reduced motion' : 'Motion'} <span className="switch-track" />
        </button>
      </footer>
      <Guide guide={guide} />
    </div>
  )
}
