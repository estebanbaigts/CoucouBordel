import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import { Static } from '../Static'
import { tubeAlong } from '../boat/geometry'
import { Gift } from '../boat/Decorations'
import { interactive } from '../interact'
import { sincePoke } from '../../state/store'

const R = 22 // rayon de la boucle autour du bateau
const SPEED = 0.07 // tours par seconde (environ)

function Reindeer({ lead = false, ...props }: { lead?: boolean } & JSX.IntrinsicElements['group']) {
  const legs = useRef<THREE.Group>(null!)
  useFrame((s) => {
    const t = s.clock.elapsedTime * 7 + (lead ? 1 : 0)
    legs.current.children.forEach((l, i) => (l.rotation.z = Math.sin(t + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * 0.6))
  })
  return (
    <group {...props}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={toon('#9b5a2e')}>
        <capsuleGeometry args={[0.22, 0.6, 6, 12]} />
        <Ink w={0.025} />
      </mesh>
      <group position={[0.55, 0.32, 0]}>
        <mesh material={toon('#9b5a2e')} scale={[1.2, 1, 0.9]}>
          <sphereGeometry args={[0.2, 14, 10]} />
          <Ink w={0.02} />
        </mesh>
        {/* nez : rouge et lumineux pour le renne de tête */}
        <mesh position={[0.24, -0.03, 0]}>
          <sphereGeometry args={[lead ? 0.08 : 0.06, 10, 8]} />
          {lead ? <meshBasicMaterial color="#ff2a2a" toneMapped={false} /> : <meshToonMaterial color={PAL.black} />}
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[-0.05, 0.18, sd * 0.1]} rotation={[sd * 0.4, 0, -0.3]}>
            <mesh position={[0, 0.15, 0]} material={toon('#f0d9a8')}>
              <cylinderGeometry args={[0.02, 0.025, 0.3, 6]} />
            </mesh>
            <mesh position={[0.07, 0.24, 0]} rotation={[0, 0, -0.9]} material={toon('#f0d9a8')}>
              <cylinderGeometry args={[0.015, 0.02, 0.16, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={legs}>
        {[
          [0.3, 0.13],
          [0.3, -0.13],
          [-0.3, 0.13],
          [-0.3, -0.13],
        ].map(([x, z], i) => (
          <group key={i} position={[x, -0.15, z]} userData={{ dynamic: true }}>
            <mesh position={[0, -0.2, 0]} material={toon('#7a4422')}>
              <capsuleGeometry args={[0.04, 0.32, 3, 6]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/** Père Noël en traîneau qui tourne autour du bateau. Clic : « ho ho ho » et looping. */
export function Santa() {
  const g = useRef<THREE.Group>(null!)
  const rig = useRef<THREE.Group>(null!)
  const arm = useRef<THREE.Group>(null!)
  const sparks = useRef<THREE.InstancedMesh>(null!)
  const runner = useMemo(
    () =>
      tubeAlong(
        [
          new THREE.Vector3(-0.9, 0, 0),
          new THREE.Vector3(0.6, 0, 0),
          new THREE.Vector3(0.95, 0.15, 0),
          new THREE.Vector3(1.0, 0.45, 0),
          new THREE.Vector3(0.8, 0.55, 0),
        ],
        0.035,
        false,
        30,
        6,
      ),
    [],
  )
  const reins = useMemo(
    () =>
      tubeAlong([new THREE.Vector3(0.9, 0.9, 0), new THREE.Vector3(2.2, 0.75, 0), new THREE.Vector3(3.8, 0.85, 0)], 0.012, false, 16, 4),
    [],
  )
  const N = 40
  const trail = useMemo(() => Array.from({ length: N }, () => ({ p: new THREE.Vector3(), life: Math.random() })), [])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), w: new THREE.Vector3() }), [])

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime
    const a = t * SPEED * Math.PI * 2
    const x = Math.cos(a) * R
    const z = Math.sin(a) * R * 0.75
    const y = 11 + Math.sin(a * 2) * 2
    g.current.position.set(x, y, z)
    // cap tangent à la trajectoire, inclinaison dans le virage
    const tx = -Math.sin(a)
    const tz = Math.cos(a) * 0.75
    g.current.rotation.set(0, Math.atan2(-tz, tx), 0)
    const since = sincePoke('santa')
    const loop = since < 2.2 ? (since / 2.2) * Math.PI * 2 : 0
    rig.current.rotation.set(-0.35, 0, loop + Math.sin(a * 2) * 0.08)
    arm.current.rotation.z = 2.4 + Math.sin(t * (since < 2.2 ? 14 : 5)) * 0.35

    // traînée d'étincelles
    const { m, q, s: sc, w } = tmp
    trail.forEach((p, i) => {
      p.life += dt * 0.9
      if (p.life > 1) {
        p.life = 0
        rig.current.localToWorld(w.set(-0.9, 0.2 + Math.random() * 0.3, (Math.random() - 0.5) * 0.6))
        p.p.copy(w)
      }
      const k = (1 - p.life) * 0.09
      m.compose(p.p, q, sc.setScalar(Math.max(0.0001, k)))
      sparks.current.setMatrixAt(i, m)
    })
    sparks.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <group ref={g} scale={1.4}>
        <group ref={rig} {...interactive('santa')}>
          <Static>
            {/* traîneau */}
            <RoundedBox args={[1.5, 0.55, 0.95]} radius={0.12} position={[0, 0.5, 0]} material={toon(PAL.red)}>
              <Ink w={0.035} />
            </RoundedBox>
            <mesh position={[0, 0.78, 0]} material={toon(PAL.yellow)}>
              <boxGeometry args={[1.55, 0.06, 1.0]} />
            </mesh>
            {[0.4, -0.4].map((zz) => (
              <mesh key={zz} geometry={runner} position={[0, 0.1, zz]} material={toon(PAL.yellow)} />
            ))}
            {/* sac de cadeaux */}
            <mesh position={[-0.45, 1.05, 0]} scale={[1, 1.1, 1]} material={toon('#a0522d')}>
              <sphereGeometry args={[0.38, 14, 10]} />
              <Ink w={0.02} />
            </mesh>
            <Gift size={0.25} color={PAL.pink} ribbon={PAL.yellow} position={[-0.5, 1.35, 0.1]} rotation={[0.3, 0.4, 0]} />
            <Gift size={0.2} color="#6fd0ff" ribbon={PAL.red} position={[-0.35, 1.38, -0.15]} rotation={[-0.2, 0.9, 0.2]} />
            {/* Père Noël */}
            <group position={[0.25, 0.95, 0]}>
              <mesh material={toon(PAL.red)} scale={[1, 1.05, 1]}>
                <sphereGeometry args={[0.36, 18, 14]} />
                <Ink w={0.025} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} material={toon(PAL.black)}>
                <torusGeometry args={[0.34, 0.05, 6, 20]} />
              </mesh>
              <group position={[0.05, 0.45, 0]}>
                <mesh material={toon('#ffc9a3')}>
                  <sphereGeometry args={[0.22, 16, 12]} />
                  <Ink w={0.02} />
                </mesh>
                <mesh position={[0.12, -0.12, 0]} scale={[0.9, 1.1, 1.2]} material={toon(PAL.snow)}>
                  <sphereGeometry args={[0.2, 14, 10]} />
                  <Ink w={0.015} />
                </mesh>
                <mesh position={[0.21, 0.02, 0]} material={toon('#ff8a8a')}>
                  <sphereGeometry args={[0.05, 8, 6]} />
                </mesh>
                {[-1, 1].map((sd) => (
                  <mesh key={sd} position={[0.19, 0.08, sd * 0.08]} material={toon(PAL.black)}>
                    <sphereGeometry args={[0.025, 6, 5]} />
                  </mesh>
                ))}
                <group position={[-0.02, 0.15, 0]} rotation={[0, 0, 0.35]}>
                  <mesh position={[0, 0.17, 0]} material={toon(PAL.red)}>
                    <coneGeometry args={[0.2, 0.42, 14]} />
                    <Ink w={0.015} />
                  </mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]} material={toon(PAL.snow)}>
                    <torusGeometry args={[0.2, 0.05, 8, 18]} />
                  </mesh>
                  <mesh position={[0, 0.4, 0]} material={toon(PAL.snow)}>
                    <sphereGeometry args={[0.06, 8, 6]} />
                  </mesh>
                </group>
              </group>
              {/* bras qui salue */}
              <group ref={arm} position={[0, 0.15, 0.32]} userData={{ dynamic: true }}>
                <mesh position={[0, -0.18, 0]} material={toon(PAL.red)}>
                  <capsuleGeometry args={[0.07, 0.25, 4, 8]} />
                </mesh>
                <mesh position={[0, -0.38, 0]} material={toon(PAL.black)}>
                  <sphereGeometry args={[0.08, 8, 6]} />
                </mesh>
              </group>
            </group>
            {/* rênes + rennes (deux paires) */}
            <mesh geometry={reins} position={[0, 0, 0.25]} material={toon('#7a4422')} />
            <mesh geometry={reins} position={[0, 0, -0.25]} material={toon('#7a4422')} />
            <Reindeer position={[2.2, 0.75, 0.3]} />
            <Reindeer position={[2.2, 0.75, -0.3]} />
            <Reindeer lead position={[3.6, 0.85, 0]} />
          </Static>
        </group>
      </group>
      <instancedMesh ref={sparks} args={[undefined, undefined, N]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={PAL.yellow} toneMapped={false} />
      </instancedMesh>
    </>
  )
}
