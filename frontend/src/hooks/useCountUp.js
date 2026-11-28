import { useEffect, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/** Counts from 0 up to `target`. Jumps straight to the value when motion is reduced. */
export function useCountUp(target, duration = 1100, delay = 0) {
  const reduce = prefersReducedMotion()
  const [value, setValue] = useState(reduce ? target : 0)

  useEffect(() => {
    if (reduce) {
      setValue(target)
      return undefined
    }
    let frame = 0
    let start
    const timer = window.setTimeout(() => {
      const tick = (now) => {
        if (start === undefined) start = now
        const progress = Math.min(1, (now - start) / duration)
        setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, delay)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [target, duration, delay, reduce])

  return value
}
