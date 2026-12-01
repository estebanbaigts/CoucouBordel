import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { SITE } from '../config/site'
import { useStore } from '../state/store'
import { Logo } from './Logo'

/** FINAL : vue globale de nuit, logo, signature, réseaux. */
export function Final() {
  const root = useRef<HTMLDivElement>(null!)
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.8 })
      tl.from('.logo-ch', { yPercent: 140, rotate: () => gsap.utils.random(-30, 30), stagger: 0.04, duration: 0.8, ease: 'back.out(2.5)' })
      tl.from('.logo-script', { scale: 0, rotate: -25, duration: 0.6, ease: 'back.out(3)' }, '-=0.3')
      tl.from('.final-sig span', { yPercent: 100, opacity: 0, stagger: 0.12, duration: 0.6, ease: 'power3.out' }, '-=0.2')
      tl.from('.final-links > *', { y: 20, opacity: 0, stagger: 0.06, duration: 0.4 }, '-=0.2')
      gsap.to('.logo-ch', {
        y: -8,
        duration: 0.45,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        stagger: { each: 0.07, from: 'start' },
        delay: 3.2,
      })
    }, root)
    return () => ctx.revert()
  }, [])
  const back = () => {
    const st = useStore.getState()
    st.setPhase('explore')
    st.setCamMode('overview')
  }
  const [a, b] = SITE.signature.split(', ')
  return (
    <div className="final" ref={root}>
      <Logo size="xl" split script="à bientôt" />
      <p className="final-sig">
        <span>{a},</span> <span>{b}</span>
      </p>
      <div className="final-links">
        {SITE.socials.map((s) =>
          s.url ? (
            <a key={s.label} href={s.url} target="_blank" rel="noreferrer">
              {s.label} ↗
            </a>
          ) : (
            <span key={s.label} className="disabled" title="Lien à configurer dans src/config/site.ts">
              {s.label}
            </span>
          ),
        )}
        <button className="btn-pop" onClick={back}>
          Remonter à bord
        </button>
      </div>
    </div>
  )
}
