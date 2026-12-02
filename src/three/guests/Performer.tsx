import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { useRig } from '../characters/rig'
import { animateCharacter } from '../characters/CharacterAnimations'
import { Hop, type Spot } from '../characters/hop'
import { GuestModel, SHAPE_HEIGHT } from './GuestModel'
import { Static } from '../Static'
import { beat } from '../../state/beat'
import { useStore } from '../../state/store'
import type { Member, Role } from '../../config/stages'

type Props = {
  member: Member
  spot: Spot
  /** clé de l'emplacement : la changer déclenche un saut vers le nouvel emplacement */
  spotKey?: string
  /** rôle joué (par défaut celui de la config) */
  role?: Role
  scale?: number
  /** décalage de phase pour que les musiciens ne bougent pas tous pareil */
  phase?: number
}

/** Visible à l'écran : l'objet et tous ses parents sont visibles. */
function isShown(o: THREE.Object3D | null) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false
  return true
}

/** Un·e invité·e sur scène : mascotte + animation de son rôle + étiquette au survol. */
export function Performer({ member, spot, spotKey = 'home', role, scale = 1, phase = 0 }: Props) {
  const height = SHAPE_HEIGHT[member.shape]
  const rig = useRig(height)
  const outer = useRef<THREE.Group>(null!)
  const hop = useMemo(() => new Hop(), [])
  const hoverId = `guest:${member.name}`
  const hovered = useStore((s) => s.hovered === hoverId)
  const mem = useRef({ hover: 0 })
  const r = role ?? member.role

  useFrame((state, dt) => {
    // caché (salle fermée, artiste qui ne joue pas) : on n'anime pas
    if (!isShown(outer.current)) return
    const st = useStore.getState()
    const t = state.clock.elapsedTime
    hop.retarget(spotKey, spot, outer.current, t)
    const p = hop.apply(outer.current, t)
    mem.current.hover += ((st.hovered === hoverId ? 1 : 0) - mem.current.hover) * Math.min(1, dt * 10)
    animateCharacter(rig, r, {
      t: t + phase * 2.3,
      bt: beat.t + phase * 0.13,
      pulse: beat.pulse,
      energy: beat.energy,
      hover: mem.current.hover,
      // pendant un saut, on réutilise l'animation de vrille (bras en l'air)
      special: p >= 0 ? p * 1.5 : 99,
      dj: st.djActive,
      pointer: state.pointer,
      walk: 0,
      walkPhase: 0,
      sinceDrop: beat.t - beat.dropAt,
      focus: 0,
    })
  })

  return (
    <group ref={outer} scale={scale} userData={{ dynamic: true }}>
      <group
        onPointerOver={(e) => {
          e.stopPropagation()
          useStore.getState().setHovered(hoverId)
        }}
        onPointerOut={() => {
          if (useStore.getState().hovered === hoverId) useStore.getState().setHovered(null)
        }}
      >
        <Static key={r}>
          <GuestModel rig={rig} member={member} role={r} />
        </Static>
        <mesh position={[0, height / 2, 0]}>
          <capsuleGeometry args={[0.45, height - 0.6, 4, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
      {hovered && (
        <Html position={[0, height + 0.4, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="name-tag guest" style={{ ['--c' as string]: member.look.main }}>
            {member.name}
          </div>
        </Html>
      )}
    </group>
  )
}
