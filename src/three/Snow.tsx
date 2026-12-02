import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { toon, PAL } from './materials'
import { Ink } from './Ink'
import { Static } from './Static'
import { halfBeamAt, sheerAt, uAt } from './boat/geometry'
import { DECK_TOP, HALF_LENGTH, UPPER } from './boat/layout'
import { makeRng } from '../audio/dj/tracks'
import { interactive } from './interact'
import { sincePoke, useStore } from '../state/store'
import { QUALITY } from '../state/quality'

/* ───────────── Flocons : tout est calculé dans le shader (rien à mettre à jour côté CPU) ───────────── */

const BOX = { x: 34, z: 26, h: 24 }

const snowVert = /* glsl */ `
uniform float uTime;
uniform float uSize;
attribute vec4 seed; // x, z, phase, vitesse
varying float vFade;
void main() {
  float fall = mod(seed.z * ${BOX.h.toFixed(1)} - uTime * seed.w, ${BOX.h.toFixed(1)});
  vec3 p = vec3(
    seed.x + sin(uTime * 0.6 + seed.z * 6.28) * 0.9,
    fall - 1.0,
    seed.y + cos(uTime * 0.45 + seed.z * 9.0) * 0.7
  );
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.6 + seed.w * 0.25) / -mv.z;
  // les flocons disparaissent doucement en haut et en bas
  vFade = smoothstep(0.0, 1.5, fall) * (1.0 - smoothstep(${(BOX.h - 3).toFixed(1)}, ${BOX.h.toFixed(1)}, fall));
}
`
const snowFrag = /* glsl */ `
varying float vFade;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.2, d) * vFade;
  gl_FragColor = vec4(vec3(1.0), a * 0.9);
}
`

/** Flocons qui tombent autour du bateau (repère du monde). */
export function Snowfall() {
  const quality = useStore((s) => s.quality)
  const reduced = useStore((s) => s.reducedMotion)
  const count = QUALITY[quality].snowflakes
  const geo = useMemo(() => {
    const r = makeRng(99)
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      seeds[i * 4] = (r() - 0.5) * BOX.x * 2
      seeds[i * 4 + 1] = (r() - 0.5) * BOX.z * 2
      seeds[i * 4 + 2] = r()
      seeds[i * 4 + 3] = 0.8 + r() * 1.2
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('seed', new THREE.BufferAttribute(seeds, 4))
    // position factice (requise par three) : la vraie position vient du shader
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, BOX.h / 2, 0), 50)
    return g
  }, [count])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSize: { value: 130 } }), [])
  useFrame((s) => {
    uniforms.uTime.value = s.clock.elapsedTime * (reduced ? 0.3 : 1)
    // taille en pixels écran : suit la densité de l'écran
    uniforms.uSize.value = 130 * s.gl.getPixelRatio()
  })
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial vertexShader={snowVert} fragmentShader={snowFrag} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  )
}

/* ───────────── Congères le long des bords du pont et du rooftop ───────────── */

function DeckSnow() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const lumps = useMemo(() => {
    const r = makeRng(7)
    const out: { p: THREE.Vector3; s: THREE.Vector3 }[] = []
    // pont principal : contre la rambarde, des deux côtés
    for (let x = -HALF_LENGTH + 0.6; x < HALF_LENGTH - 0.8; x += 0.42) {
      const u = uAt(x)
      const w = halfBeamAt(u) - 0.32
      if (w < 0.3) continue
      for (const side of [1, -1]) {
        if (r() < 0.25) continue
        const k = 0.6 + r() * 0.8
        out.push({
          p: new THREE.Vector3(x + (r() - 0.5) * 0.2, Math.max(DECK_TOP, sheerAt(u) - 0.05), side * w),
          s: new THREE.Vector3(k * 0.32, k * 0.13, k * 0.24),
        })
      }
    }
    // rooftop : le long des bords
    for (let x = UPPER.x0 + 0.3; x < UPPER.x1 - 0.2; x += 0.5) {
      for (const side of [1, -1]) {
        if (r() < 0.35) continue
        const k = 0.5 + r() * 0.6
        out.push({ p: new THREE.Vector3(x, UPPER.top, side * (UPPER.hz - 0.3)), s: new THREE.Vector3(k * 0.3, k * 0.12, k * 0.22) })
      }
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    lumps.forEach((l, i) => {
      q.setFromEuler(new THREE.Euler(0, i * 1.7, 0))
      m.compose(l.p, q, l.s)
      mesh.current.setMatrixAt(i, m)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [lumps])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, lumps.length]} material={toon(PAL.snow)} receiveShadow>
      <icosahedronGeometry args={[1, 1]} />
    </instancedMesh>
  )
}

