import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Hull } from './boat/Hull'
import { Superstructure } from './boat/Superstructure'
import { MainRoom } from './boat/MainRoom'
import { Hold } from './boat/Hold'
import { Decorations } from './boat/Decorations'
import { DJBooth } from './DJBooth'
import { DJCharacters } from './DJCharacters'
import { MainStageActs, ContreActs, RooftopGuest } from './guests/StageActs'
import { Elves } from './guests/Elves'
import { BoatSnow } from './Snow'
import { waveHeight } from './ocean/waves'
import { HALF_LENGTH } from './boat/layout'
import { useStore } from '../state/store'
import { beat } from '../state/beat'

/** points d'échantillonnage de la houle, à l'avant et à l'arrière */
const SAMPLE = HALF_LENGTH - 0.8

export const boatRef: { current: THREE.Group | null } = { current: null }

/** Le bateau complet + flottaison (échantillonne la même houle que le shader). */
export function BoatModel() {
  const g = useRef<THREE.Group>(null!)
  useFrame((st) => {
    const t = st.clock.elapsedTime
    const k = useStore.getState().reducedMotion ? 0.3 : 0.55
    const bow = waveHeight(SAMPLE, 0, t, k)
    const stern = waveHeight(-SAMPLE, 0, t, k)
    const port = waveHeight(0, -2.6, t, k)
    const star = waveHeight(0, 2.6, t, k)
    const heave = (bow + stern + port + star) / 4
    g.current.position.y = heave - 0.05 + beat.pulse * beat.energy * 0.015
    g.current.rotation.z = Math.atan2(bow - stern, SAMPLE * 2) + Math.sin(t * 0.6) * 0.012
    g.current.rotation.x = Math.atan2(star - port, 5.2) * 0.8 + Math.sin(t * 0.8) * 0.02
    boatRef.current = g.current
  })
  return (
    <group ref={g}>
      <Hull />
      <MainRoom />
      <Hold />
      <Superstructure />
      <Decorations />
      <DJBooth />
      <DJCharacters />
      <MainStageActs />
      <ContreActs />
      <RooftopGuest />
      <Elves zone="deck" />
      <Elves zone="main" />
      <Elves zone="contre" />
      <BoatSnow />
    </group>
  )
}
