import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { enter } from './anim'
import { STAGES, stageById, ROOFTOP_GUEST, type StageId } from '../config/stages'
import { CREW } from '../config/crew'
import { useStore, type CamMode } from '../state/store'

/** Vue caméra pour entrer dans chaque lieu. */
const ENTER: Record<StageId, CamMode> = { rooftop: 'rooftop', main: 'main', contre: 'contre', flamant: 'flamant' }

/** Qui joue en ce moment sur une scène. */
export function currentArtist(stage: StageId): string {
  const st = useStore.getState()
  if (stage === 'rooftop') {
    const crew = CREW.find((c) => c.id === st.rooftopDJ)
    return crew?.name ?? stageById('rooftop').acts.find((a) => a.id === st.rooftopDJ)?.name ?? ''
  }
  const s = stageById(stage)
  if (stage === 'flamant') return s.acts.map((a) => a.name).join(' · ')
  return s.acts[st.stageAct[stage] % s.acts.length].name
}

/** Choix de qui mixe au rooftop : l'invité ou un membre du crew (chacun son style). */
function RooftopPicker() {
  const dj = useStore((s) => s.rooftopDJ)
  const set = useStore((s) => s.setRooftopDJ)
  const guest = stageById('rooftop').acts.find((a) => a.id === ROOFTOP_GUEST)!
  const options = [
    { id: guest.id, name: guest.name, color: guest.members[0].look.accent, style: guest.style },
    ...CREW.map((c) => ({ id: c.id, name: c.name, color: c.look.main, style: c.rooftopStyle })),
  ]
  return (
    <div className="dj-picker" role="radiogroup" aria-label="Qui mixe au rooftop">
      {options.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={dj === o.id}
          className={dj === o.id ? 'on' : ''}
          style={{ ['--c' as string]: o.color }}
          onClick={() => set(o.id)}
        >
          <span className="pick-dot" />
          <span className="dj-name">{o.name}</span>
          <span className="dj-style">{o.style}</span>
        </button>
      ))}
    </div>
  )
}

/** STAGES : les lieux du bateau, qui joue où, et on peut entrer. */
export function StagesPanel() {
  const root = useRef<HTMLDivElement>(null!)
  const stageAct = useStore((s) => s.stageAct)
  // abonnement pour rafraîchir le DJ du rooftop affiché
  useStore((s) => s.rooftopDJ)
  const st = useStore.getState

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (st().reducedMotion) return
      enter(root.current, { xPercent: 105 }, { duration: 0.7, ease: 'power3.out' })
      enter('.stage-card', { y: 30, opacity: 0 }, { stagger: 0.08, duration: 0.5, ease: 'back.out(1.8)', delay: 0.2 })
    }, root)
    return () => ctx.revert()
  }, [st])

  return (
    <section className="stages" ref={root} aria-label="Stages">
      <button className="card-close" onClick={() => st().setPanel(null)} aria-label="Fermer">
        ✕
      </button>
      <h2 className="ev-title">STAGES</h2>
      {STAGES.map((s) => (
        <article key={s.id} className={`stage-card stage-${s.id}`}>
          <header>
            <h3>{s.name}</h3>
            <p className="stage-where">{s.where}</p>
          </header>
          <p className="stage-now">
            <span className="np-eq" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            {currentArtist(s.id)}
          </p>
          {s.id === 'rooftop' ? (
            <>
              <h4>Qui mixe ?</h4>
              <RooftopPicker />
            </>
          ) : s.id === 'main' ? (
            <>
              <h4>Line-up : clique pour faire monter sur scène</h4>
              <ol className="stage-lineup">
                {s.acts.map((a, i) => (
                  <li key={a.id}>
                    <button className={stageAct.main % s.acts.length === i ? 'on' : ''} onClick={() => st().setStageAct('main', i)}>
                      {a.name}
                    </button>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <ul className="stage-lineup plain">
              {s.acts.map((a) => (
                <li key={a.id}>{a.name}</li>
              ))}
            </ul>
          )}
          <button
            className="btn-pop"
            onClick={() => {
              st().setPanel(null)
              st().setCamMode(ENTER[s.id])
            }}
          >
            {s.id === 'flamant' ? 'Aller voir le flamant' : `Entrer : ${s.name}`}
          </button>
        </article>
      ))}
    </section>
  )
}
