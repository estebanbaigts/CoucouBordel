import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import { Static } from '../Static'
import { waveHeight, SAIL_SPEED } from './waves'
import { LifeRing, Star } from '../boat/Superstructure'
import { Gift } from '../boat/Decorations'
import { interactive } from '../interact'
import { sincePoke, useStore } from '../../state/store'
import { QUALITY } from '../../state/quality'
import { tubeAlong } from '../boat/geometry'
import { boatRef } from '../BoatModel'
import { BOW_TIP, HALF_LENGTH } from '../boat/layout'
import { FlamantHosts } from '../guests/StageActs'

type Kind = 'buoy' | 'gift' | 'duck' | 'ring' | 'ball'

function Buoy() {
  return (
    <group>
      <mesh position={[0, 0.3, 0]} material={toon(PAL.red)}>
        <cylinderGeometry args={[0.35, 0.5, 0.8, 16]} />
        <Ink w={0.03} />
      </mesh>
      <mesh position={[0, 0.35, 0]} material={toon(PAL.snow)}>
        <cylinderGeometry args={[0.4, 0.45, 0.22, 16]} />
      </mesh>
      <mesh position={[0, 0.95, 0]} material={toon(PAL.yellow)}>
        <coneGeometry args={[0.25, 0.5, 4]} />
        <Ink w={0.02} />
      </mesh>
    </group>
  )
}

export function Duck({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.25, 0]} scale={[1.3, 0.8, 1]} material={toon(PAL.yellow)}>
        <sphereGeometry args={[0.45, 20, 14]} />
        <Ink w={0.03} />
      </mesh>
      <mesh position={[0.35, 0.72, 0]} material={toon(PAL.yellow)}>
        <sphereGeometry args={[0.3, 18, 14]} />
        <Ink w={0.03} />
      </mesh>
      <mesh position={[0.68, 0.68, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.5]} material={toon(PAL.orange)}>
        <coneGeometry args={[0.14, 0.26, 12]} />
        <Ink w={0.02} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.5, 0.8, s * 0.17]} material={toon(PAL.black)}>
          <sphereGeometry args={[0.05, 8, 6]} />
        </mesh>
      ))}
      <mesh position={[-0.55, 0.42, 0]} rotation={[0, 0, 0.8]} material={toon(PAL.yellow)}>
        <coneGeometry args={[0.15, 0.3, 10]} />
      </mesh>
    </group>
  )
}

function BeachBall() {
  const cols = [PAL.red, PAL.snow, PAL.yellow, PAL.snow, '#2346ff', PAL.snow]
  return (
    <group position={[0, 0.3, 0]}>
      {cols.map((c, i) => (
        <mesh key={i} material={toon(c)}>
          <sphereGeometry args={[0.45, 16, 12, (i / 6) * Math.PI * 2, Math.PI / 3]} />
        </mesh>
      ))}
      <mesh visible={false}>
        <sphereGeometry args={[0.45, 16, 12]} />
        <Ink w={0.03} />
      </mesh>
    </group>
  )
}

function FloatItem({ kind }: { kind: Kind }) {
  if (kind === 'buoy') return <Buoy />
  if (kind === 'gift') return <Gift size={0.8} color={PAL.pink} ribbon={PAL.yellow} position={[0, -0.25, 0]} />
  if (kind === 'duck') return <Duck />
  if (kind === 'ring') return <LifeRing rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} scale={1.5} />
  return <BeachBall />
}

export function Floaters() {
  const count = useStore((s) => QUALITY[s.quality].floaters)
  const items = useMemo(() => {
    const kinds: Kind[] = ['buoy', 'gift', 'duck', 'ring', 'ball', 'duck', 'buoy', 'gift', 'ring', 'ball', 'buoy', 'duck', 'gift', 'ball']
    let s = 11
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    return kinds
      .map((kind, i) => {
        const side = i % 2 ? 1 : -1
        return { kind, id: `float-${i}`, x: -55 + r() * 110, z: side * (6 + r() * 26), rot: r() * 6, scale: 0.9 + r() * 0.6 }
      })
      .slice(0, count)
  }, [count])
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime
    dt = Math.min(dt, 0.05)
    items.forEach((it, i) => {
      const g = refs.current[i]
      if (!g) return
      it.x -= SAIL_SPEED * dt
      if (it.x < -60) it.x += 120
      const h = waveHeight(it.x, it.z, t)
      const hx = waveHeight(it.x + 0.6, it.z, t)
      const hz = waveHeight(it.x, it.z + 0.6, t)
      const since = sincePoke(it.id)
      const hop = since < 1 ? Math.sin(since * Math.PI) * 1.4 : 0
      g.position.set(it.x, h + hop, it.z)
      g.rotation.set((hz - h) * 1.2, it.rot + t * 0.15 + (since < 1 ? since * Math.PI * 2 : 0), -(hx - h) * 1.2)
    })
  })
  return (
    <group>
      {items.map((it, i) => (
        <group key={it.id} ref={(o) => (refs.current[i] = o)} scale={it.scale} {...interactive(it.id)}>
          <Static>
            <FloatItem kind={it.kind} />
          </Static>
        </group>
      ))}
      <Flamingo />
    </group>
  )
}

