import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import { Static } from '../Static'
import { catenary, tubeAlong } from './geometry'
import { BOW_TIP, DECK_TOP, FRONT, MAST, STERN, UPPER, WHEEL } from './layout'
import { env } from '../../state/env'
import { beat } from '../../state/beat'
import { sincePoke, useStore } from '../../state/store'
import { interactive } from '../interact'
import { Speaker } from '../DJBooth'

const BULB_COLORS = ['#ffd23f', '#ff5fa8', '#ff7a1a', '#6fd0ff', '#e8332a', '#a6ff6f'].map((c) => new THREE.Color(c))

/** Lignes de guirlandes : [départ, arrivée, flèche]. */
/** hauteur de la vergue du mât */
const YARD = MAST.top - 1.6

const LINES: [THREE.Vector3, THREE.Vector3, number][] = [
  [new THREE.Vector3(MAST.x, MAST.top - 0.2, 0), new THREE.Vector3(BOW_TIP - 0.75, 2.35, 0), 0.5],
  [new THREE.Vector3(MAST.x, MAST.top - 0.2, 0), new THREE.Vector3(WHEEL.x0 + 0.5, WHEEL.roofTop + 1.0, 0.75), 1.4],
  [new THREE.Vector3(WHEEL.x0 + 0.5, WHEEL.roofTop + 1.0, 0.75), new THREE.Vector3(STERN.pole, DECK_TOP + 3.15, 0), 0.4],
  [new THREE.Vector3(MAST.x, YARD, 1.55), new THREE.Vector3(UPPER.x1 - 0.1, UPPER.top + 0.7, UPPER.hz - 0.1), 0.45],
  [new THREE.Vector3(MAST.x, YARD, -1.55), new THREE.Vector3(UPPER.x1 - 0.1, UPPER.top + 0.7, -UPPER.hz + 0.1), 0.45],
  [new THREE.Vector3(MAST.x, YARD, 1.55), new THREE.Vector3(MAST.x + 1.3, 2.3, 1.2), 0.3],
  [new THREE.Vector3(MAST.x, YARD, -1.55), new THREE.Vector3(MAST.x + 1.3, 2.3, -1.2), 0.3],
]

