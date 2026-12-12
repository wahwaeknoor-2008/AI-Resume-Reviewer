import { useEffect, useState } from 'react'

const media = window.matchMedia('(prefers-reduced-motion: reduce)')

export function useMotion() {
  const [reduced, setReduced] = useState(media.matches)
  const [enabled, setEnabled] = useState(() => document.documentElement.dataset.motion !== 'off')
  const motion = enabled && !reduced

  useEffect(() => {
    const handleChange = (event) => setReduced(event.matches)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.motion = motion ? 'on' : 'off'
  }, [motion])

  function toggleMotion() {
    setEnabled(!enabled)
    try {
      localStorage.setItem('resumind-motion', enabled ? 'off' : 'on')
    } catch {
      // Keep the preference in memory when storage is blocked.
    }
  }

  return { motion, reduced, toggleMotion }
}
