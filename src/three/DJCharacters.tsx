import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { CREW, type CrewId, type CrewMember } from '../config/crew'
import { useStore } from '../state/store'
import { beat } from '../state/beat'
import { useRig, type Rig } from './characters/rig'
import { Soberland, JusteLeLove, Max, Anfybz, Galudgi } from './characters/models'
import { animateCharacter } from './characters/CharacterAnimations'
import { Hop, type Spot } from './characters/hop'
import { Static } from './Static'
import { GlbCharacter } from './characters/GlbCharacter'
import { ROOFTOP_BOOTH_SPOT } from './guests/StageActs'
import { BOOTH, CABIN, DECK_TOP, FRONT, MAST, UPPER, WHEEL } from './boat/layout'
import { PAL } from './materials'

/** Registre des personnages (pour la caméra qui les suit). */
export const actorRefs: Partial<Record<CrewId, { obj: THREE.Object3D; height: number }>> = {}

const MODELS: Record<CrewId, (p: { rig: Rig }) => JSX.Element> = {
  soberland: Soberland,
  justelelove: JusteLeLove,
  max: Max,
  anfybz: Anfybz,
  galudgi: Galudgi,
}

const PLACEMENT: Record<CrewId, Spot & { height: number }> = {
  soberland: { pos: [MAST.x, MAST.nestY + 0.02, 0], rotY: 0.5, height: 1.45 },
  justelelove: { pos: [FRONT.dance, DECK_TOP, 0], rotY: Math.PI / 2 - 0.4, height: 1.5 },
  // MÄX danse à côté de la cabine du rooftop tant qu'il n'est pas aux platines
  max: { pos: [BOOTH.x - 1.9, UPPER.top, -1.3], rotY: Math.PI / 2, height: 1.75 },
  anfybz: { pos: [0, DECK_TOP, 0], rotY: 0, height: 1.3 },
  galudgi: { pos: [WHEEL.x0 + 1.6, WHEEL.roofTop - 0.05, 0.35], rotY: 0.9, height: 1.6 },
}

/** Ronde d'ANFYBZ autour de la cabine (coordonnées bateau). */
const WANDER = new THREE.CatmullRomCurve3(
  [
    [FRONT.dance + 0.7, 1.0],
    [FRONT.dance + 0.7, -1.0],
    [CABIN.x1 + 0.5, -1.9],
    [0.0, -2.12],
    [-4.0, -2.12],
    [CABIN.x0 + 1.2, -2.12],
    [CABIN.x0 - 0.3, -1.5],
    [CABIN.x0 - 0.55, 0.0],
    [CABIN.x0 - 0.3, 1.5],
    [CABIN.x0 + 1.2, 2.12],
    [-4.0, 2.12],
    [0.0, 2.12],
    [CABIN.x1 + 0.5, 1.9],
  ].map(([x, z]) => new THREE.Vector3(x, DECK_TOP, z)),
  true,
  'centripetal',
)
const WANDER_LEN = WANDER.getLength()

