/** Plain-text version of the report, used by the "Copy summary" button. */
export function buildSummary(data, filename) {
  const lines = [
    `Resume review: ${filename}`,
    `Overall score: ${data.overall_score}/100 (${data.verdict?.label ?? ''})`,
    `Shortlist outlook: ${data.outlook.shortlist}% likely, ${data.outlook.borderline}% borderline, ${data.outlook.screened_out}% unlikely`,
    '',
    'Fix list:',
    ...(data.actions || []).map((a, i) => `${i + 1}. [${a.priority}] ${a.title}`),
  ]
  const missing = (data.keyword_details || []).filter((k) => !k.matched).map((k) => k.keyword)
  if (missing.length) lines.push('', `Missing keywords: ${missing.join(', ')}`)
  return lines.join('\n')
}

export const PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' }
export const IMPORTANCE_LABEL = { critical: 'Must-have', important: 'Important', nice: 'Nice to have' }

export function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