/** Flamant rose gonflable remorqué derrière le bateau. */
function Flamingo() {
  const g = useRef<THREE.Group>(null!)
  const rope = useRef<THREE.Mesh>(null!)
  const neck = useMemo(
    () =>
      tubeAlong(
        [new THREE.Vector3(0.6, 0.2, 0), new THREE.Vector3(0.9, 0.9, 0), new THREE.Vector3(0.7, 1.6, 0), new THREE.Vector3(1.0, 2.0, 0)],
        0.14,
        false,
        30,
        10,
      ),
    [],
  )
  const stern = useMemo(() => new THREE.Vector3(-HALF_LENGTH + 0.2, 1.3, 0), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  useFrame((st) => {
    const t = st.clock.elapsedTime
    const x = -HALF_LENGTH - 8.5,
      z = Math.sin(t * 0.4) * 1.5
    const since = sincePoke('flamingo')
    const hop = since < 1.2 ? Math.sin((since / 1.2) * Math.PI) * 1.8 : 0
    const h = waveHeight(x, z, t)
    g.current.position.set(x, h + hop, z)
    g.current.rotation.set(
      0,
      Math.PI + Math.sin(t * 0.4) * 0.15 + (since < 1.2 ? (since / 1.2) * Math.PI * 2 : 0),
      (waveHeight(x + 1, z, t) - h) * 0.6,
    )
    // corde : de la poupe du bateau à la bouée
    if (boatRef.current) {
      tmp.copy(stern)
      boatRef.current.localToWorld(tmp)
      const end = g.current.position.clone().add(new THREE.Vector3(1.1, 0.2, 0).applyEuler(g.current.rotation))
      const mid = tmp.clone().lerp(end, 0.5)
      mid.y -= 0.6
      rope.current.geometry.dispose()
      rope.current.geometry = tubeAlong([tmp, mid, end], 0.025, false, 16, 4)
    }
  })
  return (
    <>
      <mesh ref={rope} material={toon('#e9c27a')} />
      <group ref={g} {...interactive('flamingo')}>
        <group scale={1.1}>
          <Static>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={toon(PAL.pink)}>
              <torusGeometry args={[0.85, 0.32, 14, 32]} />
              <Ink w={0.035} />
            </mesh>
            <mesh geometry={neck} material={toon(PAL.pink)}>
              <Ink w={0.03} />
            </mesh>
            <group position={[1.05, 2.05, 0]}>
              <mesh material={toon(PAL.pink)}>
                <sphereGeometry args={[0.28, 16, 12]} />
                <Ink w={0.03} />
              </mesh>
              <mesh position={[0.32, -0.08, 0]} rotation={[0, 0, -2.0]} material={toon(PAL.black)}>
                <coneGeometry args={[0.09, 0.32, 10]} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[0.12, 0.08, s * 0.2]} material={toon(PAL.black)}>
                  <sphereGeometry args={[0.045, 8, 6]} />
                </mesh>
              ))}
            </group>
            <mesh position={[-0.75, 0.45, 0]} rotation={[0, 0, 0.9]} material={toon(PAL.pink)}>
              <coneGeometry args={[0.3, 0.6, 12]} />
              <Ink w={0.03} />
            </mesh>
          </Static>
          {/* les invités sans scène profitent de la balade */}
          <FlamantHosts />
        </group>
      </group>
    </>
  )
}

