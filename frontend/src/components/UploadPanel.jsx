import { useState } from 'react'
import Icon from './Icon.jsx'
import { formatSize } from '../lib/report.js'
import { ALLOWED_EXTENSIONS } from '../lib/api.js'

function UploadArt() {
  return (
    <svg
      className="upload-art"
      width="58"
      height="56"
      viewBox="0 0 58 56"
      fill="var(--surface)"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect
        x="10"
        y="9"
        width="30"
        height="39"
        rx="3"
        transform="rotate(-13 25 28)"
        fill="var(--paper)"
      />
      <g className="front-sheet" transform="rotate(7 34 28)">
        <path d="M18 9q0-3 3-3h20l10 10v31q0 3-3 3H21q-3 0-3-3z" />
        <path d="M41 6v8q0 2 2 2h8" />
        <path stroke="var(--red)" strokeWidth="2.2" d="M34 38V22m-6 6 6-6 6 6" />
      </g>
    </svg>
  )
}

export default function UploadPanel({ field, mode, setMode, file, text, setText, onPick, onRemove }) {
  const [drag, setDrag] = useState(false)
  const fileMode = mode === 'file'
  return (
    <section aria-labelledby="resume-title">
      <header className="input-head">
        <h2 id="resume-title">Your résumé</h2>
        <div className="methods" role="group" aria-label="Résumé input method">
          <button aria-pressed={fileMode} onClick={() => setMode('file')}>
            <Icon name="upload" size={15} />
            Upload file
          </button>
          <button aria-pressed={!fileMode} onClick={() => setMode('text')}>
            <Icon name="text" size={15} />
            Paste text
          </button>
        </div>
      </header>
      {fileMode ? (
        <div
          className={'dropzone' + (drag ? ' dragging' : '')}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            onPick(e.dataTransfer.files[0])
          }}
        >
          <input
            hidden
            ref={field}
            type="file"
            accept={ALLOWED_EXTENSIONS.map((ext) => '.' + ext).join(',')}
            onChange={(e) => {
              onPick(e.target.files[0])
              e.target.value = ''
            }}
          />
          {file ? (
            <div className="selected-file">
              <Icon name="file" size={30} />
              <strong role="status">{file.name}</strong>
              <small>{formatSize(file.size)}</small>
              <div>
                <button className="text-btn" onClick={() => field.current.click()}>
                  Replace
                </button>
                <button className="text-btn" onClick={onRemove}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <button className="drop-target" onClick={() => field.current.click()}>
              <UploadArt />
              <strong>
                {drag ? (
                  'Release to attach'
                ) : (
                  <>
                    Drop your résumé here or <u>browse</u>
                  </>
                )}
              </strong>
              <small>
                PDF, DOCX, TXT or MD <span>·</span> Up to 10 MB
              </small>
            </button>
          )}
        </div>
      ) : (
        <textarea
          className="resume-input"
          id="resume-text"
          ref={field}
          aria-label="Résumé text"
          required
          placeholder="Paste your résumé here, with each bullet on its own line."
          value={text}
          onChange={(e) => {
            const next = e.target.value
            e.target.setCustomValidity('')
            setText(next)
          }}
        />
      )}
    </section>
  )
}
