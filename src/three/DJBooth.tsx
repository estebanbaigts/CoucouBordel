import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import { toon, PAL } from './materials'
import { Ink } from './Ink'
import { Static } from './Static'
import { beat } from '../state/beat'
import { useStore } from '../state/store'
import { interactive } from './interact'
import { BOOTH } from './boat/layout'
import { FONT_DISPLAY } from './boat/Hull'
import { tubeAlong } from './boat/geometry'

/** Enceinte : caisson arrondi + membranes qui pompent sur le kick. */
export function Speaker({ size = 1, ...props }: { size?: number } & JSX.IntrinsicElements['group']) {
  const woofer = useRef<THREE.Group>(null!)
  const tweeter = useRef<THREE.Group>(null!)
  useFrame(() => {
    const k = 1 + beat.pulse * beat.energy * 0.22
    woofer.current.scale.set(k, k, 1 + beat.pulse * beat.energy * 1.5)
    tweeter.current.scale.setScalar(1 + beat.pulse * beat.energy * 0.1)
  })
  const w = size * 0.7
  return (
    <group {...props}>
      <RoundedBox args={[w, size, w * 0.85]} radius={size * 0.06} position={[0, size / 2, 0]} material={toon('#2b2f6b')}>
        <Ink w={0.025} />
      </RoundedBox>
      <group ref={woofer} position={[0, size * 0.36, w * 0.43]} userData={{ dynamic: true }}>
        <mesh material={toon(PAL.yellow)}>
          <torusGeometry args={[w * 0.3, w * 0.05, 8, 24]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.02]} material={toon(PAL.black)}>
          <coneGeometry args={[w * 0.29, w * 0.15, 24, 1, true]} />
        </mesh>
        <mesh position={[0, 0, 0.0]} material={toon(PAL.pink)}>
          <sphereGeometry args={[w * 0.07, 10, 8]} />
        </mesh>
      </group>
      <group ref={tweeter} position={[0, size * 0.78, w * 0.43]} userData={{ dynamic: true }}>
        <mesh material={toon(PAL.orange)}>
          <torusGeometry args={[w * 0.13, w * 0.035, 8, 20]} />
        </mesh>
        <mesh material={toon(PAL.black)}>
          <circleGeometry args={[w * 0.12, 20]} />
        </mesh>
      </group>
    </group>
  )
}

export function Turntable(props: JSX.IntrinsicElements['group']) {
  const platter = useRef<THREE.Group>(null!)
  const arm = useRef<THREE.Group>(null!)
  useFrame((_, dt) => {
    const on = useStore.getState().djActive
    platter.current.rotation.y -= dt * (on ? 3.5 : 0.6)
    arm.current.rotation.y = THREE.MathUtils.lerp(arm.current.rotation.y, on ? -0.45 : 0, 0.08)
  })
  return (
    <group {...props}>
      <RoundedBox args={[0.62, 0.1, 0.52]} radius={0.03} position={[0, 0.05, 0]} material={toon('#d9dcef')}>
        <Ink w={0.015} />
      </RoundedBox>
      <group ref={platter} position={[-0.04, 0.12, 0]} userData={{ dynamic: true }}>
        <mesh material={toon('#1b1b2a')}>
          <cylinderGeometry args={[0.22, 0.22, 0.025, 32]} />
        </mesh>
        <mesh position={[0, 0.014, 0]} material={toon(PAL.pink)}>
          <cylinderGeometry args={[0.07, 0.07, 0.006, 20]} />
        </mesh>
        <mesh position={[0.12, 0.014, 0]} material={toon('#3a3a55')}>
          <boxGeometry args={[0.1, 0.004, 0.01]} />
        </mesh>
      </group>
      <group ref={arm} position={[0.24, 0.14, -0.18]} userData={{ dynamic: true }}>
        <mesh material={toon(PAL.snow)}>
          <cylinderGeometry args={[0.025, 0.025, 0.06, 10]} />
        </mesh>
        <mesh position={[-0.04, 0.03, 0.13]} rotation={[Math.PI / 2, 0, 0.3]} material={toon(PAL.snow)}>
          <cylinderGeometry args={[0.01, 0.01, 0.3, 6]} />
        </mesh>
      </group>
    </group>
  )
}

export function Mixer(props: JSX.IntrinsicElements['group']) {
  const knobs = useRef<THREE.InstancedMesh>(null!)
  const fader = useRef<THREE.Mesh>(null!)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    let i = 0
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 3; c++) {
        m.makeTranslation(-0.08 + c * 0.08, 0.11, -0.16 + r * 0.075)
        knobs.current.setMatrixAt(i, m)
        knobs.current.setColorAt(i++, new THREE.Color([PAL.yellow, PAL.pink, '#6fd0ff'][c]))
      }
  }, [])
  useFrame((s) => {
    const on = useStore.getState().djActive
    fader.current.position.x = on ? Math.sin(s.clock.elapsedTime * 2.2) * 0.07 : 0
  })
  return (
    <group {...props}>
      <RoundedBox args={[0.34, 0.12, 0.52]} radius={0.03} position={[0, 0.06, 0]} material={toon('#2b2f6b')}>
        <Ink w={0.015} />
      </RoundedBox>
      <instancedMesh ref={knobs} args={[undefined, undefined, 12]}>
        <cylinderGeometry args={[0.022, 0.022, 0.04, 10]} />
        <meshToonMaterial />
      </instancedMesh>
      <mesh ref={fader} position={[0, 0.13, 0.17]} material={toon(PAL.orange)} userData={{ dynamic: true }}>
        <boxGeometry args={[0.04, 0.03, 0.06]} />
      </mesh>
    </group>
  )
}

