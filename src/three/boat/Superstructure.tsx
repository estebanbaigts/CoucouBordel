import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import { toon, toonGradient, PAL } from '../materials'
import { Ink } from '../Ink'
import { Railing } from './Railing'
import { deckTexture } from './geometry'
import { CABIN, UPPER, WHEEL, MAST, FUNNEL, DECK_TOP } from './layout'
import { FONT_DISPLAY } from './Hull'
import { env } from '../../state/env'
import { sincePoke } from '../../state/store'
import { interactive } from '../interact'

/** Fenêtre en arche : cadre extrudé + vitre qui s'allume la nuit. */
export function ArchWindow({
  w = 0.6,
  h = 0.8,
  frame = PAL.red,
  ...props
}: { w?: number; h?: number; frame?: string } & JSX.IntrinsicElements['group']) {
  const { frameGeo, glassGeo } = useMemo(() => {
    const arch = (ww: number, hh: number) => {
      const s = new THREE.Shape()
      s.moveTo(-ww / 2, -hh / 2)
      s.lineTo(ww / 2, -hh / 2)
      s.lineTo(ww / 2, hh / 2 - ww / 2)
      s.absarc(0, hh / 2 - ww / 2, ww / 2, 0, Math.PI, false)
      s.lineTo(-ww / 2, -hh / 2)
      return s
    }
    const outer = arch(w + 0.16, h + 0.16)
    outer.holes.push(arch(w, h) as unknown as THREE.Path)
    const frameGeo = new THREE.ExtrudeGeometry(outer, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
    })
    const glassGeo = new THREE.ShapeGeometry(arch(w, h))
    return { frameGeo, glassGeo }
  }, [w, h])
  return (
    <group {...props}>
      <mesh geometry={frameGeo} material={toon(frame)}>
        <Ink w={0.015} />
      </mesh>
      <mesh geometry={glassGeo} position={[0, 0, 0.02]} material={windowMat} />
      <mesh position={[0, 0, 0.04]} material={toon(frame)}>
        <boxGeometry args={[0.05, h, 0.04]} />
      </mesh>
    </group>
  )
}

/** Vitres partagées — teinte jour → lueur dorée la nuit. */
export const windowMat = new THREE.MeshToonMaterial({
  color: '#9fe2ff',
  emissive: '#ffcf5a',
  emissiveIntensity: 0,
  gradientMap: toonGradient(),
})

function WindowGlowUpdater() {
  useFrame((s) => {
    windowMat.emissiveIntensity = env.night * (0.9 + Math.sin(s.clock.elapsedTime * 2.3) * 0.08)
    windowMat.color.setRGB(0.62 - env.night * 0.4, 0.88 - env.night * 0.5, 1 - env.night * 0.5)
  })
  return null
}

/** Bouée de sauvetage rayée rouge / blanc. */
export function LifeRing(props: JSX.IntrinsicElements['group']) {
  return (
    <group {...props}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]} material={toon(i % 2 ? PAL.snow : PAL.red)}>
          <torusGeometry args={[0.32, 0.1, 8, 6, Math.PI / 4 + 0.01]} />
        </mesh>
      ))}
      <mesh material={toon(PAL.ink)} visible={false}>
        <torusGeometry args={[0.32, 0.1, 8, 24]} />
        <Ink w={0.02} />
      </mesh>
    </group>
  )
}

/** Couche de neige bombée posée sur un toit. */
function SnowCap({ size, position }: { size: [number, number, number]; position: [number, number, number] }) {
  return (
    <group position={position}>
      <RoundedBox args={size} radius={Math.min(size[1] / 2, 0.14)} smoothness={3} material={toon(PAL.snow)}>
        <Ink w={0.03} />
      </RoundedBox>
      {/* coulures de neige */}
      {Array.from({ length: Math.round(size[0] * 2.2) }, (_, i) => {
        const x = -size[0] / 2 + 0.2 + (i / (size[0] * 2.2)) * (size[0] - 0.4)
        const s = 0.08 + ((i * 7) % 5) * 0.025
        return [1, -1].map((side) => (
          <mesh
            key={`${i}${side}`}
            position={[x, -size[1] / 2, (side * size[2]) / 2]}
            scale={[s * 1.4, s * 2.2, s * 1.4]}
            material={toon(PAL.snow)}
          >
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        ))
      })}
    </group>
  )
}

