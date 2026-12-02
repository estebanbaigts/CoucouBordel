import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Ocean } from './ocean/Ocean'
import { Floaters, Fish, Splashes, FlyingVinyls, SkyStars, Clouds } from './ocean/Floaters'
import { Sky } from './Sky'
import { Santa } from './guests/Santa'
import { Snowfall } from './Snow'
import { env } from '../state/env'
import { beat } from '../state/beat'
import { useStore, roomOf, type Room } from '../state/store'
import { BOOTH, CABIN, FRONT, HOLD, UPPER } from './boat/layout'
import { QUALITY } from '../state/quality'
import { PAL } from './materials'

/** Lumières + brouillard pilotés par l'ambiance (jour / sunset / nuit). */
type PartySpot = { pos: [number, number, number]; color: string }
/** Où vont les deux lumières de fête : dehors (dancefloor + cabine DJ) ou dans la salle visitée. */
const PARTY_SPOTS: Record<Room | 'outside', [PartySpot, PartySpot]> = {
  outside: [
    { pos: [FRONT.dance, 3.4, 0], color: PAL.pink },
    { pos: [BOOTH.x - 0.8, UPPER.top + 2.1, 0], color: '#6fd0ff' },
  ],
  rooftop: [
    { pos: [FRONT.dance, 3.4, 0], color: PAL.pink },
    { pos: [BOOTH.x - 0.8, UPPER.top + 2.1, 0], color: '#6fd0ff' },
  ],
  main: [
    { pos: [(CABIN.x0 + CABIN.x1) / 2 + 1.5, CABIN.y1 - 0.4, 0], color: PAL.pink },
    { pos: [CABIN.x0 + 2.5, CABIN.y1 - 0.4, 0.5], color: '#6fd0ff' },
  ],
  contre: [
    { pos: [(HOLD.x0 + HOLD.x1) / 2, HOLD.ceil - 0.3, 0.4], color: '#ff3a6a' },
    { pos: [HOLD.x0 + 1.5, HOLD.ceil - 0.3, 0], color: PAL.pink },
  ],
}

function Lights() {
  const key = useRef<THREE.DirectionalLight>(null!)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const party1 = useRef<THREE.PointLight>(null!)
  const party2 = useRef<THREE.PointLight>(null!)
  const scene = useThree((s) => s.scene)
  const quality = useStore((s) => s.quality)
  useFrame(() => {
    key.current.color.copy(env.keyLight)
    key.current.intensity = env.keyIntensity
    key.current.position.set(14, 8 + env.sunHeight * 22, 10)
    hemi.current.color.copy(env.ambient)
    hemi.current.groundColor.copy(env.waterMid)
    hemi.current.intensity = env.ambientIntensity
    if (!scene.fog) scene.fog = new THREE.Fog(env.fog, 45, 120)
    ;(scene.fog as THREE.Fog).color.copy(env.fog)
    if (!party1.current || !party2.current) return
    // deux lumières de fête seulement, qui suivent la salle où l'on se trouve
    const st = useStore.getState()
    const spot = PARTY_SPOTS[roomOf(st.camMode) ?? 'outside']
    party1.current.position.set(...spot[0].pos)
    party2.current.position.set(...spot[1].pos)
    party1.current.color.set(spot[0].color)
    party2.current.color.set(spot[1].color)
    const inside = roomOf(st.camMode) && st.camMode !== 'rooftop' ? 1 : 0
    const party = Math.max(env.night, st.djActive ? 0.5 : 0, inside * 0.7)
    party1.current.intensity = party * (12 + beat.pulse * beat.energy * 25)
    party2.current.intensity = party * (10 + beat.pulse * beat.energy * 20)
  })
  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={key}
        castShadow={QUALITY[quality].shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
      />
      {QUALITY[quality].partyLights && (
        <>
          <pointLight ref={party1} distance={9} decay={1.6} />
          <pointLight ref={party2} distance={9} decay={1.6} />
        </>
      )}
    </>
  )
}

export function OceanEnvironment() {
  return (
    <>
      <Lights />
      <Sky />
      <Clouds />
      <Ocean />
      <Floaters />
      <Fish />
      <Splashes />
      <FlyingVinyls />
      <SkyStars />
      <Santa />
      <Snowfall />
    </>
  )
}
