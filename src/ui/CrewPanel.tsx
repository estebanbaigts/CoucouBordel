import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { enter } from './anim'
import { CREW, crewById } from '../config/crew'
import { useStore } from '../state/store'

/** THE CREW : sélecteur des 5 personnages + fiche du DJ sélectionné. */
export function CrewPanel() {
  const selected = useStore((s) => s.selected)
  const rooftopDJ = useStore((s) => s.rooftopDJ)
  const list = useRef<HTMLDivElement>(null!)
  const card = useRef<HTMLDivElement>(null!)
  const st = useStore.getState

  useEffect(() => {
    const ctx = gsap.context(() => {
      enter('.crew-pick', { x: -60, opacity: 0, rotate: -8 }, { stagger: 0.06, duration: 0.6, ease: 'back.out(2)' })
    }, list)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    if (!selected || !card.current) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline()
      tl.fromTo(card.current, { x: 80, rotate: 6, opacity: 0 }, { x: 0, rotate: -1.5, opacity: 1, duration: 0.7, ease: 'back.out(1.8)' })
      tl.fromTo('.card-name .word > span', { yPercent: 110 }, { yPercent: 0, stagger: 0.03, duration: 0.5, ease: 'back.out(2)' }, '-=0.4')
      tl.fromTo(
        '.card-row',
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.07, duration: 0.4, clearProps: 'transform,opacity' },
        '-=0.3',
      )
    }, card)
    return () => ctx.revert()
  }, [selected])

  const m = selected ? crewById(selected) : null
  const idx = selected ? CREW.findIndex((c) => c.id === selected) : -1

  return (
    <>
      <div className="crew-list" ref={list} role="list" aria-label="The Crew">
        {CREW.map((c, i) => (
          <button
            key={c.id}
            role="listitem"
            className={`crew-pick ${selected === c.id ? 'on' : ''}`}
            style={{ ['--c' as any]: c.look.main, ['--a' as any]: c.look.accent }}
            onClick={() => st().select(c.id)}
            onMouseEnter={() => st().setHovered(`crew:${c.id}`)}
            onMouseLeave={() => st().setHovered(null)}
          >
            <span className="pick-dot" />
            <span className="pick-num">0{i + 1}</span>
            {c.name}
          </button>
        ))}
      </div>

      {m && (
        <aside className="crew-card" ref={card} style={{ ['--c' as any]: m.look.main, ['--a' as any]: m.look.accent }} aria-live="polite">
          <button className="card-close" onClick={() => st().select(null)} aria-label="Fermer">
            ✕
          </button>
          <div className="card-num">
            CREW 0{idx + 1}/0{CREW.length}
          </div>
          <h2 className="card-name">
            {m.name.split(' ').map((w, wi) => (
              <span className="word" key={wi}>
                {w.split('').map((ch, i) => (
                  <span key={i}>{ch}</span>
                ))}
              </span>
            ))}
          </h2>
          <p className="card-row card-role">{m.boatRole}</p>
          <div className="card-row">
            <h3>Univers musical</h3>
            {m.music.length ? (
              <ul className="tags">
                {m.music.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            ) : (
              <p className="todo">À renseigner par le collectif</p>
            )}
          </div>
          {m.bio && <p className="card-row">{m.bio}</p>}
          <div className="card-row">
            <h3>Liens</h3>
            {m.links.length ? (
              <div className="links">
                {m.links.map((l) => (
                  <a key={l.url} href={l.url} target="_blank" rel="noreferrer">
                    {l.label} ↗
                  </a>
                ))}
              </div>
            ) : (
              <p className="todo">Réseaux à configurer (src/config/crew.ts)</p>
            )}
          </div>
          <div className="card-row">
            <h3>Au rooftop</h3>
            <p className="rooftop-line">
              Set dans un style <strong>{m.rooftopStyle}</strong>
              {m.soundcloud ? (
                <>
                  {' · '}
                  <a href={m.soundcloud} target="_blank" rel="noreferrer">
                    Playlist SoundCloud ↗
                  </a>
                </>
              ) : (
                ' · playlist SoundCloud à configurer'
              )}
            </p>
            <button className="btn-ghost" onClick={() => st().setRooftopDJ(m.id)} disabled={rooftopDJ === m.id}>
              {rooftopDJ === m.id ? 'Aux platines en ce moment' : 'Faire mixer au rooftop ⇢'}
            </button>
          </div>
          <div className="card-row card-actions">
            <button className="btn-pop" onClick={() => st().special()}>
              Fais ton show !
            </button>
            <button className="btn-ghost" onClick={() => st().select(CREW[(idx + 1) % CREW.length].id)}>
              Suivant →
            </button>
          </div>
        </aside>
      )}
    </>
  )
}
