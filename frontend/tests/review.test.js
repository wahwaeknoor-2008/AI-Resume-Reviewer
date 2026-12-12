import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_FILE_SIZE, validateFile } from '../src/lib/api.js'
import { buildSummary, reviseLines, termLabel } from '../src/lib/report.js'

test('file picker and drag and drop share extension and size rules', () => {
  for (const name of ['resume.PDF', 'resume.docx', 'v3.txt', 'test.md']) {
    assert.equal(validateFile({ name, size: MAX_FILE_SIZE }), '')
  }
  for (const name of ['resume.pdf.exe', 'pdf', '.pdf', 'resume.png']) {
    assert.ok(validateFile({ name, size: 10 }))
  }
  assert.ok(validateFile({ name: 'resume.txt', size: 0 }))
  assert.ok(validateFile({ name: 'resume.txt', size: MAX_FILE_SIZE + 1 }))
})

test('revisions target the right occurrence of a duplicate bullet', () => {
  const resume = 'Experience\r\n- Built dashboards\r\n  • Built dashboards\r\n'
  const fixes = [2, 3].map((line) => ({ line, original: 'Built dashboards' }))
  const edited = reviseLines(resume, fixes, { 3: 'Built three reports' })
  assert.equal(edited, 'Experience\n- Built dashboards\n  • Built three reports\n')
})

test('invalid revisions cannot overwrite unrelated lines or include unfinished prompts', () => {
  const fix = [{ line: 1, original: 'Wrote tests' }]
  for (const bad of ['Wrote [number] tests', 'Wrote\ntests', 'Wrote\u2028tests']) {
    assert.throws(() => reviseLines('Wrote tests', fix, { 1: bad }))
  }
  assert.throws(() => reviseLines('Led projects', fix, { 1: 'Wrote 3 tests' }))
})

test('keywords preserve casing from the job description in the report and summary', () => {
  const term = { keyword: 'typescript', context: 'Experience with TypeScript', matched: false }
  assert.equal(termLabel(term), 'TypeScript')
  const summary = buildSummary(
    {
      mode: 'targeted',
      overall_score: 56,
      actions: [],
      checks: [],
      bullet_fixes: [],
      keyword_details: [term],
    },
    'CV.pdf',
  )
  assert.match(summary, /Missing job terms: TypeScript/)
})