function StringLights() {
  const bulbs = useRef<THREE.InstancedMesh>(null!)
  const flags = useRef<THREE.InstancedMesh>(null!)
  const { wires, bulbPts, flagPts } = useMemo(() => {
    const wires: THREE.TubeGeometry[] = []
    const bulbPts: THREE.Vector3[] = []
    const flagPts: { p: THREE.Vector3; dir: THREE.Vector3 }[] = []
    LINES.forEach(([a, b, sag], li) => {
      const pts = catenary(a, b, sag, 30)
      wires.push(tubeAlong(pts, 0.012, false, 40, 4))
      const curve = new THREE.CatmullRomCurve3(pts)
      const n = Math.round(curve.getLength() / 0.38)
      for (let i = 1; i < n; i++) {
        const p = curve.getPointAt(i / n)
        if (li < 3 && i % 2 === 0) flagPts.push({ p, dir: curve.getTangentAt(i / n) })
        else bulbPts.push(p)
      }
    })
    return { wires, bulbPts, flagPts }
  }, [])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    bulbPts.forEach((p, i) => {
      m.makeTranslation(p.x, p.y - 0.06, p.z)
      bulbs.current.setMatrixAt(i, m)
      bulbs.current.setColorAt(i, BULB_COLORS[i % BULB_COLORS.length])
    })
    bulbs.current.instanceMatrix.needsUpdate = true
    flagPts.forEach(({ p, dir }, i) => {
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().setY(0).normalize())
      m.compose(p, q, new THREE.Vector3(1, 1, 1))
      flags.current.setMatrixAt(i, m)
      flags.current.setColorAt(i, BULB_COLORS[(i * 2 + 1) % BULB_COLORS.length])
    })
    flags.current.instanceMatrix.needsUpdate = true
  }, [bulbPts, flagPts])

  const tmpC = useMemo(() => new THREE.Color(), [])
  const flagGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0], 3))
    g.computeVertexNormals()
    return g
  }, [])

  useFrame((s) => {
    const t = s.clock.elapsedTime
    const party = useStore.getState().djActive
    for (let i = 0; i < bulbPts.length; i++) {
      const base = BULB_COLORS[i % BULB_COLORS.length]
      // chenillard : vague le long de la guirlande, accélère quand la cabine DJ tourne
      const chase = party ? 0.5 + 0.5 * Math.sin(i * 0.9 - beat.t * Math.PI) : 0.75 + 0.25 * Math.sin(i * 1.7 + t * 2)
      const k = 0.55 + env.night * 1.6 * chase + beat.pulse * beat.energy * 0.6
      bulbs.current.setColorAt(i, tmpC.copy(base).multiplyScalar(k))
    }
    bulbs.current.instanceColor!.needsUpdate = true
  })

  return (
    <group>
      <Static>
        {wires.map((g, i) => (
          <mesh key={i} geometry={g} material={toon(PAL.ink, { painted: false })} />
        ))}
      </Static>
      <instancedMesh ref={bulbs} args={[undefined, undefined, bulbPts.length]}>
        <sphereGeometry args={[0.075, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={flags} args={[undefined, undefined, flagPts.length]} geometry={flagGeo}>
        <meshToonMaterial side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  )
}

/** Boule à facettes suspendue au-dessus du dancefloor — clic = mode nuit festive. */
function DiscoBall() {
  const ball = useRef<THREE.Group>(null!)
  const spots = useRef<THREE.Group>(null!)
  const mat = useMemo(
    () => new THREE.MeshPhongMaterial({ color: '#c9d3ff', emissive: '#3a3f8f', specular: '#ffffff', shininess: 120, flatShading: true }),
    [],
  )
  useFrame((s, dt) => {
    const party = useStore.getState().djActive
    ball.current.rotation.y += dt * (party ? 2.2 : 0.6)
    ball.current.position.x = Math.sin(s.clock.elapsedTime * 1.3) * 0.04
    spots.current.visible = env.night > 0.3 || party
    spots.current.rotation.y = -ball.current.rotation.y * 0.7
    const k = 0.2 + beat.pulse * beat.energy * 0.3
    spots.current.children.forEach(
      (c) => (((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = k * Math.max(env.night, party ? 0.6 : 0)),
    )
  })
  const y = MAST.nestY - 1.2 - 0.45
  return (
    <group position={[MAST.x - 1.6, y, 0]}>
      <mesh position={[0, 0.22, 0]} material={toon(PAL.ink)}>
        <cylinderGeometry args={[0.01, 0.01, 0.45, 4]} />
      </mesh>
      <group
        ref={ball}
        userData={{ dynamic: true }}
        {...interactive('disco', () => {
          const st = useStore.getState()
          st.setTod(st.tod === 'night' ? 'day' : 'night')
        })}
      >
        <mesh material={mat}>
          <icosahedronGeometry args={[0.36, 2]} />
          <Ink w={0.02} />
        </mesh>
      </group>
      {/* faisceaux colorés qui tournent */}
      <group ref={spots} userData={{ dynamic: true }}>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 1.2, -1.4, Math.sin(a) * 1.2]} rotation={[0, -a, Math.PI / 2 + 0.75]}>
              <coneGeometry args={[0.16, 2.6, 12, 1, true]} />
              <meshBasicMaterial
                color={BULB_COLORS[i % BULB_COLORS.length]}
                transparent
                opacity={0.3}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

/** Sapin de Noël de poupe — clic = il se secoue et ses boules s'allument. */
function ChristmasTree() {
  const g = useRef<THREE.Group>(null!)
  const ornaments = useRef<THREE.InstancedMesh>(null!)
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = []
    for (let i = 0; i < 22; i++) {
      const y = 0.5 + (i / 22) * 1.6
      const r = (1 - (y - 0.3) / 2.1) * 0.75
      const a = i * 2.4
      out.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    pts.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z)
      ornaments.current.setMatrixAt(i, m)
      ornaments.current.setColorAt(i, BULB_COLORS[i % 5])
    })
  }, [pts])
  const c = useMemo(() => new THREE.Color(), [])
  useFrame((s) => {
    const since = sincePoke('tree')
    const shake = since < 1.2 ? Math.sin(since * 30) * 0.12 * (1 - since / 1.2) : 0
    g.current.rotation.z = shake + Math.sin(s.clock.elapsedTime * 0.8) * 0.02
    const lit = since < 6 ? 1 : env.night
    pts.forEach((_, i) => {
      const tw = 0.5 + 0.5 * Math.sin(s.clock.elapsedTime * 4 + i * 1.3)
      ornaments.current.setColorAt(i, c.copy(BULB_COLORS[i % 5]).multiplyScalar(0.8 + lit * tw * 1.2))
    })
    ornaments.current.instanceColor!.needsUpdate = true
  })
  return (
    <group position={[STERN.tree, DECK_TOP, -1.0]} scale={0.62} {...interactive('tree')}>
      <group ref={g} userData={{ dynamic: true }}>
        <mesh position={[0, 0.2, 0]} material={toon(PAL.red)}>
          <cylinderGeometry args={[0.3, 0.24, 0.4, 12]} />
          <Ink w={0.02} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[0, 0.85 + i * 0.55, 0]}>
            <mesh material={toon('#1f9a52')}>
              <coneGeometry args={[0.85 - i * 0.22, 0.95, 9]} />
              <Ink w={0.03} />
            </mesh>
            <mesh position={[0, -0.36, 0]} material={toon(PAL.snow)}>
              <torusGeometry args={[0.72 - i * 0.2, 0.06, 6, 9]} />
            </mesh>
          </group>
        ))}
        <instancedMesh ref={ornaments} args={[undefined, undefined, pts.length]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        <mesh position={[0, 2.5, 0]} material={toon(PAL.yellow, { emissive: PAL.yellow, emissiveIntensity: 0.4 })}>
          <octahedronGeometry args={[0.2, 0]} />
          <Ink w={0.02} />
        </mesh>
      </group>
    </group>
  )
}

