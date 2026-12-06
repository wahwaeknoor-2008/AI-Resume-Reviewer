import { useRef } from 'react'
import Icon from './Icon.jsx'

export function PaperScene({motion = false}) {
  const frame = useRef(null)
  function tilt(event) {
    if (!motion || event.pointerType !== 'mouse') return
    const bounds = frame.current.getBoundingClientRect()
    frame.current.style.setProperty('--tilt-x', ((event.clientY - bounds.top) / bounds.height * -12 + 6) + 'deg')
    frame.current.style.setProperty('--tilt-y', ((event.clientX - bounds.left) / bounds.width * 16 - 8) + 'deg')
  }
  function reset() {
    frame.current.style.removeProperty('--tilt-x')
    frame.current.style.removeProperty('--tilt-y')
  }
  return <div className="art-scene" aria-hidden="true" ref={frame} onPointerMove={tilt} onPointerLeave={reset}>
    <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
    <div className="art-halo"/><div className="cross c1">+</div><div className="cross c2">+</div><div className="cross c3">+</div>
    <div className="art-anchor"><div className="paper-float"><div className="assembly">
      <div className="art-sheet back-sheet"/><div className="art-sheet mid-sheet"/><div className="art-sheet outline-sheet"/>
      <div className="art-sheet front-sheet">
        <div className="doc-top"><span className="portrait"><i/><b/></span><span className="doc-name"><i/><b/></span><em>CV</em></div>
        <div className="doc-divider"/>
        <div className="doc-item"><strong>Experience</strong><i/><i/><i/></div>
        <div className="doc-item lower"><strong>Skills</strong><div className="doc-pills"><b/><b/><b/></div></div>
        <div className="doc-scan"/>
      </div>
      <div className="art-seal"><Icon name="check" size={37}/></div>
    </div></div></div>
  </div>
}

export default function Hero({onSample, motion}) {
  return <section className="hero">
    <div className="hero-copy"><div className="eyebrow"><span className="studio-line"/>Résumé review studio</div>
      <h1>Your résumé,<br/><em>in focus.</em></h1>
      <p>See what’s working, what’s missing, and which lines to rewrite first.</p>
      <button className="sample-btn" onClick={onSample}>Explore a sample report <Icon name="northeast" size={15}/></button>
    </div>
    <PaperScene motion={motion}/>
  </section>
}
