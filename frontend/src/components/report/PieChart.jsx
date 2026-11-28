import { useState } from 'react'

/**
 * Animated pie (thick ring) chart drawn with plain SVG, so there is no chart
 * library to install. Hover a legend row to focus a slice.
 */
export default function PieChart({ slices, centerValue, centerLabel, suffix = '%', size = 188, ariaLabel }) {
  const [active, setActive] = useState(null)
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1
  const radius = 49
  const circumference = 2 * Math.PI * radius
  const visible = slices.filter((slice) => slice.value > 0).length
  const gap = visible > 1 ? 2.5 : 0

  let offset = 0
  const arcs = slices.map((slice, index) => {
    const full = (slice.value / total) * circumference
    const arc = { ...slice, index, length: Math.max(0, full - gap), offset }
    offset += full
    return arc
  })

  return (
    <div className="pie-wrap">
      <div className="pie" data-active={active === null ? undefined : active} role="img" aria-label={ariaLabel} style={{ width: size, height: size }}>
        <svg viewBox="0 0 140 140">
          <circle className="pie-track" cx="70" cy="70" r={radius} />
          <g transform="rotate(-90 70 70)">
            {arcs.map(
              (arc) =>
                arc.value > 0 && (
                  <circle
                    key={arc.label}
                    className={`pie-slice ${active === arc.index ? 'is-active' : ''}`}
                    cx="70"
                    cy="70"
                    r={radius}
                    style={{ stroke: arc.color, '--c': circumference, '--len': arc.length, '--delay': `${arc.index * 160}ms` }}
                    strokeDasharray={`${arc.length} ${circumference - arc.length}`}
                    strokeDashoffset={-arc.offset}
                    onMouseEnter={() => setActive(arc.index)}
                    onMouseLeave={() => setActive(null)}
                  />
                ),
            )}
          </g>
        </svg>
        <div className="pie-center">
          <strong>{centerValue}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>

      <ul className="pie-legend">
        {arcs.map((arc) => (
          <li
            key={arc.label}
            className={active === arc.index ? 'is-active' : ''}
            onMouseEnter={() => setActive(arc.index)}
            onMouseLeave={() => setActive(null)}
          >
            <span className="dot" style={{ background: arc.color }} />
            <div>
              <strong>{arc.label}</strong>
              <span>{arc.note}</span>
            </div>
            <b>{arc.value}{suffix}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