function Star({
  size = 0.6,
  fill = PAL.black,
  rim = PAL.yellow,
  ...props
}: { size?: number; fill?: string; rim?: string } & JSX.IntrinsicElements['group']) {
  const geo = useMemo(() => {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? size * 0.45 : size
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      // branches légèrement irrégulières (dessiné main)
      const k = 1 + Math.sin(i * 2.7) * 0.07
      i === 0 ? s.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k) : s.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k)
    }
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, {
      depth: size * 0.22,
      bevelEnabled: true,
      bevelSize: size * 0.06,
      bevelThickness: size * 0.06,
      bevelSegments: 2,
    })
    g.center()
    return g
  }, [size])
  return (
    <group {...props}>
      <mesh geometry={geo} material={toon(fill)}>
        <Ink w={size * 0.09} color={rim} />
      </mesh>
    </group>
  )
}
export { Star }

function Funnel() {
  const smoke = useRef<THREE.Group>(null!)
  const profile = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.44, 0.8),
      new THREE.Vector2(0.5, 1.5),
      new THREE.Vector2(0.56, 1.62),
      new THREE.Vector2(0.44, 1.62),
    ]
    return new THREE.LatheGeometry(pts, 24)
  }, [])
  useFrame((s) => {
    const t = s.clock.elapsedTime
    const boost = sincePoke('funnel') < 1.5 ? 2.6 : 1
    smoke.current.children.forEach((c, i) => {
      const ph = (t * 0.35 * boost + i / smoke.current.children.length) % 1
      c.position.set(-ph * 2.6, 1.7 + ph * 2.4, Math.sin(ph * 6 + i) * 0.2)
      const sc = (0.25 + ph * 0.7) * (1 - ph * 0.35) * (boost > 1 ? 1.4 : 1)
      c.scale.setScalar(sc)
    })
  })
  return (
    <group position={[FUNNEL.x, UPPER.top, FUNNEL.z]} {...interactive('funnel')}>
      <mesh geometry={profile} material={toon(PAL.red, { side: THREE.DoubleSide })}>
        <Ink w={0.04} />
      </mesh>
      <mesh position={[0, 1.42, 0]} material={toon(PAL.black)}>
        <cylinderGeometry args={[0.535, 0.505, 0.22, 24, 1, true]} />
      </mesh>
      <Star size={0.28} fill={PAL.yellow} rim={PAL.ink} position={[0.47, 0.85, 0]} rotation={[0, Math.PI / 2, 0.15]} />
      <group ref={smoke}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} material={toon(i % 3 === 0 ? PAL.softPink : '#ffffff')}>
            <icosahedronGeometry args={[1, 1]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Radar() {
  const bar = useRef<THREE.Group>(null!)
  useFrame((_, dt) => (bar.current.rotation.y += dt * 1.8))
  return (
    <group position={[-4.4, WHEEL.roofTop, 0.75]}>
      <mesh position={[0, 0.5, 0]} material={toon(PAL.cream)}>
        <cylinderGeometry args={[0.05, 0.07, 1, 8]} />
      </mesh>
      <group ref={bar} position={[0, 1.0, 0]}>
        <mesh material={toon(PAL.yellow)}>
          <boxGeometry args={[1.0, 0.1, 0.16]} />
          <Ink w={0.02} />
        </mesh>
      </group>
    </group>
  )
}

/** Panneaux roses « COUCOU » / « BORDEL » plantés sur le toit (clin d'œil à l'affiche). */
function Sign({ label, ...props }: { label: string } & JSX.IntrinsicElements['group']) {
  return (
    <group {...props}>
      <mesh position={[0, -0.7, 0]} material={toon(PAL.woodDark)}>
        <cylinderGeometry args={[0.05, 0.05, 1.6, 8]} />
      </mesh>
      <RoundedBox args={[1.5, 0.62, 0.08]} radius={0.04} material={toon('#ffc6dc')}>
        <Ink w={0.03} />
      </RoundedBox>
      <Text
        font={FONT_DISPLAY}
        fontSize={0.3}
        color={PAL.ink}
        position={[0, 0, 0.05]}
        anchorX="center"
        anchorY="middle"
        letterSpacing={-0.03}
      >
        {label}
      </Text>
      <Text
        font={FONT_DISPLAY}
        fontSize={0.3}
        color={PAL.ink}
        position={[0, 0, -0.05]}
        rotation={[0, Math.PI, 0]}
        anchorX="center"
        anchorY="middle"
        letterSpacing={-0.03}
      >
        {label}
      </Text>
    </group>
  )
}

export function Superstructure() {
  const deckMat = useMemo(() => {
    const t = deckTexture().clone()
    t.needsUpdate = true
    t.repeat.set(0.35, 0.35)
    return new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() })
  }, [])
  const cabinLen = CABIN.x1 - CABIN.x0
  const cabinCx = (CABIN.x0 + CABIN.x1) / 2
  const cabinH = CABIN.y1 - CABIN.y0
  const upLen = UPPER.x1 - UPPER.x0
  const upCx = (UPPER.x0 + UPPER.x1) / 2
  const whLen = WHEEL.x1 - WHEEL.x0
  const whCx = (WHEEL.x0 + WHEEL.x1) / 2
  const whH = WHEEL.y1 - WHEEL.y0

  const upperRail = useMemo(() => {
    const y = UPPER.top
    const m = 0.1
    return [
      new THREE.Vector3(UPPER.x1 - m - 0.9, y, UPPER.hz - m),
      new THREE.Vector3(UPPER.x0 + m, y, UPPER.hz - m),
      new THREE.Vector3(UPPER.x0 + m, y, -UPPER.hz + m),
      new THREE.Vector3(UPPER.x1 - m, y, -UPPER.hz + m),
      new THREE.Vector3(UPPER.x1 - m, y, UPPER.hz - m - 0.05),
    ]
  }, [])

  return (
    <group>
      <WindowGlowUpdater />
      {/* ——— CABINE PRINCIPALE ——— */}
      <RoundedBox
        args={[cabinLen, cabinH, CABIN.hz * 2]}
        radius={0.16}
        smoothness={3}
        position={[cabinCx, CABIN.y0 + cabinH / 2, 0]}
        material={toon(PAL.cream)}
        castShadow
        receiveShadow
      >
        <Ink w={0.045} />
      </RoundedBox>
      {/* soubassement rouge */}
      <RoundedBox
        args={[cabinLen + 0.08, 0.32, CABIN.hz * 2 + 0.08]}
        radius={0.08}
        position={[cabinCx, CABIN.y0 + 0.16, 0]}
        material={toon(PAL.red)}
      />
      {/* fenêtres en arche sur les flancs */}
      {[-4.1, -3.0, -1.9, -0.8, 0.3].map((x, i) =>
        [1, -1].map((side) => (
          <ArchWindow
            key={`${x}${side}`}
            w={0.56}
            h={0.95}
            frame={i % 2 ? PAL.orange : PAL.red}
            position={[x, 2.1, side * (CABIN.hz + 0.01)]}
            rotation={[0, side > 0 ? 0 : Math.PI, 0]}
          />
        )),
      )}
      {/* porte avant */}
      <group position={[CABIN.x1 + 0.01, DECK_TOP, 0.75]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[0.75, 1.55, 0.08]} radius={0.06} position={[0, 0.8, 0]} material={toon(PAL.red)}>
          <Ink w={0.025} />
        </RoundedBox>
        <mesh position={[0, 1.15, 0.05]} material={windowMat}>
          <circleGeometry args={[0.17, 20]} />
        </mesh>
        <mesh position={[0, 1.15, 0.05]} material={toon(PAL.yellow)}>
          <torusGeometry args={[0.18, 0.04, 8, 20]} />
        </mesh>
        <mesh position={[0.25, 0.75, 0.08]} material={toon(PAL.yellow)}>
          <sphereGeometry args={[0.05, 8, 8]} />
        </mesh>
      </group>
      <ArchWindow w={0.5} h={0.8} frame={PAL.orange} position={[CABIN.x1 + 0.01, 2.05, -0.75]} rotation={[0, Math.PI / 2, 0]} />
      <LifeRing position={[-2.45, 1.95, CABIN.hz + 0.08]} />
      <LifeRing position={[-2.45, 1.95, -CABIN.hz - 0.08]} rotation={[0, Math.PI, 0]} />

      {/* ——— PONT SUPÉRIEUR ——— */}
      <RoundedBox args={[upLen, 0.2, UPPER.hz * 2]} radius={0.06} position={[upCx, UPPER.top - 0.1, 0]} material={toon(PAL.red)}>
        <Ink w={0.035} />
      </RoundedBox>
      <mesh position={[upCx, UPPER.top + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={deckMat} receiveShadow>
        <planeGeometry args={[upLen - 0.1, UPPER.hz * 2 - 0.1]} />
      </mesh>
      <Railing path={upperRail} height={0.6} spacing={0.42} color={PAL.cream} />

      {/* échelle avant (pont principal → pont supérieur) */}
      <group position={[UPPER.x1 - 0.45, DECK_TOP, UPPER.hz - 0.25]}>
        {[-0.3, 0.3].map((dz) => (
          <mesh key={dz} position={[0.55, 1.05, dz]} rotation={[0, 0, 0.5]} material={toon(PAL.yellow)}>
            <boxGeometry args={[0.08, 2.4, 0.08]} />
            <Ink w={0.015} />
          </mesh>
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[1.1 - i * 0.16, 0.2 + i * 0.3, 0]} material={toon(PAL.yellow)}>
            <boxGeometry args={[0.18, 0.05, 0.6]} />
          </mesh>
        ))}
      </group>

      {/* ——— TIMONERIE ——— */}
      <RoundedBox
        args={[whLen, whH, WHEEL.hz * 2]}
        radius={0.14}
        smoothness={3}
        position={[whCx, WHEEL.y0 + whH / 2, 0]}
        material={toon('#69cfff')}
        castShadow
      >
        <Ink w={0.045} />
      </RoundedBox>
      {[-0.65, 0, 0.65].map((z) => (
        <ArchWindow key={z} w={0.46} h={0.9} frame={PAL.yellow} position={[WHEEL.x1 + 0.01, 4.2, z]} rotation={[0, Math.PI / 2, 0]} />
      ))}
      {[-4.2, -3.2].map((x) =>
        [1, -1].map((side) => (
          <ArchWindow
            key={`${x}${side}`}
            w={0.46}
            h={0.8}
            frame={PAL.yellow}
            position={[x, 4.2, side * (WHEEL.hz + 0.01)]}
            rotation={[0, side > 0 ? 0 : Math.PI, 0]}
          />
        )),
      )}
      {/* toit + neige épaisse */}
      <RoundedBox
        args={[whLen + 0.5, 0.18, WHEEL.hz * 2 + 0.5]}
        radius={0.06}
        position={[whCx, WHEEL.y1 + 0.09, 0]}
        material={toon(PAL.red)}
      >
        <Ink w={0.035} />
      </RoundedBox>
      <SnowCap size={[whLen + 0.45, 0.3, WHEEL.hz * 2 + 0.45]} position={[whCx, WHEEL.y1 + 0.3, 0]} />
      <SnowCap size={[upLen * 0.18, 0.2, 1.2]} position={[UPPER.x0 + 0.7, UPPER.top + 0.1, -1.1]} />
      <Radar />
      <Sign label="COUCOU" position={[-4.55, WHEEL.roofTop + 1.4, -0.55]} rotation={[0.05, 0.35, 0.12]} />
      <Sign label="BORDEL" position={[-4.25, WHEEL.roofTop + 1.95, 0.35]} rotation={[-0.04, 0.2, -0.1]} />
      <Funnel />

      {/* ——— MÂT + NID DE PIE ——— */}
      <group position={[MAST.x, DECK_TOP, 0]}>
        <mesh position={[0, (MAST.top - DECK_TOP) / 2, 0]} material={toon(PAL.wood)}>
          <cylinderGeometry args={[0.09, 0.14, MAST.top - DECK_TOP, 12]} />
          <Ink w={0.025} />
        </mesh>
        {/* nid de pie (tonneau) */}
        <group position={[0, MAST.nestY - DECK_TOP, 0]}>
          <mesh position={[0, 0.35, 0]} material={toon(PAL.orange, { side: THREE.DoubleSide })}>
            <cylinderGeometry args={[0.62, 0.52, 0.75, 20, 1, true]} />
            <Ink w={0.03} />
          </mesh>
          <mesh material={toon(PAL.woodDark)}>
            <cylinderGeometry args={[0.52, 0.52, 0.08, 20]} />
          </mesh>
          {[0.1, 0.6].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(PAL.ink)}>
              <torusGeometry args={[0.55 + y * 0.12, 0.035, 6, 24]} />
            </mesh>
          ))}
        </group>
        {/* vergue */}
        <mesh position={[0, 7.2 - DECK_TOP, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(PAL.wood)}>
          <cylinderGeometry args={[0.06, 0.06, 3.2, 8]} />
          <Ink w={0.02} />
        </mesh>
        {/* bôme qui porte la boule à facettes */}
        <mesh position={[-0.8, 4.4 - DECK_TOP, 0]} rotation={[0, 0, Math.PI / 2]} material={toon(PAL.wood)}>
          <cylinderGeometry args={[0.05, 0.05, 1.7, 8]} />
          <Ink w={0.02} />
        </mesh>
        {/* échelons */}
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[0.14, 0.4 + i * 0.36, 0]} material={toon(PAL.yellow)}>
            <boxGeometry args={[0.04, 0.04, 0.34]} />
          </mesh>
        ))}
        <SpinningStar />
      </group>

      {/* poteau de poupe (attache des guirlandes) */}
      <mesh position={[-6.75, DECK_TOP + 1.6, 0]} material={toon(PAL.wood)}>
        <cylinderGeometry args={[0.06, 0.08, 3.2, 8]} />
        <Ink w={0.02} />
      </mesh>
      {/* drapeau de poupe */}
      <Flag position={[-6.75, DECK_TOP + 2.9, 0]} />
    </group>
  )
}

function SpinningStar() {
  const g = useRef<THREE.Group>(null!)
  useFrame((s) => (g.current.rotation.y = s.clock.elapsedTime * 0.8))
  return (
    <group ref={g} position={[0, MAST.top - DECK_TOP + 0.55, 0]} {...interactive('mast-star')}>
      <Star size={0.62} fill={PAL.black} rim={PAL.yellow} />
    </group>
  )
}

function Flag(props: JSX.IntrinsicElements['group']) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.3, 0.8, 16, 4)
    g.translate(-0.65, 0, 0)
    return g
  }, [])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo])
  useFrame((s) => {
    const p = geo.attributes.position as THREE.BufferAttribute
    const t = s.clock.elapsedTime
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3]
      p.setZ(i, Math.sin(x * 4 - t * 6) * 0.12 * -x)
    }
    p.needsUpdate = true
    geo.computeVertexNormals()
  })
  return (
    <group {...props}>
      <mesh geometry={geo} material={toon(PAL.pink, { side: THREE.DoubleSide })} />
      <Text
        font={FONT_DISPLAY}
        fontSize={0.28}
        color={PAL.yellow}
        position={[-0.65, 0, 0.03]}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor={PAL.ink}
      >
        CB
      </Text>
    </group>
  )
}
