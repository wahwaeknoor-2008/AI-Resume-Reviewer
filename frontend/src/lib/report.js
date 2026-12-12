export const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' }
export const IMPORTANCE_LABEL = {
  critical: 'Key requirement',
  important: 'Supporting term',
  nice: 'Nice to have',
}

export function formatSize(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

export function buildSummary(data, filename) {
  const lines = [
    'Résumé review · ' + filename,
    (data.mode === 'targeted' ? 'Role-specific' : 'General') +
      ' editing score: ' +
      data.overall_score +
      '/100',
    '',
    'Priority fixes',
    ...data.actions.map((a, i) => i + 1 + '. [' + a.priority + '] ' + a.title + '\n' + a.detail),
    '',
    'Bullet feedback',
    ...data.bullet_fixes.map(
      (f) =>
        f.section + ' · line ' + f.line + ': ' + f.original + '\n' + f.why + '\nTry: ' + f.rewrite_hint,
    ),
    '',
    'Structure checks',
    ...data.checks.map((c) => c.label + ': ' + c.detail),
  ]
  const missing = data.keyword_details.filter((k) => !k.matched).map(termLabel)
  if (missing.length) lines.push('', 'Missing job terms: ' + missing.join(', '))
  return lines.join('\n')
}

export function downloadText(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

// Match the separators recognized by Python splitlines() in the analyzer.
// eslint-disable-next-line no-control-regex
const LINE_BREAK = /\r\n|[\n\r\v\f\x1c-\x1e\u0085\u2028\u2029]/

// Keep indentation, bullet markers and every untouched line from the extracted draft.
export function reviseLines(text, fixes, drafts) {
  const lines = text.split(LINE_BREAK)
  for (const fix of fixes) {
    if (!Object.hasOwn(drafts, fix.line)) continue
    const replacement = drafts[fix.line].trim()
    if (!replacement || replacement === fix.original) continue
    if (/\[[^\]]*\]/.test(replacement))
      throw new Error(
        'Replace the bracketed prompts on line ' + fix.line + ' with details from your work.',
      )
    if (LINE_BREAK.test(replacement))
      throw new Error('Keep the rewrite for line ' + fix.line + ' on one line.')
    const line = lines[fix.line - 1]
    const at = line?.indexOf(fix.original) ?? -1
    if (at < 0) throw new Error('The source line changed. Run a fresh review before editing.')
    lines[fix.line - 1] = line.slice(0, at) + replacement + line.slice(at + fix.original.length)
  }
  return lines.join('\n')
}

// Keep the spelling of proper names and acronyms from the posting.
export function termLabel({ keyword, context }) {
  const start = context.toLowerCase().indexOf(keyword.toLowerCase())
  return start < 0 ? keyword : context.slice(start, start + keyword.length)
}
