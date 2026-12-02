import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import gsap from 'gsap'
import { useStore, type CamMode } from '../state/store'
import { actorRefs } from './DJCharacters'
import { BOOTH, CABIN, DECK_TOP, HALF_LENGTH, HOLD, UPPER } from './boat/layout'

type Shot = { pos: THREE.Vector3; target: THREE.Vector3 }
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/**
 * En portrait (téléphone), une salle de 10 m ne tient pas en largeur : on cadre la scène
 * et le public plutôt que la salle entière.
 */
const PORTRAIT: Partial<Record<CamMode, Shot>> = {
  main: { pos: v(CABIN.x0 + 4.6, DECK_TOP + 2.2, 7.0), target: v(CABIN.x0 + 2.6, DECK_TOP + 0.9, -0.3) },
  contre: { pos: v(HOLD.x0 + 4.4, 0.55, 6.2), target: v(HOLD.x0 + 2.6, HOLD.floor + 1.1, -0.5) },
}

const PRESETS: Partial<Record<CamMode, Shot>> = {
  overview: { pos: v(22, 10.5, 22), target: v(0, 2.8, 0) },
  close: { pos: v(12, 6, 9.5), target: v(1.5, 3.2, 0) },
  top: { pos: v(0.5, 38, 8), target: v(0, 1, 0) },
  rooftop: { pos: v(BOOTH.x + 3.2, UPPER.top + 3.4, 7.4), target: v(0.2, UPPER.top + 0.8, 0) },
  // on regarde dans les salles par le côté tribord, dont le mur s'ouvre
  main: { pos: v((CABIN.x0 + CABIN.x1) / 2 + 3.4, DECK_TOP + 2.7, 9.6), target: v((CABIN.x0 + CABIN.x1) / 2 - 1.0, DECK_TOP + 0.85, -0.3) },
  contre: { pos: v((HOLD.x0 + HOLD.x1) / 2 - 1.3, 0.6, 8.1), target: v((HOLD.x0 + HOLD.x1) / 2 - 1.5, HOLD.floor + 1.05, -0.5) },
  final: { pos: v(-24, 11, 24), target: v(0, 3.4, 0) },
  // le flamant remorqué, derrière la poupe
  flamant: { pos: v(-HALF_LENGTH - 3.5, 3.2, 6.5), target: v(-HALF_LENGTH - 8.5, 0.9, 0) },
}

/**
 * Caméra :
 * - vues prédéfinies (globale / proche / dessus / cabine DJ / finale),
 * - caméra libre (orbite + pan + ZQSD/WASD),
 * - suivi d'un personnage (cible mobile, la caméra l'accompagne),
 * - séquence cinématique d'intro.
 * Toutes les transitions sont pilotées par GSAP (progression easée),
 * l'interpolation vers une cible éventuellement mobile se fait à chaque frame.
 */