export function Gift({
  size = 0.5,
  color = PAL.red,
  ribbon = PAL.yellow,
  ...props
}: { size?: number; color?: string; ribbon?: string } & JSX.IntrinsicElements['group']) {
  return (
    <group {...props}>
      <RoundedBox args={[size, size * 0.85, size]} radius={size * 0.06} position={[0, size * 0.425, 0]} material={toon(color)}>
        <Ink w={0.02} />
      </RoundedBox>
      <mesh position={[0, size * 0.425, 0]} material={toon(ribbon)}>
        <boxGeometry args={[size * 1.02, size * 0.87, size * 0.16]} />
      </mesh>
      <mesh position={[0, size * 0.425, 0]} material={toon(ribbon)}>
        <boxGeometry args={[size * 0.16, size * 0.87, size * 1.02]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * size * 0.15, size * 0.92, 0]} rotation={[0, 0, s * 0.6]} material={toon(ribbon)}>
          <torusGeometry args={[size * 0.14, size * 0.05, 6, 12]} />
        </mesh>
      ))}
    </group>
  )
}

/** Pile de cadeaux cliquable : ils sautent et confettis. */
function GiftPile({ pid: id, ...props }: { pid: string } & Omit<JSX.IntrinsicElements['group'], 'id'>) {
  const g = useRef<THREE.Group>(null!)
  const conf = useRef<THREE.InstancedMesh>(null!)
  const N = 40
  const seeds = useMemo(
    () => Array.from({ length: N }, (_, i) => new THREE.Vector3(Math.sin(i * 12.9), 1 + ((i * 7) % 10) / 6, Math.cos(i * 4.1))),
    [],
  )
  const m = useMemo(() => new THREE.Matrix4(), [])
  useLayoutEffect(() => {
    seeds.forEach((_, i) => conf.current.setColorAt(i, BULB_COLORS[i % BULB_COLORS.length]))
  }, [seeds])
  useFrame(() => {
    const since = sincePoke(id)
    g.current.children.forEach((c, i) => {
      const t = since - i * 0.08
      c.position.y = t > 0 && t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 0.6 : 0
    })
    const show = since < 2.2
    conf.current.visible = show
    if (show) {
      seeds.forEach((s, i) => {
        const t = since
        m.compose(
          new THREE.Vector3(s.x * t * 1.4, 0.6 + s.y * t * 3 - 4.9 * t * t * 0.6, s.z * t * 1.4),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(t * 9 + i, t * 7, 0)),
          new THREE.Vector3(1, 1, 1),
        )
        conf.current.setMatrixAt(i, m)
      })
      conf.current.instanceMatrix.needsUpdate = true
    }
  })
  return (
    <group {...props} {...interactive(id)}>
      <Static>
        <group ref={g}>
          <Gift size={0.55} color={PAL.red} ribbon={PAL.yellow} position={[0, 0, 0]} rotation={[0, 0.3, 0]} userData={{ dynamic: true }} />
          <Gift
            size={0.42}
            color={PAL.pink}
            ribbon={PAL.snow}
            position={[0.55, 0, 0.2]}
            rotation={[0, -0.4, 0]}
            userData={{ dynamic: true }}
          />
          <Gift
            size={0.36}
            color={PAL.yellow}
            ribbon={PAL.red}
            position={[0.1, 0, 0.55]}
            rotation={[0, 0.9, 0]}
            userData={{ dynamic: true }}
          />
          <Gift
            size={0.3}
            color={'#6fd0ff'}
            ribbon={PAL.pink}
            position={[0.15, 0.47, 0.05]}
            rotation={[0, 0.2, 0]}
            userData={{ dynamic: true }}
          />
        </group>
      </Static>
      <instancedMesh ref={conf} args={[undefined, undefined, N]} visible={false}>
        <planeGeometry args={[0.09, 0.05]} />
        <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

export function Decorations() {
  return (
    <Static>
      <group>
        <StringLights />
        <DiscoBall />
        <ChristmasTree />
        <GiftPile pid="gifts-roof" position={[WHEEL.x0 + 1.7, WHEEL.roofTop, -0.55]} />
        <GiftPile pid="gifts-stern" position={[STERN.gifts, DECK_TOP, 1.05]} rotation={[0, 1.2, 0]} scale={0.8} />
        {/* enceintes du dancefloor */}
        {[1, -1].map((s) => (
          <group key={s} position={[FRONT.speakers, DECK_TOP, s * 1.25]} rotation={[0, Math.PI / 2 - s * 0.35, 0]}>
            <Speaker size={1.0} />
            <Speaker size={0.7} position={[0, 1.0, 0]} />
          </group>
        ))}
        <Static>
          {/* bitte d'amarrage + cordage enroulé */}
          {[
            [STERN.bollard, 1.3],
            [STERN.bollard, -1.3],
            [BOW_TIP - 1.8, 0.7],
            [BOW_TIP - 1.8, -0.7],
          ].map(([x, z], i) => (
            <group key={i} position={[x, DECK_TOP, z]}>
              <mesh position={[0, 0.18, 0]} material={toon(PAL.ink)}>
                <cylinderGeometry args={[0.1, 0.13, 0.36, 10]} />
              </mesh>
              <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon('#e9c27a')}>
                <torusGeometry args={[0.24, 0.06, 6, 16]} />
              </mesh>
            </group>
          ))}
        </Static>
      </group>
    </Static>
  )
}
