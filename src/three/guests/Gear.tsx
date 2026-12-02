import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import { Static } from '../Static'
import { Turntable, Mixer } from '../DJBooth'
import { beat } from '../../state/beat'

type G = JSX.IntrinsicElements['group']

/** Batterie : grosse caisse, caisse claire, toms, cymbales qui vibrent sur le beat. */
export function DrumKit({ color = PAL.red, ...props }: { color?: string } & G) {
  const cym = useRef<THREE.Group>(null!)
  useFrame(() => {
    cym.current.children.forEach((c, i) => (c.rotation.z = (i ? -1 : 1) * (0.15 + beat.pulse * beat.energy * 0.25)))
  })
  return (
    <Static>
      <group {...props}>
        <mesh position={[0.25, 0.32, 0]} rotation={[0, 0, Math.PI / 2]} material={toon(color)}>
          <cylinderGeometry args={[0.32, 0.32, 0.32, 24]} />
          <Ink w={0.02} />
        </mesh>
        <mesh position={[0.42, 0.32, 0]} rotation={[0, 0, Math.PI / 2]} material={toon(PAL.cream)}>
          <circleGeometry args={[0.26, 24]} />
        </mesh>
        {[
          [0.45, 0.62, -0.35, 0.16],
          [0.4, 0.75, 0.15, 0.13],
          [0.4, 0.75, -0.1, 0.13],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} material={toon(i ? color : PAL.snow)}>
            <cylinderGeometry args={[r, r, 0.14, 18]} />
            <Ink w={0.012} />
          </mesh>
        ))}
        <group ref={cym}>
          {[0.45, -0.45].map((z) => (
            <mesh key={z} position={[0.5, 1.05, z]} material={toon(PAL.yellow)} userData={{ dynamic: true }}>
              <cylinderGeometry args={[0.22, 0.22, 0.015, 20]} />
            </mesh>
          ))}
        </group>
        {[0.45, -0.45].map((z) => (
          <mesh key={z} position={[0.5, 0.52, z]} material={toon('#9aa0c8')}>
            <cylinderGeometry args={[0.015, 0.015, 1.05, 6]} />
          </mesh>
        ))}
        {/* tabouret */}
        <mesh position={[-0.25, 0.25, 0]} material={toon(PAL.ink)}>
          <cylinderGeometry args={[0.18, 0.12, 0.5, 12]} />
        </mesh>
      </group>
    </Static>
  )
}

/** Clavier sur pied. */
export function Keyboard({ color = PAL.pink, ...props }: { color?: string } & G) {
  return (
    <group {...props}>
      <mesh position={[0, 0.82, 0]} material={toon(color)}>
        <boxGeometry args={[0.32, 0.08, 1.0]} />
        <Ink w={0.015} />
      </mesh>
      <mesh position={[-0.06, 0.87, 0]} material={toon(PAL.snow)}>
        <boxGeometry args={[0.16, 0.02, 0.94]} />
      </mesh>
      {[0.35, -0.35].map((z) => (
        <mesh key={z} position={[0, 0.4, z]} rotation={[0.35, 0, 0]} material={toon(PAL.ink)}>
          <cylinderGeometry args={[0.02, 0.02, 0.85, 6]} />
        </mesh>
      ))}
    </group>
  )
}

