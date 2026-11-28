import { useCountUp } from '../../hooks/useCountUp.js'

export default function ScoreRing({ score, tone = 'accent', size = 176 }) {
  const shown = useCountUp(score, 1200, 200)
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const length = (Math.max(0, Math.min(100, score)) / 100) * circumference

  return (
    <div className={`ring tone-${tone}`} style={{ width: size, height: size }} role="img" aria-label={`Overall score ${score} out of 100`}>
      <svg viewBox="0 0 140 140">
        <circle className="ring-track" cx="70" cy="70" r={radius} />
        <circle
          className="ring-fill"
          cx="70"
          cy="70"
          r={radius}
          transform="rotate(-90 70 70)"
          style={{ '--c': circumference, '--len': length }}
          strokeDasharray={`${length} ${circumference - length}`}
        />
      </svg>
      <div className="ring-center">
        <strong>{shown}</strong>
        <span>out of 100</span>
      </div>
    </div>
  )
}
