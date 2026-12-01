import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Hull } from './boat/Hull'
import { Superstructure } from './boat/Superstructure'
import { Decorations } from './boat/Decorations'
import { DJBooth } from './DJBooth'
import { DJCharacters } from './DJCharacters'
import { waveHeight } from './ocean/waves'
import { useStore } from '../state/store'
import { beat } from '../state/beat'

export const boatRef: { current: THREE.Group | null } = { current: null }

/** Le bateau complet + flottaison (échantillonne la même houle que le shader). */
export function BoatModel() {
  const g = useRef<THREE.Group>(null!)
  useFrame((st) => {
    const t = st.clock.elapsedTime
    const k = useStore.getState().reducedMotion ? 0.3 : 0.55
    const bow = waveHeight(6.2, 0, t, k)
    const stern = waveHeight(-6.2, 0, t, k)
    const port = waveHeight(0, -2.6, t, k)
    const star = waveHeight(0, 2.6, t, k)
    const heave = (bow + stern + port + star) / 4
    g.current.position.y = heave - 0.05 + beat.pulse * beat.energy * 0.015
    g.current.rotation.z = Math.atan2(bow - stern, 12.4) + Math.sin(t * 0.6) * 0.012
    g.current.rotation.x = Math.atan2(star - port, 5.2) * 0.8 + Math.sin(t * 0.8) * 0.02
    boatRef.current = g.current
  })
  return (
    <group ref={g}>
      <Hull />
      <Superstructure />
      <Decorations />
      <DJBooth />
      <DJCharacters />
    </group>
  )
}
