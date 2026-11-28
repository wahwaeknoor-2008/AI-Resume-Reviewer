import { useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { formatSize } from '../lib/report.js'

export default function UploadPanel({ file, onPick, onRemove }) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    onPick(event.dataTransfer.files?.[0])
  }

  return (
    <section className="panel" aria-labelledby="upload-title">
      <header className="panel-head">
        <span className="panel-icon"><Icon name="file" /></span>
        <div>
          <h2 id="upload-title">Your resume</h2>
          <p>PDF, DOCX, TXT or MD, up to 10 MB.</p>
        </div>
      </header>

      <div
        className={`dropzone ${dragging ? 'is-dragging' : ''} ${file ? 'has-file' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          id="resume-upload"
          type="file"
          accept=".pdf,.docx,.txt,.md"
          onChange={(event) => {
            onPick(event.target.files?.[0])
            event.target.value = ''
          }}
        />

        {file ? (
          <div className="file-card">
            <span className="file-badge"><Icon name="check" size={20} /></span>
            <div className="file-meta">
              <strong>{file.name}</strong>
              <span>{formatSize(file.size)}, ready to analyse</span>
            </div>
            <label htmlFor="resume-upload" className="text-link">Replace</label>
            <button type="button" className="icon-btn" onClick={onRemove} aria-label="Remove file">
              <Icon name="x" size={18} />
            </button>
          </div>
        ) : (
          <label htmlFor="resume-upload" className="drop-label">
            <span className="drop-icon"><Icon name="upload" size={26} /></span>
            <strong>Drop your resume here</strong>
            <span>or <u>browse files</u> on your device</span>
          </label>
        )}
      </div>

      <p className="hint">
        <Icon name="shield" size={16} />
        Your resume is processed for this review and is not saved by this interface.
      </p>
    </section>
  )
}
