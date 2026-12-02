import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Text, useTexture } from '@react-three/drei'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import { Static } from '../Static'
import { ArchWindow, LifeRing, windowMat } from './Superstructure'
import { CABIN, DECK_TOP } from './layout'
import { roomOpen, useRoomVisibility } from './roomOpen'
import { FONT_DISPLAY } from './Hull'
import { beat } from '../../state/beat'
import { useStore } from '../../state/store'
import posterUrl from '../../assets/posters/winter-edition.webp'

/** Teinte des murs intérieurs (salle de concert). */
const INSIDE = '#3a2a8c'
const T = 0.14 // épaisseur des murs
const H = CABIN.y1 - CABIN.y0
const LEN = CABIN.x1 - CABIN.x0
const CX = (CABIN.x0 + CABIN.x1) / 2
/** Scène : du mur arrière jusqu'à STAGE_X. */
export const MAIN_STAGE = { x0: CABIN.x0 + T, x1: CABIN.x0 + 2.8, top: DECK_TOP + 0.35 }

/** Mur à deux faces : crème dehors, violet dedans (index des faces d'un BoxGeometry). */
function wallMaterials(insideFace: number) {
  const out = toon(PAL.cream)
  const inn = toon(INSIDE)
  return Array.from({ length: 6 }, (_, i) => (i === insideFace ? inn : out))
}

/**
 * MAIN ROOM : la grande cabine du pont devient une salle de concert.
 * Le mur tribord se lève comme un rideau de fer quand on entre (vue en coupe).
 */
export function MainRoom() {
  const shutter = useRef<THREE.Group>(null!)
  const open = useRef(0)
  const inside = useRoomVisibility('main')

  useFrame((_, dt) => {
    const target = useStore.getState().camMode === 'main' ? 1 : 0
    open.current += (target - open.current) * Math.min(1, dt * 3)
    roomOpen.main = open.current
    // le mur s'enroule vers le haut : on l'écrase depuis le bas
    shutter.current.scale.y = Math.max(0.02, 1 - open.current)
    shutter.current.visible = open.current < 0.97
  })

  const side = (z: number, insideFace: number, windows = true) => (
    <>
      <mesh position={[CX, H / 2, z]} material={wallMaterials(insideFace)} castShadow receiveShadow>
        <boxGeometry args={[LEN, H, T]} />
        <Ink w={0.04} />
      </mesh>
      {/* soubassement rouge */}
      <mesh position={[CX, 0.16, z + Math.sign(z) * 0.03]} material={toon(PAL.red)}>
        <boxGeometry args={[LEN + 0.04, 0.32, T]} />
      </mesh>
      {windows &&
        [-4.9, -3.6, -2.3, -1.0, 0.3, 1.6].map((x, i) => (
          <ArchWindow
            key={x}
            w={0.56}
            h={0.95}
            frame={i % 2 ? PAL.orange : PAL.red}
            position={[x, 1.0, z + Math.sign(z) * (T / 2 + 0.01)]}
            rotation={[0, z > 0 ? 0 : Math.PI, 0]}
          />
        ))}
    </>
  )

  return (
    <group>
      {/* murs avant / arrière / bâbord (fixes) */}
      <group position={[0, DECK_TOP, 0]}>
        <Static>
          <mesh position={[CABIN.x0 + T / 2, H / 2, 0]} material={wallMaterials(0)}>
            <boxGeometry args={[T, H, CABIN.hz * 2]} />
            <Ink w={0.04} />
          </mesh>
          <mesh position={[CABIN.x1 - T / 2, H / 2, 0]} material={wallMaterials(1)}>
            <boxGeometry args={[T, H, CABIN.hz * 2]} />
            <Ink w={0.04} />
          </mesh>
          {side(-CABIN.hz + T / 2, 4)}
          <LifeRing position={[2.6, 1.0, -CABIN.hz - 0.08]} rotation={[0, Math.PI, 0]} />
          {/* porte et hublot de la façade avant */}
          <group position={[CABIN.x1 + 0.01, 0, 0.75]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0.8, 0]} material={toon(PAL.red)}>
              <boxGeometry args={[0.75, 1.55, 0.08]} />
              <Ink w={0.025} />
            </mesh>
            <mesh position={[0, 1.15, 0.05]} material={windowMat}>
              <circleGeometry args={[0.17, 20]} />
            </mesh>
            <mesh position={[0, 1.15, 0.05]} material={toon(PAL.yellow)}>
              <torusGeometry args={[0.18, 0.04, 8, 20]} />
            </mesh>
          </group>
          <ArchWindow w={0.5} h={0.8} frame={PAL.orange} position={[CABIN.x1 + 0.01, 1.05, -0.75]} rotation={[0, Math.PI / 2, 0]} />
          <Text
            font={FONT_DISPLAY}
            fontSize={0.3}
            color={PAL.yellow}
            outlineWidth={0.025}
            outlineColor={PAL.ink}
            position={[CABIN.x1 + 0.02, 1.85, 0]}
            rotation={[0, Math.PI / 2, 0]}
          >
            MAIN ROOM
          </Text>
        </Static>
        {/* mur tribord : rideau de fer qui se lève */}
        <group ref={shutter}>
          <Static>
            {side(CABIN.hz - T / 2, 5)}
            <LifeRing position={[2.6, 1.0, CABIN.hz + 0.08]} />
          </Static>
        </group>
      </group>

      {/* intérieur : dessiné seulement quand le rideau est levé */}
      <group ref={inside}>
        <Stage />
        <DanceFloor />
        <Bar />
        <WallPoster />
      </group>
    </group>
  )
}

