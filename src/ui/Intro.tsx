import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useProgress } from '@react-three/drei'
import { useStore } from '../state/store'
import { Logo } from './Logo'

/**
 * INTRO cinématique :
 * 1. écran bleu électrique + logo qui rebondit lettre par lettre (chargement)
 * 2. la vague bleue se retire et révèle la mer, la caméra plonge vers le bateau
 * 3. les personnages apparaissent un par un
 * 4. bouton ENTER THE BOAT
 */
export function Intro() {
  const { progress: loaderProgress, active } = useProgress()
  const sceneReady = useStore((s) => s.sceneReady)
  const [fake, setFake] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setFake((f) => Math.min(sceneReady ? 100 : 90, f + (sceneReady ? 12 : 3))), 60)
    return () => clearInterval(id)
  }, [sceneReady])
  const progress = Math.min(fake, active ? loaderProgress : 100)
  const phase = useStore((s) => s.phase)
  const reduced = useStore((s) => s.reducedMotion)
  const root = useRef<HTMLDivElement>(null!)
  const curtain = useRef<HTMLDivElement>(null!)
  const [ready, setReady] = useState(false)
  const [showEnter, setShowEnter] = useState(false)
  const started = useRef(false)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  useEffect(() => () => void tlRef.current?.kill(), [])

  // entrée du logo
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.logo-ch', {
        yPercent: 120,
        rotate: () => gsap.utils.random(-25, 25),
        opacity: 0,
        stagger: 0.05,
        duration: reduced ? 0.01 : 0.9,
        ease: 'back.out(2.2)',
      })
      gsap.from('.intro .logo-script', { scale: 0, rotate: -20, duration: reduced ? 0.01 : 0.8, delay: 0.7, ease: 'back.out(3)' })
      gsap.from('.intro-tag', { y: 20, opacity: 0, delay: 1.0, duration: 0.6 })
    }, root)
    const t = setTimeout(() => setReady(true), reduced ? 100 : 1700)
    return () => {
      ctx.revert()
      clearTimeout(t)
    }
  }, [reduced])

  // fin du chargement → lever de rideau + caméra
  useEffect(() => {
    if (!ready || started.current) return
    if (!sceneReady || active || progress < 100) return
    started.current = true
    const st = useStore.getState()
    const tl = gsap.timeline()
    tl.to('.intro-loading', { opacity: 0, duration: 0.3 })
    tl.add(() => st.setPhase('intro'))
    tl.to(curtain.current, { yPercent: -115, duration: reduced ? 0.01 : 1.5, ease: 'power3.inOut' })
    tl.to('.intro-head', { y: 0, scale: 0.62, top: 18, duration: reduced ? 0.01 : 1.2, ease: 'power3.inOut' }, '<0.2')
    tl.add(() => st.revealCrew(), reduced ? 0 : '+=1.6')
    tl.add(() => setShowEnter(true), reduced ? 0 : '+=1.8')
    tlRef.current = tl
  }, [ready, active, progress, reduced, sceneReady])

  useEffect(() => {
    if (!showEnter) return
    gsap.fromTo('.enter-btn', { scale: 0, rotate: -12 }, { scale: 1, rotate: -3, duration: 0.8, ease: 'elastic.out(1, 0.5)' })
    gsap.fromTo('.intro-hint', { opacity: 0, y: 10 }, { opacity: 1, y: 0, delay: 0.4 })
  }, [showEnter])

  const enter = () => {
    const st = useStore.getState()
    gsap.to(root.current, {
      opacity: 0,
      duration: 0.5,
      onComplete: () => {
        st.revealCrew()
        st.setPhase('explore')
        st.setCamMode('overview')
      },
    })
  }

  return (
    <div className={`intro is-${phase}`} ref={root}>
      <div className="intro-curtain" ref={curtain}>
        <svg className="intro-wave" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden>
          <path d="M0,0 L1440,0 L1440,70 C1320,130 1200,40 1080,80 C960,120 840,40 720,85 C600,130 480,40 360,80 C240,120 120,50 0,90 Z" />
        </svg>
      </div>
      <div className="intro-head">
        <div className="intro-kicker">La Grande Fête présente</div>
        <Logo size="xl" split />
        <div className="intro-tag">un bateau · cinq personnages · zéro règle</div>
      </div>
      <div className="intro-loading" aria-live="polite">
        <div className="loader-bar">
          <span style={{ width: `${Math.round(progress)}%` }} />
        </div>
        <span>embarquement… {Math.round(progress)}%</span>
      </div>
      {showEnter && (
        <div className="intro-cta">
          <button className="enter-btn" onClick={enter} autoFocus>
            ENTER THE BOAT
          </button>
          <p className="intro-hint">glisse pour tourner · molette pour zoomer · clique sur le crew</p>
        </div>
      )}
    </div>
  )
}
