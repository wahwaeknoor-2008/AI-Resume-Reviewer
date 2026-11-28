import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'resumind-theme'

function readInitial() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

function apply(theme) {
  const root = document.documentElement
  // The class briefly turns on colour transitions for the whole page.
  root.classList.add('theme-switching')
  window.setTimeout(() => root.classList.remove('theme-switching'), 500)
  root.setAttribute('data-theme', theme)
}

export function useTheme() {
  const [theme, setTheme] = useState(readInitial)

  // Follow the operating system until the person picks a mode themselves.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event) => {
      let saved = null
      try {
        saved = localStorage.getItem(STORAGE_KEY)
      } catch {
        /* storage unavailable */
      }
      if (saved) return
      const next = event.matches ? 'dark' : 'light'
      apply(next)
      setTheme(next)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    apply(next)
    setTheme(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* storage unavailable */
    }
  }, [theme])

  return { theme, toggle }
}