/* ───────────── Bonhomme de neige du rooftop ───────────── */

function Snowman(props: JSX.IntrinsicElements['group']) {
  const g = useRef<THREE.Group>(null!)
  useFrame((s) => {
    const since = sincePoke('snowman')
    const wobble = since < 1.5 ? Math.sin(since * 18) * 0.25 * (1 - since / 1.5) : 0
    g.current.rotation.z = wobble + Math.sin(s.clock.elapsedTime * 1.3) * 0.02
  })
  return (
    <Static>
      <group {...props} {...interactive('snowman')}>
        <group ref={g} userData={{ dynamic: true }}>
          {[
            [0.36, 0.32],
            [0.27, 0.82],
            [0.2, 1.2],
          ].map(([r, y], i) => (
            <mesh key={i} position={[0, y, 0]} material={toon(PAL.snow)}>
              <icosahedronGeometry args={[r, 2]} />
              <Ink w={0.02} />
            </mesh>
          ))}
          {/* yeux, boutons et nez-carotte */}
          {[-0.07, 0.07].map((x) => (
            <mesh key={x} position={[x, 1.25, 0.17]} material={toon(PAL.black)}>
              <sphereGeometry args={[0.025, 6, 5]} />
            </mesh>
          ))}
          {[0.95, 0.8, 0.65].map((y) => (
            <mesh key={y} position={[0, y, 0.26]} material={toon(PAL.black)}>
              <sphereGeometry args={[0.03, 6, 5]} />
            </mesh>
          ))}
          <mesh position={[0, 1.19, 0.24]} rotation={[Math.PI / 2, 0, 0]} material={toon(PAL.orange)}>
            <coneGeometry args={[0.04, 0.2, 8]} />
          </mesh>
          {/* écharpe + chapeau */}
          <mesh position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(PAL.red)}>
            <torusGeometry args={[0.19, 0.05, 8, 20]} />
            <Ink w={0.012} />
          </mesh>
          <mesh position={[0.12, 0.92, 0.12]} rotation={[0.3, 0, -0.3]} material={toon(PAL.red)}>
            <boxGeometry args={[0.08, 0.22, 0.03]} />
          </mesh>
          <group position={[0, 1.38, 0]} rotation={[0, 0, -0.15]}>
            <mesh material={toon(PAL.ink)}>
              <cylinderGeometry args={[0.2, 0.2, 0.025, 16]} />
            </mesh>
            <mesh position={[0, 0.12, 0]} material={toon(PAL.ink)}>
              <cylinderGeometry args={[0.12, 0.12, 0.24, 16]} />
              <Ink w={0.012} />
            </mesh>
            <mesh position={[0, 0.04, 0]} material={toon(PAL.pink)}>
              <cylinderGeometry args={[0.125, 0.125, 0.05, 16]} />
            </mesh>
          </group>
        </group>
      </group>
    </Static>
  )
}

/** Neige posée sur le bateau (à monter dans le groupe du bateau). */
export function BoatSnow() {
  return (
    <group>
      <DeckSnow />
      <Snowman position={[-2.1, UPPER.top, -1.45]} rotation={[0, 0.6, 0]} />
    </group>
  )
}