/** Scène + mur LED + structure de projecteurs. */
function Stage() {
  const led = useRef<THREE.InstancedMesh>(null!)
  const beams = useRef<THREE.Group>(null!)
  const COLS = 12
  const ROWS = 5
  const c = useMemo(() => new THREE.Color(), [])
  const w = MAIN_STAGE.x1 - MAIN_STAGE.x0
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    for (let r = 0; r < ROWS; r++)
      for (let k = 0; k < COLS; k++) {
        m.makeTranslation(0, DECK_TOP + 0.75 + r * 0.22, -1.32 + k * 0.24)
        led.current.setMatrixAt(r * COLS + k, m)
      }
    led.current.instanceMatrix.needsUpdate = true
  }, [])
  useFrame((s) => {
    const t = s.clock.elapsedTime
    // égaliseur : chaque colonne monte selon une « fréquence » + le kick
    for (let k = 0; k < COLS; k++) {
      const level = (0.35 + 0.35 * Math.sin(t * (1.3 + k * 0.37) + k) + beat.pulse * beat.energy * 0.5) * ROWS
      for (let r = 0; r < ROWS; r++) {
        const on = r < level
        c.setHSL((0.88 + k / COLS / 3 + beat.t * 0.02) % 1, 0.95, on ? 0.6 : 0.12)
        led.current.setColorAt(r * COLS + k, c)
      }
    }
    led.current.instanceColor!.needsUpdate = true
    beams.current.children.forEach((b, i) => {
      b.rotation.z = Math.sin(t * 1.2 + i * 1.3) * 0.35
      b.rotation.x = Math.cos(t * 0.9 + i) * 0.3
      ;((b.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.12 + beat.pulse * beat.energy * 0.18
    })
  })
  return (
    <Static>
      <group>
        {/* plateau */}
        <mesh position={[MAIN_STAGE.x0 + w / 2, DECK_TOP + 0.175, 0]} material={toon('#1d1747')}>
          <boxGeometry args={[w, 0.35, CABIN.hz * 2 - 0.3]} />
          <Ink w={0.02} />
        </mesh>
        <mesh position={[MAIN_STAGE.x1 + 0.005, DECK_TOP + 0.3, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[CABIN.hz * 2 - 0.3, 0.05]} />
          <meshBasicMaterial color={PAL.yellow} toneMapped={false} />
        </mesh>
        {/* mur LED sur le mur du fond */}
        <instancedMesh ref={led} args={[undefined, undefined, COLS * ROWS]} position={[CABIN.x0 + 0.16, 0, 0]}>
          <boxGeometry args={[0.03, 0.18, 0.2]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        <Text
          font={FONT_DISPLAY}
          fontSize={0.2}
          color={PAL.cream}
          position={[CABIN.x0 + 0.17, DECK_TOP + 1.95, 0]}
          rotation={[0, Math.PI / 2, 0]}
          letterSpacing={0.05}
        >
          MAIN STAGE
        </Text>
        {/* structure (truss) + projecteurs */}
        <mesh position={[MAIN_STAGE.x1, CABIN.y1 - 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon('#c9cbe0')}>
          <cylinderGeometry args={[0.05, 0.05, CABIN.hz * 2 - 0.2, 8]} />
        </mesh>
        <group ref={beams}>
          {[-1.2, -0.4, 0.4, 1.2].map((z, i) => (
            <group key={z} position={[MAIN_STAGE.x1, CABIN.y1 - 0.32, z]} userData={{ dynamic: true }}>
              <mesh position={[-0.35, -0.85, 0]} rotation={[0, 0, -0.45]}>
                <coneGeometry args={[0.35, 1.8, 16, 1, true]} />
                <meshBasicMaterial
                  color={i % 2 ? PAL.pink : '#6fd0ff'}
                  transparent
                  opacity={0.15}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh material={toon(PAL.black)} rotation={[0, 0, -0.45]}>
                <cylinderGeometry args={[0.07, 0.09, 0.2, 10]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </Static>
  )
}

/** Dalles de dancefloor qui s'allument sur le beat. */
function DanceFloor() {
  const tiles = useRef<THREE.InstancedMesh>(null!)
  const NX = 10
  const NZ = 5
  const x0 = MAIN_STAGE.x1 + 0.3
  const size = 0.62
  const c = useMemo(() => new THREE.Color(), [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    for (let i = 0; i < NX; i++)
      for (let k = 0; k < NZ; k++) {
        m.makeTranslation(x0 + i * size + size / 2, DECK_TOP + 0.012, -1.55 + k * size + size / 2)
        tiles.current.setMatrixAt(i * NZ + k, m)
      }
    tiles.current.instanceMatrix.needsUpdate = true
  }, [x0])
  useFrame(() => {
    const step = Math.floor(beat.t)
    for (let i = 0; i < NX; i++)
      for (let k = 0; k < NZ; k++) {
        const lit = (i + k + step) % 3 === 0
        c.set([PAL.pink, PAL.yellow, '#6fd0ff', PAL.orange][(i * 3 + k + step) % 4])
        c.multiplyScalar(lit ? 0.6 + beat.pulse * beat.energy : 0.12)
        tiles.current.setColorAt(i * NZ + k, c)
      }
    tiles.current.instanceColor!.needsUpdate = true
  })
  return (
    <instancedMesh ref={tiles} args={[undefined, undefined, NX * NZ]} rotation={[0, 0, 0]}>
      <boxGeometry args={[size * 0.94, 0.02, size * 0.94]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

/** Bar au fond de la salle, côté proue. */
function Bar() {
  const x = CABIN.x1 - 0.75
  return (
    <Static>
      <group position={[x, DECK_TOP, -0.6]}>
        <mesh position={[0, 0.5, 0]} material={toon(PAL.wood)}>
          <boxGeometry args={[0.55, 1.0, 2.0]} />
          <Ink w={0.02} />
        </mesh>
        <mesh position={[0, 1.02, 0]} material={toon(PAL.cream)}>
          <boxGeometry args={[0.65, 0.05, 2.1]} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh
            key={i}
            position={[0.45, 1.4 + (i % 3) * 0.05, -0.8 + i * 0.2]}
            material={toon([PAL.red, PAL.yellow, '#36c46b', PAL.pink][i % 4])}
          >
            <cylinderGeometry args={[0.05, 0.05, 0.3, 8]} />
          </mesh>
        ))}
        <mesh position={[0.5, 1.22, 0]} material={toon(PAL.woodDark)}>
          <boxGeometry args={[0.2, 0.04, 2.0]} />
        </mesh>
        <Text
          font={FONT_DISPLAY}
          fontSize={0.26}
          color={PAL.pink}
          outlineWidth={0.02}
          outlineColor={PAL.ink}
          position={[0.62, 1.85, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          BAR
        </Text>
      </group>
    </Static>
  )
}

/** L'affiche de l'event accrochée au mur bâbord, à l'intérieur. */
function WallPoster() {
  const tex = useTexture(posterUrl)
  tex.colorSpace = THREE.SRGBColorSpace
  return (
    <group position={[-0.4, DECK_TOP + 1.15, -CABIN.hz + 0.16]}>
      <mesh>
        <planeGeometry args={[0.95, 1.27]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.01]} material={toon(PAL.yellow)}>
        <planeGeometry args={[1.05, 1.37]} />
      </mesh>
    </group>
  )
}
