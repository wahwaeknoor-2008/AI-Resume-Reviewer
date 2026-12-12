import Icon from './Icon.jsx'
import proof from '../assets/proof.webp'

export default function Hero({ onSample }) {
  return (
    <section className="intro">
      <h1>
        Résumé review,
        <br />
        <em>line by line.</em>
      </h1>
      <p>
        Find weak bullet points, check your structure, and see how your résumé matches a job description.
      </p>
      <button className="sample-link" onClick={onSample}>
        <Icon name="example" size={19} />
        <span>View sample report</span>
        <Icon name="northeast" size={17} />
      </button>
      <img className="illustration" src={proof} alt="" width="1140" height="616" />
    </section>
  )
}
