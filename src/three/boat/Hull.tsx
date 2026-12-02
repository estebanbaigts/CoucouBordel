import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { buildHullGeometry, uAt, deckOutline, deckTexture, halfBeamAt, sheerAt, xAt, HULL, tubeAlong } from './geometry'
import { brushTexture, toon, toonGradient, PAL } from '../materials'
import { Railing } from './Railing'
import { Ink } from '../Ink'
import { Static } from '../Static'
import { HALF_LENGTH, HOLD } from './layout'
import { roomOpen } from './roomOpen'
import { useStore } from '../../state/store'

import fontDisplayUrl from '../../assets/fonts/ArchivoBlack.woff?url'
export const FONT_DISPLAY = fontDisplayUrl

function Porthole({ x, side }: { x: number; side: 1 | -1 }) {
  const u = (x + HULL.length / 2) / HULL.length
  const z = (halfBeamAt(u) + 0.0) * side
  return (
    <group position={[x, 0.62, z]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
      <mesh material={toon(PAL.yellow)}>
        <torusGeometry args={[0.2, 0.06, 8, 20]} />
        <Ink w={0.02} />
      </mesh>
      <mesh position={[0, 0, -0.02]} material={toon('#bfe9ff', { emissive: '#ffd23f', emissiveIntensity: 0 })} userData={{ glow: true }}>
        <circleGeometry args={[0.2, 20]} />
      </mesh>
    </group>
  )
}

/** Lettrage peint sur un flanc de la coque, au milieu (là où la coque est plate). */
function HullLettering({ side }: { side: 1 | -1 }) {
  return (
    <Text
      font={FONT_DISPLAY}
      fontSize={0.5}
      letterSpacing={-0.04}
      color={PAL.cream}
      outlineWidth={0.045}
      outlineColor={PAL.ink}
      anchorX="center"
      anchorY="middle"
      position={[-1.0, 0.6, side * (halfBeamAt(uAt(-1.0)) + 0.16)]}
      rotation={[0, side > 0 ? 0 : Math.PI, 0]}
    >
      COUCOU BORDEL
    </Text>
  )
}

export function Hull() {
  const hullGeo = useMemo(() => buildHullGeometry(), [])
  const hullRef = useRef<THREE.Mesh>(null!)
  const starboardDetails = useRef<THREE.Group>(null!)
  const cut = useRef(0)
  // coupe du flanc tribord pour voir la contre-soirée : intersection de 4 demi-espaces
  // (z > zc, sous le pont, entre les deux cloisons), exprimés dans le repère du bateau
  const { hullMat, localPlanes } = useMemo(() => {
    const localPlanes = [
      new THREE.Plane(new THREE.Vector3(0, 0, -1), 99),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.9),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), HOLD.x0),
      new THREE.Plane(new THREE.Vector3(1, 0, 0), -HOLD.x1),
    ]
    const hullMat = new THREE.MeshToonMaterial({
      vertexColors: true,
      gradientMap: toonGradient(),
      map: brushTexture(),
      side: THREE.DoubleSide,
      clippingPlanes: localPlanes.map((p) => p.clone()),
      clipIntersection: true,
    })
    return { hullMat, localPlanes }
  }, [])

  useFrame((_, dt) => {
    const target = useStore.getState().camMode === 'contre' ? 1 : 0
    cut.current += (target - cut.current) * Math.min(1, dt * 2.5)
    roomOpen.contre = cut.current
    // la tranche avance depuis l'extérieur de la coque jusqu'à son axe
    localPlanes[0].constant = cut.current < 0.01 ? 99 : THREE.MathUtils.lerp(3.2, 0.3, cut.current)
    const m = hullRef.current.matrixWorld
    hullMat.clippingPlanes!.forEach((p, i) => p.copy(localPlanes[i]).applyMatrix4(m))
    const opened = cut.current > 0.05
    starboardDetails.current.visible = !opened
    // le contour encre n'est pas découpé : on le masque pendant la coupe
    hullRef.current.children.forEach((c) => (c.visible = !opened))
  })
  const deckGeo = useMemo(() => {
    const shape = new THREE.Shape(deckOutline(0.05))
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false })
    g.rotateX(Math.PI / 2)
    return g
  }, [])
  const deckMat = useMemo(() => {
    const t = deckTexture().clone()
    t.needsUpdate = true
    t.repeat.set(0.18, 0.55)
    t.rotation = Math.PI / 2
    return new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() })
  }, [])

  // liston (défense) + rambarde suivant le bord
  const { fender, railPath } = useMemo(() => {
    const starboard: THREE.Vector3[] = []
    const port: THREE.Vector3[] = []
    const rail: THREE.Vector3[] = []
    const N = 46
    for (let i = 0; i <= N; i++) {
      const u = 0.012 + (i / N) * 0.976
      const w = halfBeamAt(u)
      starboard.push(new THREE.Vector3(xAt(u), sheerAt(u) - 0.18, w + 0.06))
      port.unshift(new THREE.Vector3(xAt(u), sheerAt(u) - 0.18, -w - 0.06))
    }
    for (let i = 0; i <= N; i++) {
      const u = 0.03 + (i / N) * 0.94
      rail.push(new THREE.Vector3(xAt(u), sheerAt(u) - 0.02, halfBeamAt(u) - 0.08))
    }
    for (let i = N; i >= 0; i--) {
      const u = 0.03 + (i / N) * 0.94
      rail.push(new THREE.Vector3(xAt(u), sheerAt(u) - 0.02, -(halfBeamAt(u) - 0.08)))
    }
    return { fender: tubeAlong([...starboard, ...port], 0.11, true, 200, 10), railPath: rail }
  }, [])

  return (
    <group>
      <mesh ref={hullRef} geometry={hullGeo} material={hullMat} castShadow receiveShadow>
        <Ink w={0.06} />
      </mesh>
      {/* tout ce qui ne bouge pas est fusionné (voir Static) */}
      <Static>
        <mesh geometry={deckGeo} material={deckMat} position={[0, HULL.deckY + 0.1, 0]} receiveShadow />
        <mesh geometry={fender} material={toon(PAL.woodDark)}>
          <Ink w={0.03} />
        </mesh>
        <Railing path={railPath} closed height={0.62} spacing={0.45} color={PAL.cream} />
        {[-6.0, -5.0, -4.0, 2.2, 3.2, 4.2].map((x) => (
          <Porthole key={x} x={x} side={-1} />
        ))}
        {/* écubiers + ancres stylisées */}
        {[1, -1].map((side) => (
          <group key={side} position={[HALF_LENGTH - 2.4, 1.35, side * 1.5]} rotation={[0, side > 0 ? 0.6 : Math.PI - 0.6, 0]}>
            <mesh material={toon(PAL.ink)}>
              <torusGeometry args={[0.16, 0.05, 8, 16]} />
            </mesh>
            <group position={[0, -0.45, 0.04]}>
              <mesh material={toon('#3b3f7a')}>
                <cylinderGeometry args={[0.045, 0.045, 0.6, 8]} />
              </mesh>
              <mesh position={[0, -0.28, 0]} rotation={[0, 0, Math.PI]} material={toon('#3b3f7a')}>
                <torusGeometry args={[0.22, 0.045, 8, 16, Math.PI]} />
              </mesh>
            </group>
          </group>
        ))}
      </Static>
      <group ref={starboardDetails}>
        <Static>
          {[-6.0, -5.0, -4.0, 2.2, 3.2, 4.2].map((x) => (
            <Porthole key={x} x={x} side={1} />
          ))}
        </Static>
        <HullLettering side={1} />
      </group>
      <HullLettering side={-1} />
    </group>
  )
}