export function CameraController() {
  const controls = useRef<OrbitImpl>(null!)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const camMode = useStore((s) => s.camMode)
  const phase = useStore((s) => s.phase)
  const reduced = useStore((s) => s.reducedMotion)
  const trans = useRef({ p: 1, fromPos: new THREE.Vector3(), fromTarget: new THREE.Vector3(), active: false })
  const intro = useRef({ angle: 1.9, radius: 55, height: 30, look: 0, active: false })
  const lastFocus = useRef(new THREE.Vector3())
  const keys = useRef<Record<string, boolean>>({})
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() }), [])
  const portrait = size.width < size.height

  /** Destination (éventuellement dynamique) pour le mode courant. */
  const dest = (mode: CamMode, out: Shot) => {
    if (mode === 'focus') {
      const id = useStore.getState().selected
      const a = id ? actorRefs[id] : undefined
      if (!a) return false
      a.obj.getWorldPosition(out.target)
      out.target.y += a.height * 0.55
      // caméra côté extérieur : à l'opposé de l'axe du bateau (jamais dans un mur),
      // mélangé avec la direction du regard du personnage
      const face = tmp.c.set(0, 0, 1).applyQuaternion(a.obj.getWorldQuaternion(new THREE.Quaternion()))
      face.y = 0
      face.normalize()
      const out2 = tmp.a.set(out.target.x * 0.25, 0, out.target.z)
      if (Math.abs(out.target.z) < 0.6) out2.set(1, 0, 0.9)
      out2.normalize()
      const fwd = face.multiplyScalar(0.35).add(out2).normalize()
      const dist = portrait ? 5.2 : 3.6
      out.pos.copy(out.target).addScaledVector(fwd, dist)
      out.pos.y += 0.9
      out.pos.addScaledVector(tmp.b.set(-fwd.z, 0, fwd.x), 1.0)
      // en portrait la fiche occupe le bas de l'écran : on remonte le perso dans le cadre
      if (portrait) {
        out.target.y -= 1.3
        out.pos.y -= 0.4
      }
      return true
    }
    const p = PRESETS[mode]
    if (!p) return false
    const pp = portrait ? (PORTRAIT[mode] ?? p) : p
    out.pos.copy(pp.pos)
    out.target.copy(pp.target)
    if (portrait && mode !== 'top') out.pos.sub(out.target).multiplyScalar(1.45).add(out.target)
    if (portrait && mode === 'top') out.pos.y *= 1.4
    return true
  }

  // déclenche une transition GSAP à chaque changement de mode
  useEffect(() => {
    if (camMode === 'intro' || camMode === 'free') {
      trans.current.active = false
      return
    }
    const t = trans.current
    t.fromPos.copy(camera.position)
    t.fromTarget.copy(controls.current.target)
    t.p = 0
    t.active = true
    if (camMode === 'focus') lastFocus.current.set(NaN, NaN, NaN)
    const tw = gsap.to(t, {
      p: 1,
      duration: reduced ? 0.01 : camMode === 'final' ? 2.6 : 1.7,
      ease: 'power3.inOut',
    })
    return () => {
      tw.kill()
    }
  }, [camMode, camera, reduced])

  // séquence d'intro : la caméra plonge en spirale vers le bateau
  useEffect(() => {
    if (phase !== 'intro') return
    const I = intro.current
    I.active = true
    if (reduced) {
      Object.assign(I, { angle: 0.8, radius: 24, height: 8.5, look: 1 })
      return
    }
    const tl = gsap.timeline()
    tl.fromTo(
      I,
      { angle: 2.6, radius: 62, height: 34, look: 0 },
      { angle: 0.8, radius: 24, height: 8.5, look: 1, duration: 6.5, ease: 'power2.inOut' },
    )
    tl.to(I, { angle: 0.55, duration: 30, ease: 'none' })
    return () => {
      tl.kill()
    }
  }, [phase, reduced])

  // clavier pour la caméra libre
  useEffect(() => {
    const down = (e: KeyboardEvent) => (keys.current[e.key.toLowerCase()] = true)
    const up = (e: KeyboardEvent) => (keys.current[e.key.toLowerCase()] = false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  const shot = useMemo<Shot>(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3() }), [])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    const st = useStore.getState()
    const mode = st.camMode

    if (mode === 'intro') {
      const I = intro.current
      camera.position.set(Math.cos(I.angle) * I.radius, I.height, Math.sin(I.angle) * I.radius)
      c.target.set(0, THREE.MathUtils.lerp(9, 2.8, I.look), 0)
      camera.lookAt(c.target)
      c.enabled = false
      return
    }
    c.enabled = st.phase === 'explore' || st.phase === 'final'

    const t = trans.current
    if (t.active && dest(mode, shot)) {
      const e = t.p
      if (e < 1) {
        camera.position.lerpVectors(t.fromPos, shot.pos, e)
        // petit arc vertical pendant la transition (mouvement plus « cinéma »)
        camera.position.y += Math.sin(e * Math.PI) * 1.2
        c.target.lerpVectors(t.fromTarget, shot.target, e)
      } else if (mode !== 'focus') {
        // fin de transition : on pose exactement le plan final (même si la frame a sauté la fin du tween)
        camera.position.copy(shot.pos)
        c.target.copy(shot.target)
        t.active = false
      } else {
        // suivi : la caméra se déplace avec le personnage, l'orbite reste libre
        if (Number.isNaN(lastFocus.current.x)) {
          // fin de transition : on pose d'abord la caméra sur son plan (la transition a pu
          // se terminer avant d'être appliquée : mouvement réduit, machine lente)
          camera.position.copy(shot.pos)
          c.target.copy(shot.target)
          lastFocus.current.copy(shot.target)
        }
        tmp.a.copy(shot.target).sub(lastFocus.current)
        camera.position.add(tmp.a)
        c.target.add(tmp.a)
        lastFocus.current.copy(shot.target)
      }
    }

    // caméra libre : déplacement ZQSD / WASD / flèches
    if (mode === 'free') {
      const k = keys.current
      const f = (k['w'] || k['z'] || k['arrowup'] ? 1 : 0) - (k['s'] || k['arrowdown'] ? 1 : 0)
      const r = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['q'] || k['arrowleft'] ? 1 : 0)
      if (f || r) {
        camera.getWorldDirection(tmp.a)
        tmp.a.y = 0
        tmp.a.normalize()
        tmp.b.set(-tmp.a.z, 0, tmp.a.x)
        const m = tmp.c
          .copy(tmp.a)
          .multiplyScalar(f)
          .addScaledVector(tmp.b, r)
          .multiplyScalar(dt * 9)
        camera.position.add(m)
        c.target.add(m)
      }
    }

    c.autoRotate = !reduced && (mode === 'overview' || mode === 'final') && !t.active
    c.autoRotateSpeed = mode === 'final' ? 0.6 : 0.35
    c.enablePan = mode === 'free'
    c.maxPolarAngle = mode === 'free' ? Math.PI * 0.62 : Math.PI * 0.47
    c.minDistance = mode === 'focus' ? 1.6 : mode === 'free' ? 1 : 4
    c.maxDistance = mode === 'free' ? 70 : 46
    // la caméra ne passe jamais sous l'eau
    if (camera.position.y < 0.6) camera.position.y = 0.6
    c.update()
  })

  return <OrbitControls ref={controls as any} makeDefault enableDamping dampingFactor={0.08} rotateSpeed={0.6} zoomSpeed={0.8} />
}
