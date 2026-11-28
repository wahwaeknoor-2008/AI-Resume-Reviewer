import Icon from './Icon.jsx'

export default function ThemeToggle({ theme, onToggle }) {
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className="theme-switch"
      onClick={onToggle}
    >
      <span className="theme-switch-icon sun"><Icon name="sun" size={16} /></span>
      <span className="theme-switch-icon moon"><Icon name="moon" size={16} /></span>
      <span className="theme-switch-knob" />
    </button>
  )
}