/** Cabine DJ : 2 platines, table de mixage, enceintes, câbles, lyres lumineuses. */
export function DJBooth() {
  const beams = useRef<THREE.Group>(null!)
  const ledMat = useMemo(() => new THREE.MeshBasicMaterial({ color: PAL.pink, toneMapped: false }), [])
  const cables = useMemo(
    () => [
      tubeAlong(
        [
          new THREE.Vector3(0.15, 1.08, 0.2),
          new THREE.Vector3(-0.2, 0.9, 0.4),
          new THREE.Vector3(-0.15, 0.25, 1.05),
          new THREE.Vector3(0.0, 0.05, 1.4),
        ],
        0.018,
      ),
      tubeAlong([new THREE.Vector3(0.15, 1.08, -0.2), new THREE.Vector3(-0.25, 0.7, -0.5), new THREE.Vector3(-0.1, 0.05, -1.4)], 0.018),
      tubeAlong(
        [
          new THREE.Vector3(-0.1, 1.0, 0),
          new THREE.Vector3(-0.4, 0.3, 0.1),
          new THREE.Vector3(-0.9, 0.02, 0.3),
          new THREE.Vector3(-1.5, 0.02, 0.0),
        ],
        0.02,
      ),
    ],
    [],
  )
  const c = useMemo(() => new THREE.Color(), [])
  useFrame((s) => {
    const on = useStore.getState().djActive
    const t = s.clock.elapsedTime
    ledMat.color.copy(c.setHSL((((on ? beat.t * 0.25 : t * 0.05) % 1) + 1) % 1, 0.95, 0.6)).multiplyScalar(0.8 + beat.pulse * beat.energy)
    beams.current.visible = on
    beams.current.children.forEach((b, i) => {
      b.rotation.z = -0.9 + Math.sin(t * 1.6 + i * 1.7) * 0.5
      b.rotation.y = Math.sin(t * 1.1 + i) * 0.9
      const m = (b.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial
      m.opacity = 0.09 + beat.pulse * 0.14
    })
  })
  return (
    <Static>
      <group position={[BOOTH.x, BOOTH.y, 0]}>
        <group {...interactive('booth', () => useStore.getState().toggleDJ())}>
          {/* meuble de cabine */}
          <RoundedBox args={[0.7, 1.0, 1.9]} radius={0.06} position={[0, 0.5, 0]} material={toon(PAL.electric)}>
            <Ink w={0.03} />
          </RoundedBox>
          <mesh position={[0.36, 0.86, 0]} material={ledMat}>
            <boxGeometry args={[0.02, 0.08, 1.8]} />
          </mesh>
          <Text
            font={FONT_DISPLAY}
            fontSize={0.34}
            color={PAL.yellow}
            outlineWidth={0.03}
            outlineColor={PAL.ink}
            position={[0.36, 0.42, 0]}
            rotation={[0, Math.PI / 2, 0]}
            letterSpacing={-0.04}
          >
            COUCOU
          </Text>
          <RoundedBox args={[0.8, 0.06, 2.0]} radius={0.02} position={[0, 1.03, 0]} material={toon(PAL.cream)}>
            <Ink w={0.015} />
          </RoundedBox>
          <Turntable position={[0, 1.06, 0.62]} rotation={[0, -Math.PI / 2, 0]} />
          <Turntable position={[0, 1.06, -0.62]} rotation={[0, -Math.PI / 2, 0]} />
          <Mixer position={[0, 1.06, 0]} rotation={[0, -Math.PI / 2, 0]} />
          {cables.map((g, i) => (
            <mesh key={i} geometry={g} material={toon(i === 2 ? PAL.orange : PAL.ink)} />
          ))}
          {/* arche lumineuse au-dessus de la cabine */}
          <mesh position={[-0.2, 1.1, 0]} rotation={[0, Math.PI / 2, 0]} material={toon(PAL.yellow)}>
            <torusGeometry args={[1.25, 0.05, 8, 32, Math.PI]} />
            <Ink w={0.02} />
          </mesh>
        </group>
        <Speaker size={1.05} position={[0.05, 0, 1.45]} rotation={[0, Math.PI / 2, 0]} />
        <Speaker size={1.05} position={[0.05, 0, -1.45]} rotation={[0, Math.PI / 2, 0]} />
        {/* lyres + faisceaux */}
        <group ref={beams}>
          {[1.45, -1.45].map((z) => (
            <group key={z} position={[0.05, 1.15, z]} userData={{ dynamic: true }}>
              <mesh position={[0, 3.0, 0]}>
                <cylinderGeometry args={[0.03, 0.3, 6, 16, 1, true]} />
                <meshBasicMaterial
                  color={z > 0 ? PAL.pink : '#6fd0ff'}
                  transparent
                  opacity={0.25}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </Static>
  )
}
