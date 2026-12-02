import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { toon, PAL } from '../materials'
import { beat } from '../../state/beat'
import { makeRng } from '../../audio/dj/tracks'
import { MAIN_STAGE } from '../boat/MainRoom'
import { HOLD_BOOTH } from '../boat/Hold'
import { CABIN, DECK_TOP, FRONT, GRILL, HOLD, UPPER } from '../boat/layout'
import { useRoomVisibility } from '../boat/roomOpen'

/** Un lutin : position (repère du bateau) et direction du regard. */
type Elf = { x: number; y: number; z: number; rotY: number; phase: number; red: boolean; scale: number }

/** Remplit une zone rectangulaire de lutins tournés vers une direction (avec un peu de désordre). */
function crowd(n: number, x0: number, x1: number, z0: number, z1: number, y: number, rotY: number, seed: number): Elf[] {
  const r = makeRng(seed)
  return Array.from({ length: n }, (_, i) => ({
    x: x0 + r() * (x1 - x0),
    y,
    z: z0 + r() * (z1 - z0),
    rotY: rotY + (r() - 0.5) * 0.7,
    phase: r() * Math.PI * 2,
    red: i % 2 === 0,
    scale: 0.85 + r() * 0.3,
  }))
}

const FACE_STAGE = -Math.PI / 2 // regard vers -x (la scène est à l'arrière des salles)

/**
 * Les lutins de l'affiche : le public des salles et du pont.
 * Une seule InstancedMesh par pièce du corps → quelques draw calls pour toute la foule.
 */
/** Les foules, par zone : celles des salles ne sont dessinées que salle ouverte. */
const ZONES = {
  main: () => crowd(16, MAIN_STAGE.x1 + 0.6, CABIN.x1 - 1.4, -1.3, 1.3, DECK_TOP, FACE_STAGE, 11),
  contre: () => crowd(14, HOLD_BOOTH.x + 1.1, HOLD.x1 - 0.8, -1.15, 1.15, HOLD.floor + 0.05, FACE_STAGE, 23),
  deck: () => [
    ...crowd(5, FRONT.dance - 0.9, FRONT.dance + 1.3, -1.3, 1.3, DECK_TOP, Math.PI, 37).filter((e) => Math.abs(e.z) > 0.55),
    ...crowd(3, GRILL.x - 0.2, GRILL.x + 0.6, GRILL.z - 0.9, GRILL.z - 0.5, UPPER.top, 0, 41),
  ],
}

export function Elves({ zone }: { zone: keyof typeof ZONES }) {
  const elves = useMemo<Elf[]>(() => ZONES[zone](), [zone])
  const roomRef = useRoomVisibility(zone === 'deck' ? 'main' : zone)
  const n = elves.length
  // bras : pivot à l'épaule (la capsule pend sous l'origine)
  const armGeo = useMemo(() => new THREE.CapsuleGeometry(0.035, 0.16, 3, 6).translate(0, -0.11, 0), [])
  const refs = {
    body: useRef<THREE.InstancedMesh>(null!),
    head: useRef<THREE.InstancedMesh>(null!),
    hat: useRef<THREE.InstancedMesh>(null!),
    pom: useRef<THREE.InstancedMesh>(null!),
    eye: useRef<THREE.InstancedMesh>(null!),
    arm: useRef<THREE.InstancedMesh>(null!),
  }
  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      base: new THREE.Matrix4(),
      local: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      e: new THREE.Euler(),
      v: new THREE.Vector3(),
      s: new THREE.Vector3(),
    }),
    [],
  )

  useLayoutEffect(() => {
    const green = new THREE.Color('#1f9a52')
    const red = new THREE.Color(PAL.red)
    elves.forEach((el, i) => {
      refs.body.current.setColorAt(i, el.red ? red : green)
      refs.hat.current.setColorAt(i, el.red ? green : red)
    })
    refs.body.current.instanceColor!.needsUpdate = true
    refs.hat.current.instanceColor!.needsUpdate = true
  }, [elves])

  useFrame((state) => {
    // salle fermée : rien à animer ni à dessiner
    if (zone !== 'deck' && !roomRef.current?.visible) return
    const t = state.clock.elapsedTime
    const { m, base, local, q, e, v, s } = tmp
    const hands = beat.t - beat.dropAt < 8
    const set = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = sx) => {
      local.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), s.set(sx, sy, sz))
      m.multiplyMatrices(base, local)
      mesh.setMatrixAt(i, m)
    }
    elves.forEach((el, i) => {
      const k = beat.energy
      const bounce = Math.abs(Math.sin(beat.t * Math.PI + el.phase)) * 0.12 * (0.3 + k)
      const squash = 1 - beat.pulse * k * 0.08
      const yaw = el.rotY + Math.sin(t * 0.7 + el.phase) * 0.25
      base.compose(
        v.set(el.x, el.y + bounce, el.z),
        q.setFromEuler(e.set(0, yaw, Math.sin(beat.t * Math.PI * 0.5 + el.phase) * 0.12)),
        s.setScalar(el.scale),
      )
      set(refs.body.current, i, 0, 0.22 * squash, 0, 0, 0, 1, squash)
      set(refs.head.current, i, 0, 0.55 * squash, 0)
      set(refs.hat.current, i, 0, 0.72 * squash, -0.02, -0.35, 0)
      set(refs.pom.current, i, 0, 0.86 * squash, -0.12)
      set(refs.eye.current, i * 2, -0.05, 0.57 * squash, 0.115)
      set(refs.eye.current, i * 2 + 1, 0.05, 0.57 * squash, 0.115)
      // bras : levés au drop (et de temps en temps), sinon ils balancent
      const up = hands || Math.sin(t * 0.4 + el.phase * 3) > 0.92
      const swing = Math.sin(beat.t * Math.PI + el.phase) * 0.5
      set(refs.arm.current, i * 2, -0.14, 0.3, 0, 0, up ? -2.6 : -0.35 + swing)
      set(refs.arm.current, i * 2 + 1, 0.14, 0.3, 0, 0, up ? 2.6 : 0.35 - swing)
    })
    for (const r of Object.values(refs)) r.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={zone === 'deck' ? undefined : roomRef}>
      <instancedMesh ref={refs.body} args={[undefined, undefined, n]} material={toon('#ffffff')}>
        <coneGeometry args={[0.17, 0.44, 12]} />
      </instancedMesh>
      <instancedMesh ref={refs.head} args={[undefined, undefined, n]} material={toon('#ffc9a3')}>
        <sphereGeometry args={[0.13, 14, 10]} />
      </instancedMesh>
      <instancedMesh ref={refs.hat} args={[undefined, undefined, n]} material={toon('#ffffff')}>
        <coneGeometry args={[0.12, 0.32, 10]} />
      </instancedMesh>
      <instancedMesh ref={refs.pom} args={[undefined, undefined, n]} material={toon(PAL.snow)}>
        <sphereGeometry args={[0.045, 8, 6]} />
      </instancedMesh>
      <instancedMesh ref={refs.eye} args={[undefined, undefined, n * 2]} material={toon(PAL.black, { painted: false })}>
        <sphereGeometry args={[0.022, 6, 5]} />
      </instancedMesh>
      <instancedMesh ref={refs.arm} args={[undefined, undefined, n * 2]} material={toon('#1f9a52')} geometry={armGeo} />
    </group>
  )
}
