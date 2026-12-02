import { useMemo } from 'react'
import * as THREE from 'three'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import type { Rig } from './rig'
import { markDynamic } from '../merge'

/** Œil cartoon : globe blanc + pupille qui suit le curseur + reflet. */
export function Eye({
  rig,
  r = 0.08,
  position,
  lid,
  pupilColor = PAL.black,
}: {
  rig: Rig
  r?: number
  position: [number, number, number]
  lid?: string
  pupilColor?: string
}) {
  return (
    <group position={position}>
      <mesh material={toon('#ffffff', { painted: false })}>
        <sphereGeometry args={[r, 16, 12]} />
        <Ink w={0.012} />
      </mesh>
      <group
        ref={(o) => {
          markDynamic(o)
          if (o && !rig.pupils.includes(o)) rig.pupils.push(o)
        }}
        position={[0, 0, r * 0.78]}
      >
        <mesh material={toon(pupilColor, { painted: false })} scale={[1, 1.15, 0.6]}>
          <sphereGeometry args={[r * 0.45, 12, 10]} />
        </mesh>
        <mesh position={[r * 0.14, r * 0.18, r * 0.25]} material={toon('#ffffff', { painted: false })}>
          <sphereGeometry args={[r * 0.13, 8, 6]} />
        </mesh>
      </group>
      {lid && (
        <mesh rotation={[-0.35, 0, 0]} material={toon(lid)}>
          <sphereGeometry args={[r * 1.08, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
        </mesh>
      )}
    </group>
  )
}

/** Membre articulé (bras / jambe) : pivot à l'épaule, capsule qui pend. */
export function Limb({
  gref,
  position,
  len,
  r,
  color,
  end,
  endColor,
  endScale = [1, 1, 1],
  children,
}: {
  gref: { current: THREE.Group | null }
  position: [number, number, number]
  len: number
  r: number
  color: string
  end?: 'mitten' | 'shoe' | 'flipper' | 'glove' | 'boot'
  endColor?: string
  endScale?: [number, number, number]
  children?: React.ReactNode
}) {
  return (
    <group ref={gref} position={position}>
      <mesh position={[0, -len / 2, 0]} material={toon(color)}>
        <capsuleGeometry args={[r, len, 4, 10]} />
        <Ink w={0.015} />
      </mesh>
      {end && (
        <group position={[0, -len - r * 0.5, end === 'shoe' || end === 'boot' || end === 'flipper' ? r * 0.6 : 0]} scale={endScale}>
          {end === 'flipper' ? (
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.6, 1, 0.35]} material={toon(endColor ?? PAL.orange)}>
              <coneGeometry args={[r * 1.6, r * 5, 3]} />
              <Ink w={0.015} />
            </mesh>
          ) : (
            <mesh scale={end === 'shoe' || end === 'boot' ? [1.15, 0.8, 1.6] : [1, 1, 1]} material={toon(endColor ?? color)}>
              <sphereGeometry args={[r * (end === 'glove' ? 1.7 : 1.35), 12, 10]} />
              <Ink w={0.015} />
            </mesh>
          )}
        </group>
      )}
      {children}
    </group>
  )
}

/** Sourire : arc de tore. */
export function Smile({
  r = 0.08,
  t = 0.018,
  color = PAL.ink,
  ...props
}: { r?: number; t?: number; color?: string } & JSX.IntrinsicElements['mesh']) {
  return (
    <mesh rotation={[0, 0, Math.PI]} material={toon(color, { painted: false })} {...props}>
      <torusGeometry args={[r, t, 6, 16, Math.PI]} />
    </mesh>
  )
}

/** Bouche ouverte (demi-disque) avec langue. */
export function OpenMouth({ r = 0.1, ...props }: { r?: number } & JSX.IntrinsicElements['group']) {
  return (
    <group {...props}>
      <mesh rotation={[0, 0, Math.PI]} material={toon('#5a0f2e', { painted: false, side: THREE.DoubleSide })}>
        <circleGeometry args={[r, 20, 0, Math.PI]} />
      </mesh>
      <mesh position={[0, -r * 0.62, 0.004]} scale={[1, 0.55, 1]} material={toon('#ff7a9a', { painted: false })}>
        <circleGeometry args={[r * 0.45, 16]} />
      </mesh>
    </group>
  )
}

export function Cheek(props: JSX.IntrinsicElements['mesh']) {
  return (
    <mesh material={toon('#ff6f9a', { painted: false })} {...props}>
      <circleGeometry args={[0.05, 14]} />
    </mesh>
  )
}

/** Géométrie de cœur extrudée (tête de JUSTE LE LOVE, antenne…). */
export function useHeartGeometry(size: number, depth: number) {
  return useMemo(() => {
    const s = new THREE.Shape()
    const k = size
    s.moveTo(0, -0.9 * k)
    s.bezierCurveTo(-0.35 * k, -0.55 * k, -1.0 * k, -0.25 * k, -1.0 * k, 0.25 * k)
    s.bezierCurveTo(-1.0 * k, 0.75 * k, -0.4 * k, 0.95 * k, 0, 0.5 * k)
    s.bezierCurveTo(0.4 * k, 0.95 * k, 1.0 * k, 0.75 * k, 1.0 * k, 0.25 * k)
    s.bezierCurveTo(1.0 * k, -0.25 * k, 0.35 * k, -0.55 * k, 0, -0.9 * k)
    const g = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: depth * 0.7,
      bevelSize: k * 0.18,
      bevelSegments: 6,
      curveSegments: 24,
    })
    g.center()
    g.computeVertexNormals()
    return g
  }, [size, depth])
}
