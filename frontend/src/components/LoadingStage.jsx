import Icon from './Icon.jsx'
export default function LoadingStage() {
  return <section className="loading" role="status"><div className="loading-tile"><Icon name="scan" size={44}/></div><h1>Reviewing your résumé…</h1><p>Checking your wording, evidence and structure.</p></section>
}
