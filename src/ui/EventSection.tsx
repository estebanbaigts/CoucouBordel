import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { enter } from './anim'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { EVENTS } from '../config/events'
import { useStore } from '../state/store'

gsap.registerPlugin(ScrollTrigger)

/**
 * EVENTS : panneau défilant posé sur la scène (le bateau reste visible à gauche).
 * ScrollTrigger anime les affiches (parallaxe) et le line-up au défilement
 * du panneau — la navigation reste possible sans scroll (boutons, clavier).
 */
export function EventSection() {
  const root = useRef<HTMLDivElement>(null!)
  const st = useStore.getState

  useEffect(() => {
    const scroller = root.current
    const ctx = gsap.context(() => {
      enter(scroller, { xPercent: 105 }, { duration: 0.8, ease: 'power3.out' })
      gsap.from('.ev-title span', { yPercent: 120, rotate: 8, stagger: 0.04, duration: 0.6, ease: 'back.out(2)', delay: 0.3 })
      gsap.utils.toArray<HTMLElement>('.ev-card').forEach((card) => {
        const img = card.querySelector('.ev-poster img')
        if (img)
          gsap.fromTo(
            img,
            { yPercent: -6, scale: 1.12 },
            {
              yPercent: 6,
              scale: 1.12,
              ease: 'none',
              scrollTrigger: { trigger: card, scroller, start: 'top bottom', end: 'bottom top', scrub: true },
            },
          )
        gsap.from(card.querySelectorAll('.ev-line li'), {
          x: 40,
          opacity: 0,
          stagger: 0.06,
          duration: 0.5,
          ease: 'back.out(2)',
          scrollTrigger: { trigger: card.querySelector('.ev-line'), scroller, start: 'top 90%' },
        })
        gsap.from(card.querySelector('.ev-meta'), {
          y: 30,
          opacity: 0,
          duration: 0.6,
          scrollTrigger: { trigger: card, scroller, start: 'top 70%' },
        })
      })
      gsap.from('.ev-end', {
        scale: 0.6,
        opacity: 0,
        rotate: -6,
        duration: 0.6,
        ease: 'back.out(2)',
        scrollTrigger: { trigger: '.ev-end', scroller, start: 'top 95%' },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section className="events" ref={root} aria-label="Events">
      <button className="card-close" onClick={() => st().setPanel(null)} aria-label="Fermer">
        ✕
      </button>
      <h2 className="ev-title">
        {'EVENTS'.split('').map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </h2>
      {EVENTS.map((e) => (
        <article className="ev-card" key={e.id}>
          {e.poster && (
            <div className="ev-poster">
              <img src={e.poster} alt={`Affiche — ${e.name} ${e.edition ?? ''}`} loading="lazy" />
            </div>
          )}
          <div className="ev-meta">
            {e.presentedBy && <div className="ev-kicker">{e.presentedBy} présente</div>}
            <h3>
              {e.name}
              {e.edition && <em>{e.edition}</em>}
            </h3>
            <div className="ev-date">{e.date}</div>
            <div className="ev-place">
              <span>
                {e.venue}, {e.city}
              </span>
              {e.hours && <span>{e.hours}</span>}
            </div>
          </div>
          <ul className="ev-line">
            {e.lineup.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          {e.ticketing ? (
            <a className="btn-pop" href={e.ticketing} target="_blank" rel="noreferrer">
              Billetterie ↗
            </a>
          ) : (
            <span className="btn-ghost disabled" title="Lien de billetterie à configurer dans src/config/events.ts">
              Billetterie — lien à venir
            </span>
          )}
        </article>
      ))}
      <p className="ev-note">Les prochaines dates seront annoncées par le collectif.</p>
      <button
        className="ev-end btn-pop"
        onClick={() => (st().setPanel(null), st().setPhase('final'), st().setCamMode('final'), st().setTod('night'))}
      >
        Le mot de la fin ★
      </button>
    </section>
  )
}