function Actor({ member, index }: { member: CrewMember; index: number }) {
  const P = PLACEMENT[member.id]
  const rig = useRig(P.height)
  const outer = useRef<THREE.Group>(null!)
  const scaler = useRef<THREE.Group>(null!)
  const ring = useRef<THREE.Mesh>(null!)
  const Model = MODELS[member.id]
  const hop = useMemo(() => new Hop(1.6), [])
  const hoverId = `crew:${member.id}`
  const hovered = useStore((s) => s.hovered === hoverId)
  const selected = useStore((s) => s.selected === member.id)
  const mem = useRef({
    hover: 0,
    specialAt: -99,
    lastTick: 0,
    u: index * 0.13,
    walk: 0,
    walkPhase: 0,
    pauseUntil: 0,
    nextPause: 6,
    revealAt: -1,
    focus: 0,
  })

  useEffect(() => {
    actorRefs[member.id] = { obj: outer.current, height: P.height }
  }, [member.id, P.height])

  useFrame((state, dt) => {
    const st = useStore.getState()
    const m = mem.current
    const t = state.clock.elapsedTime
    dt = Math.min(dt, 0.05)

    // apparition « pop » échelonnée
    if (st.crewRevealed && m.revealAt < 0) m.revealAt = t + index * 0.28
    const rs = m.revealAt < 0 ? 0 : Math.max(0, Math.min(1, (t - m.revealAt) / 0.7))
    const back = rs === 0 ? 0 : 1 + 2.7 * (rs - 1) ** 3 + 1.7 * (rs - 1) ** 2
    scaler.current.scale.setScalar(Math.max(0.0001, back))

    // déclenchement de l'animation spéciale
    if (st.specialTick !== m.lastTick) {
      m.lastTick = st.specialTick
      if (st.selected === member.id) m.specialAt = t
    }
    m.hover += ((st.hovered === hoverId ? 1 : 0) - m.hover) * Math.min(1, dt * 10)
    m.focus += ((st.selected === member.id ? 1 : 0) - m.focus) * Math.min(1, dt * 3)

    // passage de relais au rooftop : saut vers les platines, ou retour à sa place
    const atBooth = st.rooftopDJ === member.id
    const home: Spot =
      member.behaviour === 'wander' ? { pos: WANDER.getPointAt(m.u).toArray() as Spot['pos'], rotY: outer.current.rotation.y } : P
    hop.retarget(atBooth ? 'booth' : 'home', atBooth ? ROOFTOP_BOOTH_SPOT : home, outer.current, t)
    const hopping = hop.apply(outer.current, t)

    // déplacement d'ANFYBZ
    if (member.behaviour === 'wander' && !atBooth && hopping < 0) {
      const paused = t < m.pauseUntil || st.selected === member.id
      if (!paused && t > m.nextPause) {
        m.pauseUntil = t + 2.8
        m.nextPause = t + 2.8 + 6 + Math.random() * 5
      }
      const target = paused ? 0 : 1
      m.walk += (target - m.walk) * Math.min(1, dt * 4)
      m.u = (m.u + (dt * 0.75 * m.walk) / WANDER_LEN) % 1
      m.walkPhase += dt * 9 * m.walk
      const p = WANDER.getPointAt(m.u)
      const tan = WANDER.getTangentAt(m.u)
      outer.current.position.copy(p)
      let yaw = Math.atan2(tan.x, tan.z)
      if (m.walk < 0.5) {
        // à l'arrêt : se tourne vers la mer
        const out = Math.atan2(0, Math.sign(p.z) || 1)
        yaw = THREE.MathUtils.lerp(out, yaw, m.walk * 2)
      }
      const cur = outer.current.rotation.y
      let d = yaw - cur
      d = Math.atan2(Math.sin(d), Math.cos(d))
      outer.current.rotation.y = cur + d * Math.min(1, dt * 6)
    }

    const behaviour = atBooth ? 'dj' : member.behaviour === 'dj' ? 'dance' : member.behaviour
    animateCharacter(rig, behaviour, {
      t: t + index * 3.1,
      bt: beat.t,
      pulse: beat.pulse,
      energy: beat.energy,
      hover: m.hover,
      special: hopping >= 0 ? hopping * 1.5 : t - m.specialAt,
      dj: st.djActive,
      pointer: state.pointer,
      walk: m.walk,
      walkPhase: m.walkPhase,
      sinceDrop: beat.t - beat.dropAt,
      focus: m.focus,
    })

    if (ring.current) {
      const on = st.selected === member.id ? 1 : m.hover * 0.6
      ring.current.visible = on > 0.02
      ring.current.scale.setScalar(0.9 + Math.sin(t * 4) * 0.06 + on * 0.1)
      ;(ring.current.material as THREE.MeshBasicMaterial).opacity = on
    }
  })

  const labelVisible = hovered || selected
  return (
    <group ref={outer} position={P.pos} rotation={[0, P.rotY, 0]} userData={{ dynamic: true }}>
      <group
        ref={scaler}
        onPointerOver={(e) => {
          e.stopPropagation()
          useStore.getState().setHovered(hoverId)
        }}
        onPointerOut={() => {
          if (useStore.getState().hovered === hoverId) useStore.getState().setHovered(null)
        }}
        onClick={(e) => {
          e.stopPropagation()
          const st = useStore.getState()
          if (st.phase !== 'explore') return
          st.setPanel('crew')
          st.select(member.id)
        }}
      >
        <Static>
          {member.model ? (
            <Suspense fallback={<Model rig={rig} />}>
              <GlbCharacter rig={rig} url={import.meta.env.BASE_URL + member.model.url} scale={member.model.scale} />
            </Suspense>
          ) : (
            <Model rig={rig} />
          )}
        </Static>
        {/* zone de clic généreuse et invisible */}
        <mesh position={[0, P.height / 2, 0]}>
          <capsuleGeometry args={[0.5, P.height - 0.6, 4, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} visible={false}>
        <ringGeometry args={[0.55, 0.68, 40]} />
        <meshBasicMaterial color={PAL.yellow} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      {labelVisible && (
        <Html position={[0, P.height + 0.45, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="name-tag" style={{ ['--c' as any]: member.look.main }}>
            {member.name}
          </div>
        </Html>
      )}
    </group>
  )
}

export function DJCharacters() {
  const crew = useMemo(() => CREW, [])
  return (
    <group>
      {crew.map((m, i) => (
        <Actor key={m.id} member={m} index={i} />
      ))}
    </group>
  )
}