/** Congas. */
export function Congas(props: G) {
  return (
    <group {...props}>
      {[0.2, -0.2].map((z, i) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[0, 0.38, 0]} material={toon(i ? PAL.orange : PAL.wood)}>
            <cylinderGeometry args={[0.16, 0.12, 0.76, 16]} />
            <Ink w={0.015} />
          </mesh>
          <mesh position={[0, 0.765, 0]} material={toon(PAL.cream)}>
            <cylinderGeometry args={[0.165, 0.165, 0.02, 16]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Table DJ (assez large pour un B2B). */
export function DJTable({ wide = false, color = '#1d1747', ...props }: { wide?: boolean; color?: string } & G) {
  const w = wide ? 2.0 : 1.4
  return (
    <group {...props}>
      <RoundedBox args={[0.6, 0.85, w]} radius={0.05} position={[0, 0.425, 0]} material={toon(color)}>
        <Ink w={0.02} />
      </RoundedBox>
      <mesh position={[0.31, 0.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[w - 0.1, 0.05]} />
        <meshBasicMaterial color={PAL.pink} toneMapped={false} />
      </mesh>
      <Turntable position={[0, 0.86, w / 2 - 0.35]} rotation={[0, -Math.PI / 2, 0]} />
      <Turntable position={[0, 0.86, -(w / 2 - 0.35)]} rotation={[0, -Math.PI / 2, 0]} />
      <Mixer position={[0, 0.86, 0]} rotation={[0, -Math.PI / 2, 0]} />
    </group>
  )
}

/** Pied de micro. */
export function MicStand(props: G) {
  return (
    <group {...props}>
      <mesh position={[0, 0.65, 0]} material={toon(PAL.ink)}>
        <cylinderGeometry args={[0.015, 0.015, 1.3, 6]} />
      </mesh>
      <mesh position={[0, 1.32, 0]} material={toon('#c9cbe0')}>
        <sphereGeometry args={[0.05, 10, 8]} />
      </mesh>
    </group>
  )
}

/** Barbecue boule du Champion : braises, saucisses, brochettes et fumée. */
export function Grill(props: G) {
  const smoke = useRef<THREE.Group>(null!)
  const embers = useRef<THREE.MeshBasicMaterial>(null!)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    smoke.current.children.forEach((c, i) => {
      const ph = (t * 0.25 + i / smoke.current.children.length) % 1
      c.position.set(Math.sin(ph * 5 + i) * 0.15, 1.0 + ph * 1.8, -ph * 0.6)
      c.scale.setScalar(0.1 + ph * 0.35)
    })
    embers.current.color.setRGB(1, 0.35 + Math.sin(t * 7) * 0.1 + beat.pulse * 0.2, 0.1)
  })
  return (
    <Static>
      <group {...props}>
        {/* cuve */}
        <mesh position={[0, 0.78, 0]} material={toon(PAL.ink, { side: THREE.DoubleSide })}>
          <sphereGeometry args={[0.38, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <Ink w={0.02} />
        </mesh>
        {/* pieds */}
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.22, 0.35, Math.sin(a) * 0.22]}
              rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}
              material={toon(PAL.ink)}
            >
              <cylinderGeometry args={[0.02, 0.02, 0.75, 6]} />
            </mesh>
          )
        })}
        {/* braises */}
        <mesh position={[0, 0.74, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.34, 20]} />
          <meshBasicMaterial ref={embers} toneMapped={false} />
        </mesh>
        {/* grille + saucisses + brochettes */}
        <mesh position={[0, 0.79, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon('#9aa0c8')}>
          <ringGeometry args={[0.3, 0.36, 24]} />
        </mesh>
        {[-0.15, 0, 0.15].map((z, i) => (
          <mesh key={z} position={[0.02 * i, 0.83, z]} rotation={[0, 0, Math.PI / 2]} material={toon('#c2562b')}>
            <capsuleGeometry args={[0.04, 0.3, 4, 8]} />
            <Ink w={0.01} />
          </mesh>
        ))}
        {[-0.08, 0.1].map((x) => (
          <group key={x} position={[x, 0.86, 0]} rotation={[0, 0.4, 0]}>
            {[PAL.red, PAL.yellow, '#36c46b', PAL.orange].map((c, i) => (
              <mesh key={i} position={[0, 0, -0.18 + i * 0.12]} material={toon(c)}>
                <boxGeometry args={[0.08, 0.08, 0.08]} />
              </mesh>
            ))}
          </group>
        ))}
        <group ref={smoke}>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} material={toon(i % 2 ? '#ffffff' : '#ffe7d0')} userData={{ dynamic: true }}>
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          ))}
        </group>
      </group>
    </Static>
  )
}
