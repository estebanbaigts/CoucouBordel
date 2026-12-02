import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import { Static } from '../Static'
import { hullHalfWidthAt } from './geometry'
import { HOLD } from './layout'
import { useRoomVisibility } from './roomOpen'
import { FONT_DISPLAY } from './Hull'
import { Turntable, Mixer, Speaker } from '../DJBooth'
import { beat } from '../../state/beat'
import { useStore } from '../../state/store'

/** Marge entre les parois de la salle et la coque. */
const INSET = 0.12
/** Paroi bâbord de la salle (côté opposé à la coupe). */
export const HOLD_BACK_Z = -1.7
/** Cabine DJ de la contre-soirée, contre la cloison arrière. */
export const HOLD_BOOTH = { x: HOLD.x0 + 1.05 }

/** Contour (vu de dessus) d'une tranche horizontale de la coque à la hauteur y. */
function sliceShape(y: number, steps = 40) {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const x = HOLD.x0 + ((HOLD.x1 - HOLD.x0) * i) / steps
    pts.push(new THREE.Vector2(x, hullHalfWidthAt(x, y) - INSET))
  }
  for (let i = steps; i >= 0; i--) {
    const x = HOLD.x0 + ((HOLD.x1 - HOLD.x0) * i) / steps
    pts.push(new THREE.Vector2(x, -(hullHalfWidthAt(x, y) - INSET)))
  }
  return new THREE.Shape(pts)
}

/** Cloison transversale épousant la section de la coque à l'abscisse x. */
function bulkheadShape(x: number, steps = 16) {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const y = HOLD.floor + ((HOLD.ceil - HOLD.floor) * i) / steps
    pts.push(new THREE.Vector2(hullHalfWidthAt(x, y) - INSET, y))
  }
  for (let i = steps; i >= 0; i--) {
    const y = HOLD.floor + ((HOLD.ceil - HOLD.floor) * i) / steps
    pts.push(new THREE.Vector2(-(hullHalfWidthAt(x, y) - INSET), y))
  }
  return new THREE.Shape(pts)
}

/**
 * CONTRE-SOIRÉE : une salle aménagée dans la coque, sous le pont.
 * On la découvre par une coupe du flanc tribord (voir Hull.tsx).
 */