/** Poissons qui sautent hors de l'eau. */
export function Fish() {
  const N = 6
  const refs = useRef<(THREE.Group | null)[]>([])
  const state = useMemo(() => Array.from({ length: N }, (_, i) => ({ start: 2 + i * 1.7, x: 0, z: 0, dir: 1, dur: 1.2 })), [])
  const colors = [PAL.orange, PAL.pink, PAL.yellow, '#ff4a3d', '#6fd0ff', PAL.orange]
  useFrame((st) => {
    const t = st.clock.elapsedTime
    state.forEach((f, i) => {
      const g = refs.current[i]
      if (!g) return
      let s = (t - f.start) / f.dur
      if (s > 1) {
        f.start = t + 1.5 + Math.random() * 5
        f.x = -18 + Math.random() * 34
        f.z = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 12)
        f.dir = Math.random() < 0.5 ? -1 : 1
        f.dur = 0.9 + Math.random() * 0.6
        s = -1
      }
      g.visible = s >= 0 && s <= 1
      if (!g.visible) return
      const x = f.x + f.dir * (s - 0.5) * 2.6
      const y = waveHeight(f.x, f.z, t) - 0.3 + Math.sin(s * Math.PI) * 2.1
      g.position.set(x, y, f.z)
      g.rotation.set(0, f.dir > 0 ? 0 : Math.PI, Math.cos(s * Math.PI) * 1.1)
      g.children[0].rotation.y = Math.sin(t * 25) * 0.4
    })
  })
  return (
    <group>
      {colors.map((c, i) => (
        <group key={i} ref={(o) => (refs.current[i] = o)} visible={false}>
          <group>
            <mesh scale={[1, 0.55, 0.4]} material={toon(c)}>
              <sphereGeometry args={[0.38, 16, 12]} />
              <Ink w={0.025} />
            </mesh>
            <mesh position={[-0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]} material={toon(c)}>
              <coneGeometry args={[0.22, 0.3, 3]} />
              <Ink w={0.02} />
            </mesh>
            <mesh position={[0.22, 0.07, 0.13]} material={toon(PAL.black)}>
              <sphereGeometry args={[0.04, 6, 6]} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

/** Gerbes d'eau à l'étrave et dans le sillage (particules instanciées). */
export function Splashes() {
  const N = 140
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const parts = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => ({
        life: (i / N) * 1.3,
        p: new THREE.Vector3(),
        v: new THREE.Vector3(),
        s: 0.1,
      })),
    [],
  )
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  const reduced = useStore((s) => s.reducedMotion)
  useLayoutEffect(() => {
    parts.forEach((_, i) => mesh.current.setColorAt(i, new THREE.Color(i % 5 === 0 ? '#bfe9ff' : '#ffffff')))
  }, [parts])
  useFrame((st, dt) => {
    dt = Math.min(dt, 0.05)
    const t = st.clock.elapsedTime
    parts.forEach((pt, i) => {
      pt.life += dt
      if (pt.life > 1.3) {
        pt.life = 0
        const side = i % 2 ? 1 : -1
        const bow = i % 3 !== 0
        if (bow) {
          pt.p.set(BOW_TIP - 2.6 + Math.random() * 1.6, 0.15, side * (0.9 + Math.random() * 0.7))
          pt.v.set(-1.5 - Math.random() * 1.5, 2.2 + Math.random() * 2.5, side * (1.4 + Math.random() * 2.2))
        } else {
          pt.p.set(-HALF_LENGTH + 0.2 + Math.random() * 0.6, 0.1, (Math.random() - 0.5) * 1.6)
          pt.v.set(-2.5 - Math.random() * 1.5, 1.0 + Math.random() * 1.5, (Math.random() - 0.5) * 2)
        }
        pt.s = 0.07 + Math.random() * 0.13
      }
      pt.v.y -= 9.8 * dt
      pt.p.addScaledVector(pt.v, dt)
      const k = pt.s * Math.sin(Math.min(1, pt.life / 1.3) * Math.PI) * (reduced ? 0.4 : 1)
      const under = pt.p.y < waveHeight(pt.p.x, pt.p.z, t) * 0.4 - 0.2
      sc.setScalar(under ? 0.0001 : k)
      m.compose(pt.p, q, sc)
      mesh.current.setMatrixAt(i, m)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, N]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      <meshToonMaterial />
    </instancedMesh>
  )
}

/** Vinyles volants autour du bateau (motif de l'affiche). */
export function FlyingVinyls() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const cfg = useMemo(
    () => [
      { r: 10, y: 8.5, sp: 0.18, ph: 0, c: PAL.red },
      { r: 12, y: 6.5, sp: -0.14, ph: 2, c: PAL.orange },
      { r: 9, y: 10.5, sp: 0.12, ph: 4, c: PAL.red },
      { r: 14, y: 9, sp: -0.1, ph: 1, c: PAL.pink },
    ],
    [],
  )
  useFrame((st) => {
    const t = st.clock.elapsedTime
    cfg.forEach((c, i) => {
      const g = refs.current[i]
      if (!g) return
      const since = sincePoke(`vinyl-${i}`)
      const a = c.ph + t * c.sp
      g.position.set(Math.cos(a) * c.r, c.y + Math.sin(t * 0.9 + i) * 0.5, Math.sin(a) * c.r)
      g.rotation.x = 0.9 + Math.sin(t * 0.7 + i) * 0.2
      g.rotation.z = 0.3
      g.children[0].rotation.y = t * (since < 2 ? 14 : 2.5)
    })
  })
  return (
    <Static>
      <group>
        {cfg.map((c, i) => (
          <group key={i} ref={(o) => (refs.current[i] = o)} {...interactive(`vinyl-${i}`)}>
            <group userData={{ dynamic: true }}>
              <mesh material={toon(c.c)}>
                <cylinderGeometry args={[0.9, 0.9, 0.05, 40]} />
                <Ink w={0.04} />
              </mesh>
              {[0.75, 0.62, 0.5].map((r) => (
                <mesh key={r} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(PAL.orange)}>
                  <ringGeometry args={[r - 0.025, r, 40]} />
                </mesh>
              ))}
              <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon('#2346ff')}>
                <circleGeometry args={[0.3, 30]} />
              </mesh>
              <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(PAL.black)}>
                <circleGeometry args={[0.05, 12]} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </Static>
  )
}

/** Étoiles noires cerclées de jaune qui flottent dans le ciel. */
export function SkyStars() {
  const refs = useRef<(THREE.Group | null)[]>([])
  const cfg = useMemo(
    () => [
      [-6, 9.5, -5, 0.9],
      [9, 11, 4, 0.7],
      [-11, 7.5, 7, 0.8],
      [13, 7, -8, 0.6],
    ],
    [],
  )
  useFrame((st) => {
    const t = st.clock.elapsedTime
    cfg.forEach((c, i) => {
      const g = refs.current[i]
      if (!g) return
      const since = sincePoke(`star-${i}`)
      g.position.set(c[0], c[1] + Math.sin(t * 0.8 + i * 2) * 0.4, c[2])
      g.rotation.set(0, t * 0.3 + i, Math.sin(t + i) * 0.2 + (since < 1 ? since * Math.PI * 4 : 0))
    })
  })
  return (
    <group>
      {cfg.map((c, i) => (
        <group key={i} ref={(o) => (refs.current[i] = o)} {...interactive(`star-${i}`)}>
          <Star size={c[3]} />
        </group>
      ))}
    </group>
  )
}

/** Nuages peints : grappes de sphères toon, sans brouillard. */
export function Clouds() {
  const g = useRef<THREE.Group>(null!)
  const mat = useMemo(() => {
    const m = toon('#ffffff').clone()
    m.fog = false
    return m
  }, [])
  const clouds = useMemo(() => {
    let s = 5
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    return Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + r() * 0.4
      const d = 60 + r() * 25
      return {
        pos: [Math.cos(a) * d, 14 + r() * 16, Math.sin(a) * d] as [number, number, number],
        puffs: Array.from({ length: 5 + Math.floor(r() * 4) }, (_, k) => ({
          p: [(k - 3) * 2.2 + r() * 1.5, r() * 1.6, r() * 2 - 1] as [number, number, number],
          s: 2 + r() * 2.2,
        })),
      }
    })
  }, [])
  useFrame((st) => {
    g.current.rotation.y = st.clock.elapsedTime * 0.006
  })
  return (
    <group ref={g}>
      {/* les nuages tournent ensemble : leurs bouffées sont fusionnées */}
      <Static>
        {clouds.map((c, i) => (
          <group key={i} position={c.pos} rotation={[0, Math.atan2(-c.pos[0], -c.pos[2]), 0]}>
            {c.puffs.map((p, k) => (
              <mesh key={k} position={p.p} scale={[p.s, p.s * 0.75, p.s]} material={mat}>
                <icosahedronGeometry args={[1, 2]} />
                <Ink w={0.08} />
              </mesh>
            ))}
          </group>
        ))}
      </Static>
    </group>
  )
}
