import ThemeToggle from './ThemeToggle.jsx'

function LogoMark() {
  return (
    <svg className="logo" viewBox="0 0 64 64" width="32" height="32" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="var(--accent)" />
      <path d="M20 15h17l9 9v25a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3V18a3 3 0 0 1 3-3z" fill="var(--on-accent)" />
      <path d="M37 15v9h9" fill="var(--accent-soft)" />
      <path d="m24 38 5 5 11-12" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Header({ theme, onToggleTheme, children }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#top" aria-label="Resumind home">
          <LogoMark />
          <span>Resumind</span>
        </a>
        <div className="header-actions">
          {children}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  )
}
