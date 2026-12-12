export default function LoadingStage({ onCancel }) {
  return (
    <section className="loading">
      <div role="status">
        <h1>Reviewing your résumé…</h1>
        <div className="progress" />
        <p>Checking your wording and structure.</p>
      </div>
      <button className="text-btn" onClick={onCancel}>
        Cancel
      </button>
    </section>
  )
}