export function Hold() {
  // invisible tant que la coque n'est pas ouverte en coupe
  const inside = useRoomVisibility('contre')
  const strobe = useRef<THREE.MeshBasicMaterial>(null!)
  const neons = useRef<THREE.Group>(null!)
  const { floorGeo, ceilGeo, backGeo, frontGeo } = useMemo(() => {
    const floorGeo = new THREE.ShapeGeometry(sliceShape(HOLD.floor + 0.05))
    floorGeo.rotateX(Math.PI / 2)
    const ceilGeo = new THREE.ShapeGeometry(sliceShape(HOLD.ceil))
    ceilGeo.rotateX(Math.PI / 2)
    const backGeo = new THREE.ShapeGeometry(bulkheadShape(HOLD.x0))
    backGeo.rotateY(Math.PI / 2)
    const frontGeo = new THREE.ShapeGeometry(bulkheadShape(HOLD.x1))
    frontGeo.rotateY(-Math.PI / 2)
    return { floorGeo, ceilGeo, backGeo, frontGeo }
  }, [])
  const len = HOLD.x1 - HOLD.x0
  const cx = (HOLD.x0 + HOLD.x1) / 2
  const h = HOLD.ceil - HOLD.floor

  useFrame((s) => {
    const st = useStore.getState()
    const inside = st.camMode === 'contre' ? 1 : 0
    // stroboscope sur les temps forts quand la fête bat son plein
    strobe.current.opacity = inside * (st.djActive && beat.energy > 0.8 && Math.floor(beat.t) % 2 === 0 ? beat.pulse : 0)
    neons.current.children.forEach((n, i) => {
      const m = (n as THREE.Mesh).material as THREE.MeshBasicMaterial
      const flick = Math.sin(s.clock.elapsedTime * 23 + i * 7) > 0.96 ? 0.3 : 1
      m.color.set([PAL.pink, '#ff2a4a', '#6fd0ff'][i % 3]).multiplyScalar(flick * (0.7 + beat.pulse * beat.energy * 0.6))
    })
  })

  return (
    <group ref={inside}>
      <Static>
        {/* coque intérieure */}
        <mesh geometry={floorGeo} position={[0, HOLD.floor + 0.05, 0]} material={toon('#3a2a86', { side: THREE.DoubleSide })} />
        <mesh geometry={ceilGeo} position={[0, HOLD.ceil, 0]} material={toon('#120c30', { side: THREE.DoubleSide })} />
        <mesh geometry={backGeo} position={[HOLD.x0, 0, 0]} material={toon('#24185c', { side: THREE.DoubleSide })} />
        <mesh geometry={frontGeo} position={[HOLD.x1, 0, 0]} material={toon('#24185c', { side: THREE.DoubleSide })} />
        <mesh position={[cx, HOLD.floor + h / 2, HOLD_BACK_Z]} material={toon('#2b1a6e')}>
          <planeGeometry args={[len, h]} />
        </mesh>
        {/* bandes graphiques sur la paroi */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[cx, HOLD.floor + 0.35 + i * 0.12, HOLD_BACK_Z + 0.01]}>
            <planeGeometry args={[len, 0.04]} />
            <meshBasicMaterial color={[PAL.pink, PAL.orange, PAL.yellow][i]} toneMapped={false} />
          </mesh>
        ))}
        <Text
          font={FONT_DISPLAY}
          fontSize={0.36}
          color={PAL.pink}
          outlineWidth={0.02}
          outlineColor="#ffffff"
          position={[cx + 1.5, HOLD.floor + 1.75, HOLD_BACK_Z + 0.02]}
          letterSpacing={-0.02}
        >
          CONTRE-SOIRÉE
        </Text>
        {/* néons au plafond */}
        <group ref={neons}>
          {[-0.9, 0, 0.9].map((z) => (
            <mesh key={z} position={[cx, HOLD.ceil - 0.06, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, len - 0.6, 8]} />
              <meshBasicMaterial toneMapped={false} />
            </mesh>
          ))}
        </group>
        {/* tuyauterie de cale */}
        {[0.1, 0.32].map((y, i) => (
          <mesh
            key={y}
            position={[cx, HOLD.floor + 1.95 + y, HOLD_BACK_Z + 0.12]}
            rotation={[0, 0, Math.PI / 2]}
            material={toon(i ? PAL.orange : '#9aa0c8')}
          >
            <cylinderGeometry args={[0.045, 0.045, len - 0.3, 10]} />
            <Ink w={0.012} />
          </mesh>
        ))}
        {/* cabine DJ + enseigne néon */}
        <group position={[HOLD_BOOTH.x, HOLD.floor + 0.05, 0]}>
          <mesh position={[0, 0.42, 0]} material={toon('#0d0a24')}>
            <boxGeometry args={[0.55, 0.84, 1.5]} />
            <Ink w={0.02} color={PAL.pink} />
          </mesh>
          <Turntable position={[0, 0.85, 0.45]} rotation={[0, -Math.PI / 2, 0]} />
          <Turntable position={[0, 0.85, -0.45]} rotation={[0, -Math.PI / 2, 0]} />
          <Mixer position={[0, 0.85, 0]} rotation={[0, -Math.PI / 2, 0]} />
          <Speaker size={0.8} position={[0.1, 0, 1.25]} rotation={[0, Math.PI / 2, 0]} />
          <Speaker size={0.8} position={[0.1, 0, -1.25]} rotation={[0, Math.PI / 2, 0]} />
        </group>
        <Text
          font={FONT_DISPLAY}
          fontSize={0.3}
          color="#ff2a4a"
          outlineWidth={0.02}
          outlineColor="#ffd0dc"
          position={[HOLD.x0 + 0.03, HOLD.floor + 1.75, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          POLYSONIC
        </Text>
        <mesh position={[cx, HOLD.ceil - 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[len - 1, 3]} />
          <meshBasicMaterial ref={strobe} color="#ffffff" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </Static>
    </group>
  )
}
