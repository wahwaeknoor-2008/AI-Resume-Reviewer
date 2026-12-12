const BASE = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '')

export const API_URL = `${BASE}/api/review`
export const MAX_FILE_SIZE = 10 * 1024 * 1024
export const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'txt', 'md']

/** Returns an error message for an unusable file, or '' when the file is fine. */
export function validateFile(file) {
  const extension = file.name.match(/.+\.([^.]+)$/)?.[1].toLowerCase()
  if (!ALLOWED_EXTENSIONS.includes(extension)) return 'Choose a PDF, DOCX, TXT or MD file.'
  if (file.size > MAX_FILE_SIZE) return 'That file is larger than 10 MB. Choose a smaller one.'
  if (file.size === 0) return 'That file is empty. Choose another file.'
  return ''
}

export async function requestReview(file, jobDescription, signal) {
  const formData = new FormData()
  formData.append('resume_file', file)
  formData.append('job_description', jobDescription.trim())

  let response
  try {
    response = await fetch(API_URL, { method: 'POST', body: formData, signal })
  } catch {
    throw new Error('Could not reach the server. Please try again in a moment.')
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('The server sent an unexpected response. Please try again in a moment.')
  }

  if (!response.ok) {
    throw new Error(
      typeof data.detail === 'string' ? data.detail : 'We couldn’t read your résumé. Try again.',
    )
  }
  if (!data.analysis) throw new Error('The analysis came back incomplete. Try again.')
  return data
}
